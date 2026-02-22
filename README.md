# Windows Remote System Explorer

Web service for exploring Windows system resources through a browser.

## Structure

- `dll/` - Go DLL layer over Windows API.
- `service/backend/` - Go backend with Clean Architecture.
- `service/frontend/` - React + TypeScript frontend using FSD.

## Local Development

On macOS, DLL Windows API functions use non-Windows stubs so contracts can be tested.
Real DLL integration is tested on Windows.

```bash
cd dll
go test ./...
```

```bash
cd service/backend
go test ./...
```

```bash
cd service/frontend
npm run build
```
