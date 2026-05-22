import type { AppSettings } from '../../entities/settings/model';
import type { DiskInfo } from '../../entities/disk/model';
import type { FileContent, FileEntry } from '../../entities/file/model';
import type { HookEvent } from '../../entities/hook/model';
import type { DNSLookupResult, NetworkAdapterInfo, PingResult, TCPCheckResult } from '../../entities/network/model';
import type { ProcessInfo, ThreadInfo } from '../../entities/process/model';
import type { RegistryKeyInfo } from '../../entities/registry/model';
import type { LaunchableApp, NativeWindow } from '../../entities/window/model';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
const API_KEY = import.meta.env.VITE_API_KEY ?? 'dev-api-key';

// request добавляет API-key ко всем JSON-запросам и приводит ошибки backend к Error.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error ?? response.statusText);
  }

  return response.json() as Promise<T>;
}

// requestBlob нужен для предпросмотра файлов, которые браузер умеет открыть сам.
async function requestBlob(path: string): Promise<Blob> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      'X-API-Key': API_KEY
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error ?? response.statusText);
  }

  return response.blob();
}

export const api = {
  getFiles: (path: string) => request<FileEntry[]>(`/api/files?path=${encodeURIComponent(path)}`),
  getFileContent: (path: string) => request<FileContent>(`/api/files/content?path=${encodeURIComponent(path)}`),
  getRawFile: (path: string) => requestBlob(`/api/files/raw?path=${encodeURIComponent(path)}`),
  createDirectory: (path: string) =>
    request('/api/files/directories', {
      method: 'POST',
      body: JSON.stringify({ path })
    }),
  deletePath: (path: string) =>
    request('/api/files', {
      method: 'DELETE',
      body: JSON.stringify({ path })
    }),
  getDisks: () => request<DiskInfo[]>('/api/disks'),
  getProcesses: () => request<ProcessInfo[]>('/api/processes'),
  startProcess: (command: string) =>
    request<ProcessInfo>('/api/processes', {
      method: 'POST',
      body: JSON.stringify({ command })
    }),
  killProcess: (pid: number) => request(`/api/processes/${pid}`, { method: 'DELETE' }),
  getThreads: (pid: number) => request<ThreadInfo[]>(`/api/processes/${pid}/threads`),
  getSettings: () => request<AppSettings>('/api/settings'),
  saveSettings: (settings: AppSettings) =>
    request<AppSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    }),
  getRegistryKey: (root: string, path: string) =>
    request<RegistryKeyInfo>(`/api/registry?root=${encodeURIComponent(root)}&path=${encodeURIComponent(path)}`),
  getWindows: () => request<NativeWindow[]>('/api/windows'),
  getLaunchableApps: () => request<LaunchableApp[]>('/api/apps/launchable'),
  showWindow: (hwnd: number) => request(`/api/windows/${hwnd}/show`, { method: 'POST' }),
  hideWindow: (hwnd: number) => request(`/api/windows/${hwnd}/hide`, { method: 'POST' }),
  closeWindow: (hwnd: number) => request(`/api/windows/${hwnd}/close`, { method: 'POST' }),
  getNetworkAdapters: () => request<NetworkAdapterInfo[]>('/api/network/adapters'),
  pingHost: (host: string) =>
    request<PingResult>('/api/network/ping', {
      method: 'POST',
      body: JSON.stringify({ host })
    }),
  lookupDNS: (host: string) =>
    request<DNSLookupResult>('/api/network/dns', {
      method: 'POST',
      body: JSON.stringify({ host })
    }),
  checkTCP: (host: string, port: number) =>
    request<TCPCheckResult>('/api/network/tcp', {
      method: 'POST',
      body: JSON.stringify({ host, port })
    }),
  shellExecute: (target: string) =>
    request('/api/shell/execute', {
      method: 'POST',
      body: JSON.stringify({ target })
    }),
  startKeyboardHook: () => request('/api/hooks/keyboard/start', { method: 'POST' }),
  stopKeyboardHook: () => request('/api/hooks/keyboard/stop', { method: 'POST' }),
  getHookEvents: () => request<HookEvent[]>('/api/hooks/events')
};
