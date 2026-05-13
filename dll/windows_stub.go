//go:build !windows

package main

import "encoding/json"

func listWindowsJSON() string {
	return encodeOK([]WindowInfo{
		{HWND: 1001, Title: "Mock Browser Window", PID: 4242, Visible: true, Minimized: false},
		{HWND: 1002, Title: "Mock Editor Window", PID: 4243, Visible: true, Minimized: false},
	})
}

func showNativeWindowJSON(input string) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]any{"hwnd": req.HWND, "visible": true})
}

func hideNativeWindowJSON(input string) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]any{"hwnd": req.HWND, "visible": false})
}

func closeNativeWindowJSON(input string) string {
	var req WindowActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]any{"hwnd": req.HWND, "closed": true})
}
