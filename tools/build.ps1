# Crea una nuova build installabile nella cartella "builds".
#   powershell -ExecutionPolicy Bypass -File tools\build.ps1             (ricompila la versione attuale)
#   powershell -ExecutionPolicy Bypass -File tools\build.ps1 -Version 0.2.0
#   aggiungi -Install per installarla anche sul telefono collegato ad adb
param([string]$Version, [switch]$Install)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$utf8 = New-Object System.Text.UTF8Encoding($false)

$packageFile = Join-Path $root 'package.json'
$json = [IO.File]::ReadAllText($packageFile)
if ($Version) {
    if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw "Versione non valida: $Version (esempio: 0.2.0)" }
    $json = $json -replace '"version":\s*"[^"]+"', "`"version`": `"$Version`""
    [IO.File]::WriteAllText($packageFile, $json, $utf8)
}
$Version = ($json | ConvertFrom-Json).version
[IO.File]::WriteAllText((Join-Path $root 'www\js\version.js'), "export const VERSION = '$Version';`n", $utf8)

if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }

npx cap sync android
if ($LASTEXITCODE -ne 0) { throw 'cap sync fallito' }
Push-Location android
try {
    .\gradlew.bat assembleDebug --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Compilazione fallita' }
} finally { Pop-Location }

New-Item -ItemType Directory -Force builds | Out-Null
$target = Join-Path $root "builds\MyTravels-v$Version.apk"
Copy-Item 'android\app\build\outputs\apk\debug\app-debug.apk' $target -Force
Write-Host "Build pronta: $target"

if ($Install) {
    adb install -r $target
    if ($LASTEXITCODE -ne 0) { throw 'Installazione fallita' }
}
