//go:build !windows

package main

import "encoding/json"

func shellExecuteJSON(input string) string {
	var req ShellExecuteRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]string{"target": req.Target})
}
