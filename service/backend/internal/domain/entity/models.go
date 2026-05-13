package entity

type FileEntry struct {
	Name      string `json:"name"`
	Path      string `json:"path"`
	Type      string `json:"type"`
	Size      int64  `json:"size"`
	Modified  string `json:"modified"`
	Extension string `json:"extension"`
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

type ThreadInfo struct {
	ThreadID       uint32 `json:"threadId"`
	OwnerProcessID uint32 `json:"ownerProcessId"`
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

type PingResult struct {
	Host     string `json:"host"`
	Success  bool   `json:"success"`
	Output   string `json:"output"`
	Duration string `json:"duration"`
}

type DNSLookupResult struct {
	Host      string   `json:"host"`
	Addresses []string `json:"addresses"`
}

type TCPCheckResult struct {
	Host     string `json:"host"`
	Port     uint16 `json:"port"`
	Open     bool   `json:"open"`
	Duration string `json:"duration"`
	Error    string `json:"error,omitempty"`
}

type HookEvent struct {
	ID        int    `json:"id"`
	Type      string `json:"type"`
	Key       string `json:"key"`
	Timestamp string `json:"timestamp"`
}
