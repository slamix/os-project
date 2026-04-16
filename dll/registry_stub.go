//go:build !windows

package main

import (
	"encoding/json"
)

var stubSettings = defaultSettings()

func getAppSettingsJSON() string {
	return encodeOK(stubSettings)
}

func saveAppSettingsJSON(input string) string {
	next := defaultSettings()
	if err := json.Unmarshal([]byte(input), &next); err != nil {
		return encodeError(err)
	}
	stubSettings = next
	return encodeOK(stubSettings)
}

func listRegistryKeyJSON(input string) string {
	var req RegistryListRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Root == "" {
		req.Root = "HKCU"
	}
	return encodeOK(RegistryKeyInfo{
		Root: req.Root,
		Path: req.Path,
		SubKeys: []string{
			"Software",
			"Environment",
			"Console",
		},
		Values: []RegistryValue{
			{Name: "MockMode", Type: "REG_SZ", Data: "non-windows"},
			{Name: "SettingsPath", Type: "REG_SZ", Data: `HKCU\Software\WindowsRemoteSystemExplorer`},
		},
	})
}
