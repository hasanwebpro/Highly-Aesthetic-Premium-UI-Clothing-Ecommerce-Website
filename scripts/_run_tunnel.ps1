# Runs cloudflared and mirrors its output to both this console window AND a
# log file — the log file is how open_website.bat (running in a different
# window) finds the public URL to auto-open it, without needing fragile
# nested-quoting tricks in batch to inline this logic there instead.
#
# NOTE: cloudflared logs everything to stderr (normal for it, not an error).
# Merging stderr in PowerShell 5.1 via `2>&1` wraps every line in a
# NativeCommandError, which prints as a scary red exception block even
# though nothing actually failed — cosmetic, but alarming and confusing.
# Routing the `2>&1` merge through cmd.exe instead avoids that: cmd does a
# plain text-stream merge with no ErrorRecord wrapping, so PowerShell just
# sees ordinary lines to tee to the console + log file.
param(
    [Parameter(Mandatory = $true)][string]$Cloudflared,
    [Parameter(Mandatory = $true)][string]$LogFile
)

if (Test-Path $LogFile) { Remove-Item $LogFile -Force }

cmd /c "`"$Cloudflared`" tunnel --url http://localhost:8000 2>&1" | Tee-Object -FilePath $LogFile
