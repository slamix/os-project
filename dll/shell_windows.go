//go:build windows

package main

import (
	"encoding/json"
	"errors"
	"syscall"
	"unsafe"
)

var (
	shell32          = syscall.NewLazyDLL("shell32.dll")
	procShellExecute = shell32.NewProc("ShellExecuteW")
)

func shellExecuteJSON(input string) string {
	var req ShellExecuteRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Target == "" {
		return encodeError(errors.New("target is required"))
	}
	verb, _ := syscall.UTF16PtrFromString("open")
	target, _ := syscall.UTF16PtrFromString(req.Target)
	ret, _, err := procShellExecute.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	if ret <= 32 {
		return encodeError(err)
	}
	return encodeOK(map[string]string{"target": req.Target})
}
