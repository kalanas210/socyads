<#
  Local dev MySQL manager (Docker).

  Wraps `docker compose` for the `db` service in docker-compose.yml (MySQL 8) so
  the familiar pnpm commands keep working. The previous PostgreSQL cluster
  manager is retired now that the canonical dev DB is Docker MySQL.

  Usage:  pnpm dev:db:up   |   pnpm dev:db:down   |   pnpm dev:db:status
#>
param([Parameter(Position = 0)][string]$Cmd = 'up')

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$compose = Join-Path $root 'docker-compose.yml'

function Require-Docker {
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker not found. Install Docker Desktop, or point DATABASE_URL at your own MySQL server.'
  }
}

function Up {
  Require-Docker
  Write-Host 'Starting MySQL (docker compose up -d db) ...'
  docker compose -f $compose up -d db
  Write-Host 'Waiting for MySQL to become healthy ...'
  for ($i = 0; $i -lt 60; $i++) {
    $status = (docker inspect -f '{{.State.Health.Status}}' creatorhub-db 2>$null)
    if ($status -eq 'healthy') {
      Write-Host 'Dev DB ready: mysql://creatorhub:creatorhub@127.0.0.1:3307/creatorhub'
      return
    }
    Start-Sleep -Seconds 2
  }
  Write-Host 'MySQL has not reported healthy yet. Check: docker compose logs db'
}

function Down {
  Require-Docker
  docker compose -f $compose stop db
  Write-Host 'Dev DB stopped.'
}

function Status {
  Require-Docker
  docker compose -f $compose ps db
}

switch ($Cmd.ToLower()) {
  'up' { Up }
  'down' { Down }
  'status' { Status }
  default { Write-Host 'usage: dev-db.ps1 [up|down|status]' }
}
