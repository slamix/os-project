//go:build windows

package main

import (
	"encoding/json"
	"errors"
	"fmt"

	"golang.org/x/sys/windows/registry"
)

const appSettingsPath = `Software\WindowsRemoteSystemExplorer`

// getAppSettingsJSON читает настройки приложения из HKCU и подставляет значения по умолчанию.
func getAppSettingsJSON() string {
	settings := defaultSettings()
	key, err := registry.OpenKey(registry.CURRENT_USER, appSettingsPath, registry.QUERY_VALUE)
	if err != nil {
		return encodeOK(settings)
	}
	defer key.Close()

	if value, _, err := key.GetStringValue("Theme"); err == nil {
		settings.Theme = value
	}
	if value, _, err := key.GetStringValue("Language"); err == nil {
		settings.Language = value
	}
	if value, _, err := key.GetStringValue("DefaultFilePath"); err == nil {
		settings.DefaultFilePath = value
	}
	if value, _, err := key.GetIntegerValue("RefreshIntervalSeconds"); err == nil {
		settings.RefreshIntervalSeconds = int(value)
	}
	if value, _, err := key.GetStringValue("LastOpenedPage"); err == nil {
		settings.LastOpenedPage = value
	}
	if value, _, err := key.GetIntegerValue("AllowShellConfirmations"); err == nil {
		settings.AllowShellConfirmations = value != 0
	}
	return encodeOK(settings)
}

// saveAppSettingsJSON сохраняет пользовательские настройки приложения в реестр Windows.
func saveAppSettingsJSON(input string) string {
	var settings AppSettings
	if err := json.Unmarshal([]byte(input), &settings); err != nil {
		return encodeError(err)
	}

	key, _, err := registry.CreateKey(registry.CURRENT_USER, appSettingsPath, registry.SET_VALUE)
	if err != nil {
		return encodeError(err)
	}
	defer key.Close()

	if err := key.SetStringValue("Theme", settings.Theme); err != nil {
		return encodeError(err)
	}
	if err := key.SetStringValue("Language", settings.Language); err != nil {
		return encodeError(err)
	}
	if err := key.SetStringValue("DefaultFilePath", settings.DefaultFilePath); err != nil {
		return encodeError(err)
	}
	if err := key.SetDWordValue("RefreshIntervalSeconds", uint32(settings.RefreshIntervalSeconds)); err != nil {
		return encodeError(err)
	}
	if err := key.SetStringValue("LastOpenedPage", settings.LastOpenedPage); err != nil {
		return encodeError(err)
	}
	var confirmations uint32
	if settings.AllowShellConfirmations {
		confirmations = 1
	}
	if err := key.SetDWordValue("AllowShellConfirmations", confirmations); err != nil {
		return encodeError(err)
	}
	return encodeOK(settings)
}

// listRegistryKeyJSON возвращает подключи и значения выбранного ключа реестра.
func listRegistryKeyJSON(input string) string {
	var req RegistryListRequest
	if err := json.Unmarshal([]byte(input), &req); err != nil {
		return encodeError(err)
	}
	root, err := registryRoot(req.Root)
	if err != nil {
		return encodeError(err)
	}

	key, err := registry.OpenKey(root, req.Path, registry.ENUMERATE_SUB_KEYS|registry.QUERY_VALUE)
	if err != nil {
		return encodeError(err)
	}
	defer key.Close()

	subKeys, err := key.ReadSubKeyNames(-1)
	if err != nil {
		return encodeError(err)
	}

	valueNames, err := key.ReadValueNames(-1)
	if err != nil {
		return encodeError(err)
	}
	values := make([]RegistryValue, 0, len(valueNames))
	for _, name := range valueNames {
		value, valueType, err := readRegistryValue(key, name)
		if err != nil {
			value = err.Error()
		}
		values = append(values, RegistryValue{Name: name, Type: valueType, Data: value})
	}

	return encodeOK(RegistryKeyInfo{Root: req.Root, Path: req.Path, SubKeys: subKeys, Values: values})
}

// registryRoot переводит короткое имя ветки в WinAPI handle корня реестра.
func registryRoot(root string) (registry.Key, error) {
	switch root {
	case "HKCU", "HKEY_CURRENT_USER":
		return registry.CURRENT_USER, nil
	case "HKLM", "HKEY_LOCAL_MACHINE":
		return registry.LOCAL_MACHINE, nil
	case "HKCR", "HKEY_CLASSES_ROOT":
		return registry.CLASSES_ROOT, nil
	case "HKU", "HKEY_USERS":
		return registry.USERS, nil
	case "HKCC", "HKEY_CURRENT_CONFIG":
		return registry.CURRENT_CONFIG, nil
	default:
		return 0, errors.New("unsupported registry root")
	}
}

// readRegistryValue приводит поддерживаемые типы значений реестра к строке для UI.
func readRegistryValue(key registry.Key, name string) (string, string, error) {
	if value, _, err := key.GetStringValue(name); err == nil {
		return value, "REG_SZ", nil
	}
	if value, _, err := key.GetIntegerValue(name); err == nil {
		return fmt.Sprintf("%d", value), "REG_DWORD", nil
	}
	return "", "UNKNOWN", errors.New("unsupported registry value type")
}
