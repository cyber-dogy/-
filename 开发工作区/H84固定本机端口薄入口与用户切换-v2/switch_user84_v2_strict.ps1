[CmdletBinding()]
param([switch]$Apply)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$taskDev='G:\诡镇奇谈\自建过场\开发工作区'
$taskCase=Join-Path $taskDev 'H84固定本机端口薄入口与用户切换-v2'
$taskPython='G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$taskChildPython='C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\python\python.exe'
$taskOldScript=Join-Path $taskDev 'Lost正式单次开场整合-H83-v1\serve_user83.py'
$taskNewScript=Join-Path $taskCase 'serve_user84.py'
$taskFreeze=Join-Path $taskDev 'Doom正式单次开场整合-H84-v1\H84本机最小候选冻结.json'
$taskFreezeSHA='abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'
$taskPriorFreeze=Join-Path $taskDev 'Lost正式单次开场整合-H83-v1\H83本机最小候选冻结.json'
$taskPriorSHA='2c560975ac1738295b80524beb5625e75d0a9fcc0787ebd0df0731891e439a58'
$taskPriorReceipt='G:\诡镇奇谈\自建过场\开发工作区\任务运行\H84实际一次入场与发布接续-v1\ROOT-83回滚现场身份.json'
$taskPriorReceiptSHA='f1e7f3147320a0a0a39329501ee9be81e7aff1ea476f81961344a6a4700afdfe'
$taskExpectedLauncher=64132
$taskExpectedListener=64856
$taskExpectedLauncherCreated=[DateTimeOffset]::Parse('2026-12-04T13:03:24.217958+08:00')
$taskExpectedListenerCreated=[DateTimeOffset]::Parse('2026-12-04T13:03:24.251944+08:00')
function Get-TaskSHA([string]$LiteralPath){return (Get-FileHash -LiteralPath $LiteralPath -Algorithm SHA256).Hash.ToLowerInvariant()}
function Get-TaskProc([int]$TaskProcessId){return Get-CimInstance Win32_Process -Filter ('ProcessId='+$TaskProcessId) -ErrorAction Stop}
function Test-TaskCommand($TaskProc,[string]$TaskScript){
 if(-not $TaskProc -or $TaskProc.Name -ne 'python.exe' -or -not $TaskProc.CommandLine){throw 'Exact Python process missing'}
 $taskRx='(?i)^"?'+[regex]::Escape([string]$TaskProc.ExecutablePath)+'"?\s+-B\s+-u\s+"'+[regex]::Escape($TaskScript)+'"\s+--port\s+18832\s*$'
 if($TaskProc.CommandLine -notmatch $taskRx){throw ('Unexpected exact server command: '+$TaskProc.ProcessId)}
}
function Test-TaskIdentity($TaskBefore,$TaskNow){
 if(-not $TaskNow -or $TaskNow.ProcessId -ne $TaskBefore.ProcessId -or $TaskNow.CreationDate -ne $TaskBefore.CreationDate -or $TaskNow.ParentProcessId -ne $TaskBefore.ParentProcessId -or $TaskNow.ExecutablePath -ne $TaskBefore.ExecutablePath -or $TaskNow.CommandLine -ne $TaskBefore.CommandLine){throw 'PID identity reused or changed'}
}
# Pin frozen new body/metadata before any process action. This verifier never listens.
if((Get-TaskSHA $taskFreeze) -ne $taskFreezeSHA -or (Get-TaskSHA $taskPriorFreeze) -ne $taskPriorSHA -or (Get-TaskSHA $taskPriorReceipt) -ne $taskPriorReceiptSHA){throw 'H84/new or H83/prior freeze/receipt drift'}
$taskPrior=Get-Content -LiteralPath $taskPriorReceipt -Raw|ConvertFrom-Json -DateKind String
$taskExpectedPriorCommand='"'+$taskChildPython+'" -B -u "'+$taskOldScript+'" --port 18832'
if($taskPrior.port -ne 18832 -or $taskPrior.launcher -ne $taskExpectedLauncher -or $taskPrior.listener -ne $taskExpectedListener -or $taskPrior.version -ne '83' -or $taskPrior.command -cne $taskExpectedPriorCommand -or [DateTimeOffset]::Parse($taskPrior.launcherCreated) -ne $taskExpectedLauncherCreated -or [DateTimeOffset]::Parse($taskPrior.listenerCreated) -ne $taskExpectedListenerCreated){throw 'Prior explicit restored H83 identity differs'}
$taskEntryFreeze=Join-Path $taskCase 'H84固定端口薄入口候选冻结.json'
if((Get-TaskSHA $taskEntryFreeze) -ne '11155b6f95a8b760ce3b4e21f48e2567b0fe3381d0053b0acc50d7f80940aedc'){throw 'Exact fixed-port v2 entry freeze drift'}
$taskEntryMeta=Get-Content -LiteralPath $taskEntryFreeze -Raw|ConvertFrom-Json
foreach($taskRow in $taskEntryMeta.members){if((Get-TaskSHA $taskRow.path) -ne $taskRow.sha256 -or (Get-Item -LiteralPath $taskRow.path).Length -ne $taskRow.bytes){throw ('v2 thin entry member drift: '+$taskRow.path)}}
$taskMeta=Get-Content -LiteralPath $taskFreeze -Raw|ConvertFrom-Json
foreach($taskRow in @($taskMeta.members)+@($taskMeta.inputs)){
 if((Get-TaskSHA $taskRow.path) -ne $taskRow.sha256){throw ('Frozen member drift: '+$taskRow.path)}
 if($taskRow.PSObject.Properties.Name -contains 'bytes'){if((Get-Item -LiteralPath $taskRow.path).Length -ne $taskRow.bytes){throw 'Frozen member size drift'}}
}
$taskPriorMeta=Get-Content -LiteralPath $taskPriorFreeze -Raw|ConvertFrom-Json
$taskOldMember=@($taskPriorMeta.members|Where-Object {$_.path -eq $taskOldScript})
if($taskOldMember.Count -ne 1 -or (Get-TaskSHA $taskOldScript) -ne $taskOldMember[0].sha256){throw 'Exact original H83 server body drift'}
& $taskPython -B (Join-Path $taskDev 'Doom正式单次开场整合-H84-v1\verify_pre_stop84.py') --expected-freeze-sha256 $taskFreezeSHA
if($LASTEXITCODE -ne 0){throw 'H84 non-listening pre-stop verification failed'}
$taskSockets=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction Stop)
if($taskSockets.Count -ne 1 -or $taskSockets[0].LocalAddress -ne '127.0.0.1' -or $taskSockets[0].OwningProcess -ne $taskExpectedListener){throw 'Exact prior user loopback listener differs'}
$taskLauncher=Get-TaskProc $taskExpectedLauncher
$taskListener=Get-TaskProc $taskExpectedListener
Test-TaskCommand $taskLauncher $taskOldScript
Test-TaskCommand $taskListener $taskOldScript
if($taskLauncher.ExecutablePath -ne $taskPython -or $taskListener.ExecutablePath -ne $taskChildPython){throw 'Known old Python executable identity differs'}
if(([DateTimeOffset]$taskLauncher.CreationDate).ToUniversalTime() -ne $taskExpectedLauncherCreated.ToUniversalTime()){throw 'Exact H83 launcher creation differs'}
if(([DateTimeOffset]$taskListener.CreationDate).ToUniversalTime() -ne $taskExpectedListenerCreated.ToUniversalTime()){throw 'Exact H83 listener creation differs'}
$taskChildDelay=([datetime]$taskListener.CreationDate).ToUniversalTime()-([datetime]$taskLauncher.CreationDate).ToUniversalTime()
if($taskListener.ParentProcessId -ne $taskExpectedLauncher -or $taskChildDelay.TotalSeconds -lt 0 -or $taskChildDelay.TotalSeconds -gt 2){throw 'Exact listener child chain/creation window differs'}
$taskIdentities=@($taskLauncher,$taskListener)
if(-not $Apply){[ordered]@{status='validated-not-applied';port=18832;priorLauncher=$taskExpectedLauncher;priorListener=$taskExpectedListener;newVersion='V.20261204.84 · 本地预览';newFreezeSHA256=$taskFreezeSHA;servicesChanged=$false;saveChanged=$false;QA18836Or18848Touched=$false}|ConvertTo-Json;return}
# Recheck BOTH identities and listener as one pre-stop boundary, then only these exact PIDs.
foreach($taskOld in $taskIdentities){Test-TaskIdentity $taskOld (Get-TaskProc ([int]$taskOld.ProcessId))}
$taskSockets=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction Stop)
if($taskSockets.Count -ne 1 -or $taskSockets[0].LocalAddress -ne '127.0.0.1' -or $taskSockets[0].OwningProcess -ne $taskExpectedListener){throw 'Listener changed immediately before stop'}
foreach($taskOld in @($taskListener,$taskLauncher)){
 $taskNow=Get-TaskProc ([int]$taskOld.ProcessId)
 if($taskNow){Test-TaskIdentity $taskOld $taskNow;Stop-Process -Id ([int]$taskOld.ProcessId) -ErrorAction Stop}
}
if(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction SilentlyContinue){throw '18832 occupied after exact owned stop'}
$taskStamp=Get-Date -Format 'yyyyMMdd-HHmmss-ffff'
$taskStartedAt=Get-Date
$taskNew=Start-Process -FilePath $taskPython -ArgumentList @('-B','-u',('"'+$taskNewScript+'"'),'--port','18832') -WorkingDirectory $taskCase -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot ('USER84-'+$taskStamp+'.stdout.txt')) -RedirectStandardError (Join-Path $PSScriptRoot ('USER84-'+$taskStamp+'.stderr.txt')) -PassThru
$taskNewSocket=$null
for($taskTry=0;$taskTry -lt 30;$taskTry++){
 $taskRead=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction SilentlyContinue)
 if($taskRead.Count -gt 0){if($taskRead.Count -ne 1 -or $taskRead[0].LocalAddress -ne '127.0.0.1'){throw 'New loopback listener mismatch'};$taskNewSocket=$taskRead[0];break}
 if($taskNew.HasExited){throw 'New H84 launcher exited; inspect captured log, no other service touched'}
 Start-Sleep -Milliseconds 200
}
if(-not $taskNewSocket){throw 'H84 user listener did not start'}
$taskNewLauncher=Get-TaskProc $taskNew.Id
$taskNewListener=Get-TaskProc ([int]$taskNewSocket.OwningProcess)
Test-TaskCommand $taskNewLauncher $taskNewScript
Test-TaskCommand $taskNewListener $taskNewScript
if($taskNewLauncher.ExecutablePath -ne $taskPython -or $taskNewListener.ExecutablePath -ne $taskChildPython -or $taskNewListener.ParentProcessId -ne $taskNew.Id -or ([datetime]$taskNewListener.CreationDate).ToUniversalTime() -lt $taskStartedAt.ToUniversalTime()){throw 'New exact process parent chain differs'}
$taskResult=[ordered]@{at=(Get-Date).ToString('o');version='V.20261204.84 · 本地预览';port=18832;launcher=$taskNew.Id;listener=$taskNewListener.ProcessId;created=$taskNewLauncher.CreationDate.ToString('o');createdIs='launcher';launcherCreated=$taskNewLauncher.CreationDate.ToString('o');listenerCreated=$taskNewListener.CreationDate.ToString('o');script=$taskNewScript;freezeSHA256=$taskFreezeSHA;prior=@($taskIdentities|ForEach-Object {@{pid=$_.ProcessId;parent=$_.ParentProcessId;created=$_.CreationDate.ToString('o');command=$_.CommandLine}});saveChanged=$false;QA18836Or18848Touched=$false;networkConfigurationChanged=$false;publicUploaded=$false;actualBrowserAcceptance=$false}
$taskResult|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $PSScriptRoot ('ROOT-18832-H84-'+$taskStamp+'-actual-switch.json')) -Encoding utf8
$taskResult|ConvertTo-Json -Depth 6
