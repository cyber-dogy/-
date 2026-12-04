[CmdletBinding()]
param([switch]$Apply)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$taskDev='G:\诡镇奇谈\自建过场\开发工作区'
$taskCase=Join-Path $taskDev 'H85用户固定18832薄入口与严格切换-v1'
$taskPython='G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$taskChildPython='C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\python\python.exe'
$taskOldScript=Join-Path $taskDev 'H84固定本机端口薄入口与用户切换-v2\serve_user84.py'
$taskNewScript=Join-Path $taskCase 'serve_user85.py'
$taskFreeze=Join-Path $taskDev 'Unseen正式标题原owner隔离整合-H85-v1\H85仅RAW18848候选冻结.json'
$taskFreezeSHA='aa2c17dce4ffd6d3bed10c45a8858d0bcbc284175cc79884094b3d4681a3cfc0'
$taskPriorFreeze=Join-Path $taskDev 'Doom正式单次开场整合-H84-v1\H84本机最小候选冻结.json'
$taskPriorSHA='abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'
$taskPriorReceipt='G:\诡镇奇谈\自建过场\开发工作区\H84固定本机端口薄入口与用户切换-v2\ROOT-18832-H84-20261204-131524-2508-actual-switch.json'
$taskPriorReceiptSHA='e26a1cd70112acad01632ba45e368dbd2e895bba6e5f81fa39184d629ba7b9e6'
$taskExpectedLauncher=61800
$taskExpectedListener=70044
$taskExpectedLauncherCreated=[DateTimeOffset]::Parse('2026-12-04T13:15:24.259921+08:00')
$taskExpectedListenerCreated=[DateTimeOffset]::Parse('2026-12-04T13:15:24.291423+08:00')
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
if((Get-TaskSHA $taskFreeze) -ne $taskFreezeSHA -or (Get-TaskSHA $taskPriorFreeze) -ne $taskPriorSHA -or (Get-TaskSHA $taskPriorReceipt) -ne $taskPriorReceiptSHA){throw 'H85/new or H84/prior freeze/receipt drift'}
$taskPrior=Get-Content -LiteralPath $taskPriorReceipt -Raw|ConvertFrom-Json -DateKind String
if($taskPrior.launcher -ne $taskExpectedLauncher -or $taskPrior.listener -ne $taskExpectedListener -or $taskPrior.script -ne $taskOldScript -or $taskPrior.createdIs -ne 'launcher' -or $taskPrior.freezeSHA256 -ne $taskPriorSHA -or [DateTimeOffset]::Parse($taskPrior.launcherCreated) -ne $taskExpectedLauncherCreated -or [DateTimeOffset]::Parse($taskPrior.listenerCreated) -ne $taskExpectedListenerCreated -or [DateTimeOffset]::Parse($taskPrior.created) -ne $taskExpectedLauncherCreated){throw 'Prior explicit H84 user identity differs'}
$taskPriorEntryFreeze=Join-Path $taskDev 'H84固定本机端口薄入口与用户切换-v2\H84固定端口薄入口候选冻结.json'
$taskUserEntryFreeze=Join-Path $taskCase 'H85固定user18832薄入口冻结.json'
if((Get-TaskSHA $taskPriorEntryFreeze) -ne '11155b6f95a8b760ce3b4e21f48e2567b0fe3381d0053b0acc50d7f80940aedc' -or (Get-TaskSHA $taskUserEntryFreeze) -ne 'dc9ddb4efbde2d74e5e4bb7ea8299c4f7b0472c0b3ff1632cbfec22bd524b7ed'){throw 'Exact fixed user entry freeze drift'}
foreach($taskEntryFreeze in @($taskPriorEntryFreeze,$taskUserEntryFreeze)){
 $taskEntry=Get-Content -LiteralPath $taskEntryFreeze -Raw|ConvertFrom-Json -DateKind String
 foreach($taskRow in $taskEntry.members){if((Get-TaskSHA $taskRow.path) -ne $taskRow.sha256 -or (Get-Item -LiteralPath $taskRow.path).Length -ne $taskRow.bytes){throw ('Fixed entry member drift: '+$taskRow.path)}}
}
$taskMeta=Get-Content -LiteralPath $taskFreeze -Raw|ConvertFrom-Json
foreach($taskRow in @($taskMeta.members)+@($taskMeta.inputs)){
 if((Get-TaskSHA $taskRow.path) -ne $taskRow.sha256){throw ('Frozen member drift: '+$taskRow.path)}
 if($taskRow.PSObject.Properties.Name -contains 'bytes'){if((Get-Item -LiteralPath $taskRow.path).Length -ne $taskRow.bytes){throw 'Frozen member size drift'}}
}
$taskPriorMeta=Get-Content -LiteralPath $taskPriorEntryFreeze -Raw|ConvertFrom-Json -DateKind String
$taskOldMember=@($taskPriorMeta.members|Where-Object {$_.path -eq $taskOldScript})
if($taskOldMember.Count -ne 1 -or (Get-TaskSHA $taskOldScript) -ne $taskOldMember[0].sha256){throw 'Exact original fixed H84 server body drift'}
& $taskPython -B (Join-Path $taskDev 'Unseen正式标题原owner隔离整合-H85-v1\verify_pre_stop85.py') --expected-freeze-sha256 $taskFreezeSHA
if($LASTEXITCODE -ne 0){throw 'H85 RAW non-listening pre-stop verification failed'}
& $taskPython -B (Join-Path $taskCase 'test_real_user85_main_no_listener.py')
if($LASTEXITCODE -ne 0){throw 'H85 user real Main/fake-listener verification failed'}
$taskSockets=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction Stop)
if($taskSockets.Count -ne 1 -or $taskSockets[0].LocalAddress -ne '127.0.0.1' -or $taskSockets[0].OwningProcess -ne $taskExpectedListener){throw 'Exact prior user loopback listener differs'}
$taskLauncher=Get-TaskProc $taskExpectedLauncher
$taskListener=Get-TaskProc $taskExpectedListener
Test-TaskCommand $taskLauncher $taskOldScript
Test-TaskCommand $taskListener $taskOldScript
if($taskLauncher.ExecutablePath -ne $taskPython -or $taskListener.ExecutablePath -ne $taskChildPython){throw 'Known old Python executable identity differs'}
if(([DateTimeOffset]$taskLauncher.CreationDate).ToUniversalTime() -ne $taskExpectedLauncherCreated.ToUniversalTime()){throw 'Exact H84 launcher creation differs'}
if(([DateTimeOffset]$taskListener.CreationDate).ToUniversalTime() -ne $taskExpectedListenerCreated.ToUniversalTime()){throw 'Exact H84 listener creation differs'}
$taskChildDelay=([datetime]$taskListener.CreationDate).ToUniversalTime()-([datetime]$taskLauncher.CreationDate).ToUniversalTime()
if($taskListener.ParentProcessId -ne $taskExpectedLauncher -or $taskChildDelay.TotalSeconds -lt 0 -or $taskChildDelay.TotalSeconds -gt 2){throw 'Exact listener child chain/creation window differs'}
$taskIdentities=@($taskLauncher,$taskListener)
if(-not $Apply){[ordered]@{status='validated-not-applied';port=18832;priorLauncher=$taskExpectedLauncher;priorListener=$taskExpectedListener;newVersion='V.20261204.85 · 本地预览';newFreezeSHA256=$taskFreezeSHA;servicesChanged=$false;saveChanged=$false;QA18836Or18848Touched=$false}|ConvertTo-Json;return}
# Recheck BOTH identities and listener as one pre-stop boundary, then only these exact PIDs.
foreach($taskOld in $taskIdentities){Test-TaskIdentity $taskOld (Get-TaskProc ([int]$taskOld.ProcessId))}
$taskSockets=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction Stop)
if($taskSockets.Count -ne 1 -or $taskSockets[0].LocalAddress -ne '127.0.0.1' -or $taskSockets[0].OwningProcess -ne $taskExpectedListener){throw 'Listener changed immediately before stop'}
foreach($taskOld in @($taskListener,$taskLauncher)){
 $taskNow=Get-TaskProc ([int]$taskOld.ProcessId)
 if($taskNow){
  Test-TaskIdentity $taskOld $taskNow
  try{Stop-Process -Id ([int]$taskOld.ProcessId) -ErrorAction Stop}catch{
   $taskAfter=Get-TaskProc ([int]$taskOld.ProcessId)
   if($taskAfter){Test-TaskIdentity $taskOld $taskAfter;throw}
  }
 }
}
if(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction SilentlyContinue){throw '18832 occupied after exact owned stop'}
$taskStamp=Get-Date -Format 'yyyyMMdd-HHmmss-ffff'
$taskStartedAt=Get-Date
$taskNew=Start-Process -FilePath $taskPython -ArgumentList @('-B','-u',('"'+$taskNewScript+'"'),'--port','18832') -WorkingDirectory $taskCase -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot ('USER85-'+$taskStamp+'.stdout.txt')) -RedirectStandardError (Join-Path $PSScriptRoot ('USER85-'+$taskStamp+'.stderr.txt')) -PassThru
$taskNewSocket=$null
for($taskTry=0;$taskTry -lt 30;$taskTry++){
 $taskRead=@(Get-NetTCPConnection -LocalPort 18832 -State Listen -ErrorAction SilentlyContinue)
 if($taskRead.Count -gt 0){if($taskRead.Count -ne 1 -or $taskRead[0].LocalAddress -ne '127.0.0.1'){throw 'New loopback listener mismatch'};$taskNewSocket=$taskRead[0];break}
 if($taskNew.HasExited){throw 'New H85 launcher exited; inspect captured log, no other service touched'}
 Start-Sleep -Milliseconds 200
}
if(-not $taskNewSocket){throw 'H85 user listener did not start'}
$taskNewLauncher=Get-TaskProc $taskNew.Id
$taskNewListener=Get-TaskProc ([int]$taskNewSocket.OwningProcess)
Test-TaskCommand $taskNewLauncher $taskNewScript
Test-TaskCommand $taskNewListener $taskNewScript
if($taskNewLauncher.ExecutablePath -ne $taskPython -or $taskNewListener.ExecutablePath -ne $taskChildPython -or $taskNewListener.ParentProcessId -ne $taskNew.Id -or ([datetime]$taskNewListener.CreationDate).ToUniversalTime() -lt $taskStartedAt.ToUniversalTime()){throw 'New exact process parent chain differs'}
$taskResult=[ordered]@{at=(Get-Date).ToString('o');version='V.20261204.85 · 本地预览';port=18832;launcher=$taskNew.Id;listener=$taskNewListener.ProcessId;created=$taskNewLauncher.CreationDate.ToString('o');createdIs='launcher';launcherCreated=$taskNewLauncher.CreationDate.ToString('o');listenerCreated=$taskNewListener.CreationDate.ToString('o');script=$taskNewScript;freezeSHA256=$taskFreezeSHA;prior=@($taskIdentities|ForEach-Object {@{pid=$_.ProcessId;parent=$_.ParentProcessId;created=$_.CreationDate.ToString('o');command=$_.CommandLine}});saveChanged=$false;QA18836Or18848Touched=$false;networkConfigurationChanged=$false;publicUploaded=$false;actualBrowserAcceptance=$false}
$taskResult|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $PSScriptRoot ('ROOT-18832-H85-'+$taskStamp+'-actual-switch.json')) -Encoding utf8
$taskResult|ConvertTo-Json -Depth 6
