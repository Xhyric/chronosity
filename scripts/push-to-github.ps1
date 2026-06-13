# Push Chronosity to GitHub (run once after `gh auth login`)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

$auth = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host "Not logged into GitHub yet." -ForegroundColor Yellow
  Write-Host "Run:  gh auth login" -ForegroundColor Cyan
  Write-Host "Then re-run this script."
  exit 1
}

$repoName = "chronosity"
Write-Host "Creating public repo '$repoName' and pushing main..." -ForegroundColor Green

gh repo create $repoName `
  --public `
  --source=. `
  --remote=origin `
  --push `
  --description "Offline-first, LAN-only peer-to-peer file sync for Windows, macOS, and Linux."

if ($LASTEXITCODE -eq 0) {
  $url = gh repo view --json url -q .url
  Write-Host "`nDone: $url" -ForegroundColor Green
}
