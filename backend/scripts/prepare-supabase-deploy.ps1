# Mirrors `backend/functions/` and `backend/shared/` into a self-contained
# `supabase/functions/` bundle so `supabase functions deploy` succeeds cleanly
# on Windows/macOS/Linux without external relative-import bundling errors.

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$srcFunctions = Join-Path $repoRoot "backend\functions"
$srcShared = Join-Path $repoRoot "backend\shared"
$destFunctions = Join-Path $repoRoot "supabase\functions"
$destShared = Join-Path $destFunctions "_shared_domain"

if (Test-Path $destFunctions) {
  Remove-Item -Recurse -Force $destFunctions
}

New-Item -ItemType Directory -Force -Path $destFunctions | Out-Null
Copy-Item -Recurse -Force -Path (Join-Path $srcFunctions "*") -Destination $destFunctions
New-Item -ItemType Directory -Force -Path $destShared | Out-Null
Copy-Item -Recurse -Force -Path (Join-Path $srcShared "*") -Destination $destShared

# Rewrite `../../shared/` imports inside mirrored function files to `../_shared_domain/`
Get-ChildItem -Recurse -File -Filter "*.ts" -Path $destFunctions | ForEach-Object {
  $content = Get-Content -Raw -Path $_.FullName
  if ($content -match '\.\./\.\./shared/') {
    $updated = $content -replace '\.\./\.\./shared/', '../_shared_domain/'
    Set-Content -NoNewline -Path $_.FullName -Value $updated
  }
}

Write-Host "Prepared self-contained Supabase functions bundle at: $destFunctions"
