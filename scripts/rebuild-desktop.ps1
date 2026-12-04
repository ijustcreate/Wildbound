param(
  [string]$DesktopPath = [Environment]::GetFolderPath('Desktop'),
  [ValidateRange(1, 8)][int]$TestConcurrency = 1
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $root
try {
  if (-not (Test-Path -LiteralPath 'node_modules/@electron/packager' -PathType Container) -or
      -not (Test-Path -LiteralPath 'node_modules/electron/dist/electron.exe' -PathType Leaf)) {
    throw 'Desktop dependencies are missing. Install Node.js/npm and run npm ci, then rerun this script.'
  }
  # Keep argv compact; absolute paths can exceed Windows' process command limit
  # as this suite grows, even though all tests are already under the repo root.
  $tests = @(Get-ChildItem -Path 'tests' -Filter '*.test.mjs' -File | ForEach-Object { Join-Path 'tests' $_.Name })
  & node --test --test-concurrency=$TestConcurrency @tests
  if ($LASTEXITCODE -ne 0) { throw 'Tests failed. The desktop build was not replaced.' }
  & node scripts/package.cjs
  if ($LASTEXITCODE -ne 0) { throw 'Packaging failed. The desktop shortcut was not changed.' }
  & (Join-Path $PSScriptRoot 'create-desktop-shortcut.ps1') -DesktopPath $DesktopPath
  if (-not $?) { throw 'Desktop shortcut creation failed.' }
  Write-Output 'Ready: the desktop shortcut points to the newest numbered Electron build.'
} finally {
  Pop-Location
}
