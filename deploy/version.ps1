# Dice que version del servidor esta corriendo en el sitio publico (no hace falta SSH ni clave).
#   powershell -File deploy\version.ps1 [-Dominio oriontales.com]
# Lee https://<dominio>/api/salud. La version es "fecha commit[+]" (+ = habia cambios sin commitear al preparar) y la escribe
# deploy\preparar.ps1 en el archivo VERSION de la imagen. Si la respuesta no trae "version", el servidor corre una imagen anterior
# a este cambio (es decir, hay que publicar).
param([string]$Dominio = 'oriontales.com')
$ErrorActionPreference = 'Stop'
$txt = & curl.exe -s --max-time 15 "https://$Dominio/api/salud"
if ($LASTEXITCODE -ne 0 -or -not $txt) { throw "No responde https://$Dominio/api/salud" }
$s = $txt | ConvertFrom-Json
if ($s.version) { Write-Host "Servidor en $Dominio : version $($s.version)  (modo administrador: $($s.admin))" -ForegroundColor Green }
else { Write-Host "Servidor en $Dominio responde, pero sin campo version: corre una imagen ANTERIOR. Publica con deploy\publicar.ps1." -ForegroundColor Yellow }
$local = Join-Path $PSScriptRoot 'backend\VERSION'
if (Test-Path $local) { Write-Host "Ultima preparada en este equipo : $((Get-Content $local -Raw).Trim())" }
