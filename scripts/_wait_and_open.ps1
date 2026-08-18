# Polls the tunnel's log file for the public URL cloudflared prints once
# it's connected, then opens it in the default browser automatically —
# so the person running open_website.bat never has to go hunt for the link
# in the other console window and copy it by hand.
param(
    [Parameter(Mandatory = $true)][string]$LogFile,
    [int]$TimeoutSeconds = 30
)

$deadline = (Get-Date).AddSeconds($TimeoutSeconds)
$url = $null

while ((Get-Date) -lt $deadline -and -not $url) {
    Start-Sleep -Milliseconds 500
    if (Test-Path $LogFile) {
        $match = Select-String -Path $LogFile -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if ($match) { $url = $match.Matches[0].Value }
    }
}

if ($url) {
    # A freshly-created trycloudflare.com hostname can take a while to
    # actually resolve on some networks (observed several minutes on a
    # router with slow/buggy negative-DNS-caching behavior) — opening the
    # browser the instant the URL is printed can land on a "can't reach
    # this site" page even though the tunnel itself is fine. Poll the real
    # URL until it responds before opening anything.
    $ready = $false
    $readyDeadline = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $readyDeadline -and -not $ready) {
        try {
            Invoke-WebRequest -Uri $url -Method Head -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop | Out-Null
            $ready = $true
        } catch {
            Start-Sleep -Milliseconds 750
        }
    }

    if ($ready) {
        Write-Output "READY:$url"
        Start-Process $url
    } else {
        # Don't open a browser to a page we know is still dead — that's
        # the exact confusing experience this script exists to avoid.
        # Print the URL so it can still be shown/opened manually once the
        # network catches up, without pretending it's ready right now.
        Write-Output "SLOW:$url"
    }
} else {
    Write-Output "TIMEOUT"
}
