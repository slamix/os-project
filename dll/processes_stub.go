//go:build !windows

package main

import "encoding/json"

func listProcessesJSON() string {
	return encodeOK([]ProcessInfo{
		{PID: 4242, ParentPID: 1, Name: "mock-browser", Threads: 8},
		{PID: 4243, ParentPID: 1, Name: "mock-editor", Threads: 12},
	})
}

func startProcessJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(ProcessInfo{PID: 5000, Name: req.Command, Threads: 1})
}

func killProcessJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]uint32{"pid": req.PID})
}

func listThreadsJSON(input string) string {
	var req ProcessActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK([]ThreadInfo{{ThreadID: 1, OwnerProcessID: req.PID}, {ThreadID: 2, OwnerProcessID: req.PID}})
}
