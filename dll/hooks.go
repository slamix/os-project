//go:build !windows

package main

import "time"

var (
	hookRunning bool
	hookEvents  []HookEvent
)

func startKeyboardHookJSON() string {
	hookRunning = true
	hookEvents = append(hookEvents, HookEvent{
		ID:        len(hookEvents) + 1,
		Type:      "status",
		Key:       "hook-started",
		Timestamp: time.Now().Format(time.RFC3339),
	})
	return encodeOK(map[string]bool{"running": hookRunning})
}

func stopKeyboardHookJSON() string {
	hookRunning = false
	hookEvents = append(hookEvents, HookEvent{
		ID:        len(hookEvents) + 1,
		Type:      "status",
		Key:       "hook-stopped",
		Timestamp: time.Now().Format(time.RFC3339),
	})
	return encodeOK(map[string]bool{"running": hookRunning})
}

func listHookEventsJSON() string {
	if len(hookEvents) == 0 {
		hookEvents = append(hookEvents, HookEvent{
			ID:        1,
			Type:      "status",
			Key:       "hook-idle",
			Timestamp: time.Now().Format(time.RFC3339),
		})
	}
	return encodeOK(hookEvents)
}
