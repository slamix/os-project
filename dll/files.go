package main

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
)

func listFilesJSON(input string) string {
	var req FileListRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Path == "" {
		return encodeError(errors.New("path is required"))
	}

	entries, err := os.ReadDir(req.Path)
	if err != nil {
		return encodeError(err)
	}

	files := make([]FileEntry, 0, len(entries))
	for _, entry := range entries {
		info, err := entry.Info()
		if err != nil {
			return encodeError(err)
		}
		entryType := "file"
		if entry.IsDir() {
			entryType = "directory"
		}
		fullPath := filepath.Join(req.Path, entry.Name())
		files = append(files, FileEntry{
			Name:      entry.Name(),
			Path:      fullPath,
			Type:      entryType,
			Size:      info.Size(),
			Modified:  info.ModTime().Format("2006-01-02 15:04:05"),
			Extension: filepath.Ext(entry.Name()),
		})
	}
	return encodeOK(files)
}

func createDirectoryJSON(input string) string {
	var req FileActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Path == "" {
		return encodeError(errors.New("path is required"))
	}
	if err := os.MkdirAll(req.Path, 0755); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]string{"path": req.Path})
}

func deletePathJSON(input string) string {
	var req FileActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Path == "" {
		return encodeError(errors.New("path is required"))
	}
	if err := os.Remove(req.Path); err != nil {
		return encodeError(err)
	}
	return encodeOK(map[string]string{"path": req.Path})
}
