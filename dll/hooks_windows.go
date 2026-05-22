//go:build windows

package main

import (
	"errors"
	"fmt"
	"runtime"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

const (
	whKeyboardLL = 13
	wmKeyDown    = 0x0100
	wmKeyUp      = 0x0101
	wmSysKeyDown = 0x0104
	wmSysKeyUp   = 0x0105
	wmQuit       = 0x0012
)

var (
	procSetWindowsHookEx   = user32.NewProc("SetWindowsHookExW")
	procUnhookWindowsHook  = user32.NewProc("UnhookWindowsHookEx")
	procCallNextHookEx     = user32.NewProc("CallNextHookEx")
	procGetMessage         = user32.NewProc("GetMessageW")
	procPostThreadMessage  = user32.NewProc("PostThreadMessageW")
	keyboardHookCallback   uintptr
	keyboardHookHandle     uintptr
	keyboardHookThreadID   uintptr
	keyboardHookRunning    bool
	keyboardHookNextID     int
	keyboardHookEvents     []HookEvent
	keyboardHookEventsLock sync.Mutex
)

type keyboardHookStruct struct {
	VKCode    uint32
	ScanCode  uint32
	Flags     uint32
	Time      uint32
	ExtraInfo uintptr
}

type hookMessage struct {
	HWND    uintptr
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Point   struct {
		X int32
		Y int32
	}
}

// startKeyboardHookJSON запускает low-level keyboard hook в отдельном потоке Windows.
func startKeyboardHookJSON() string {
	keyboardHookEventsLock.Lock()
	if keyboardHookRunning {
		keyboardHookEventsLock.Unlock()
		return encodeOK(map[string]bool{"running": true})
	}
	keyboardHookEventsLock.Unlock()

	ready := make(chan error, 1)
	go keyboardHookLoop(ready)

	if err := <-ready; err != nil {
		return encodeError(err)
	}
	addHookEvent("status", "hook-started")
	return encodeOK(map[string]bool{"running": true})
}

// stopKeyboardHookJSON снимает установленный hook и останавливает message loop.
func stopKeyboardHookJSON() string {
	keyboardHookEventsLock.Lock()
	handle := keyboardHookHandle
	threadID := keyboardHookThreadID
	wasRunning := keyboardHookRunning
	keyboardHookHandle = 0
	keyboardHookThreadID = 0
	keyboardHookRunning = false
	keyboardHookEventsLock.Unlock()

	if !wasRunning {
		addHookEvent("status", "hook-idle")
		return encodeOK(map[string]bool{"running": false})
	}
	if handle != 0 {
		procUnhookWindowsHook.Call(handle)
	}
	if threadID != 0 {
		procPostThreadMessage.Call(threadID, wmQuit, 0, 0)
	}
	addHookEvent("status", "hook-stopped")
	return encodeOK(map[string]bool{"running": false})
}

// listHookEventsJSON отдаёт последние события клавиатуры, накопленные DLL.
func listHookEventsJSON() string {
	keyboardHookEventsLock.Lock()
	if len(keyboardHookEvents) == 0 {
		keyboardHookEventsLock.Unlock()
		addHookEvent("status", "hook-idle")
		keyboardHookEventsLock.Lock()
	}
	events := append([]HookEvent(nil), keyboardHookEvents...)
	keyboardHookEventsLock.Unlock()
	return encodeOK(events)
}

// keyboardHookLoop держит Windows message loop, без которого WH_KEYBOARD_LL не получает события.
func keyboardHookLoop(ready chan<- error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	callback := syscall.NewCallback(keyboardHookProc)
	threadID, _, _ := procGetCurrentThreadID.Call()
	handle, _, err := procSetWindowsHookEx.Call(whKeyboardLL, callback, 0, 0)
	if handle == 0 {
		if err == syscall.Errno(0) {
			err = errors.New("SetWindowsHookExW failed")
		}
		ready <- err
		return
	}

	keyboardHookEventsLock.Lock()
	keyboardHookCallback = callback
	keyboardHookHandle = handle
	keyboardHookThreadID = threadID
	keyboardHookRunning = true
	keyboardHookEventsLock.Unlock()
	ready <- nil

	var message hookMessage
	for {
		ret, _, _ := procGetMessage.Call(uintptr(unsafe.Pointer(&message)), 0, 0, 0)
		if int32(ret) <= 0 {
			break
		}
	}
}

// keyboardHookProc вызывается Windows при keydown/keyup и складывает событие в память DLL.
func keyboardHookProc(nCode int, wParam uintptr, lParam uintptr) uintptr {
	if nCode >= 0 {
		eventType := ""
		switch uint32(wParam) {
		case wmKeyDown, wmSysKeyDown:
			eventType = "keydown"
		case wmKeyUp, wmSysKeyUp:
			eventType = "keyup"
		}
		if eventType != "" && lParam != 0 {
			event := (*keyboardHookStruct)(unsafe.Pointer(lParam))
			addHookEvent(eventType, keyName(event.VKCode))
		}
	}
	ret, _, _ := procCallNextHookEx.Call(0, uintptr(nCode), wParam, lParam)
	return ret
}

// addHookEvent добавляет событие в ограниченный буфер, чтобы UI не разрастался бесконечно.
func addHookEvent(eventType string, key string) {
	keyboardHookEventsLock.Lock()
	defer keyboardHookEventsLock.Unlock()
	keyboardHookNextID++
	keyboardHookEvents = append(keyboardHookEvents, HookEvent{
		ID:        keyboardHookNextID,
		Type:      eventType,
		Key:       key,
		Timestamp: time.Now().Format(time.RFC3339),
	})
	if len(keyboardHookEvents) > 200 {
		keyboardHookEvents = keyboardHookEvents[len(keyboardHookEvents)-200:]
	}
}

// keyName переводит virtual-key код Windows в понятное имя клавиши.
func keyName(vk uint32) string {
	if name, ok := virtualKeyNames[vk]; ok {
		return name
	}
	if vk >= 'A' && vk <= 'Z' {
		return string(rune(vk))
	}
	if vk >= '0' && vk <= '9' {
		return string(rune(vk))
	}
	return fmt.Sprintf("VK_%d", vk)
}

var virtualKeyNames = map[uint32]string{
	0x08: "Backspace",
	0x09: "Tab",
	0x0D: "Enter",
	0x10: "Shift",
	0x11: "Ctrl",
	0x12: "Alt",
	0x13: "Pause",
	0x14: "CapsLock",
	0x1B: "Escape",
	0x20: "Space",
	0x21: "PageUp",
	0x22: "PageDown",
	0x23: "End",
	0x24: "Home",
	0x25: "Left",
	0x26: "Up",
	0x27: "Right",
	0x28: "Down",
	0x2D: "Insert",
	0x2E: "Delete",
	0x5B: "LeftWin",
	0x5C: "RightWin",
	0x60: "Num0",
	0x61: "Num1",
	0x62: "Num2",
	0x63: "Num3",
	0x64: "Num4",
	0x65: "Num5",
	0x66: "Num6",
	0x67: "Num7",
	0x68: "Num8",
	0x69: "Num9",
	0x70: "F1",
	0x71: "F2",
	0x72: "F3",
	0x73: "F4",
	0x74: "F5",
	0x75: "F6",
	0x76: "F7",
	0x77: "F8",
	0x78: "F9",
	0x79: "F10",
	0x7A: "F11",
	0x7B: "F12",
	0xA0: "LeftShift",
	0xA1: "RightShift",
	0xA2: "LeftCtrl",
	0xA3: "RightCtrl",
	0xA4: "LeftAlt",
	0xA5: "RightAlt",
}
