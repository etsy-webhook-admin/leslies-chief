$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

Write-Host ""
Write-Host "Leslie's CHIEF direct deploy helper" -ForegroundColor Cyan
Write-Host ""
Write-Host "Before deploying, make sure you already added these in Cloudflare Pages:" -ForegroundColor Yellow
Write-Host "  SUPABASE_URL"
Write-Host "  SUPABASE_ANON_KEY"
Write-Host "  SUPABASE_SERVICE_ROLE_KEY"
Write-Host "  OPENAI_API_KEY"
Write-Host ""
Write-Host "This command will publish the current folder to Cloudflare Pages project 'leslies-chief'." -ForegroundColor Yellow
Write-Host ""

$confirm = Read-Host "Type DEPLOY to continue"
if ($confirm -ne "DEPLOY") {
  Write-Host "Deploy cancelled."
  exit 0
}

$npxCommand = Get-Command npx.cmd -ErrorAction SilentlyContinue
if (-not $npxCommand) {
  $npxCommand = Get-Command npx -ErrorAction SilentlyContinue
}

if (-not $npxCommand) {
  Write-Host ""
  Write-Host "Deploy could not start because Node.js/npm is not installed on this computer." -ForegroundColor Red
  Write-Host "Cloudflare is ready, but Wrangler needs npx to publish this folder." -ForegroundColor Yellow
  Write-Host ""
  Write-Host "Next step:" -ForegroundColor Cyan
  Write-Host "1. Install Node.js LTS"
  Write-Host "2. Re-run this deploy helper"
  Write-Host ""
  Write-Host "Download: https://nodejs.org/" -ForegroundColor Cyan
  exit 1
}

& $npxCommand.Source wrangler pages deploy . --project-name leslies-chief
