package main

/*
#include <stdlib.h>
*/
import "C"

//export ListFiles
func ListFiles(input *C.char) *C.char {
	return cString(listFilesJSON(C.GoString(input)))
}

//export CreateDirectory
func CreateDirectory(input *C.char) *C.char {
	return cString(createDirectoryJSON(C.GoString(input)))
}

//export DeletePath
func DeletePath(input *C.char) *C.char {
	return cString(deletePathJSON(C.GoString(input)))
}

//export ReadFileContent
func ReadFileContent(input *C.char) *C.char {
	return cString(readFileContentJSON(C.GoString(input)))
}

//export GetDisks
func GetDisks() *C.char {
	return cString(getDisksJSON())
}

//export ListProcesses
func ListProcesses() *C.char {
	return cString(listProcessesJSON())
}

//export StartProcess
func StartProcess(input *C.char) *C.char {
	return cString(startProcessJSON(C.GoString(input)))
}

//export KillProcess
func KillProcess(input *C.char) *C.char {
	return cString(killProcessJSON(C.GoString(input)))
}

//export ListThreads
func ListThreads(input *C.char) *C.char {
	return cString(listThreadsJSON(C.GoString(input)))
}

//export GetAppSettings
func GetAppSettings() *C.char {
	return cString(getAppSettingsJSON())
}

//export SaveAppSettings
func SaveAppSettings(input *C.char) *C.char {
	return cString(saveAppSettingsJSON(C.GoString(input)))
}

//export ListRegistryKey
func ListRegistryKey(input *C.char) *C.char {
	return cString(listRegistryKeyJSON(C.GoString(input)))
}

//export ListWindows
func ListWindows() *C.char {
	return cString(listWindowsJSON())
}

//export ListLaunchableApps
func ListLaunchableApps() *C.char {
	return cString(listLaunchableAppsJSON())
}

//export ShowNativeWindow
func ShowNativeWindow(input *C.char) *C.char {
	return cString(showNativeWindowJSON(C.GoString(input)))
}

//export HideNativeWindow
func HideNativeWindow(input *C.char) *C.char {
	return cString(hideNativeWindowJSON(C.GoString(input)))
}

//export CloseNativeWindow
func CloseNativeWindow(input *C.char) *C.char {
	return cString(closeNativeWindowJSON(C.GoString(input)))
}

//export ListNetworkAdapters
func ListNetworkAdapters() *C.char {
	return cString(listNetworkAdaptersJSON())
}

//export ShellExecute
func ShellExecute(input *C.char) *C.char {
	return cString(shellExecuteJSON(C.GoString(input)))
}

//export StartKeyboardHook
func StartKeyboardHook() *C.char {
	return cString(startKeyboardHookJSON())
}

//export StopKeyboardHook
func StopKeyboardHook() *C.char {
	return cString(stopKeyboardHookJSON())
}

//export ListHookEvents
func ListHookEvents() *C.char {
	return cString(listHookEventsJSON())
}

func main() {}
