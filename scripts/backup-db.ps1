# Respaldo de la base de datos de Zekvolt
# Requiere pg_dump en el PATH y SUPABASE_DB_URL definida.
# Uso: npm run backup:db

$ErrorActionPreference = 'Stop'

if (-not $env:SUPABASE_DB_URL) {
  Write-Error 'Define SUPABASE_DB_URL con la cadena de conexión de Supabase.'
  exit 1
}

$outDir = Join-Path (Get-Location) 'backups'
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$file = Join-Path $outDir "zekvolt-$stamp.sql"

pg_dump $env:SUPABASE_DB_URL --no-owner --no-privileges -f $file
if ($LASTEXITCODE -ne 0) {
  Write-Error 'pg_dump falló. Revisa la cadena de conexión y los permisos.'
  exit $LASTEXITCODE
}

Write-Output "Respaldo creado: $file"
