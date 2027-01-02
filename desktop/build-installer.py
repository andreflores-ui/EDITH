"""Build a single Windows CMD installer from the checked-in application files."""
import base64, hashlib, io, pathlib, sys, textwrap, zipfile
root=pathlib.Path(__file__).resolve().parent.parent
out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'Instalar_JARVIS.cmd'
paths=['index.html','local.js','router.mjs','spreadsheet.mjs','armor.mjs','cinema.mjs','desktop/server.mjs','desktop/setup.ps1']
buffer=io.BytesIO()
with zipfile.ZipFile(buffer,'w',zipfile.ZIP_DEFLATED) as archive:
    for path in paths:
        archive.write(root/path,'bundled/'+path)
    for path in ['installer.ps1','launch.ps1','update.mjs','jarvis.ico']:
        archive.write(root/'desktop'/path,path)
payload=buffer.getvalue()
digest=hashlib.sha256(payload).hexdigest()
# The CMD reads only the payload after the exact marker, verifies its digest,
# extracts to a fresh temporary directory and runs the visible installer.
command=(
    "$ErrorActionPreference='Stop'; "
    "$lines=[IO.File]::ReadAllLines($env:JARVIS_INSTALLER); "
    "$i=[Array]::IndexOf($lines,'::JARVIS_PAYLOAD_BEGIN::'); "
    "if($i -lt 0){throw 'Pacote invalido'}; "
    "$bytes=[Convert]::FromBase64String(($lines[($i+1)..($lines.Length-1)] -join '')); "
    "$h=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)).Replace('-','').ToLowerInvariant(); "
    "if($h -ne '"+digest+"'){throw 'Pacote corrompido'}; "
    "$dir=Join-Path ([IO.Path]::GetTempPath()) ('JARVIS-'+[Guid]::NewGuid().ToString('N')); "
    "New-Item -ItemType Directory -Path $dir | Out-Null; "
    "try { $zip=Join-Path $dir 'payload.zip'; [IO.File]::WriteAllBytes($zip,$bytes); "
    "Expand-Archive -LiteralPath $zip -DestinationPath (Join-Path $dir 'files'); "
    "$p=Join-Path $dir 'files\\installer.ps1'; "
    "$proc=Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList ('-NoLogo -NoProfile -ExecutionPolicy Bypass -File '+[char]34+$p+[char]34) -Wait -PassThru -NoNewWindow; "
    "$code=$proc.ExitCode } finally { Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue }; exit $code"
)
header=['@echo off','setlocal','title Instalador JARVIS','set "JARVIS_INSTALLER=%~f0"','powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "'+command+'"','if errorlevel 1 (','  echo.','  echo Instalacao interrompida. Confira a mensagem acima.','  pause',')','exit /b','::JARVIS_PAYLOAD_BEGIN::']
lines=header+textwrap.wrap(base64.b64encode(payload).decode(),120)
out.parent.mkdir(parents=True,exist_ok=True)
out.write_bytes(('\r\n'.join(lines)+'\r\n').encode('ascii'))
# Validate the delivered bytes using the same marker and digest.
parts=out.read_text('ascii').splitlines()
raw=base64.b64decode(''.join(parts[parts.index('::JARVIS_PAYLOAD_BEGIN::')+1:]),validate=True)
assert hashlib.sha256(raw).hexdigest()==digest
with zipfile.ZipFile(io.BytesIO(raw)) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist())=={'bundled/'+p for p in paths}|{'installer.ps1','launch.ps1','update.mjs','jarvis.ico'}
print(f'{out}: {out.stat().st_size} bytes; SHA256 payload {digest}; 12 verified members')
