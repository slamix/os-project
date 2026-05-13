package main

import (
	"encoding/json"
)

type APIResponse[T any] struct {
	OK    bool   `json:"ok"`
	Data  T      `json:"data,omitempty"`
	Error string `json:"error,omitempty"`
}

type FileListRequest struct {
	Path string `json:"path"`
}

type FileEntry struct {
	Name      string `json:"name"`
	Path      string `json:"path"`
	Type      string `json:"type"`
	Size      int64  `json:"size"`
	Modified  string `json:"modified"`
	Extension string `json:"extension"`
}

type FileActionRequest struct {
	Path string `json:"path"`
}

type FileContent struct {
	Path      string `json:"path"`
	Content   string `json:"content"`
	Size      int64  `json:"size"`
	Truncated bool   `json:"truncated"`
}

type DiskInfo struct {
	Name       string `json:"name"`
	Type       string `json:"type"`
	TotalBytes uint64 `json:"totalBytes"`
	FreeBytes  uint64 `json:"freeBytes"`
	UsedBytes  uint64 `json:"usedBytes"`
}

type ProcessInfo struct {
	PID       uint32 `json:"pid"`
	ParentPID uint32 `json:"parentPid"`
	Name      string `json:"name"`
	Threads   uint32 `json:"threads"`
}

type ProcessActionRequest struct {
	PID     uint32 `json:"pid"`
	Command string `json:"command"`
}

type ThreadInfo struct {
	ThreadID       uint32 `json:"threadId"`
	OwnerProcessID uint32 `json:"ownerProcessId"`
}

type RegistryListRequest struct {
	Root string `json:"root"`
	Path string `json:"path"`
}

type RegistryValue struct {
	Name string `json:"name"`
	Type string `json:"type"`
	Data string `json:"data"`
}

type RegistryKeyInfo struct {
	Root    string          `json:"root"`
	Path    string          `json:"path"`
	SubKeys []string        `json:"subKeys"`
	Values  []RegistryValue `json:"values"`
}

type AppSettings struct {
	Theme                   string `json:"theme"`
	Language                string `json:"language"`
	DefaultFilePath         string `json:"defaultFilePath"`
	RefreshIntervalSeconds  int    `json:"refreshIntervalSeconds"`
	LastOpenedPage          string `json:"lastOpenedPage"`
	AllowShellConfirmations bool   `json:"allowShellConfirmations"`
}

type WindowInfo struct {
	HWND      uintptr `json:"hwnd"`
	Title     string  `json:"title"`
	PID       uint32  `json:"pid"`
	Visible   bool    `json:"visible"`
	Minimized bool    `json:"minimized"`
}

type WindowActionRequest struct {
	HWND uintptr `json:"hwnd"`
}

type LaunchableApp struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Command    string   `json:"command"`
	MatchNames []string `json:"matchNames"`
}

type NetworkAdapterInfo struct {
	Name         string   `json:"name"`
	HardwareAddr string   `json:"hardwareAddr"`
	Addresses    []string `json:"addresses"`
	Flags        string   `json:"flags"`
}

type ShellExecuteRequest struct {
	Target string `json:"target"`
}

type HookEvent struct {
	ID        int    `json:"id"`
	Type      string `json:"type"`
	Key       string `json:"key"`
	Timestamp string `json:"timestamp"`
}

func defaultSettings() AppSettings {
	return AppSettings{
		Theme:                   "system",
		Language:                "ru",
		DefaultFilePath:         `C:\`,
		RefreshIntervalSeconds:  5,
		LastOpenedPage:          "/files",
		AllowShellConfirmations: true,
	}
}

func encodeOK[T any](data T) string {
	payload, err := json.Marshal(APIResponse[T]{OK: true, Data: data})
	if err != nil {
		return encodeError(err)
	}
	return string(payload)
}

func encodeError(err error) string {
	payload, _ := json.Marshal(APIResponse[struct{}]{OK: false, Error: err.Error()})
	return string(payload)
}
