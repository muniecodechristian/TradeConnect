$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$backendPath = Join-Path $projectRoot 'backend'
$frontendPath = Join-Path $projectRoot 'frontend'
$requiredFiles = @(
  (Join-Path $backendPath 'package.json'),
  (Join-Path $backendPath '.env'),
  (Join-Path $frontendPath 'package.json'),
  (Join-Path $frontendPath '.env.local')
)

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw 'npm was not found. Install Node.js and npm before starting TradeConnect.'
}

$missingFiles = @($requiredFiles | Where-Object { -not (Test-Path -LiteralPath $_) })
if ($missingFiles.Count -gt 0) {
  throw "Missing local setup files: $($missingFiles -join ', '). Follow dev/README.md before starting."
}

Start-Process -FilePath 'powershell.exe' `
  -WorkingDirectory $backendPath `
  -ArgumentList @('-NoExit', '-Command', 'npm run dev')

Start-Process -FilePath 'powershell.exe' `
  -WorkingDirectory $frontendPath `
  -ArgumentList @('-NoExit', '-Command', 'npm run dev')
