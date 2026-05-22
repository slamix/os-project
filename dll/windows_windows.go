//go:build windows

package main

import (
	"encoding/json"
	"strings"
	"syscall"
	"unsafe"
)

var (
	user32                  = syscall.NewLazyDLL("user32.dll")
	procEnumWindows         = user32.NewProc("EnumWindows")
	procGetWindowTextW      = user32.NewProc("GetWindowTextW")
	procIsWindowVisible     = user32.NewProc("IsWindowVisible")
	procIsIconic            = user32.NewProc("IsIconic")
	procGetWindowThreadPID  = user32.NewProc("GetWindowThreadProcessId")
	procShowWindow          = user32.NewProc("ShowWindow")
	procSetForegroundWindow = user32.NewProc("SetForegroundWindow")
	procGetForegroundWindow = user32.NewProc("GetForegroundWindow")
	procBringWindowToTop    = user32.NewProc("BringWindowToTop")
	procSetWindowPos        = user32.NewProc("SetWindowPos")
	procAttachThreadInput   = user32.NewProc("AttachThreadInput")
	procGetWindow           = user32.NewProc("GetWindow")
	procGetWindowRect       = user32.NewProc("GetWindowRect")
	procPostMessage         = user32.NewProc("PostMessageW")
	procGetCurrentThreadID  = kernel32.NewProc("GetCurrentThreadId")
)

const (
	swHide         = 0
	swRestore      = 9
	gwOwner        = 4
	wmClose        = 0x0010
	hwndTopmost    = ^uintptr(0)
	hwndNotTopmost = ^uintptr(1)
	swpNoMove      = 0x0002
	swpNoSize      = 0x0001
	swpShowWindow  = 0x0040
)

type rect struct {
	Left   int32
	Top    int32
	Right  int32
	Bottom int32
}

// listWindowsJSON перечисляет только пользовательские окна, скрывая служебные WinAPI-окна.
func listWindowsJSON() string {
	windows := make([]WindowInfo, 0)
	callback := syscall.NewCallback(func(hwnd uintptr, lparam uintptr) uintptr {
		title := windowTitle(hwnd)
		if title == "" {
			return 1
		}
		if isTechnicalWindowTitle(title) {
			return 1
		}
		if !isAppWindow(hwnd) {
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

// showNativeWindowJSON восстанавливает окно и пытается вывести его на передний план.
func showNativeWindowJSON(input string) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	forceForegroundWindow(req.HWND)
	return encodeOK(map[string]any{"hwnd": req.HWND, "visible": true})
}

// hideNativeWindowJSON скрывает окно по HWND через ShowWindow.
func hideNativeWindowJSON(input string) string {
	return setWindowVisibility(input, swHide, false)
}

// closeNativeWindowJSON отправляет окну WM_CLOSE, не завершая процесс принудительно.
func closeNativeWindowJSON(input string) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	procPostMessage.Call(req.HWND, uintptr(wmClose), 0, 0)
	return encodeOK(map[string]any{"hwnd": req.HWND, "closed": true})
}

// setWindowVisibility применяет общее действие show/hide к HWND, пришедшему из backend.
func setWindowVisibility(input string, command int, visible bool) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	procShowWindow.Call(req.HWND, uintptr(command))
	return encodeOK(map[string]any{"hwnd": req.HWND, "visible": visible})
}

// windowTitle читает заголовок окна по HWND.
func windowTitle(hwnd uintptr) string {
	buffer := make([]uint16, 512)
	ret, _, _ := procGetWindowTextW.Call(hwnd, uintptr(unsafe.Pointer(&buffer[0])), uintptr(len(buffer)))
	if ret == 0 {
		return ""
	}
	return syscall.UTF16ToString(buffer[:ret])
}

// isAppWindow фильтрует дочерние, невидимые и нулевые окна, которые не нужны пользователю.
func isAppWindow(hwnd uintptr) bool {
	visible, _, _ := procIsWindowVisible.Call(hwnd)
	if visible == 0 {
		return false
	}

	owner, _, _ := procGetWindow.Call(hwnd, gwOwner)
	if owner != 0 {
		return false
	}

	var bounds rect
	ret, _, _ := procGetWindowRect.Call(hwnd, uintptr(unsafe.Pointer(&bounds)))
	if ret == 0 {
		return false
	}
	return bounds.Right > bounds.Left && bounds.Bottom > bounds.Top
}

// isTechnicalWindowTitle убирает overlay/input/system окна по известным техническим заголовкам.
func isTechnicalWindowTitle(title string) bool {
	normalized := strings.ToLower(strings.TrimSpace(title))
	if normalized == "" {
		return true
	}

	exactTitles := map[string]struct{}{
		"default ime":                      {},
		"gdi+ window":                      {},
		"microsoft text input application": {},
		"msctfime ui":                      {},
		"program manager":                  {},
	}
	if _, ok := exactTitles[normalized]; ok {
		return true
	}

	technicalParts := []string{
		"cicero",
		"hidden window",
		"ime",
		"input application",
		"menu",
		"nvidia geforce overlay",
		"overlay",
		"textinputhost",
	}
	for _, part := range technicalParts {
		if strings.Contains(normalized, part) {
			return true
		}
	}
	return false
}

// forceForegroundWindow пытается поднять окно поверх остальных с учётом ограничений Windows focus policy.
func forceForegroundWindow(hwnd uintptr) {
	procShowWindow.Call(hwnd, uintptr(swRestore))

	currentThread, _, _ := procGetCurrentThreadID.Call()
	targetThread, _, _ := procGetWindowThreadPID.Call(hwnd, 0)
	foreground, _, _ := procGetForegroundWindow.Call()

	var foregroundThread uintptr
	if foreground != 0 {
		foregroundThread, _, _ = procGetWindowThreadPID.Call(foreground, 0)
	}

	if targetThread != 0 && targetThread != currentThread {
		procAttachThreadInput.Call(currentThread, targetThread, 1)
		defer procAttachThreadInput.Call(currentThread, targetThread, 0)
	}
	if foregroundThread != 0 && foregroundThread != currentThread {
		procAttachThreadInput.Call(currentThread, foregroundThread, 1)
		defer procAttachThreadInput.Call(currentThread, foregroundThread, 0)
	}

	flags := uintptr(swpNoMove | swpNoSize | swpShowWindow)
	procBringWindowToTop.Call(hwnd)
	procSetWindowPos.Call(hwnd, hwndTopmost, 0, 0, 0, 0, flags)
	procSetWindowPos.Call(hwnd, hwndNotTopmost, 0, 0, 0, 0, flags)
	procSetForegroundWindow.Call(hwnd)
}
