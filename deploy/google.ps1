# Activa «Continuar con Google» en el VPS: escribe el Client ID (no es secreto) en google.env y recrea el servidor.
#   powershell -File deploy\google.ps1 -ClientId 1234-abc.apps.googleusercontent.com      (-Quitar lo desactiva)
# El Client ID se crea en Google Cloud Console → APIs y servicios → Credenciales → ID de cliente de OAuth (aplicación web),
# con «Orígenes autorizados de JavaScript» = https://oriontales.com (pasos en docs/transversal/cuentas_y_datos.md §6).
param([string]$ClientId = '', [switch]$Quitar, [string]$Ip = '72.62.177.15', [string]$Usuario = 'root', [string]$Puerto = '22',
      [string]$Dominio = 'oriontales.com', [string]$Carpeta = '/opt/apps/avatar3d')
$ErrorActionPreference = 'Stop'
if (-not $Quitar -and $ClientId -notmatch '^[0-9A-Za-z._-]+\.apps\.googleusercontent\.com$') { throw 'ClientId no válido: debe acabar en .apps.googleusercontent.com' }
$valor = if ($Quitar) { '' } else { "GOOGLE_CLIENT_ID=$ClientId" }
$guion = @"
set -e
cd $Carpeta
echo '$valor' > google.env
BD_CLAVE=`$(cat bd_clave) AVATAR3D_URL=https://$Dominio docker compose up -d --force-recreate --no-deps avatar3d-api < /dev/null
sleep 5
curl -s http://localhost/api/salud || docker exec avatar3d-api python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/api/salud').read().decode())"
"@
$tmp = New-TemporaryFile
try {
  [IO.File]::WriteAllText($tmp.FullName, ($guion -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
  Write-Host "Escribiendo google.env en ${Usuario}@${Ip} y recreando el servidor (te pedirá la clave SSH una vez)..."
  cmd /c "type `"$($tmp.FullName)`" | ssh -p $Puerto ${Usuario}@${Ip} bash -s"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo configurar Google.' }
} finally { Remove-Item $tmp.FullName -ErrorAction SilentlyContinue }
Write-Host "`nListo. Comprueba que /api/salud muestra el campo google y que https://$Dominio enseña «Continuar con Google»." -ForegroundColor Green
