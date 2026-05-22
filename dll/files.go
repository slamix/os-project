package main

import (
	"archive/zip"
	"encoding/json"
	"encoding/xml"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
)

const maxPreviewBytes = 256 * 1024

// listFilesJSON читает содержимое каталога и возвращает его в едином JSON-формате DLL API.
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
		entryType := "file"
		if entry.IsDir() {
			entryType = "directory"
		}
		fullPath := filepath.Join(req.Path, entry.Name())
		file := FileEntry{
			Name:      entry.Name(),
			Path:      fullPath,
			Type:      entryType,
			Extension: filepath.Ext(entry.Name()),
		}
		if err == nil {
			file.Size = info.Size()
			file.Modified = info.ModTime().Format("2006-01-02 15:04:05")
		}
		files = append(files, file)
	}
	return encodeOK(files)
}

// createDirectoryJSON создаёт каталог по пути, который пришёл из backend.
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

// deletePathJSON удаляет файл или каталог; проверка защищённых путей выполняется в backend.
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

// readFileContentJSON возвращает безопасный предпросмотр файла для UI, ограничивая размер текста.
func readFileContentJSON(input string) string {
	var req FileActionRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	if req.Path == "" {
		return encodeError(errors.New("path is required"))
	}

	info, err := os.Stat(req.Path)
	if err != nil {
		return encodeError(err)
	}
	if info.IsDir() {
		return encodeError(errors.New("path is a directory"))
	}
	if strings.EqualFold(filepath.Ext(req.Path), ".docx") {
		content, err := readDocxText(req.Path)
		if err != nil {
			return encodeError(err)
		}
		return encodeOK(FileContent{
			Path:      req.Path,
			Content:   content,
			Size:      info.Size(),
			Truncated: false,
		})
	}

	file, err := os.Open(req.Path)
	if err != nil {
		return encodeError(err)
	}
	defer file.Close()

	buffer := make([]byte, maxPreviewBytes+1)
	n, err := file.Read(buffer)
	if err != nil && n == 0 {
		return encodeError(err)
	}

	truncated := n > maxPreviewBytes || info.Size() > maxPreviewBytes
	if n > maxPreviewBytes {
		n = maxPreviewBytes
	}
	return encodeOK(FileContent{
		Path:      req.Path,
		Content:   string(buffer[:n]),
		Size:      info.Size(),
		Truncated: truncated,
	})
}

// readDocxText извлекает текст из DOCX, чтобы пользователь видел содержимое, а не ZIP-байты.
func readDocxText(path string) (string, error) {
	reader, err := zip.OpenReader(path)
	if err != nil {
		return "", err
	}
	defer reader.Close()

	for _, file := range reader.File {
		if file.Name != "word/document.xml" {
			continue
		}
		rc, err := file.Open()
		if err != nil {
			return "", err
		}
		defer rc.Close()
		return extractDocxText(rc)
	}
	return "", errors.New("document.xml not found in docx")
}

// extractDocxText читает word/document.xml и собирает текстовые узлы в читаемый предпросмотр.
func extractDocxText(reader io.Reader) (string, error) {
	decoder := xml.NewDecoder(reader)
	var builder strings.Builder
	var inText bool

	for {
		token, err := decoder.Token()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return "", err
		}

		switch value := token.(type) {
		case xml.StartElement:
			if value.Name.Local == "t" {
				inText = true
			}
			if value.Name.Local == "p" && builder.Len() > 0 {
				builder.WriteString("\n")
			}
		case xml.EndElement:
			if value.Name.Local == "t" {
				inText = false
			}
		case xml.CharData:
			if inText {
				builder.Write([]byte(value))
			}
		}
	}

	return strings.TrimSpace(builder.String()), nil
}
