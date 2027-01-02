# Requires Windows 10/11 x64. Does not change the global execution policy.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'Continue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root = Join-Path $env:LOCALAPPDATA 'JARVIS'
$runtime = Join-Path $root 'node'
$model = 'llama3.2:1b'
$env:OLLAMA_HOST = '127.0.0.1:11434'
New-Item -ItemType Directory -Force -Path $root | Out-Null
function Find-Ollama {
    $cmd = Get-Command ollama.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($p in @((Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'),(Join-Path $env:ProgramFiles 'Ollama\ollama.exe'))) {
        if (Test-Path $p) { return $p }
    }
}
function Get-LocalModels {
    try { return Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 4 } catch { return $null }
}
try {
    Write-Host "JARVIS / LLAMA 3.2 1B" -ForegroundColor Cyan
    if (-not [Environment]::Is64BitOperatingSystem) { throw 'E necessario Windows de 64 bits.' }
    $ollama = Find-Ollama
    if (-not $ollama) {
        Write-Host 'Primeira instalacao: Ollama oficial e o modelo precisam ser baixados. O programa e o modelo ficam no computador; nao no cache do Chrome.'
        $confirm = Read-Host 'Baixar e abrir o instalador oficial Ollama? (S/N)'
        if ($confirm -notmatch '^[sS]$') { exit 1 }
        $setup = Join-Path $root 'OllamaSetup.exe'
        Invoke-WebRequest -Uri 'https://ollama.com/download/OllamaSetup.exe' -OutFile $setup -UseBasicParsing
        $signature = Get-AuthenticodeSignature $setup
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Ollama') {
            Write-Host 'A assinatura do instalador nao foi validada como Ollama. Instalacao automatica cancelada.' -ForegroundColor Yellow
            Start-Process 'https://ollama.com/download/windows'
            Read-Host 'Instale pelo site oficial e pressione Enter'
        } else {
            Start-Process -FilePath $setup -Wait
        }
        $ollama = Find-Ollama
        if (-not $ollama) { throw 'Ollama nao encontrado. Finalize a instalacao oficial e abra este iniciador novamente.' }
        Remove-Item $setup -Force -ErrorAction SilentlyContinue
    }
    $node = Join-Path $runtime 'node.exe'
    if (-not (Test-Path $node)) {
        Write-Host 'Preparando o motor do JARVIS (uma vez)...'
        $base = 'https://nodejs.org/dist/latest-v22.x/'
        $checks = (Invoke-WebRequest -Uri ($base+'SHASUMS256.txt') -UseBasicParsing).Content
        if ($checks -is [byte[]]) { $checks = [Text.Encoding]::UTF8.GetString($checks) }
        $match = [regex]::Match($checks,'(?m)^([0-9a-f]{64})\s+(node-v22\.\d+\.\d+-win-x64\.zip)\s*$')
        if (-not $match.Success) { throw 'Nao consegui verificar o pacote oficial Node.js.' }
        $archive = Join-Path $root $match.Groups[2].Value
        Invoke-WebRequest -Uri ($base+$match.Groups[2].Value) -OutFile $archive -UseBasicParsing
        if ((Get-FileHash $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $match.Groups[1].Value) { throw 'O download Node.js nao passou na verificacao SHA-256.' }
        $temp = Join-Path $root ('node-staging-'+[Guid]::NewGuid().ToString('N'))
        Expand-Archive -Path $archive -DestinationPath $temp
        $source = Get-ChildItem -Path $temp -Directory | Select-Object -First 1
        if (-not (Test-Path (Join-Path $source.FullName 'node.exe'))) { throw 'Pacote Node.js invalido.' }
        if (Test-Path $runtime) { Remove-Item $runtime -Recurse -Force }
        Move-Item $source.FullName $runtime
        Remove-Item $temp -Recurse -Force
        Remove-Item $archive -Force
    }
    $tags = Get-LocalModels
    if (-not $tags) {
        Write-Host 'Iniciando motor Ollama local...'
        Start-Process -FilePath $ollama -ArgumentList 'serve' -WindowStyle Minimized
        for ($i=0; $i -lt 30 -and -not $tags; $i++) { Start-Sleep -Seconds 1; $tags = Get-LocalModels }
        if (-not $tags) { throw 'Ollama nao iniciou. Verifique a instalacao e tente novamente.' }
    }
    if (-not ($tags.models | Where-Object { $_.name -eq $model -or $_.model -eq $model })) {
        Write-Host 'Llama 3.2 1B ainda nao foi instalado. Download inicial de aproximadamente 1,3 GB; depois ficara salvo no Ollama.'
        $confirm = Read-Host 'Instalar o modelo agora? (S/N)'
        if ($confirm -notmatch '^[sS]$') { exit 1 }
        & $ollama pull $model
        if ($LASTEXITCODE -ne 0) { throw 'Download nao concluido. Abra o iniciador novamente para retomar.' }
        $tags = Get-LocalModels
        if (-not ($tags.models | Where-Object { $_.name -eq $model -or $_.model -eq $model })) { throw 'O modelo nao foi encontrado depois do download.' }
    } else {
        Write-Host 'Modelo encontrado. Nenhum download de pesos necessario.' -ForegroundColor Green
    }
    # Native Piper is installed once, separately from the app and the Ollama models.
    $voice = Join-Path $root 'voice-v1'
    $voiceExe = Join-Path $voice 'runtime\piper.exe'
    $voiceModel = Join-Path $voice 'pt_BR-faber-medium.onnx'
    if ((Test-Path $voiceExe) -and (Test-Path $voiceModel) -and (Test-Path ($voiceModel+'.json'))) {
        Write-Host 'Voz neural local encontrada. Nenhum download necessario.' -ForegroundColor Green
    } else {
        $stage = Join-Path $root ('voice-staging-'+[Guid]::NewGuid().ToString('N'))
        try {
            Write-Host 'Preparando a nova voz neural do JARVIS (uma vez, cerca de 86 MB)...' -ForegroundColor Cyan
            New-Item -ItemType Directory -Path $stage -Force | Out-Null
            $archive = Join-Path $stage 'piper.zip'
            $unpacked = Join-Path $stage 'unpacked'
            Invoke-WebRequest -Uri 'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip' -OutFile $archive -UseBasicParsing -TimeoutSec 180
            if ((Get-Item $archive).Length -ne 22477236) { throw 'Pacote de voz incompleto.' }
            Expand-Archive -Path $archive -DestinationPath $unpacked
            $exe = Get-ChildItem -Path $unpacked -Recurse -File -Filter 'piper.exe' | Select-Object -First 1
            if (-not $exe) { throw 'Motor de voz nao encontrado.' }
            $payload = Join-Path $stage 'payload'
            New-Item -ItemType Directory -Path $payload | Out-Null
            Copy-Item -LiteralPath $exe.Directory.FullName -Destination (Join-Path $payload 'runtime') -Recurse
            $base = 'https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx'
            $weights = Join-Path $payload 'pt_BR-faber-medium.onnx'
            Invoke-WebRequest -Uri $base -OutFile $weights -UseBasicParsing -TimeoutSec 180
            if ((Get-FileHash $weights -Algorithm SHA256).Hash.ToLowerInvariant() -ne '858555e3a064209c57088fe6bd70c4c3dc54d03eaa00c45d5ecaf43a33f95aa7') { throw 'A voz nao passou na verificacao SHA-256.' }
            Invoke-WebRequest -Uri ($base+'.json') -OutFile ($weights+'.json') -UseBasicParsing -TimeoutSec 60
            $config = Get-Content -LiteralPath ($weights+'.json') -Raw | ConvertFrom-Json
            if (-not $config.audio.sample_rate -or -not $config.phoneme_id_map) { throw 'Configuracao da voz invalida.' }
            if (Test-Path $voice) { Remove-Item -LiteralPath $voice -Recurse -Force }
            Move-Item -LiteralPath $payload -Destination $voice
            Write-Host 'Voz neural instalada no computador.' -ForegroundColor Green
        } catch {
            Write-Host ('Voz neural nao instalada; JARVIS abrira com a voz do Windows. '+$_.Exception.Message) -ForegroundColor Yellow
        } finally {
            if (Test-Path $stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
        }
    }
    Write-Host 'Abrindo o JARVIS. Nao feche esta janela durante o uso.' -ForegroundColor Cyan
    & $node (Join-Path $PSScriptRoot 'server.mjs')
    exit $LASTEXITCODE
} catch {
    Write-Host ('Falha: '+$_.Exception.Message) -ForegroundColor Red
    exit 1
}
