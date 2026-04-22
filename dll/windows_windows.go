//go:build windows

package main

import (
	"encoding/json"
	"syscall"
	"unsafe"
)

var (
	user32                 = syscall.NewLazyDLL("user32.dll")
	procEnumWindows        = user32.NewProc("EnumWindows")
	procGetWindowTextW     = user32.NewProc("GetWindowTextW")
	procIsWindowVisible    = user32.NewProc("IsWindowVisible")
	procIsIconic           = user32.NewProc("IsIconic")
	procGetWindowThreadPID = user32.NewProc("GetWindowThreadProcessId")
	procShowWindow         = user32.NewProc("ShowWindow")
)

const (
	swHide = 0
	swShow = 5
)

func listWindowsJSON() string {
	windows := make([]WindowInfo, 0)
	callback := syscall.NewCallback(func(hwnd uintptr, lparam uintptr) uintptr {
		title := windowTitle(hwnd)
		if title == "" {
			return 1
		}
		var pid uint32
		procGetWindowThreadPID.Call(hwnd, uintptr(unsafe.Pointer(&pid)))
		visible, _, _ := procIsWindowVisible.Call(hwnd)
		minimized, _, _ := procIsIconic.Call(hwnd)
		windows = append(windows, WindowInfo{
			HWND:      hwnd,
			Title:     title,
			PID:       pid,
			Visible:   visible != 0,
			Minimized: minimized != 0,
		})
		return 1
	})
	procEnumWindows.Call(callback, 0)
	return encodeOK(windows)
}

func showNativeWindowJSON(input string) string {
	return setWindowVisibility(input, swShow, true)
}

func hideNativeWindowJSON(input string) string {
	return setWindowVisibility(input, swHide, false)
}

func setWindowVisibility(input string, command int, visible bool) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	procShowWindow.Call(req.HWND, uintptr(command))
	return encodeOK(map[string]any{"hwnd": req.HWND, "visible": visible})
}

func windowTitle(hwnd uintptr) string {
	buffer := make([]uint16, 512)
	ret, _, _ := procGetWindowTextW.Call(hwnd, uintptr(unsafe.Pointer(&buffer[0])), uintptr(len(buffer)))
	if ret == 0 {
		return ""
	}
	return syscall.UTF16ToString(buffer[:ret])
}
