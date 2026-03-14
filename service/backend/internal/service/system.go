package service

import (
	"context"
	"errors"
	"strings"

	"windows-system-backend/internal/domain/entity"
)

type SystemProvider interface {
	ListFiles(ctx context.Context, path string) ([]entity.FileEntry, error)
	CreateDirectory(ctx context.Context, path string) error
	DeletePath(ctx context.Context, path string) error
	GetDisks(ctx context.Context) ([]entity.DiskInfo, error)
	ListProcesses(ctx context.Context) ([]entity.ProcessInfo, error)
	StartProcess(ctx context.Context, command string) (entity.ProcessInfo, error)
	KillProcess(ctx context.Context, pid uint32) error
	ListThreads(ctx context.Context, pid uint32) ([]entity.ThreadInfo, error)
	GetAppSettings(ctx context.Context) (entity.AppSettings, error)
	SaveAppSettings(ctx context.Context, settings entity.AppSettings) (entity.AppSettings, error)
	ListRegistryKey(ctx context.Context, root string, path string) (entity.RegistryKeyInfo, error)
	ListWindows(ctx context.Context) ([]entity.WindowInfo, error)
	ShowWindow(ctx context.Context, hwnd uintptr) error
	HideWindow(ctx context.Context, hwnd uintptr) error
	ListNetworkAdapters(ctx context.Context) ([]entity.NetworkAdapterInfo, error)
	ShellExecute(ctx context.Context, target string) error
	StartKeyboardHook(ctx context.Context) error
	StopKeyboardHook(ctx context.Context) error
	ListHookEvents(ctx context.Context) ([]entity.HookEvent, error)
}

type SystemService struct {
	provider SystemProvider
}

func NewSystemService(provider SystemProvider) *SystemService {
	return &SystemService{provider: provider}
}

func (s *SystemService) ListFiles(ctx context.Context, path string) ([]entity.FileEntry, error) {
	if strings.TrimSpace(path) == "" {
		return nil, errors.New("path is required")
	}
	return s.provider.ListFiles(ctx, path)
}

func (s *SystemService) CreateDirectory(ctx context.Context, path string) error {
	if strings.TrimSpace(path) == "" {
		return errors.New("path is required")
	}
	return s.provider.CreateDirectory(ctx, path)
}

func (s *SystemService) DeletePath(ctx context.Context, path string) error {
	if strings.TrimSpace(path) == "" {
		return errors.New("path is required")
	}
	return s.provider.DeletePath(ctx, path)
}

func (s *SystemService) GetDisks(ctx context.Context) ([]entity.DiskInfo, error) {
	return s.provider.GetDisks(ctx)
}

func (s *SystemService) ListProcesses(ctx context.Context) ([]entity.ProcessInfo, error) {
	return s.provider.ListProcesses(ctx)
}

func (s *SystemService) StartProcess(ctx context.Context, command string) (entity.ProcessInfo, error) {
	if strings.TrimSpace(command) == "" {
		return entity.ProcessInfo{}, errors.New("command is required")
	}
	return s.provider.StartProcess(ctx, command)
}

func (s *SystemService) KillProcess(ctx context.Context, pid uint32) error {
	if pid == 0 {
		return errors.New("pid is required")
	}
	return s.provider.KillProcess(ctx, pid)
}

func (s *SystemService) ListThreads(ctx context.Context, pid uint32) ([]entity.ThreadInfo, error) {
	if pid == 0 {
		return nil, errors.New("pid is required")
	}
	return s.provider.ListThreads(ctx, pid)
}

func (s *SystemService) GetAppSettings(ctx context.Context) (entity.AppSettings, error) {
	return s.provider.GetAppSettings(ctx)
}

func (s *SystemService) SaveAppSettings(ctx context.Context, settings entity.AppSettings) (entity.AppSettings, error) {
	if settings.Theme != "light" && settings.Theme != "dark" && settings.Theme != "system" {
		return entity.AppSettings{}, errors.New("theme must be light, dark, or system")
	}
	if strings.TrimSpace(settings.DefaultFilePath) == "" {
		return entity.AppSettings{}, errors.New("default file path is required")
	}
	if settings.RefreshIntervalSeconds < 1 || settings.RefreshIntervalSeconds > 3600 {
		return entity.AppSettings{}, errors.New("refresh interval must be between 1 and 3600 seconds")
	}
	if strings.TrimSpace(settings.LastOpenedPage) == "" {
		settings.LastOpenedPage = "/files"
	}
	return s.provider.SaveAppSettings(ctx, settings)
}

func (s *SystemService) ListRegistryKey(ctx context.Context, root string, path string) (entity.RegistryKeyInfo, error) {
	switch root {
	case "HKCU", "HKLM", "HKCR", "HKU", "HKCC", "HKEY_CURRENT_USER", "HKEY_LOCAL_MACHINE", "HKEY_CLASSES_ROOT", "HKEY_USERS", "HKEY_CURRENT_CONFIG":
		return s.provider.ListRegistryKey(ctx, root, path)
	default:
		return entity.RegistryKeyInfo{}, errors.New("unsupported registry root")
	}
}

func (s *SystemService) ListWindows(ctx context.Context) ([]entity.WindowInfo, error) {
	return s.provider.ListWindows(ctx)
}

func (s *SystemService) ShowWindow(ctx context.Context, hwnd uintptr) error {
	if hwnd == 0 {
		return errors.New("hwnd is required")
	}
	return s.provider.ShowWindow(ctx, hwnd)
}

func (s *SystemService) HideWindow(ctx context.Context, hwnd uintptr) error {
	if hwnd == 0 {
		return errors.New("hwnd is required")
	}
	return s.provider.HideWindow(ctx, hwnd)
}

func (s *SystemService) ListNetworkAdapters(ctx context.Context) ([]entity.NetworkAdapterInfo, error) {
	return s.provider.ListNetworkAdapters(ctx)
}

func (s *SystemService) ShellExecute(ctx context.Context, target string) error {
	if strings.TrimSpace(target) == "" {
		return errors.New("target is required")
	}
	return s.provider.ShellExecute(ctx, target)
}

func (s *SystemService) StartKeyboardHook(ctx context.Context) error {
	return s.provider.StartKeyboardHook(ctx)
}

func (s *SystemService) StopKeyboardHook(ctx context.Context) error {
	return s.provider.StopKeyboardHook(ctx)
}

func (s *SystemService) ListHookEvents(ctx context.Context) ([]entity.HookEvent, error) {
	return s.provider.ListHookEvents(ctx)
}
