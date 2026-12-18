' Hidden launcher for the scheduled task «alsuhaiby-audit-daily»: starts the PC's daily work (scripts/pc-daily.js: write what the cloud handed off, then audit as the safety net, then the heartbeat).
' It WAITS for the run and hands its exit code to Task Scheduler; if node cannot start or ends with an error, a Telegram warning
' is sent from here (2026-12-14: the old launcher did not wait, so the task always reported success).
' The site folder is found from this file's own place (scripts\..), so moving the project never breaks it.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
sh.CurrentDirectory = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
On Error Resume Next
code = sh.Run("""C:\Program Files\nodejs\node.exe"" scripts\pc-daily.js", 0, True)
If Err.Number <> 0 Then code = 9009 : why = Err.Description : Err.Clear
If code <> 0 Then
  msg = "alsuhaiby audit: the scheduled run FAILED (exit " & code & ") " & Replace(why, """", "'") & " - see data\run-pc-daily.log"
  sh.Run "python -X utf8 scripts\lib\telegram.py """ & msg & """", 0, True
End If
WScript.Quit code
