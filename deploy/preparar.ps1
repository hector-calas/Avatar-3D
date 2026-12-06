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
  foreach ($c in 'Avatars', 'Escena', 'Piezas', 'Postura y posicion', 'Registros', 'ropa') {
    Copy-Item "$raiz\$c" "$PSScriptRoot\web\datos\$c" -Recurse
  }
  Get-ChildItem "$PSScriptRoot" -Recurse -File | Where-Object { $_.FullName -notlike '*\web\datos\*' } | Select-Object @{n='Archivo';e={$_.FullName.Substring($PSScriptRoot.Length+1)}}, Length
  $n = (Get-ChildItem "$PSScriptRoot\web\datos" -Recurse -File | Measure-Object).Count
  "+ $n archivos de datos en web\datos"
} finally { Pop-Location }
