<#
  Local dev PostgreSQL cluster manager (no Docker required).

  Provisions a dedicated, throwaway Postgres cluster under .localdb/ using the
  PostgreSQL binaries already installed on this machine, with trust auth on a
  non-default port so it never collides with an existing cluster and needs no
  superuser password. See DECISIONS D-023.

  Usage:  pnpm dev:db:up   |   pnpm dev:db:down   |   pnpm dev:db:status
#>
param([Parameter(Position = 0)][string]$Cmd = 'up')

$ErrorActionPreference = 'Stop'

# Discover an installed PostgreSQL bin directory (prefer newest).
$candidates = @(
  'C:\Program Files\PostgreSQL\18\bin',
  'C:\Program Files\PostgreSQL\17\bin',
  'C:\Program Files\PostgreSQL\16\bin'
)
$pgBin = $candidates | Where-Object { Test-Path (Join-Path $_ 'initdb.exe') } | Select-Object -First 1
if (-not $pgBin) {
  $pgctl = (Get-Command pg_ctl -ErrorAction SilentlyContinue)
  if ($pgctl) { $pgBin = Split-Path $pgctl.Source }
}
if (-not $pgBin) { throw 'No PostgreSQL installation found. Install PostgreSQL or use docker compose.' }

$root = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $root '.localdb\pgdata'
$logFile = Join-Path $root '.localdb\pg.log'
$port = 5544
$user = 'creatorhub'
$dbname = 'creatorhub'

function Invoke-Pg([string]$exe, [string[]]$pgArgs) {
  & (Join-Path $pgBin $exe) @pgArgs
}

function Up {
  if (-not (Test-Path $dataDir)) {
    Write-Host "Initializing cluster at $dataDir ..."
    New-Item -ItemType Directory -Force -Path (Split-Path $dataDir) | Out-Null
    Invoke-Pg 'initdb.exe' @('-D', $dataDir, '-U', $user, '--auth=trust', '--auth-host=trust', '--auth-local=trust', '-E', 'UTF8') | Out-Null
  }

  Invoke-Pg 'pg_ctl.exe' @('-D', $dataDir, 'status') *> $null
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Starting Postgres on port $port ..."
    Invoke-Pg 'pg_ctl.exe' @('-D', $dataDir, '-o', "-p $port -c listen_addresses=127.0.0.1", '-l', $logFile, '-w', 'start')
  }
  else {
    Write-Host 'Postgres already running.'
  }

  $exists = Invoke-Pg 'psql.exe' @('-U', $user, '-h', '127.0.0.1', '-p', "$port", '-d', 'postgres', '-tAc', "SELECT 1 FROM pg_database WHERE datname='$dbname'")
  if ("$exists".Trim() -ne '1') {
    Write-Host "Creating database '$dbname' ..."
    Invoke-Pg 'createdb.exe' @('-U', $user, '-h', '127.0.0.1', '-p', "$port", $dbname)
  }
  Write-Host "Dev DB ready: postgresql://${user}:${user}@127.0.0.1:$port/$dbname"
}

function Down {
  if (Test-Path $dataDir) {
    Invoke-Pg 'pg_ctl.exe' @('-D', $dataDir, '-m', 'fast', 'stop')
    Write-Host 'Dev DB stopped.'
  }
}

function Status {
  if (Test-Path $dataDir) { Invoke-Pg 'pg_ctl.exe' @('-D', $dataDir, 'status') }
  else { Write-Host 'No cluster provisioned yet.' }
}

switch ($Cmd.ToLower()) {
  'up' { Up }
  'down' { Down }
  'status' { Status }
  default { Write-Host 'usage: dev-db.ps1 [up|down|status]' }
}
