param([ValidateRange(1024,65535)][int]$Port = 8080)
$siteRoot = [IO.Path]::GetFullPath($PSScriptRoot)
$rootPrefix = $siteRoot.TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
$types = @{
  '.html'='text/html; charset=utf-8'
  '.css'='text/css; charset=utf-8'
  '.js'='text/javascript; charset=utf-8'
  '.json'='application/json; charset=utf-8'
  '.svg'='image/svg+xml'
  '.png'='image/png'
  '.woff2'='font/woff2'
  '.woff'='font/woff'
  '.ttf'='font/ttf'
  '.txt'='text/plain; charset=utf-8'
  '.md'='text/plain; charset=utf-8'
}
$http = [Net.HttpListener]::new()
$http.Prefixes.Add("http://localhost:$Port/")
$http.Start()
Write-Output "QUABLA http://localhost:$Port/"
try {
  while ($http.IsListening) {
    $context = $http.GetContext()
    $response = $context.Response
    try {
      if ($context.Request.HttpMethod -notin 'GET','HEAD') {
        $response.StatusCode = 405
        continue
      }
      $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $path) { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath([IO.Path]::Combine($rootPrefix,$path))
      if (-not $file.StartsWith($rootPrefix,[StringComparison]::OrdinalIgnoreCase) -or -not [IO.File]::Exists($file)) {
        $response.StatusCode = 404
        continue
      }
      $extension = [IO.Path]::GetExtension($file)
      if (-not $types.ContainsKey($extension)) {
        $response.StatusCode = 404
        continue
      }
      $response.Headers['X-Content-Type-Options'] = 'nosniff'
      $response.ContentType = $types[$extension]
      $bytes = [IO.File]::ReadAllBytes($file)
      $response.ContentLength64 = $bytes.Length
      if ($context.Request.HttpMethod -eq 'GET') {
        $response.OutputStream.Write($bytes,0,$bytes.Length)
      }
    } catch {
      $response.StatusCode = 500
    } finally {
      $response.Close()
    }
  }
} finally {
  $http.Close()
}
