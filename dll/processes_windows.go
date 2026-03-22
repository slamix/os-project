//go:build windows

package main

import (
	"encoding/json"
	"errors"
	"os/exec"
	"syscall"
	"unsafe"
)

const (
	th32csSnapProcess  = 0x00000002
	th32csSnapThread   = 0x00000004
	processTerminate   = 0x0001
	invalidHandleValue = ^uintptr(0)
)

var (
	procCreateToolhelp32Snapshot = kernel32.NewProc("CreateToolhelp32Snapshot")
	procProcess32First           = kernel32.NewProc("Process32FirstW")
	procProcess32Next            = kernel32.NewProc("Process32NextW")
	procThread32First            = kernel32.NewProc("Thread32First")
	procThread32Next             = kernel32.NewProc("Thread32Next")
	procOpenProcess              = kernel32.NewProc("OpenProcess")
	procTerminateProcess         = kernel32.NewProc("TerminateProcess")
	procCloseHandle              = kernel32.NewProc("CloseHandle")
)

type processEntry32 struct {
	Size              uint32
	CntUsage          uint32
	ProcessID         uint32
	DefaultHeapID      uintptr
	ModuleID          uint32
	CntThreads        uint32
	ParentProcessID   uint32
	PriorityClassBase int32
	Flags             uint32
	ExeFile           [260]uint16
}

type threadEntry32 struct {
	Size           uint32
	CntUsage       uint32
	ThreadID       uint32
	OwnerProcessID uint32
	BasePri        int32
	DeltaPri       int32
	Flags          uint32
}

func listProcessesJSON() string {
	snapshot, _, err := procCreateToolhelp32Snapshot.Call(th32csSnapProcess, 0)
	if snapshot == invalidHandleValue {
		return encodeError(err)
	}
	defer procCloseHandle.Call(snapshot)

	entry := processEntry32{Size: uint32(unsafe.Sizeof(processEntry32{}))}
	ret, _, _ := procProcess32First.Call(snapshot, uintptr(unsafe.Pointer(&entry)))
	processes := make([]ProcessInfo, 0)
	for ret != 0 {
		processes = append(processes, ProcessInfo{
			PID:       entry.ProcessID,
			ParentPID: entry.ParentProcessID,
			Name:      syscall.UTF16ToString(entry.ExeFile[:]),
			Threads:   entry.CntThreads,
		})
		ret, _, _ = procProcess32Next.Call(snapshot, uintptr(unsafe.Pointer(&entry)))
	}
	return encodeOK(processes)
}

func startProcessJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Command == "" {
		return encodeError(errors.New("command is required"))
	}
	cmd := exec.Command(req.Command)
	if err := cmd.Start(); err != nil {
		return encodeError(err)
	}
	return encodeOK(ProcessInfo{PID: uint32(cmd.Process.Pid), Name: req.Command})
}

func killProcessJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.PID == 0 {
		return encodeError(errors.New("pid is required"))
	}
	handle, _, err := procOpenProcess.Call(processTerminate, 0, uintptr(req.PID))
	if handle == 0 {
		return encodeError(err)
	}
	defer procCloseHandle.Call(handle)
	ret, _, err := procTerminateProcess.Call(handle, 1)
	if ret == 0 {
		return encodeError(err)
	}
	return encodeOK(map[string]uint32{"pid": req.PID})
}

func listThreadsJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	snapshot, _, err := procCreateToolhelp32Snapshot.Call(th32csSnapThread, 0)
	if snapshot == invalidHandleValue {
		return encodeError(err)
	}
	defer procCloseHandle.Call(snapshot)

	entry := threadEntry32{Size: uint32(unsafe.Sizeof(threadEntry32{}))}
	ret, _, _ := procThread32First.Call(snapshot, uintptr(unsafe.Pointer(&entry)))
	threads := make([]ThreadInfo, 0)
	for ret != 0 {
		if req.PID == 0 || entry.OwnerProcessID == req.PID {
			threads = append(threads, ThreadInfo{ThreadID: entry.ThreadID, OwnerProcessID: entry.OwnerProcessID})
		}
		ret, _, _ = procThread32Next.Call(snapshot, uintptr(unsafe.Pointer(&entry)))
	}
	return encodeOK(threads)
}
