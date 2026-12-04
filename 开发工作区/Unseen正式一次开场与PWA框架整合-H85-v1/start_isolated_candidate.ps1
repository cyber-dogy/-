param([ValidateSet(18846)][int]$Port=18846,[switch]$LogOnlineMetadata)
$ErrorActionPreference='Stop'
if($Port -ne 18846){throw 'H85 PWA only owns isolated18846; no service is stopped'}
$taskListeners=Get-NetTCPConnection -State Listen -ErrorAction Stop
if($taskListeners|Where-Object LocalPort -eq $Port){throw 'Port already owned; no process will be stopped'}
$taskPython='G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$taskScript=Join-Path $PSScriptRoot 'serve_staging.py'
$taskRun=Join-Path $PSScriptRoot ('service-run-'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $taskRun|Out-Null
$taskArgs=@('-B','-u',('"'+$taskScript+'"'),'--port',"$Port")
if($LogOnlineMetadata){$taskArgs+=@('--log-online-metadata',('"'+(Join-Path $taskRun 'online-metadata-responses.jsonl')+'"'))}
$taskProcess=Start-Process -FilePath $taskPython -ArgumentList $taskArgs -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $taskRun 'out.log') -RedirectStandardError (Join-Path $taskRun 'err.log')
[pscustomobject]@{LauncherPIDObserved=$taskProcess.Id;Port=$Port;Origin="http://127.0.0.1:$Port/";Script=$taskScript;ListenerReadyNotYetClaimed=$true;RootServicesStopped=$false;BrowserOrStorageTouched=$false}|ConvertTo-Json|Tee-Object -FilePath (Join-Path $taskRun 'launch-observation.json')
