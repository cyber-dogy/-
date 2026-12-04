$ErrorActionPreference='Stop'
$taskPath=Join-Path $PSScriptRoot 'switch_user84_v2_strict.ps1'
$taskTokens=$null;$taskErrors=$null
$taskAST=[System.Management.Automation.Language.Parser]::ParseFile($taskPath,[ref]$taskTokens,[ref]$taskErrors)
if($taskErrors.Count){throw 'Parse failed'}
foreach($taskName in @('Test-TaskCommand','Test-TaskIdentity')){
 $taskFunction=$taskAST.FindAll({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst]},$false)|Where-Object {$_.Name -eq $taskName}
 if(@($taskFunction).Count -ne 1){throw 'Exact pure function missing'}
 . ([scriptblock]::Create($taskFunction.Extent.Text))
}
$taskChecks=[System.Collections.Generic.List[string]]::new()
function Assert-Rejected([string]$Name,[scriptblock]$Body){$taskRejected=$false;try{& $Body}catch{$taskRejected=$true};if(-not $taskRejected){throw ('Guard allowed '+$Name)};$taskChecks.Add($Name)}
$taskOld='G:\诡镇奇谈\自建过场\开发工作区\Lost正式单次开场整合-H83-v1\serve_user83.py'
$taskExe='G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$taskFake=[pscustomobject]@{Name='python.exe';ProcessId=64132;ParentProcessId=100;ExecutablePath=$taskExe;CreationDate=[datetime]'2026-12-04T13:03:24.217958';CommandLine=('"'+$taskExe+'" -B -u "'+$taskOld+'" --port 18832')}
Test-TaskCommand $taskFake $taskOld;$taskChecks.Add('exact source83/port18832 full command accepted by pure matcher')
foreach($taskChange in @(@{label='different port';from='18832';to='18836'},@{label='different source script';from='serve_user83.py';to='serve_checkpoint83.py'},@{label='unexpected trailing argument';from='--port 18832';to='--port 18832 --other'})){
 $taskCopy=$taskFake.PSObject.Copy();$taskCopy.CommandLine=$taskCopy.CommandLine.Replace($taskChange.from,$taskChange.to)
 Assert-Rejected $taskChange.label {Test-TaskCommand $taskCopy $taskOld}
}
Test-TaskIdentity $taskFake $taskFake.PSObject.Copy();$taskChecks.Add('identical captured fake identity accepted')
foreach($taskKey in @('CreationDate','ParentProcessId','CommandLine')){
 $taskCopy=$taskFake.PSObject.Copy()
 if($taskKey -eq 'CreationDate'){$taskCopy.CreationDate=$taskCopy.CreationDate.AddTicks(1)}elseif($taskKey -eq 'ParentProcessId'){$taskCopy.ParentProcessId=200}else{$taskCopy.CommandLine+=' '}
 Assert-Rejected ('PID identity changed '+$taskKey) {Test-TaskIdentity $taskFake $taskCopy}
}
$taskAll=Get-Content -LiteralPath $taskPath -Raw
if($taskAll -notmatch 'param\(\[switch\]\$Apply\)' -or $taskAll -notmatch 'if\(-not \$Apply\)' -or $taskAll -notmatch 'WindowStyle Hidden' -or $taskAll -match 'Remove-Item|Clear-Content|taskkill|Stop-Service'){throw 'Required static safety boundary missing'}
$taskChecks.Add('default validation-only/hidden launch/no filesystem deletion/no broad kill/service commands')
if($taskAll -notmatch 'ExpectedLauncherCreated' -or $taskAll -notmatch '13:03:24.217958' -or $taskAll -notmatch 'ExpectedListenerCreated' -or $taskAll -notmatch '13:03:24.251944'){throw 'Exact distinct host creation pins missing'}
$taskChecks.Add('launcher .217958 and listener .251944 distinct exact timestamp pins retained')
[ordered]@{passed=$true;groups=$taskChecks.Count;checks=$taskChecks;PowerShellASTParsed=$true;onlyPureFunctionsExecuted=$true;switchScriptExecuted=$false;CIMOrListenerReadInThisTest=$false;processStoppedOrStarted=$false;saveTouched=$false}|ConvertTo-Json -Depth 4|Set-Content -LiteralPath (Join-Path $PSScriptRoot '纯命令与PID守卫受控回归.json') -Encoding utf8
'pure guard tests passed; switch script not executed'
