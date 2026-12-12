# Sube la aplicación y sus datos al VPS y la arranca con Docker. Pregunta los datos del servidor (no se guardan en ningún sitio)
# y SSH pregunta la clave UNA sola vez: todo viaja en una única conexión (tar por la tubería + los comandos del servidor).
# Qué se sube: docker-compose.yml, nginx.conf y web/ (index.html + datos/). Nada de vídeos, documentación ni código.
#   Uso:  powershell -File deploy\subir.ps1
# -Solo443: el puerto 80 del servidor lo usa otra aplicación; Caddy trabaja solo en el 443 (certificado por TLS-ALPN) y no redirige http.
# Sin parámetros pregunta todo; deploy\publicar.ps1 lo llama ya con los datos (-Ip, -Usuario, -Puerto, -Dominio, -NoCompilar).
param([string]$Ip, [string]$Usuario, [string]$Puerto, [string]$Dominio, [switch]$Publico, [switch]$NoCompilar, [switch]$Solo443)
$ErrorActionPreference = 'Stop'

$ip = if ($Ip) { $Ip } else { Read-Host 'IP o nombre del servidor' }
if (-not $ip) { throw 'Falta la IP' }
$usuario = if ($Usuario) { $Usuario } else { Read-Host 'Usuario (Enter = root)' }
if (-not $usuario) { $usuario = 'root' }
$puerto = if ($Puerto) { $Puerto } else { Read-Host 'Puerto de la aplicación en el servidor (Enter = 8082; que esté libre)' }
if (-not $puerto) { $puerto = '8082' }
if ($puerto -notmatch '^\d{2,5}$') { throw 'Puerto no válido' }
$interactivo = -not $PSBoundParameters.ContainsKey('Ip')   # con parámetros no se pregunta nada que falte: se usan los valores por defecto
$publico = if (-not $interactivo) { [bool]$Publico } else { (Read-Host '¿Abrirla al público para pruebas externas? (s/N; N = solo por túnel SSH)') -match '^[sSyY]' }
$dominio = if (-not $interactivo) { $Dominio } else { Read-Host 'Dominio para HTTPS con Caddy (Enter = sin HTTPS; debe apuntar ya a la IP, con los puertos 80 y 443 libres)' }
if ($dominio -and $dominio -notmatch '^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') { throw 'Dominio no válido' }
$prep = if (-not $interactivo) { -not $NoCompilar } else { (Read-Host '¿Compilar de nuevo antes de subir? (S/n)') -notmatch '^[nN]' }

$aqui = $PSScriptRoot
if ($prep) { & "$aqui\preparar.ps1" | Out-Null; Write-Host 'Compilado.' }
if (-not (Test-Path "$aqui\web\index.html")) { throw 'Falta deploy\web\index.html: ejecuta preparar.ps1' }

# con HTTPS la aplicación queda privada y solo Caddy la publica
$enlace = if ($publico -and -not $dominio) { '0.0.0.0' } else { '127.0.0.1' }
$dir = '/opt/apps/avatar3d'
$apex = $dominio -match '^[^.]+\.[A-Za-z]{2,}$'
$caddyfile = if ($apex) { './Caddyfile.apex' } else { './Caddyfile' }
$http80 = '80:80'
$extra = ''
if ($Solo443 -and $dominio) {
  # Caddyfile.generado: sin redirección de http y con el certificado pedido solo por el 443 (el 80 lo tiene otra aplicación)
  $tls = "  tls {`n    issuer acme {`n      disable_http_challenge`n    }`n  }`n"
  $www = if ($apex) { "`nwww.$dominio {`n$tls  redir https://$dominio{uri} permanent`n}`n" } else { '' }
  $txt = "{`n  auto_https disable_redirects`n}`n$dominio {`n$tls  encode zstd gzip`n  header Strict-Transport-Security `"max-age=31536000`"`n  reverse_proxy avatar3d:80`n}`n$www"
  [IO.File]::WriteAllText("$aqui\Caddyfile.generado", $txt.Replace("`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
  $caddyfile = './Caddyfile.generado'; $http80 = '127.0.0.1:18080:80'; $extra = ' Caddyfile.generado'   # el 80 del contenedor no se publica
}
$remoto = @(
  'set -e',
  'S=; if [ $(id -u) -ne 0 ]; then S=sudo; fi',
  "mkdir -p $dir",
  "rm -rf $dir/web $dir/backend",
  "tar -xf - -C $dir",
  "cd $dir",
  "mkdir -p datos_jugadores; `$S chown 1000:1000 datos_jugadores",   # el contenedor del servidor corre como el usuario 1000
  "[ -s bd_clave ] || (umask 077; head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n' > bd_clave)",   # clave de la base: se crea una vez y se conserva (la base ya la tiene guardada)
  "[ -f smtp.env ] || (umask 077; touch smtp.env)",   # datos del correo: se rellenan a mano una vez (LEEME.txt); vacío = los correos solo se anotan en el registro del servidor
  "[ -f google.env ] || touch google.env",   # Client ID de Google (deploy\google.ps1); vacío = sin Google
  "`$S env BD_CLAVE=`$(cat bd_clave) AVATAR3D_URL=$(if ($dominio) { 'https://' + $dominio }) PUERTO=$puerto ENLACE=$enlace DOMINIO=$dominio CADDYFILE=$caddyfile HTTP80=$http80 docker compose $(if ($dominio) { '--profile https ' })up -d --build --force-recreate",
  $(if ($dominio) { "if command -v ufw >/dev/null 2>&1; then $(if (-not $Solo443) { '$S ufw allow 80/tcp; ' })`$S ufw allow 443/tcp; fi" } else { 'true' }),
  $(if ($publico) { "if command -v ufw >/dev/null 2>&1; then `$S ufw allow $puerto/tcp; fi" } else { 'true' }),
  "`$S docker exec avatar3d-api python catalogo.py importar /app/catalogo",   # carga o actualiza los modelos del mercado (idempotente)
  "`$S docker ps --filter name=avatar3d-web --format '{{.Names}} {{.Status}} {{.Ports}}'"
) -join '; '

Write-Host "Subiendo a ${usuario}@${ip} (puerto $puerto, $(if ($publico) { 'público' } else { 'privado' })). Te pedirá la clave una vez..."
# La tubería va por cmd para que tar -> ssh sea binaria (la de PowerShell 5.1 la estropearía)
cmd /c "tar -cf - -C `"$aqui`" web backend docker-compose.yml nginx.conf Caddyfile Caddyfile.apex$extra | ssh ${usuario}@${ip} `"$remoto`""
if ($LASTEXITCODE -ne 0) { throw "Falló la subida (código $LASTEXITCODE)" }

if ($dominio) { Write-Host "`nListo: https://$dominio  (el certificado se pide al primer acceso; tarda unos segundos)" }
elseif ($publico) { Write-Host "`nListo: http://${ip}:$puerto  y  http://${ip}:$puerto/datos/" }
else { Write-Host "`nListo (privado). Túnel:  ssh -L ${puerto}:localhost:${puerto} ${usuario}@${ip}   y abre http://localhost:$puerto" }
