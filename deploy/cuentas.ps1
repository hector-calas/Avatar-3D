# Lista las cuentas de la base de datos del VPS (solo lectura; nunca muestra claves ni tokens).
#   powershell -File deploy\cuentas.ps1 [-Cuenta nombre_o_codigo[,otro]] [-Borrar prefijo_[,otro_]]
# Muestra: cuentas (codigo, nombre, correo, si esta confirmado, alta, estado), totales y objetos por propietario.
# -Cuenta <nombre o codigo J-XXXXXXXX> borra esa cuenta (nombre exacto, sin distinguir mayusculas) con su clave, sesiones y objetos.
# -Borrar <prefijos> borra las cuentas cuyo nombre empiece por esos prefijos (para limpiar las de prueba). Los dos piden escribir SI.
# El guion viaja por la entrada estandar de `ssh ... bash -s`. SSH pide la clave del VPS una vez.
param([string[]]$Cuenta = @(), [string[]]$Borrar = @(), [string]$Ip = '72.62.177.15', [string]$Usuario = 'root', [string]$Puerto = '22')
$ErrorActionPreference = 'Stop'
$psql = 'docker exec -i avatar3d-db psql -U avatar3d -P pager=off'
$guion = @"
set -e
$psql -c "SELECT codigo, nombre, correo, correo_verificado AS confirmado, to_char(to_timestamp(creada),'YYYY-MM-DD HH24:MI') AS alta, estado FROM cuentas ORDER BY creada" < /dev/null
$psql -c "SELECT (SELECT count(*) FROM cuentas) AS cuentas, (SELECT count(*) FROM cuentas WHERE correo_verificado) AS confirmadas, (SELECT count(*) FROM sesiones) AS sesiones, (SELECT count(*) FROM objetos) AS objetos" < /dev/null
$psql -c "SELECT propietario, count(*) AS objetos FROM objetos GROUP BY propietario ORDER BY 2 DESC" < /dev/null
"@
$cond = $null; $quien = $null
if ($Cuenta.Count -gt 0) {
  foreach ($c in $Cuenta) { if ($c -notmatch '^[A-Za-z0-9_-]{3,24}$') { throw "Nombre o codigo no valido: $c" } }
  $cond = ($Cuenta | ForEach-Object { "lower(nombre) = lower('$_') OR codigo = upper('$_')" }) -join ' OR '
  $quien = "las cuentas: $($Cuenta -join ', ')"
} elseif ($Borrar.Count -gt 0) {
  foreach ($p in $Borrar) { if ($p -notmatch '^[A-Za-z0-9_]+$') { throw "Prefijo no valido: $p" } }
  $cond = ($Borrar | ForEach-Object { "nombre LIKE '" + ($_ -replace '_', '\_') + "%'" }) -join ' OR '
  $quien = "todas las cuentas cuyo nombre empiece por: $($Borrar -join ', ')"
}
if ($cond) {
  $r = Read-Host "Se borraran $quien y TODOS sus objetos (no se puede deshacer). Escribe SI para continuar"
  if ($r -ne 'SI') { throw 'Cancelado' }
  $del = "WITH c AS (DELETE FROM cuentas WHERE $cond RETURNING codigo, nombre), o AS (DELETE FROM objetos WHERE propietario IN (SELECT lower(codigo) FROM c) RETURNING 1) SELECT c.codigo, c.nombre, (SELECT count(*) FROM o) AS objetos_borrados_en_total FROM c"
  $guion += "`n" + $psql + ' -c "' + $del + '" < /dev/null' + "`n"
}
$tmp = New-TemporaryFile
try {
  [IO.File]::WriteAllText($tmp.FullName, ($guion -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
  cmd /c "type `"$($tmp.FullName)`" | ssh -p $Puerto ${Usuario}@${Ip} bash -s"
  if ($LASTEXITCODE -ne 0) { throw 'La consulta ha fallado: mira el mensaje de arriba.' }
} finally { Remove-Item $tmp.FullName -ErrorAction SilentlyContinue }
