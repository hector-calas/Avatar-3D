# Configura el envío de correo del servidor (verificar el correo de los jugadores, recuperar la contraseña) en el VPS.
#   powershell -File deploy\correo.ps1 [-Remitente admin@oriontales.com] [-Servidor smtp.hostinger.com] [-PuertoSmtp 465] [-SoloProbar]
# -SoloProbar no toca nada: solo repite el envío de prueba con el smtp.env que ya está en el VPS (sin pedir la contraseña del buzón).
# Pide la contraseña del buzón EN OCULTO (no se muestra, no queda en el historial de PowerShell ni en el repositorio), la escribe en
# /opt/apps/avatar3d/smtp.env del VPS (permisos 600), recrea solo el contenedor del servidor para que la lea (`docker restart` NO basta:
# el archivo se lee al crear el contenedor) y comprueba la cuenta paso a paso (configuración, conexión, autenticación y envío de una prueba al propio remitente). SSH pide la clave del VPS una vez.
# Todo el guion viaja por la entrada estándar de `ssh ... bash -s` (sin comillas en la línea de comandos, que `cmd` trocearía).
param([string]$Remitente = 'admin@oriontales.com', [string]$Servidor = 'smtp.hostinger.com', [int]$PuertoSmtp = 465,
      [string]$Ip = '72.62.177.15', [string]$Usuario = 'root', [string]$Puerto = '22', [string]$Dominio = 'oriontales.com',
      [string]$Carpeta = '/opt/apps/avatar3d', [switch]$SoloProbar)
$ErrorActionPreference = 'Stop'
if ($Remitente -notmatch '^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$') { throw 'Remitente no válido' }
$clave = $null
if (-not $SoloProbar) {
  $seguro = Read-Host "Contraseña del buzón $Remitente (no se muestra)" -AsSecureString
  $clave = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro))
  if (-not $clave) { throw 'Contraseña vacía' }
  if ($clave -match "['
]") { throw "La contraseña lleva una comilla simple o un salto de línea: cámbiala en Hostinger por otra sin ellos (se guarda entre comillas simples)." }
}

$escribir = @"
(umask 077; cat > smtp.env) <<'FIN_SMTP'
SMTP_HOST=$Servidor
SMTP_PUERTO=$PuertoSmtp
SMTP_USUARIO=$Remitente
SMTP_CLAVE='$clave'
CORREO_DE=$Remitente
FIN_SMTP
chmod 600 smtp.env
BD_CLAVE=`$(cat bd_clave) AVATAR3D_URL=https://$Dominio docker compose up -d --force-recreate --no-deps avatar3d-api < /dev/null
sleep 5
"@
$probar = @"
RES=0
docker exec avatar3d-api python -c "import sys, correo; r = correo.diagnosticar('$Remitente'); print(chr(10).join(r)); sys.exit(0 if r[-1] == 'RESULTADO: OK' else 1)" < /dev/null || RES=1
docker logs avatar3d-api --tail 6 2>&1 | grep -i 'correo\|smtp\|Traceback' || true
exit `$RES
"@
$guion = "set -e`ncd $Carpeta`n" + $(if ($SoloProbar) { '' } else { $escribir + "`n" }) + $probar

$tmp = New-TemporaryFile
try {
  [IO.File]::WriteAllText($tmp.FullName, ($guion -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
  Write-Host $(if ($SoloProbar) { "Probando el envío desde ${Usuario}@${Ip} (te pedirá la clave SSH una vez)..." } else { "Escribiendo smtp.env en ${Usuario}@${Ip} y recreando el servidor (te pedirá la clave SSH una vez)..." })
  cmd /c "type `"$($tmp.FullName)`" | ssh -p $Puerto ${Usuario}@${Ip} bash -s"
  if ($LASTEXITCODE -ne 0) { throw 'La comprobación del correo ha fallado: mira el informe de arriba (configuración, conexión, autenticación, envío).' }
} finally {
  Remove-Item $tmp.FullName -ErrorAction SilentlyContinue
  $clave = $null
}
Write-Host "`nTodo bien: configuración, conexión, autenticación y envío. Revisa la bandeja de $Remitente (y el spam): debe haber un correo «Prueba de correo - Avatar 3D»." -ForegroundColor Green
