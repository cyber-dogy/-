param([Parameter(Mandatory=$true)][ValidateRange(1024,65535)][int]$Port,[switch]$LogOnlineMetadata)
$ErrorActionPreference='Stop'
if($Port -in @(18832,18833,18834,18836,18838,8839,8765,8767,8768)){throw 'Choose a fresh isolated origin; existing Root/user/QA ports are protected'}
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
