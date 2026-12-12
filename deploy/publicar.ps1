# Publica Avatar 3D en un dominio con HTTPS, de principio a fin:
#   1) comprueba por SSH los puertos 80 y 443 del VPS: libres, o de nuestro Caddy; si el 80 es de otra aplicación pero el 443 está libre, usa el modo «solo 443»
#   2) te dice qué registros DNS poner en Hostinger y espera a que propaguen (no se pueden cambiar desde aquí: haría falta una clave de su API)
#   3) compila, sube y arranca (deploy\subir.ps1)
#   4) espera al certificado y verifica desde fuera: HTTPS, HSTS, redirección de www, administrador cerrado, API protegida, imagen para compartir
# Nada se guarda. SSH pide la clave dos veces (una para comprobar los puertos y otra para subir).
#   Uso:  powershell -File deploy\publicar.ps1                       (dominio oriontales.com, VPS 72.62.177.15, usuario root, puerto interno 8082)
#         -Ip, -Usuario y -Puerto cambian esos valores por defecto
#         powershell -File deploy\publicar.ps1 -Dominio otro.com -ProbarCuenta
# -ProbarCuenta crea una cuenta real «prueba_xxxx» en producción (con el correo admin+prueba_xxxx@<dominio>, que llega al buzón del administrador) para comprobar que la cookie de sesión sale «Secure». Se borra con deploy\cuentas.ps1 -Borrar prueba_.
param([string]$Dominio = 'oriontales.com', [string]$Ip = '72.62.177.15', [string]$Usuario = 'root', [string]$Puerto = '8082', [switch]$ProbarCuenta, [switch]$NoCompilar, [int]$EsperaMin = 30)
$ErrorActionPreference = 'Stop'
$aqui = $PSScriptRoot
if ($Dominio -notmatch '^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') { throw 'Dominio no válido' }
$apex = $Dominio -match '^[^.]+\.[A-Za-z]{2,}$'
$nombres = @($Dominio) + $(if ($apex) { "www.$Dominio" })
function Paso($n, $t) { Write-Host "`n[$n/4] $t" -ForegroundColor Cyan }
function Falla($t) { Write-Host "  ✗ $t" -ForegroundColor Red }
function Bien($t) { Write-Host "  ✓ $t" -ForegroundColor Green }

$ip = $Ip; $usuario = $Usuario; $puerto = $Puerto   # por defecto: nuestro VPS (cambiar con -Ip, -Usuario y -Puerto)
if ($ip -notmatch '^\d{1,3}(\.\d{1,3}){3}$') { throw 'Hace falta la IP numérica del VPS (es la que irá en el DNS)' }

# ── 1 · puertos ──
Paso 1 'Puertos 80 y 443 del VPS (te pedirá la clave SSH)'
$remoto = "ss -tln | grep -E '[:.](80|443)\s'; docker ps --format '{{.Names}}' 2>/dev/null | grep -x avatar3d-https; docker port avatar3d-https 2>/dev/null | sed 's/^/PUERTO /'; docker ps --format '{{.Names}} {{.Ports}}' 2>/dev/null | grep -E '(0\.0\.0\.0|\[::\]):80->' | grep -v '^avatar3d-https ' | sed 's/^/OTRO80 /'"
$salida = @(ssh "${usuario}@${ip}" $remoto)
$propio = [bool]($salida | Where-Object { $_ -eq 'avatar3d-https' })
$escucha = @($salida | Where-Object { $_ -match 'LISTEN' })
$o80 = [bool]($escucha | Where-Object { $_ -match '[:.]80\s' }) -or [bool]($salida | Where-Object { $_ -match '^OTRO80 ' }); $o443 = [bool]($escucha | Where-Object { $_ -match '[:.]443\s' })
$caddy80 = [bool]($salida | Where-Object { $_ -match '^PUERTO 80/tcp -> (0\.0\.0\.0|::|\[::\]):80\s*$' })     # solo cuenta si el 80 del VPS es nuestro (en modo solo-443 el 80 del contenedor va a 127.0.0.1:18080, que no lo ocupa)
if ($o443 -and -not $propio) {
  Falla 'Hay algo escuchando en el 443:'; $escucha | Where-Object { $_ -match '[:.]443\s' } | ForEach-Object { Write-Host "    $_" }
  Write-Host '  Caddy necesita el 443. Hay que poner un solo proxy delante de todas las aplicaciones; no sigo.' -ForegroundColor Yellow
  exit 1
}
$solo443 = $o80 -and -not ($propio -and $caddy80)
if ($solo443) { Bien 'El 443 está libre. El 80 lo usa otra aplicación del VPS: Caddy trabajará solo en el 443 (certificado por TLS-ALPN) y http://' + $Dominio + ' no redirigirá a https (caerá en esa otra aplicación).' }
else { Bien $(if ($propio) { 'Los puertos los usa nuestro Caddy de una subida anterior: se actualiza.' } else { 'Libres.' }) }

# ── 2 · DNS ──
Paso 2 "DNS: $($nombres -join ' y ') deben apuntar a $ip"
Write-Host "  En Hostinger → Dominios → $Dominio → DNS: deja un registro A por nombre apuntando a $ip y borra los A/CNAME anteriores de esos nombres." -ForegroundColor Yellow
Write-Host '  (Antes de borrar, apunta los valores viejos por si quieres volver atrás. No toques los MX ni los TXT del correo.)' -ForegroundColor Yellow
$limite = (Get-Date).AddMinutes($EsperaMin)
do {
  $falta = @()
  foreach ($n in $nombres) {
    $r = @(Resolve-DnsName $n -Type A -DnsOnly -NoHostsFile -ErrorAction SilentlyContinue | Where-Object Type -eq 'A' | ForEach-Object IPAddress)
    if (-not ($r.Count -eq 1 -and $r[0] -eq $ip)) { $falta += "$n → $(if ($r) { $r -join ',' } else { 'sin A' })" }
  }
  if ($falta) {
    if ((Get-Date) -gt $limite) { Falla "Tras $EsperaMin min el DNS no apunta aún a ${ip}: $($falta -join '; ')"; exit 1 }
    Write-Host "  esperando… $($falta -join ' | ')"; Start-Sleep 20
  }
} while ($falta)
Bien 'El DNS ya apunta al VPS.'

# ── 3 · subir ──
Paso 3 'Compilar, subir y arrancar (te pedirá la clave SSH otra vez)'
& "$aqui\subir.ps1" -Ip $ip -Usuario $usuario -Puerto $puerto -Dominio $Dominio -NoCompilar:$NoCompilar -Solo443:$solo443
if ($LASTEXITCODE -ne 0 -and $null -ne $LASTEXITCODE) { throw 'Falló la subida' }

# ── 4 · verificación desde fuera ──
Paso 4 'Esperando al certificado y verificando (hasta 3 min)'
$base = "https://$Dominio"
$fin = (Get-Date).AddMinutes(3); $vivo = $false
while ((Get-Date) -lt $fin) { & curl.exe -s -o NUL --max-time 10 "$base/api/salud"; if ($LASTEXITCODE -eq 0) { $vivo = $true; break }; Start-Sleep 8 }
if (-not $vivo) { Falla "No responde por HTTPS. En el VPS:  docker logs avatar3d-https --tail 40   (casi siempre es el DNS o el puerto 80)"; exit 1 }
$fallos = 0
function Prueba($t, [bool]$ok, $det = '') { if ($ok) { Bien $t } else { Falla "$t $det"; $script:fallos++ } }
$salud = (& curl.exe -s "$base/api/salud") | ConvertFrom-Json
Prueba 'HTTPS con certificado válido (sin -k)' ($salud.ok -eq $true)
Prueba 'Modo administrador cerrado (admin = false)' ($salud.admin -eq $false) "(admin=$($salud.admin))"
$verLocal = (Get-Content "$aqui\backend\VERSION" -Raw -ErrorAction SilentlyContinue)
Prueba 'El servidor corre la version recien subida' ($verLocal -and $salud.version -eq $verLocal.Trim()) "(servidor: $($salud.version); subida: $($verLocal.Trim()); si no coinciden, la imagen no se reconstruyo)"
# recién recreados los contenedores, la primera respuesta puede ser un error de paso: se reintenta unos segundos hasta ver un 200
$cab = ''
for ($i = 0; $i -lt 10; $i++) {
  $cab = (& curl.exe -sI "$base/") -join "`n"
  if ($cab -match '^HTTP/\S+ 200') { break }
  Start-Sleep -Seconds 3
}
Prueba 'HSTS activo' ($cab -match '(?i)strict-transport-security')
Prueba 'Cabeceras de seguridad (nosniff, X-Frame-Options)' ($cab -match '(?i)x-content-type-options: nosniff' -and $cab -match '(?i)x-frame-options')
$cod = & curl.exe -s -o NUL -w '%{http_code}' "$base/api/yo/inventario"
Prueba 'Inventario sin sesión rechazado (401)' ($cod -eq '401') "(código $cod)"
if (-not $solo443) {
  $cod = & curl.exe -s -o NUL -w '%{http_code}' --max-time 15 "http://$Dominio/"
  Prueba 'HTTP redirige a HTTPS' ($cod -in '301', '308') "(código $cod)"
} else { Write-Host '  · http:// no se comprueba: el 80 es de otra aplicación (modo solo 443).' }
if ($apex) {
  $c = "$(& curl.exe -sI "https://www.$Dominio/" | Select-String -Pattern '(?i)^location:')"
  Prueba "www redirige a $Dominio" ($c -match [regex]::Escape("https://$Dominio")) "($c)"
}
$cod = & curl.exe -s -o NUL -w '%{http_code}' "$base/og.png"
Prueba 'Imagen para compartir (og.png)' ($cod -eq '200') "(código $cod)"
# El JSON va por archivo: Windows PowerShell 5.1 pierde las comillas dobles al pasar argumentos a un programa externo (el servidor recibiría JSON roto)
function PostJson($url, $objeto, $opciones) {
  $tmp = New-TemporaryFile
  try {
    [IO.File]::WriteAllText($tmp.FullName, ($objeto | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding $false))
    return & curl.exe -s @opciones -X POST -H 'Content-Type: application/json' --data-binary "@$($tmp.FullName)" $url
  } finally { Remove-Item $tmp.FullName -ErrorAction SilentlyContinue }
}
$cod = PostJson "$base/api/cuentas/entrar" @{ nombre = 'nadie_xx'; clave = 'clavefalsa99' } @('-o', 'NUL', '-w', '%{http_code}')
Prueba 'Entrar con datos falsos da 401' ($cod -eq '401') "(código $cod)"
if ($ProbarCuenta) {
  $n = 'prueba_' + (Get-Random -Maximum 99999)
  $h = (PostJson "$base/api/cuentas/registro" @{ nombre = $n; correo = "admin+$n@$Dominio"; clave = "secreta-$(Get-Random)" } @('-i')) -join "`n"
  Prueba "Cuenta $n creada" ($h -match 'HTTP/\S+ 201') "(respuesta: $(($h -split "`n")[0]))"
  Prueba 'Cookie de sesión HttpOnly + Secure + SameSite' ($h -match '(?i)set-cookie: avatar3d_sesion=[^\n]*HttpOnly' -and $h -match '(?i)set-cookie:[^\n]*Secure' -and $h -match '(?i)SameSite')
}
if ($fallos) { Write-Host "`n$fallos comprobación(es) fallaron." -ForegroundColor Red; exit 1 }
Write-Host "`nPublicado: $base" -ForegroundColor Green
Write-Host 'Pendiente a mano: probar crear cuenta y entrar en el navegador, y la vista previa al compartir (por ejemplo pegando el enlace en un chat).'
