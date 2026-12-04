$ErrorActionPreference='Stop'
$taskPins=Get-Content -LiteralPath (Join-Path $PSScriptRoot '回滚现场与薄入口切换输入针.json') -Raw|ConvertFrom-Json -DateKind String
$taskPrior=Get-Content -LiteralPath $taskPins.priorActualRollbackReceipt.path -Raw|ConvertFrom-Json -DateKind String
if((Get-FileHash -LiteralPath $taskPins.priorActualRollbackReceipt.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $taskPins.priorActualRollbackReceipt.sha256){throw 'Rollback receipt SHA drift'}
$taskExpectedLauncher=64132;$taskExpectedListener=64856
$taskExpectedLauncherCreated=[DateTimeOffset]::Parse('2026-12-04T13:03:24.217958+08:00')
$taskExpectedListenerCreated=[DateTimeOffset]::Parse('2026-12-04T13:03:24.251944+08:00')
$taskChildPython='C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\python\python.exe'
$taskOldScript='G:\诡镇奇谈\自建过场\开发工作区\Lost正式单次开场整合-H83-v1\serve_user83.py'
$taskExpectedPriorCommand='"'+$taskChildPython+'" -B -u "'+$taskOldScript+'" --port 18832'
$taskTokens=$null;$taskErrors=$null
$taskAST=[System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'switch_user84_v2_strict.ps1'),[ref]$taskTokens,[ref]$taskErrors)
if($taskErrors.Count){throw 'Script parser failed'}
$taskCondition=@($taskAST.FindAll({param($n) $n -is [System.Management.Automation.Language.IfStatementAst] -and $n.Extent.Text.Contains("throw 'Prior explicit restored H83 identity differs'")},$true))
if($taskCondition.Count -ne 1){throw 'Exact rollback identity guard missing'}
$taskGuard=[scriptblock]::Create($taskCondition[0].Extent.Text)
& $taskGuard
$taskGood=$taskPrior
$taskPrior=$taskGood.PSObject.Copy();$taskPrior.launcherCreated='2026-12-04T13:03:24.217959+08:00'
$taskRejected=$false;try{& $taskGuard}catch{$taskRejected=$true};if(-not $taskRejected){throw 'Wrong fractional tick allowed'}
$taskPrior=$taskGood.PSObject.Copy();$taskPrior.command=$taskPrior.command.Replace('18832','18842')
$taskRejected=$false;try{& $taskGuard}catch{$taskRejected=$true};if(-not $taskRejected){throw 'Wrong prior port command allowed'}
[ordered]@{passed=$true;groups=3;exactRealRollbackReceiptSHAAndISOAccepted=$true;singleFractionalTickRejected=$true;wrong18842PriorCommandRejected=$true;mainCLIUser18832Checkpoint18836CoveredBySeparate8GroupTest=$true;switchScriptExecuted=$false;CIMOrServicesOrSaveTouched=$false}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $PSScriptRoot '回滚真实ISO与精确旧命令纯守卫回归.json') -Encoding utf8
'rollback ISO exact guard passed; switch script not executed'
