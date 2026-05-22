package service

import (
	"context"
	"errors"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"

	"golang.org/x/text/encoding/charmap"

	"windows-system-backend/internal/domain/entity"
)

type SystemProvider interface {
	ListFiles(ctx context.Context, path string) ([]entity.FileEntry, error)
	CreateDirectory(ctx context.Context, path string) error
	DeletePath(ctx context.Context, path string) error
	ReadFileContent(ctx context.Context, path string) (entity.FileContent, error)
	GetDisks(ctx context.Context) ([]entity.DiskInfo, error)
	ListProcesses(ctx context.Context) ([]entity.ProcessInfo, error)
	StartProcess(ctx context.Context, command string) (entity.ProcessInfo, error)
	KillProcess(ctx context.Context, pid uint32) error
	ListThreads(ctx context.Context, pid uint32) ([]entity.ThreadInfo, error)
	GetAppSettings(ctx context.Context) (entity.AppSettings, error)
	SaveAppSettings(ctx context.Context, settings entity.AppSettings) (entity.AppSettings, error)
	ListRegistryKey(ctx context.Context, root string, path string) (entity.RegistryKeyInfo, error)
	ListWindows(ctx context.Context) ([]entity.WindowInfo, error)
	ListLaunchableApps(ctx context.Context) ([]entity.LaunchableApp, error)
	ShowWindow(ctx context.Context, hwnd uintptr) error
	HideWindow(ctx context.Context, hwnd uintptr) error
	CloseWindow(ctx context.Context, hwnd uintptr) error
	ListNetworkAdapters(ctx context.Context) ([]entity.NetworkAdapterInfo, error)
	ShellExecute(ctx context.Context, target string) error
	StartKeyboardHook(ctx context.Context) error
	StopKeyboardHook(ctx context.Context) error
	ListHookEvents(ctx context.Context) ([]entity.HookEvent, error)
}

// SystemService валидирует входные данные и держит бизнес-правила поверх конкретного provider.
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
	if !isUserDeletablePath(path) {
		return errors.New("refusing to delete protected or system path")
	}
	return s.provider.DeletePath(ctx, path)
}

func (s *SystemService) ReadFileContent(ctx context.Context, path string) (entity.FileContent, error) {
	if strings.TrimSpace(path) == "" {
		return entity.FileContent{}, errors.New("path is required")
	}
	return s.provider.ReadFileContent(ctx, path)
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
	if pid < 1000 {
		return errors.New("refusing to terminate protected system process")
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

// SaveAppSettings проверяет настройки перед записью в реестр через provider.
func (s *SystemService) SaveAppSettings(ctx context.Context, settings entity.AppSettings) (entity.AppSettings, error) {
	if settings.Theme != "light" && settings.Theme != "dark" && settings.Theme != "system" {
		return entity.AppSettings{}, errors.New("theme must be light, dark, or system")
	}
	if settings.Language != "ru" && settings.Language != "en" {
		return entity.AppSettings{}, errors.New("language must be ru or en")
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

func (s *SystemService) ListLaunchableApps(ctx context.Context) ([]entity.LaunchableApp, error) {
	return s.provider.ListLaunchableApps(ctx)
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

func (s *SystemService) CloseWindow(ctx context.Context, hwnd uintptr) error {
	if hwnd == 0 {
		return errors.New("hwnd is required")
	}
	return s.provider.CloseWindow(ctx, hwnd)
}

func (s *SystemService) ListNetworkAdapters(ctx context.Context) ([]entity.NetworkAdapterInfo, error) {
	return s.provider.ListNetworkAdapters(ctx)
}

// PingHost запускает системный ping и возвращает сырой вывод как диагностический результат.
func (s *SystemService) PingHost(ctx context.Context, host string) (entity.PingResult, error) {
	host = strings.TrimSpace(host)
	if host == "" {
		return entity.PingResult{}, errors.New("host is required")
	}

	args := []string{"-c", "4", host}
	if runtime.GOOS == "windows" {
		args = []string{"-n", "4", host}
	}

	started := time.Now()
	command := exec.CommandContext(ctx, "ping", args...)
	output, err := command.CombinedOutput()
	return entity.PingResult{
		Host:     host,
		Success:  err == nil,
		Output:   decodeCommandOutput(output),
		Duration: time.Since(started).Round(time.Millisecond).String(),
	}, nil
}

// LookupDNS выполняет DNS lookup штатным resolver Go.
func (s *SystemService) LookupDNS(ctx context.Context, host string) (entity.DNSLookupResult, error) {
	host = strings.TrimSpace(host)
	if host == "" {
		return entity.DNSLookupResult{}, errors.New("host is required")
	}
	addresses, err := net.DefaultResolver.LookupHost(ctx, host)
	if err != nil {
		return entity.DNSLookupResult{}, err
	}
	return entity.DNSLookupResult{Host: host, Addresses: addresses}, nil
}

// CheckTCP проверяет доступность TCP-порта без отправки прикладных данных.
func (s *SystemService) CheckTCP(ctx context.Context, host string, port uint16) (entity.TCPCheckResult, error) {
	host = strings.TrimSpace(host)
	if host == "" {
		return entity.TCPCheckResult{}, errors.New("host is required")
	}
	if port == 0 {
		return entity.TCPCheckResult{}, errors.New("port is required")
	}

	started := time.Now()
	dialer := net.Dialer{Timeout: 3 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", net.JoinHostPort(host, strconv.Itoa(int(port))))
	result := entity.TCPCheckResult{
		Host:     host,
		Port:     port,
		Open:     err == nil,
		Duration: time.Since(started).Round(time.Millisecond).String(),
	}
	if err != nil {
		result.Error = err.Error()
		return result, nil
	}
	_ = conn.Close()
	return result, nil
}

// decodeCommandOutput исправляет кодировку консольных утилит Windows перед отправкой в браузер.
func decodeCommandOutput(output []byte) string {
	if runtime.GOOS != "windows" {
		return string(output)
	}
	decoded, err := charmap.CodePage866.NewDecoder().String(string(output))
	if err != nil {
		return string(output)
	}
	return decoded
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

// isUserDeletablePath разрешает удаление только пользовательских путей и защищает системные каталоги.
func isUserDeletablePath(path string) bool {
	cleaned := strings.ToLower(filepath.Clean(path))
	if cleaned == "." || cleaned == string(filepath.Separator) || strings.HasSuffix(cleaned, `:\`) {
		return false
	}

	protectedParts := []string{
		`:\$recycle.bin`,
		`:\$winreagent`,
		`:\boot`,
		`:\documents and settings`,
		`:\program files`,
		`:\program files (x86)`,
		`:\programdata`,
		`:\recovery`,
		`:\system volume information`,
		`:\windows`,
	}
	for _, part := range protectedParts {
		if strings.Contains(cleaned, part) {
			return false
		}
	}

	userProfile := strings.ToLower(os.Getenv("USERPROFILE"))
	if userProfile != "" && strings.HasPrefix(cleaned, strings.ToLower(filepath.Clean(userProfile))+string(filepath.Separator)) {
		return true
	}

	userDirs := []string{`\desktop\`, `\downloads\`, `\documents\`, `\pictures\`, `\videos\`, `\music\`}
	for _, dir := range userDirs {
		if strings.Contains(cleaned, dir) {
			return true
		}
	}
	return false
}
