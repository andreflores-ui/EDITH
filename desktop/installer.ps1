# Per-user installation. No elevation or taskbar registry changes.
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'JARVIS'
New-Item -ItemType Directory -Force -Path $root | Out-Null
try {
    Write-Host 'Instalando JARVIS Desktop...' -ForegroundColor Cyan
    $app=Join-Path $root 'app'
    $bundled=Join-Path $app 'bundled'
    New-Item -ItemType Directory -Force -Path $app | Out-Null
    if (-not (Test-Path -LiteralPath $bundled)) {
        $stage=Join-Path $app ('install-'+[Guid]::NewGuid().ToString('N'))
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'bundled') -Destination $stage -Recurse
        Move-Item -LiteralPath $stage -Destination $bundled
    }
    $pointer=Join-Path $root 'current.txt'
    if (-not (Test-Path -LiteralPath $pointer)) { Set-Content -LiteralPath $pointer -Value 'bundled' -Encoding ASCII }
    foreach ($file in @('launch.ps1','update.mjs','jarvis.ico')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $root $file) -Force
    }
    $exe=Join-Path $root 'JARVIS.exe'
    # Build a Windows shortcut target locally, with a distinct app icon. Fall back to PowerShell if unavailable.
    if (-not (Test-Path -LiteralPath $exe)) {
        $source=@'
using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;
public static class JarvisLauncher {
    [STAThread] public static void Main() {
        try {
            string root=Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
            string ps=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell","v1.0","powershell.exe");
            var info=new ProcessStartInfo(ps,"-NoLogo -NoProfile -ExecutionPolicy Bypass -File \""+Path.Combine(root,"launch.ps1")+"\"");
            info.WorkingDirectory=root; info.UseShellExecute=true;
            Process.Start(info);
        } catch(Exception e) { MessageBox.Show(e.Message,"JARVIS"); }
    }
}
'@
        try {
            Add-Type -TypeDefinition $source -ReferencedAssemblies 'System.Windows.Forms.dll','System.dll' -OutputAssembly $exe -OutputType WindowsApplication -CompilerOptions ('/win32icon:"'+(Join-Path $root 'jarvis.ico')+'"')
        } catch { Write-Host 'Usando atalho de compatibilidade.' -ForegroundColor Yellow }
    }
    $shell=New-Object -ComObject WScript.Shell
    $start=[Environment]::GetFolderPath('Programs')
    $desktop=[Environment]::GetFolderPath('DesktopDirectory')
    foreach ($folder in @($start,$desktop)) {
        if (-not $folder -or -not (Test-Path $folder)) { continue }
        $shortcut=$shell.CreateShortcut((Join-Path $folder 'JARVIS.lnk'))
        if (Test-Path -LiteralPath $exe) { $shortcut.TargetPath=$exe }
        else {
            $shortcut.TargetPath=Join-Path $PSHOME 'powershell.exe'
            $shortcut.Arguments='-NoLogo -NoProfile -ExecutionPolicy Bypass -File "'+(Join-Path $root 'launch.ps1')+'"'
        }
        $shortcut.WorkingDirectory=$root
        $shortcut.IconLocation=(Join-Path $root 'jarvis.ico')+',0'
        $shortcut.Description='JARVIS - Assistente pessoal Llama 3.2 1B'
        $shortcut.Save()
    }
    Write-Host 'Atalhos JARVIS criados na area de trabalho e menu Iniciar.' -ForegroundColor Green
    Write-Host 'Para fixar na barra de tarefas: pesquise JARVIS no menu Iniciar, clique com o botao direito e escolha Fixar na barra de tarefas.'
    Write-Host 'A primeira abertura prepara o Ollama e o modelo se ainda nao estiverem instalados.'
    if (Test-Path -LiteralPath $exe) { Start-Process -FilePath $exe }
    else { Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList ('-NoLogo -NoProfile -ExecutionPolicy Bypass -File "'+(Join-Path $root 'launch.ps1')+'"') }
    exit 0
} catch {
    Write-Host ('Falha: '+$_.Exception.Message) -ForegroundColor Red
    Read-Host 'Pressione Enter para fechar'
    exit 1
}
