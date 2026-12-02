$ErrorActionPreference='Stop'
$projectPath=Split-Path $PSScriptRoot -Parent
$exportPath=Join-Path $projectPath 'pruebas/exportaciones/build-propuesta-parallax'
if (-not (Test-Path -LiteralPath (Join-Path $exportPath 'index.html'))) { throw 'Falta exportar propuesta-platon-parallax.json a HTML5.' }
$baseUrl='http://127.0.0.1:8194/'
$ready=$false
try { $ready=(Invoke-WebRequest $baseUrl -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch {}
if (-not $ready) {
 $python=(Get-Command python -ErrorAction Stop).Source
 Start-Process -FilePath $python -ArgumentList @('-u','-m','http.server','8194','--bind','127.0.0.1','--directory',('"'+$exportPath+'"')) -WindowStyle Hidden
 for ($i=0;$i -lt 20;$i++) {
  Start-Sleep -Milliseconds 250
  try { $ready=(Invoke-WebRequest $baseUrl -UseBasicParsing -TimeoutSec 1).StatusCode -eq 200 } catch {}
  if ($ready) { break }
 }
}
if (-not $ready) { throw 'No se pudo abrir la prueba local en el puerto 8194.' }
Start-Process $baseUrl
