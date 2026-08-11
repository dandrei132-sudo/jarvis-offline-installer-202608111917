<#
PowerShell build script for JARVIS Full Offline Installer
- Prepares package folder
- Downloads: Ollama installer, selected model archives, FFmpeg, Python embeddable (or uses bundled exe)
- Copies app binaries and resources into staging
- Calls NSIS makensis to produce final installer (requires NSIS installed)

Run as Administrator for full system install (recommended).
#>

param()

$Workspace = Split-Path -Parent $MyInvocation.MyCommand.Definition
$Staging = Join-Path $Workspace 'installer_build\staging'
$Output = Join-Path $Workspace 'installer_build\output'
$configFile = Join-Path $Workspace 'installer_config.json'

Write-Host "Workspace: $Workspace"
Write-Host "Staging: $Staging"
Write-Host "Output: $Output"

if (!(Test-Path $Staging)) { New-Item -ItemType Directory -Path $Staging -Force | Out-Null }
if (!(Test-Path $Output)) { New-Item -ItemType Directory -Path $Output -Force | Out-Null }

# Load config
if (!(Test-Path $configFile)) { Write-Error "Config not found: $configFile"; exit 1 }
$config = Get-Content $configFile | ConvertFrom-Json

# Helper to download with retry
function Download-File($url, $dest) {
    Write-Host "Downloading $url -> $dest"
    $tries = 0
    while ($tries -lt 5) {
        try {
            Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing -TimeoutSec 600
            return $true
        } catch {
            $tries++
            Write-Warning "Download failed ($tries): $_. Retrying in 5s..."
            Start-Sleep -Seconds 5
        }
    }
    return $false
}

# 1) Use local Ollama executable if present, otherwise download installer if URL provided
$localOllamaPaths = @("$env:LOCALAPPDATA\\Programs\\Ollama\\ollama.exe", "$env:ProgramFiles\\Ollama\\ollama.exe", "$env:ProgramFiles(x86)\\Ollama\\ollama.exe", "C:\\Users\\dandr\\AppData\\Local\\Programs\\Ollama\\ollama.exe")
$foundOllama = $null
foreach ($p in $localOllamaPaths) {
    if (Test-Path $p) { $foundOllama = $p; break }
}
if ($foundOllama) {
    Write-Host "Found local Ollama executable: $foundOllama"
    $ollamaDest = Join-Path $Staging (Split-Path $foundOllama -Leaf)
    Copy-Item -Path $foundOllama -Destination $ollamaDest -Force
} elseif ($config.ollamaInstallerUrl) {
    $ollamaDest = Join-Path $Staging (Split-Path $config.ollamaInstallerUrl -Leaf)
    if (!(Test-Path $ollamaDest)) { Download-File $config.ollamaInstallerUrl $ollamaDest | Out-Null }
} else {
    Write-Host "No local ollama.exe found and no installer URL configured. Installer will include a bootstrap to download models at first run." -ForegroundColor Yellow
}

# 2) Download models (list of URLs) — skip empty entries
$modelsDir = Join-Path $Staging 'models'
if (!(Test-Path $modelsDir)) { New-Item -ItemType Directory -Path $modelsDir -Force | Out-Null }
foreach ($m in $config.models) {
    if ([string]::IsNullOrWhiteSpace($m)) { continue }
    $dest = Join-Path $modelsDir (Split-Path $m -Leaf)
    if (!(Test-Path $dest)) { if (-not (Download-File $m $dest)) { Write-Warning "Failed to download model $m" } }
}

# 3) Download FFmpeg (static) if provided
if ($config.ffmpegUrl) {
    $ffDest = Join-Path $Staging (Split-Path $config.ffmpegUrl -Leaf)
    if (!(Test-Path $ffDest)) { Download-File $config.ffmpegUrl $ffDest | Out-Null }
}

# 4) Copy application files (assumes app folder 'app' next to this script)
$appSrc = Join-Path $Workspace 'app'
$appDst = Join-Path $Staging 'app'
if (Test-Path $appSrc) {
    Write-Host "Copying app files to staging..."
    robocopy $appSrc $appDst /MIR | Out-Null
} else {
    Write-Warning "App folder not found at $appSrc. Place built app files there before building."
}

# 5) Place README/licence
Copy-Item -Path (Join-Path $Workspace 'installer\README.txt') -Destination $Staging -ErrorAction SilentlyContinue

# 6) Build NSIS installer
$nsisScript = Join-Path $Workspace 'jarvis_installer.nsi'
if (!(Test-Path $nsisScript)) { Write-Warning "NSIS script not found: $nsisScript. Create it in the installer folder to build final EXE." ; $nsis = $null }

# Look for makensis
$nsis = Get-Command makensis -ErrorAction SilentlyContinue
if ($nsis) {
    Write-Host "Running makensis to create installer..."
    & $nsis.Path "/DSTAGING=$Staging" "/DOUTPUT=$Output" $nsisScript
    Write-Host "Installer build complete. See $Output" -ForegroundColor Green
} else {
    Write-Warning "makensis (NSIS) not found in PATH. Please install NSIS and re-run script."
}

Write-Host "Done. If downloads were large, expect installer output in $Output when finished."