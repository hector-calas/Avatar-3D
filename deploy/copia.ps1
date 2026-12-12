# Copia de seguridad de la base de datos del VPS (cuentas y objetos de los jugadores) a tu PC.
#   powershell -File deploy\copia.ps1 [-Ip 72.62.177.15] [-Usuario root] [-Puerto 22] [-Carpeta copias]
# Hace `pg_dump` dentro del contenedor avatar3d-db y guarda el volcado comprimido en copias\avatar3d_AAAAMMDD_HHMM.sql.gz
# (SSH pide la clave una vez). Restaurar:  gunzip -c copia.sql.gz | docker exec -i avatar3d-db psql -U avatar3d -d avatar3d
# Los volcados llevan datos de jugadores (correos, contraseñas ya cifradas): guárdalos fuera del repositorio (la carpeta copias\ está en .gitignore).
param([string]$Ip = '72.62.177.15', [string]$Usuario = 'root', [string]$Puerto = '22', [string]$Carpeta = "$PSScriptRoot\..\copias")
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $Carpeta | Out-Null
$sello = Get-Date -Format 'yyyyMMdd_HHmm'
$destino = Join-Path (Resolve-Path $Carpeta) "avatar3d_$sello.sql.gz"
Write-Host "Volcando la base de ${Usuario}@${Ip} en $destino ..."
# por cmd para que la salida binaria (gzip) no pase por la tubería de texto de PowerShell 5.1
cmd /c "ssh -p $Puerto ${Usuario}@${Ip} `"docker exec avatar3d-db pg_dump -U avatar3d --clean --if-exists avatar3d | gzip -9`" > `"$destino`""
if ($LASTEXITCODE -ne 0) { Remove-Item $destino -ErrorAction SilentlyContinue; throw "Falló la copia (código $LASTEXITCODE)" }
$kb = [math]::Round((Get-Item $destino).Length / 1KB, 1)
if ($kb -lt 0.2) { throw "El volcado está vacío ($kb KB): ¿está el contenedor avatar3d-db en marcha?" }
Write-Host "Listo: $kb KB."
