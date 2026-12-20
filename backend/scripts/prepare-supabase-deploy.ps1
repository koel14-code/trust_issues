<#
.SYNOPSIS
  Prepares the existing 7-function TRUST ISSUES backend and 4 SQL migrations
  for Supabase CLI deployment.

.DESCRIPTION
  Preserves `backend/functions/`, `backend/shared/`, and `database/migrations/`
  as the single source of truth. Rebuilds deployment artifacts cleanly and
  deterministically:
    - Validates and copies the 4 timestamped SQL migrations into `supabase/migrations/`
    - Verifies exact file counts and identical SHA-256 contents in both locations
    - Rebuilds `supabase/functions/` with the 7 Edge Functions & 7 shared modules
    - Rewrites `../../shared/` imports inside function entrypoints to `../_shared/`
    - Never copies `.env` files, secrets, `.gitkeep`, or test files
    - Verifies every relative import inside the generated bundle resolves on disk

  Does NOT modify `database/seeds/incidents.sql` or execute any SQL/deploy commands.

.NOTES
  Safe to run repeatedly (idempotent). Does NOT deploy anything to Supabase.
#>

[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$BackendFunctionsDir = Join-Path $RepoRoot 'backend\functions'
$BackendSharedDir = Join-Path $RepoRoot 'backend\shared'
$DatabaseMigrationsDir = Join-Path $RepoRoot 'database\migrations'
$DatabaseSeedPath = Join-Path $RepoRoot 'database\seeds\incidents.sql'
$SupabaseDir = Join-Path $RepoRoot 'supabase'
$SupabaseConfigPath = Join-Path $SupabaseDir 'config.toml'
$TargetMigrationsDir = Join-Path $SupabaseDir 'migrations'
$TargetFunctionsDir = Join-Path $SupabaseDir 'functions'
$TargetSharedDir = Join-Path $TargetFunctionsDir '_shared'

$ExpectedMigrations = @(
  '20261220120000_create_initial_schema.sql',
  '20261220120100_enable_rls_and_security.sql',
  '20261220120200_server_game_rpcs.sql',
  '20261220120300_join_room_atomic_rpc.sql'
)

$Functions = @(
  'create-room',
  'join-room',
  'room-action',
  'start-game',
  'submit-alibi',
  'submit-vote',
  'reveal-results'
)

$RequiredSharedFiles = @(
  'game-engine\phases.ts',
  'game-engine\serverEngine.ts',
  'realtime\broadcast.ts',
  'supabase\admin.ts',
  'supabase\cors.ts',
  'types\game.ts',
  'validation\room.ts'
)

# 1. Fail fast if any source-of-truth file or config is missing
if (-not (Test-Path $SupabaseConfigPath -PathType Leaf)) {
  throw "Missing required config file: $SupabaseConfigPath"
}

if (-not (Test-Path $DatabaseMigrationsDir -PathType Container)) {
  throw "Missing required migrations directory: $DatabaseMigrationsDir"
}

if (-not (Test-Path $DatabaseSeedPath -PathType Leaf)) {
  throw "Missing authoritative seed file: $DatabaseSeedPath"
}

$SourceMigrationFiles = @(Get-ChildItem -Path $DatabaseMigrationsDir -Filter '*.sql' -File | Sort-Object Name)
if ($SourceMigrationFiles.Count -ne $ExpectedMigrations.Count) {
  throw "Expected exactly $($ExpectedMigrations.Count) SQL migrations in $DatabaseMigrationsDir, found $($SourceMigrationFiles.Count)."
}

foreach ($migName in $ExpectedMigrations) {
  $srcMig = Join-Path $DatabaseMigrationsDir $migName
  if (-not (Test-Path $srcMig -PathType Leaf)) {
    throw "Missing expected migration file: $srcMig"
  }
}

foreach ($fn in $Functions) {
  $srcPath = Join-Path $BackendFunctionsDir "$fn\index.ts"
  if (-not (Test-Path $srcPath -PathType Leaf)) {
    throw "Missing required Edge Function entrypoint: $srcPath"
  }
}

foreach ($rel in $RequiredSharedFiles) {
  $srcPath = Join-Path $BackendSharedDir $rel
  if (-not (Test-Path $srcPath -PathType Leaf)) {
    throw "Missing required shared backend module: $srcPath"
  }
}

# 2. Synchronize the 4 SQL migrations into supabase/migrations/ (preserving database/ untouched)
if (-not (Test-Path $TargetMigrationsDir -PathType Container)) {
  New-Item -ItemType Directory -Path $TargetMigrationsDir -Force | Out-Null
} else {
  # Remove stale unexpected .sql files from target only (never touches database/migrations/)
  Get-ChildItem -Path $TargetMigrationsDir -Filter '*.sql' -File | Where-Object {
    $_.Name -notin $ExpectedMigrations
  } | Remove-Item -Force
}

foreach ($migName in $ExpectedMigrations) {
  $srcMig = Join-Path $DatabaseMigrationsDir $migName
  $destMig = Join-Path $TargetMigrationsDir $migName
  Copy-Item -Path $srcMig -Destination $destMig -Force
}

# Verify exact count and identical SHA-256 content in both locations
$TargetMigrationFiles = @(Get-ChildItem -Path $TargetMigrationsDir -Filter '*.sql' -File | Sort-Object Name)
if ($TargetMigrationFiles.Count -ne $ExpectedMigrations.Count) {
  throw "Expected exactly $($ExpectedMigrations.Count) SQL migrations in $TargetMigrationsDir, found $($TargetMigrationFiles.Count)."
}

foreach ($migName in $ExpectedMigrations) {
  $srcMig = Join-Path $DatabaseMigrationsDir $migName
  $destMig = Join-Path $TargetMigrationsDir $migName
  $srcHash = (Get-FileHash -Path $srcMig -Algorithm SHA256).Hash
  $destHash = (Get-FileHash -Path $destMig -Algorithm SHA256).Hash
  if ($srcHash -ne $destHash) {
    throw "Migration content mismatch for ${migName}: source SHA256 ($srcHash) != target SHA256 ($destHash)."
  }
}

# 3. Rebuild supabase/functions/ cleanly (preserves supabase/config.toml, migrations/, & backend/)
if (Test-Path $TargetFunctionsDir) {
  Remove-Item -Path $TargetFunctionsDir -Recurse -Force
}

New-Item -ItemType Directory -Path $TargetSharedDir -Force | Out-Null

# 4. Copy shared modules (never copy .env*, .gitkeep, or tests)
foreach ($rel in $RequiredSharedFiles) {
  $srcPath = Join-Path $BackendSharedDir $rel
  $destPath = Join-Path $TargetSharedDir $rel
  $destParent = Split-Path -Path $destPath -Parent
  if (-not (Test-Path $destParent)) {
    New-Item -ItemType Directory -Path $destParent -Force | Out-Null
  }
  Copy-Item -Path $srcPath -Destination $destPath -Force
}

# 5. Copy all 7 Edge Functions and rewrite '../../shared/' -> '../_shared/'
foreach ($fn in $Functions) {
  $srcPath = Join-Path $BackendFunctionsDir "$fn\index.ts"
  $destDir = Join-Path $TargetFunctionsDir $fn
  $destPath = Join-Path $destDir 'index.ts'

  New-Item -ItemType Directory -Path $destDir -Force | Out-Null

  $content = Get-Content -Path $srcPath -Raw -Encoding UTF8
  $rewritten = $content -replace "(['""])\.\./\.\./shared/", '$1../_shared/'
  [System.IO.File]::WriteAllText($destPath, $rewritten, (New-Object System.Text.UTF8Encoding($false)))
}

# 6. Guard against accidental .env or secret files inside supabase/
$EnvHits = Get-ChildItem -Path $SupabaseDir -Recurse -Force -File | Where-Object {
  $_.Name -match '^\.env'
}
if ($EnvHits) {
  $names = ($EnvHits | ForEach-Object { $_.FullName }) -join ', '
  throw "SECURITY ERROR: Environment file detected inside supabase/: $names"
}

# 7. Verify every relative import inside supabase/functions/ resolves to an existing file
$GeneratedTs = Get-ChildItem -Path $TargetFunctionsDir -Recurse -File -Filter '*.ts'
$Unresolved = @()

foreach ($file in $GeneratedTs) {
  $text = Get-Content -Path $file.FullName -Raw -Encoding UTF8
  $matches = [regex]::Matches($text, "(?:from|import)\s+['""](\.\.?/[^'""]+)['""]")
  foreach ($m in $matches) {
    $importRel = $m.Groups[1].Value
    $resolvedPath = [System.IO.Path]::GetFullPath((Join-Path $file.DirectoryName $importRel))
    if (-not (Test-Path $resolvedPath -PathType Leaf)) {
      $Unresolved += "$($file.FullName) -> $importRel (missing: $resolvedPath)"
    }
  }
}

if ($Unresolved.Count -gt 0) {
  throw "Unresolved relative imports detected:`n$($Unresolved -join "`n")"
}

# 8. Check for leftover '../../shared/' references inside generated functions
$Leftover = Select-String -Path ($GeneratedTs.FullName) -Pattern '\.\./\.\./shared/'
if ($Leftover) {
  throw "Unrewritten '../../shared/' import remained in generated bundle: $($Leftover[0].Path):$($Leftover[0].LineNumber)"
}

Write-Output "Synced and verified $($ExpectedMigrations.Count) SQL migrations in supabase/migrations/ (SHA-256 identical)."
Write-Output "Prepared $($Functions.Count) Edge Functions and $($RequiredSharedFiles.Count) shared modules in supabase/functions/."
Write-Output "All relative imports verified. Zero .env files present. Seed remains authoritative at database/seeds/incidents.sql."
