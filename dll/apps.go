package main

func listLaunchableAppsJSON() string {
	return encodeOK([]LaunchableApp{
		{ID: "notepad", Name: "Notepad", Command: "notepad.exe", MatchNames: []string{"notepad", "блокнот"}},
		{ID: "calculator", Name: "Calculator", Command: "calc.exe", MatchNames: []string{"calculator", "калькулятор"}},
		{ID: "paint", Name: "Paint", Command: "mspaint.exe", MatchNames: []string{"paint", "mspaint"}},
		{ID: "explorer", Name: "File Explorer", Command: "explorer.exe", MatchNames: []string{"explorer", "проводник"}},
		{ID: "cmd", Name: "Command Prompt", Command: "cmd.exe", MatchNames: []string{"command prompt", "cmd.exe"}},
		{ID: "powershell", Name: "PowerShell", Command: "powershell.exe", MatchNames: []string{"powershell"}},
		{ID: "task-manager", Name: "Task Manager", Command: "taskmgr.exe", MatchNames: []string{"task manager", "диспетчер задач"}},
	})
}
