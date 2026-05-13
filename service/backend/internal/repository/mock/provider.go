package mock

import (
	"context"
	"time"

	"windows-system-backend/internal/domain/entity"
)

type Provider struct {
	settings entity.AppSettings
}

func NewProvider() *Provider {
	return &Provider{settings: entity.AppSettings{
		Theme:                   "system",
		Language:                "ru",
		DefaultFilePath:         `C:\`,
		RefreshIntervalSeconds:  5,
		LastOpenedPage:          "/files",
		AllowShellConfirmations: true,
	}}
}

func (p *Provider) ListFiles(_ context.Context, path string) ([]entity.FileEntry, error) {
	return []entity.FileEntry{
		{Name: "Windows", Path: path + `\Windows`, Type: "directory", Modified: "2026-05-01 12:00:00"},
		{Name: "readme.txt", Path: path + `\readme.txt`, Type: "file", Size: 2048, Modified: "2026-05-01 12:10:00", Extension: ".txt"},
	}, nil
}

func (p *Provider) CreateDirectory(context.Context, string) error {
	return nil
}

func (p *Provider) DeletePath(context.Context, string) error {
	return nil
}

func (p *Provider) ReadFileContent(_ context.Context, path string) (entity.FileContent, error) {
	return entity.FileContent{
		Path:    path,
		Content: "Mock file preview\nThis content is returned by the mock provider.",
		Size:    61,
	}, nil
}

func (p *Provider) GetDisks(context.Context) ([]entity.DiskInfo, error) {
	return []entity.DiskInfo{
		{Name: `C:\`, Type: "fixed", TotalBytes: 512 * 1024 * 1024 * 1024, FreeBytes: 180 * 1024 * 1024 * 1024, UsedBytes: 332 * 1024 * 1024 * 1024},
	}, nil
}

func (p *Provider) ListProcesses(context.Context) ([]entity.ProcessInfo, error) {
	return []entity.ProcessInfo{
		{PID: 4242, ParentPID: 1, Name: "mock-browser.exe", Threads: 8},
		{PID: 4243, ParentPID: 1, Name: "mock-editor.exe", Threads: 12},
	}, nil
}

func (p *Provider) StartProcess(_ context.Context, command string) (entity.ProcessInfo, error) {
	return entity.ProcessInfo{PID: 5000, Name: command, Threads: 1}, nil
}

func (p *Provider) KillProcess(context.Context, uint32) error {
	return nil
}

func (p *Provider) ListThreads(_ context.Context, pid uint32) ([]entity.ThreadInfo, error) {
	return []entity.ThreadInfo{
		{ThreadID: 1, OwnerProcessID: pid},
		{ThreadID: 2, OwnerProcessID: pid},
	}, nil
}

func (p *Provider) GetAppSettings(context.Context) (entity.AppSettings, error) {
	return p.settings, nil
}

func (p *Provider) SaveAppSettings(_ context.Context, settings entity.AppSettings) (entity.AppSettings, error) {
	p.settings = settings
	return p.settings, nil
}

func (p *Provider) ListRegistryKey(_ context.Context, root string, path string) (entity.RegistryKeyInfo, error) {
	return entity.RegistryKeyInfo{
		Root: root,
		Path: path,
		SubKeys: []string{
			"Software",
			"Environment",
			"Console",
		},
		Values: []entity.RegistryValue{
			{Name: "MockMode", Type: "REG_SZ", Data: "backend mock provider"},
			{Name: "AppSettings", Type: "REG_SZ", Data: `HKCU\Software\WindowsRemoteSystemExplorer`},
		},
	}, nil
}

func (p *Provider) ListWindows(context.Context) ([]entity.WindowInfo, error) {
	return []entity.WindowInfo{
		{HWND: 1001, Title: "Mock Browser Window", PID: 4242, Visible: true, Minimized: false},
		{HWND: 1002, Title: "Mock Editor Window", PID: 4243, Visible: true, Minimized: false},
	}, nil
}

func (p *Provider) ListLaunchableApps(context.Context) ([]entity.LaunchableApp, error) {
	return []entity.LaunchableApp{
		{ID: "notepad", Name: "Notepad", Command: "notepad.exe", MatchNames: []string{"notepad"}},
		{ID: "calculator", Name: "Calculator", Command: "calc.exe", MatchNames: []string{"calculator"}},
	}, nil
}

func (p *Provider) ShowWindow(context.Context, uintptr) error {
	return nil
}

func (p *Provider) HideWindow(context.Context, uintptr) error {
	return nil
}

func (p *Provider) CloseWindow(context.Context, uintptr) error {
	return nil
}

func (p *Provider) ListNetworkAdapters(context.Context) ([]entity.NetworkAdapterInfo, error) {
	return []entity.NetworkAdapterInfo{
		{Name: "Ethernet", HardwareAddr: "00:11:22:33:44:55", Addresses: []string{"192.168.1.50/24"}, Flags: "up|broadcast|multicast"},
	}, nil
}

func (p *Provider) ShellExecute(context.Context, string) error {
	return nil
}

func (p *Provider) StartKeyboardHook(context.Context) error {
	return nil
}

func (p *Provider) StopKeyboardHook(context.Context) error {
	return nil
}

func (p *Provider) ListHookEvents(context.Context) ([]entity.HookEvent, error) {
	return []entity.HookEvent{
		{ID: 1, Type: "status", Key: "hook-idle", Timestamp: time.Now().Format(time.RFC3339)},
	}, nil
}
