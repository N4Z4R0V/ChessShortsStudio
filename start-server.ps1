# Local static server (the app uses ES modules, so it does not work from file://).
# Usage: .\start-server.ps1  then open http://localhost:8080/
param([int]$Port = 8080)
Add-Type -AssemblyName System.Web
$root = $PSScriptRoot
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Chess Shorts Studio: http://localhost:$Port/  (Ctrl+C to stop)"
Start-Process "http://localhost:$Port/"
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.mp3'='audio/mpeg'; '.wav'='audio/wav'; '.svg'='image/svg+xml'; '.wasm'='application/wasm'; '.png'='image/png'; '.webmanifest'='application/manifest+json'; '.json'='application/json' }
try {
    while ($l.IsListening) {
        $c = $l.GetContext()
        $p = [System.Web.HttpUtility]::UrlDecode($c.Request.Url.AbsolutePath)
        if ($p -eq '/') { $p = '/index.html' }
        $f = Join-Path $root ($p.TrimStart('/') -replace '/', '\')
        if ((Test-Path $f -PathType Leaf) -and $f.StartsWith($root)) {
            $ext = [System.IO.Path]::GetExtension($f).ToLower()
            $c.Response.ContentType = $(if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' })
            $b = [System.IO.File]::ReadAllBytes($f)
            $c.Response.OutputStream.Write($b, 0, $b.Length)
        } else { $c.Response.StatusCode = 404 }
        $c.Response.Close()
    }
} finally { $l.Stop() }
