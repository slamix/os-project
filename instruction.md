# Windows Remote System Explorer

## Описание проекта

`Windows Remote System Explorer` — это веб-сервис для удалённого взаимодействия с операционной системой Windows через браузер.

Проект позволяет:

- просматривать файловую систему Windows
- получать информацию о дисках
- работать с реестром Windows
- управлять процессами и потоками
- получать список окон
- использовать WinAPI hooks
- запускать приложения через ShellExecute
- получать сетевую информацию

---

# Архитектура проекта

## Общая схема

```text
MacOS Browser
        │
        │ HTTP / HTTPS
        ▼
React Frontend
        │
        ▼
Go Backend (Gin)
        │
        ▼
Go DLL
        │
        ▼
Windows API
        │
        ▼
Windows OS
```

---

# Структура репозиториев

## Вариант 1 (Рекомендуемый)

### Репозиторий 1 — DLL

```text
windows-system-dll/
```

Содержит:

- Go DLL
- WinAPI integration
- hooks
- системные функции
- exported functions

---

### Репозиторий 2 — Web Application

```text
windows-system-web/
```

Содержит:

- backend
- frontend
- deployment
- configs
- scripts

---

# Технологический стек

# Backend

## Go (Golang)

Используется как основной backend язык.

Преимущества:

- высокая производительность
- удобная работа с networking
- поддержка WinAPI
- поддержка DLL
- простая многопоточность

---

## Gin

HTTP framework для Go.

Используется для:

- REST API
- middleware
- routing
- JSON responses
- CORS

---

## syscall / x/sys/windows

Используется для:

- WinAPI вызовов
- DLL loading
- системных вызовов Windows

---

# Frontend

## React

Используется для:

- пользовательского интерфейса
- rendering
- state management

---

## TypeScript

Используется для:

- типизации
- API contracts
- безопасной разработки

---

## Vite

Используется как:

- frontend bundler
- dev server

---

## Tailwind CSS

Используется для:

- UI
- layout
- responsive design

---

## TanStack Query

Используется для:

- API requests
- caching
- loading states
- error handling

---

# DLL Архитектура

## Сборка DLL

DLL собирается через:

```bash
go build -buildmode=c-shared -o system.dll
```

---

## Назначение DLL

DLL является abstraction layer над Windows API.

Backend не работает напрямую с WinAPI.

Backend вызывает экспортируемые функции DLL.

---

# Backend ↔ DLL взаимодействие

```text
Go Backend
      │
      ▼
DLL Wrapper
      │
      ▼
Exported Functions
      │
      ▼
Windows API
```

---

# Формат взаимодействия

## DLL Input

```json
{
  "path": "C:\\"
}
```

---

## DLL Output

```json
[
  {
    "name": "Windows",
    "type": "directory"
  }
]
```

---

# Структура DLL проекта

```text
windows-system-dll/
│
├── files.go
├── disks.go
├── registry.go
├── windows.go
├── processes.go
├── threads.go
├── network.go
├── shell.go
├── hooks.go
├── memory.go
├── models.go
└── main.go
```

---

# Интерфейс

## Используемые технологии

- React
- TypeScript
- Tailwind CSS
- React Router
- TanStack Query

---

## Основные страницы

### Files Page

Функции:

- tree view
- file explorer
- delete/create

---

### Disks Page

Функции:

- disks overview
- free space
- drive type

---

### Processes Page

Функции:

- process table
- kill process
- start process

---

### Registry Page

Функции:

- registry tree
- registry values

---

### Windows Page

Функции:

- windows list
- hide/show window

---

### Network Page

Функции:

- adapters
- IP/MAC/DNS

---

### Hooks Page

Функции:

- keyboard event monitor

---

# Работа с файлами

## Основные функции

- просмотр файлов
- просмотр директорий
- создание папок
- удаление файлов
- получение информации о файлах

---

## Используемые функции

### Go standard library

```text
os.ReadDir
os.Stat
os.Remove
os.Mkdir
```

---

# Работа с дисками

## Основные функции

- список дисков
- размер диска
- свободное место
- тип диска

---

## Используемые WinAPI функции

```text
GetLogicalDriveStringsW
GetDiskFreeSpaceExW
GetDriveTypeW
```

---

# Работа с реестром Windows

## Основные функции

- чтение registry keys
- получение registry values
- перечисление подключей

---

## Используемые WinAPI функции

```text
RegOpenKeyExW
RegEnumKeyExW
RegEnumValueW
RegQueryValueExW
```

---

# Работа с окнами

## Основные функции

- список окон
- заголовки окон
- hide/show window
- PID окна

---

## Используемые WinAPI функции

```text
EnumWindows
GetWindowTextW
ShowWindow
IsWindowVisible
GetWindowThreadProcessId
```

---

# Работа с потоками и процессами

## Основные функции

- список процессов
- список потоков
- запуск процесса
- завершение процесса

---

## Используемые WinAPI функции

```text
CreateToolhelp32Snapshot
Process32FirstW
Process32NextW
Thread32First
Thread32Next
OpenProcess
TerminateProcess
CreateProcessW
```

---

# Создание и подключение DLL

## Создание DLL

DLL создаётся через:

```bash
go build -buildmode=c-shared
```

---

## Подключение DLL

Backend загружает DLL через:

```go
syscall.NewLazyDLL()
```

---

## Экспортируемые функции

```go
//export ListFiles
//export GetDisks
//export ListProcesses
```

---

# Работа с хуками

## Назначение hooks

Hooks позволяют:

- перехватывать keyboard events
- monitor input
- получать события Windows

---

## Основные функции

- start hook
- stop hook
- event logging

---

## Используемые WinAPI функции

```text
SetWindowsHookExW
CallNextHookEx
UnhookWindowsHookEx
```

---

# Работа с сетью

## Основные функции

- список адаптеров
- IP адреса
- MAC адреса
- DNS
- gateway

---

## Используемые WinAPI функции

```text
GetAdaptersAddresses
```

---

# ShellExecute

## Основные функции

- запуск приложений
- открытие файлов
- открытие URL
- открытие директорий

---

## Используемые WinAPI функции

```text
ShellExecuteW
```

---

# Backend Architecture

## Структура backend

```text
backend/
│
├── cmd/server/
│
├── internal/
│   ├── api/
│   ├── dll/
│   ├── services/
│   ├── models/
│   └── config/
│
└── main.go
```

---

# Frontend Architecture

## Структура frontend

```text
frontend/
│
├── src/
│   ├── app/
│   ├── pages/
│   ├── widgets/
│   ├── features/
│   ├── shared/
│   └── api/
│
└── package.json
```

---

# Networking

## Доступ к backend

Frontend подключается к backend через:

- ngrok
- Cloudflare Tunnel
- public IP

---

## Пример запуска tunnel

```bash
cloudflared tunnel --url http://localhost:8080
```

---

# Порядок разработки проекта

## Этап 1

- repositories
- architecture
- backend skeleton
- frontend skeleton
- DLL skeleton

---

## Этап 2

- files module
- disks module
- processes module

---

## Этап 3

- registry module
- windows module
- network module

---

## Этап 4

- shell execute
- hooks
- polishing

---

# Безопасность

## Минимальная безопасность

### API Key

```text
X-API-Key
```

---

### CORS

Ограничение frontend origin.

---

### Validation

Проверка:

- path
- commands
- registry keys

---

# MVP проекта

Минимально рабочая версия:

- files
- disks
- processes
- registry
- shell execute
- react frontend
- dll integration

---

# Финальная цель проекта

Получить:

- полноценный Windows system web explorer
- DLL integration
- WinAPI integration
- удалённое управление Windows через browser
- демонстрацию работы ОС через web technologies