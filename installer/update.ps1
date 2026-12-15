# MathBoardHome automatic updater.
# Runs as SYSTEM from the "MathBoardHome Updater" scheduled task (at start-up and once a day).
# Downloads the newest release from GitHub and copies it over the installed program, keeping
# config.json. Files that are in use are renamed aside first, so the update is applied even while
# the home screen is open; it takes effect the next time the home screen starts.

$ErrorActionPreference = 'Stop'
$Repo    = 'windscolors-crypto/math-board-home'
$Dest    = Join-Path $env:ProgramFiles 'MathBoardHome'
$LogDir  = Join-Path $env:ProgramData 'MathBoardHome'
$Log     = Join-Path $LogDir 'update-log.txt'
$Headers = @{ 'User-Agent' = 'MathBoardHome-Updater' }

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
function L($m) { Add-Content -Path $Log -Value ('{0:yyyy-MM-dd HH:mm}  {1}' -f (Get-Date), $m) -Encoding UTF8 }
function V($s) {
    $s = "$s".Trim().TrimStart('v')
    if ($s -notmatch '^\d+(\.\d+)+$') { $s = '0.0' }
    [version]$s
}

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$tmp = $null
try {
    if (-not (Test-Path (Join-Path $Dest 'MathBoardHome.exe'))) { exit 0 }

    # leftovers from a previous update whose files were in use
    Get-ChildItem $Dest -Recurse -Filter '*.mbh-old' -ErrorAction SilentlyContinue |
        ForEach-Object { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue }

    $versionFile = Join-Path $Dest 'version.txt'
    $current = if (Test-Path $versionFile) { (Get-Content $versionFile -Raw).Trim() } else { 'v0.0' }

    # At start-up the network may take a while; try for about three minutes.
    $rel = $null
    for ($i = 0; $i -lt 18 -and -not $rel; $i++) {
        try { $rel = Invoke-RestMethod "https://api.github.com/repos/$Repo/releases/latest" -Headers $Headers -UseBasicParsing }
        catch { Start-Sleep -Seconds 10 }
    }
    if (-not $rel) { L 'No internet connection; will try again later.'; exit 0 }

    # Older installs ran this task only at start-up and at 10:30; also run it when someone signs in.
    try {
        $task = Get-ScheduledTask -TaskName 'MathBoardHome Updater' -ErrorAction Stop
        if (-not ($task.Triggers | Where-Object { $_.CimClass.CimClassName -eq 'MSFT_TaskLogonTrigger' })) {
            $logon = New-ScheduledTaskTrigger -AtLogOn
            $logon.Delay = 'PT1M'
            Set-ScheduledTask -TaskName 'MathBoardHome Updater' -Trigger (@($task.Triggers) + $logon) | Out-Null
            L 'Added a sign-in trigger to the updater task.'
        }
    } catch { L ('Could not add the sign-in trigger: ' + $_.Exception.Message) }

    $latest = $rel.tag_name
    $asset = $null
    if ((V $latest) -le (V $current)) { L "Up to date ($current)." }
    if ((V $latest) -gt (V $current)) {

        $asset = @($rel.assets | Where-Object { $_.name -eq 'MathBoardHome.zip' })[0]
        if (-not $asset) { L "Release $latest has no MathBoardHome.zip"; exit 0 }

        $tmp = Join-Path $env:TEMP ('mbh-update-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $tmp | Out-Null
        $zip = Join-Path $tmp 'update.zip'
        Invoke-WebRequest $asset.browser_download_url -OutFile $zip -Headers $Headers -UseBasicParsing
        Expand-Archive -Path $zip -DestinationPath $tmp -Force

        $src = Join-Path $tmp 'MathBoardHome\app'
        if (-not (Test-Path (Join-Path $src 'MathBoardHome.exe'))) { throw 'The downloaded package is incomplete.' }

        $srcRoot = (Resolve-Path $src).Path.TrimEnd('\')
        foreach ($file in Get-ChildItem $srcRoot -Recurse -File) {
            $relPath = $file.FullName.Substring($srcRoot.Length + 1)
            if ($relPath -ieq 'config.json') { continue }        # keep the school's settings
            $target = Join-Path $Dest $relPath
            New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
            try {
                Copy-Item -LiteralPath $file.FullName -Destination $target -Force
            } catch {
                # In use (the home screen is open): move the old file aside, then copy.
                $aside = $target + '.' + [DateTime]::Now.Ticks + '.mbh-old'
                Rename-Item -LiteralPath $target -NewName (Split-Path $aside -Leaf) -Force
                Copy-Item -LiteralPath $file.FullName -Destination $target -Force
            }
        }

        # keep the updater itself current
        $newUpdater = Join-Path $tmp 'MathBoardHome\installer\update.ps1'
        if (Test-Path $newUpdater) { Copy-Item $newUpdater (Join-Path $Dest 'update.ps1') -Force }

        Set-Content -Path $versionFile -Value $latest -Encoding ASCII
        L "Updated $current -> $latest"
    }

    # Arabic handwriting recognition for the board's "handwriting to text" tool (a Windows feature,
    # downloaded once from Windows Update). Needs SYSTEM rights, which this task has.
    $hwDone = Join-Path $LogDir 'handwriting-ar.done'
    if (-not (Test-Path $hwDone)) {
        try {
            foreach ($cap in 'Language.Basic~~~ar-SA~0.0.1.0', 'Language.Handwriting~~~ar-SA~0.0.1.0') {
                $state = (Get-WindowsCapability -Online -Name $cap).State
                if ("$state" -ne 'Installed') {
                    L "Installing $cap ..."
                    Add-WindowsCapability -Online -Name $cap | Out-Null
                    L "Installed $cap"
                }
            }
            Set-Content -Path $hwDone -Value (Get-Date) -Encoding ASCII
        } catch {
            L ('Arabic handwriting not installed yet: ' + $_.Exception.Message)
        }
    }
}
catch {
    L ('Update failed: ' + $_.Exception.Message)
}
finally {
    if ($tmp -and (Test-Path $tmp)) { Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue }
}
