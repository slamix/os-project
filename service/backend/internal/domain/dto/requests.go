package dto

type RegistryListRequest struct {
	Root string `json:"root"`
	Path string `json:"path"`
}

type WindowActionRequest struct {
	HWND uintptr `json:"hwnd"`
}
