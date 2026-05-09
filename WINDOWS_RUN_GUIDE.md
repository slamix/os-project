# Windows Run Guide

This guide explains how to run the real Windows mode: Go backend + Go DLL + WinAPI.

In this mode the backend must run on Windows, because the DLL calls Windows API.
The frontend may run on macOS if it can reach the Windows backend by IP address or tunnel URL.

## 1. Install Go On Windows

Download and install Go for Windows:

```text
https://go.dev/dl/
```

After installation, open PowerShell and check:

```powershell
go version
```

Expected result:

```text
go version go1.26.2 windows/amd64
```

Another Go 1.22+ version is also fine.

## 2. Move Project To Windows

Copy the whole project folder to Windows, for example:

```text
C:\projects\windows-remote-system-explorer
```

Open PowerShell in the project root:

```powershell
cd C:\projects\windows-remote-system-explorer
```

## 3. Build The DLL

Run:

```powershell
cd dll
go mod tidy
go build -buildmode=c-shared -o system.dll
```

After this, the `dll` folder should contain:

```text
system.dll
system.h
```

## 4. Run Backend Without Mock Data

Go back to the backend folder:

```powershell
cd ..\service\backend
go mod tidy
```

Set environment variables:

```powershell
$env:USE_MOCK_PROVIDER="false"
$env:DLL_PATH="..\..\dll\system.dll"
$env:API_KEY="dev-api-key"
$env:CORS_ORIGIN="http://localhost:5173"
$env:BACKEND_PORT="8080"
```

Run backend:

```powershell
go run .\cmd\app
```

Expected output:

```text
backend listening on :8080
```

Keep this PowerShell window open.

## 5. Check Backend On Windows

Open another PowerShell window and run:

```powershell
curl.exe -H "X-API-Key: dev-api-key" http://localhost:8080/api/health
```

Check registry/settings:

```powershell
curl.exe -H "X-API-Key: dev-api-key" http://localhost:8080/api/settings
```

Check native windows:

```powershell
curl.exe -H "X-API-Key: dev-api-key" http://localhost:8080/api/windows
```

Check registry browser:

```powershell
curl.exe -H "X-API-Key: dev-api-key" "http://localhost:8080/api/registry?root=HKCU&path=Software"
```

## 6. Run Frontend From macOS

If macOS and Windows are in the same local network, find the Windows IP address:

```powershell
ipconfig
```

Look for `IPv4 Address`, for example:

```text
192.168.1.50
```

On macOS, run frontend with this backend URL:

```bash
cd service/frontend
VITE_API_URL=http://192.168.1.50:8080 VITE_API_KEY=dev-api-key npm run dev
```

Open:

```text
http://localhost:5173
```

## 7. If macOS Cannot Reach Windows Directly

Use ngrok on Windows:

```powershell
ngrok http 8080
```

ngrok will print a public HTTPS URL, for example:

```text
https://abc123.ngrok-free.app
```

On macOS, run frontend with that URL:

```bash
cd service/frontend
VITE_API_URL=https://abc123.ngrok-free.app VITE_API_KEY=dev-api-key npm run dev
```

## 8. Windows Firewall Note

If local network access does not work, Windows Firewall may block port `8080`.
Allow inbound access for Go/backend or use ngrok.

## 9. What Should Work In Real Mode

When `USE_MOCK_PROVIDER=false`, these features use real Windows APIs:

- Registry reading.
- App settings stored in:

```text
HKEY_CURRENT_USER\Software\WindowsRemoteSystemExplorer
```

- Native window enumeration.
- Native window show/hide.

## 10. Quick Troubleshooting

If backend says DLL provider is only available on Windows:

```text
USE_MOCK_PROVIDER=false
```

was probably used on macOS. Real DLL mode must run on Windows.

If backend cannot find DLL:

```powershell
$env:DLL_PATH="..\..\dll\system.dll"
```

Check that the file exists:

```powershell
dir ..\..\dll\system.dll
```

If frontend shows API errors:

- check backend is running;
- check `VITE_API_URL`;
- check `X-API-Key`;
- check Windows Firewall or ngrok.
