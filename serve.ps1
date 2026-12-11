param([ValidateRange(1024, 65535)][int]$Port = 8080)

& node (Join-Path $PSScriptRoot 'scripts/serve.mjs') --port $Port
exit $LASTEXITCODE
