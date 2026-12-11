# Compila la aplicación y deja en deploy/web el index.html y los archivos de datos (avatares, escenas, piezas, posturas, registros y ropa).
# NO se copian los vídeos, la documentación, el código ni las herramientas.
# Qué se sube y cómo: ver deploy/LEEME.txt.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
Push-Location $raiz
try {
  npx cross-env SINGLE=1 vite build
  if ($LASTEXITCODE -ne 0) { throw 'El build falló' }
  New-Item -ItemType Directory -Force "$PSScriptRoot\web" | Out-Null
  Get-ChildItem "$PSScriptRoot\web" | Remove-Item -Recurse -Force
  New-Item -ItemType Directory -Force "$PSScriptRoot\web\datos" | Out-Null
  Copy-Item "$raiz\dist\index.html" "$PSScriptRoot\web\index.html"
  Copy-Item "$PSScriptRoot\assets\og.png" "$PSScriptRoot\web\og.png"   # imagen al compartir el enlace (tools/home/imagen_para_compartir.py)
  # servidor de inventarios: solo el código (los datos de los jugadores se quedan en el servidor)
  New-Item -ItemType Directory -Force "$PSScriptRoot\backend" | Out-Null
  Copy-Item "$raiz\backend\servidor.py", "$raiz\backend\requirements.txt", "$raiz\backend\Dockerfile" "$PSScriptRoot\backend"
  foreach ($c in 'Avatars', 'Escena', 'Piezas', 'Postura y posicion', 'Registros', 'ropa') {
    Copy-Item "$raiz\$c" "$PSScriptRoot\web\datos\$c" -Recurse
  }
  # índice de la biblioteca: web/datos/indice.json = [{ p: ruta, n: nombre, t: tipo }] (lo lee la aplicación para listar los ejemplos)
  $datos = "$PSScriptRoot\web\datos"
  $indice = foreach ($f in Get-ChildItem $datos -Recurse -File -Filter *.json) {
    $rel = $f.FullName.Substring($datos.Length + 1).Replace('\', '/')
    try { $j = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json } catch { continue }
    $t = if ($rel -like 'Avatars/*') { 'avatar' } else { [string]$j.type }
    if (-not $t) { continue }
    $n = if ($t -ne 'avatar' -and $j.name) { [string]$j.name } else { $f.BaseName }
    [pscustomobject]@{ p = $rel; n = $n; t = $t }
  }
  [IO.File]::WriteAllText("$datos\indice.json", (ConvertTo-Json -InputObject @($indice) -Compress), (New-Object Text.UTF8Encoding($false)))
  "+ indice.json con $(@($indice).Count) entradas"
  Get-ChildItem "$PSScriptRoot" -Recurse -File | Where-Object { $_.FullName -notlike '*\web\datos\*' } | Select-Object @{n='Archivo';e={$_.FullName.Substring($PSScriptRoot.Length+1)}}, Length
  $n = (Get-ChildItem "$PSScriptRoot\web\datos" -Recurse -File | Measure-Object).Count
  "+ $n archivos de datos en web\datos"
} finally { Pop-Location }
