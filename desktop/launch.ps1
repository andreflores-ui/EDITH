# Stable launcher; updates never replace the user's profile or Ollama models.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
try {
    $node = Join-Path $root 'node\node.exe'
    $pointer = Join-Path $root 'current.txt'
    if (Test-Path $node) {
        Write-Host 'Verificando atualizacoes do JARVIS...' -ForegroundColor Cyan
        & $node (Join-Path $root 'update.mjs')
    }
    $version = (Get-Content -LiteralPath $pointer -Raw).Trim()
    if ($version -ne 'bundled' -and $version -notmatch '^[a-f0-9]{40}$') { throw 'Versao local invalida.' }
    $script = Join-Path (Join-Path (Join-Path $root 'app') $version) 'desktop\setup.ps1'
    if (-not (Test-Path -LiteralPath $script)) { throw 'Arquivos do JARVIS ausentes. Execute o instalador novamente.' }
    & $script
    exit $LASTEXITCODE
} catch {
    Write-Host ('Falha: '+$_.Exception.Message) -ForegroundColor Red
    Read-Host 'Pressione Enter para fechar'
    exit 1
}
