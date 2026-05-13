//go:build !windows

package dll

import (
	"context"
	"errors"

	"windows-system-backend/internal/domain/entity"
)

type Provider struct {
	path string
}

func NewProvider(path string) *Provider {
	return &Provider{path: path}
}

func (p *Provider) ListFiles(context.Context, string) ([]entity.FileEntry, error) {
	return nil, unavailable()
}

func (p *Provider) CreateDirectory(context.Context, string) error {
	return unavailable()
}

func (p *Provider) DeletePath(context.Context, string) error {
	return unavailable()
}

func (p *Provider) ReadFileContent(context.Context, string) (entity.FileContent, error) {
	return entity.FileContent{}, unavailable()
}

func (p *Provider) GetDisks(context.Context) ([]entity.DiskInfo, error) {
	return nil, unavailable()
}

func (p *Provider) ListProcesses(context.Context) ([]entity.ProcessInfo, error) {
	return nil, unavailable()
}

func (p *Provider) StartProcess(context.Context, string) (entity.ProcessInfo, error) {
	return entity.ProcessInfo{}, unavailable()
}

func (p *Provider) KillProcess(context.Context, uint32) error {
	return unavailable()
}

func (p *Provider) ListThreads(context.Context, uint32) ([]entity.ThreadInfo, error) {
	return nil, unavailable()
}

func (p *Provider) GetAppSettings(context.Context) (entity.AppSettings, error) {
	return entity.AppSettings{}, unavailable()
}

func (p *Provider) SaveAppSettings(context.Context, entity.AppSettings) (entity.AppSettings, error) {
	return entity.AppSettings{}, unavailable()
}

func (p *Provider) ListRegistryKey(context.Context, string, string) (entity.RegistryKeyInfo, error) {
	return entity.RegistryKeyInfo{}, unavailable()
}

func (p *Provider) ListWindows(context.Context) ([]entity.WindowInfo, error) {
	return nil, unavailable()
}

func (p *Provider) ListLaunchableApps(context.Context) ([]entity.LaunchableApp, error) {
	return nil, unavailable()
}

func (p *Provider) ShowWindow(context.Context, uintptr) error {
	return unavailable()
}

func (p *Provider) HideWindow(context.Context, uintptr) error {
	return unavailable()
}

func (p *Provider) CloseWindow(context.Context, uintptr) error {
	return unavailable()
}

func (p *Provider) ListNetworkAdapters(context.Context) ([]entity.NetworkAdapterInfo, error) {
	return nil, unavailable()
}

func (p *Provider) ShellExecute(context.Context, string) error {
	return unavailable()
}

func (p *Provider) StartKeyboardHook(context.Context) error {
	return unavailable()
}

func (p *Provider) StopKeyboardHook(context.Context) error {
	return unavailable()
}

func (p *Provider) ListHookEvents(context.Context) ([]entity.HookEvent, error) {
	return nil, unavailable()
}

func unavailable() error {
	return errors.New("dll provider is only available on Windows; enable USE_MOCK_PROVIDER=true")
}
