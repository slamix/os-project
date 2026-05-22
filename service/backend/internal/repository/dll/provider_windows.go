//go:build windows

package dll

import (
	"context"
	"encoding/json"
	"errors"
	"syscall"
	"unsafe"

	"windows-system-backend/internal/domain/entity"
)

type response[T any] struct {
	OK    bool   `json:"ok"`
	Data  T      `json:"data"`
	Error string `json:"error"`
}

type rawResponse struct {
	OK    bool            `json:"ok"`
	Data  json.RawMessage `json:"data"`
	Error string          `json:"error"`
}

type Provider struct {
	dll *syscall.LazyDLL
}

func NewProvider(path string) *Provider {
	return &Provider{dll: syscall.NewLazyDLL(path)}
}

func (p *Provider) ListFiles(_ context.Context, path string) ([]entity.FileEntry, error) {
	return callWithInput[[]entity.FileEntry](p, "ListFiles", map[string]string{"path": path})
}

func (p *Provider) CreateDirectory(_ context.Context, path string) error {
	_, err := callWithInput[map[string]string](p, "CreateDirectory", map[string]string{"path": path})
	return err
}

func (p *Provider) DeletePath(_ context.Context, path string) error {
	_, err := callWithInput[map[string]string](p, "DeletePath", map[string]string{"path": path})
	return err
}

func (p *Provider) ReadFileContent(_ context.Context, path string) (entity.FileContent, error) {
	return callWithInput[entity.FileContent](p, "ReadFileContent", map[string]string{"path": path})
}

func (p *Provider) GetDisks(context.Context) ([]entity.DiskInfo, error) {
	return callNoInput[[]entity.DiskInfo](p, "GetDisks")
}

func (p *Provider) ListProcesses(context.Context) ([]entity.ProcessInfo, error) {
	return callNoInput[[]entity.ProcessInfo](p, "ListProcesses")
}

func (p *Provider) StartProcess(_ context.Context, command string) (entity.ProcessInfo, error) {
	return callWithInput[entity.ProcessInfo](p, "StartProcess", map[string]string{"command": command})
}

func (p *Provider) KillProcess(_ context.Context, pid uint32) error {
	_, err := callWithInput[map[string]uint32](p, "KillProcess", map[string]uint32{"pid": pid})
	return err
}

func (p *Provider) ListThreads(_ context.Context, pid uint32) ([]entity.ThreadInfo, error) {
	return callWithInput[[]entity.ThreadInfo](p, "ListThreads", map[string]uint32{"pid": pid})
}

func (p *Provider) GetAppSettings(context.Context) (entity.AppSettings, error) {
	return callNoInput[entity.AppSettings](p, "GetAppSettings")
}

func (p *Provider) SaveAppSettings(_ context.Context, settings entity.AppSettings) (entity.AppSettings, error) {
	return callWithInput[entity.AppSettings](p, "SaveAppSettings", settings)
}

func (p *Provider) ListRegistryKey(_ context.Context, root string, path string) (entity.RegistryKeyInfo, error) {
	return callWithInput[entity.RegistryKeyInfo](p, "ListRegistryKey", map[string]string{"root": root, "path": path})
}

func (p *Provider) ListWindows(context.Context) ([]entity.WindowInfo, error) {
	return callNoInput[[]entity.WindowInfo](p, "ListWindows")
}

func (p *Provider) ListLaunchableApps(context.Context) ([]entity.LaunchableApp, error) {
	return callNoInput[[]entity.LaunchableApp](p, "ListLaunchableApps")
}

func (p *Provider) ShowWindow(_ context.Context, hwnd uintptr) error {
	_, err := callWithInput[map[string]any](p, "ShowNativeWindow", map[string]uintptr{"hwnd": hwnd})
	return err
}

func (p *Provider) HideWindow(_ context.Context, hwnd uintptr) error {
	_, err := callWithInput[map[string]any](p, "HideNativeWindow", map[string]uintptr{"hwnd": hwnd})
	return err
}

func (p *Provider) CloseWindow(_ context.Context, hwnd uintptr) error {
	_, err := callWithInput[map[string]any](p, "CloseNativeWindow", map[string]uintptr{"hwnd": hwnd})
	return err
}

func (p *Provider) ListNetworkAdapters(context.Context) ([]entity.NetworkAdapterInfo, error) {
	return callNoInput[[]entity.NetworkAdapterInfo](p, "ListNetworkAdapters")
}

func (p *Provider) ShellExecute(_ context.Context, target string) error {
	_, err := callWithInput[map[string]string](p, "ShellExecute", map[string]string{"target": target})
	return err
}

func (p *Provider) StartKeyboardHook(context.Context) error {
	_, err := callNoInput[map[string]bool](p, "StartKeyboardHook")
	return err
}

func (p *Provider) StopKeyboardHook(context.Context) error {
	_, err := callNoInput[map[string]bool](p, "StopKeyboardHook")
	return err
}

func (p *Provider) ListHookEvents(context.Context) ([]entity.HookEvent, error) {
	return callNoInput[[]entity.HookEvent](p, "ListHookEvents")
}

// callNoInput вызывает экспорт DLL без аргументов и декодирует стандартный JSON-ответ.
func callNoInput[T any](p *Provider, name string) (T, error) {
	var zero T
	proc := p.dll.NewProc(name)
	result, _, err := proc.Call()
	if result == 0 {
		return zero, err
	}
	defer freeCString(p, result)
	return decodeResponse[T](result)
}

// callWithInput сериализует входные данные, передаёт их в DLL и возвращает typed-результат.
func callWithInput[T any](p *Provider, name string, input any) (T, error) {
	var zero T
	payload, err := json.Marshal(input)
	if err != nil {
		return zero, err
	}
	cInput, err := syscall.BytePtrFromString(string(payload))
	if err != nil {
		return zero, err
	}
	proc := p.dll.NewProc(name)
	result, _, callErr := proc.Call(uintptr(unsafe.Pointer(cInput)))
	if result == 0 {
		return zero, callErr
	}
	defer freeCString(p, result)
	return decodeResponse[T](result)
}

// decodeResponse разворачивает единый envelope {ok,data,error}, который возвращают все DLL-функции.
func decodeResponse[T any](ptr uintptr) (T, error) {
	var zero T
	raw := cStringToGoString(ptr)
	var envelope rawResponse
	if err := json.Unmarshal([]byte(raw), &envelope); err != nil {
		return zero, err
	}
	if !envelope.OK {
		if envelope.Error == "" {
			envelope.Error = "dll call failed"
		}
		return zero, errors.New(envelope.Error)
	}
	if len(envelope.Data) == 0 || string(envelope.Data) == "null" {
		return zero, nil
	}
	var data T
	if err := json.Unmarshal(envelope.Data, &data); err != nil {
		return zero, err
	}
	return data, nil
}

// freeCString освобождает строку, выделенную на стороне DLL через C.CString.
func freeCString(p *Provider, ptr uintptr) {
	p.dll.NewProc("FreeCString").Call(ptr)
}

// cStringToGoString читает null-terminated строку из памяти DLL без syscall.BytePtrToString.
func cStringToGoString(ptr uintptr) string {
	if ptr == 0 {
		return ""
	}
	bytes := make([]byte, 0, 256)
	for offset := uintptr(0); ; offset++ {
		value := *(*byte)(unsafe.Pointer(ptr + offset))
		if value == 0 {
			break
		}
		bytes = append(bytes, value)
	}
	return string(bytes)
}
