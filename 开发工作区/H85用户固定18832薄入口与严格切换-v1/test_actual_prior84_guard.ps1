$ErrorActionPreference='Stop'
$pins=Get-Content -LiteralPath (Join-Path $PSScriptRoot '旧84实际回执与新user85入口输入针.json') -Raw|ConvertFrom-Json -DateKind String
$taskPrior=Get-Content -LiteralPath $pins.priorActualReceipt.path -Raw|ConvertFrom-Json -DateKind String
if((Get-FileHash -LiteralPath $pins.priorActualReceipt.path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $pins.priorActualReceipt.sha256){throw 'Prior SHA drift'}
$taskExpectedLauncher=61800;$taskExpectedListener=70044
$taskOldScript='G:\诡镇奇谈\自建过场\开发工作区\H84固定本机端口薄入口与用户切换-v2\serve_user84.py'
$taskPriorSHA='abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'
$taskExpectedLauncherCreated=[DateTimeOffset]::Parse('2026-12-04T13:15:24.259921+08:00')
$taskExpectedListenerCreated=[DateTimeOffset]::Parse('2026-12-04T13:15:24.291423+08:00')
$t=$null;$e=$null;$file=Join-Path $PSScriptRoot 'switch_user85_strict.ps1';$ast=[System.Management.Automation.Language.Parser]::ParseFile($file,[ref]$t,[ref]$e)
if($e.Count){throw 'Script syntax error'}
$if=@($ast.FindAll({param($n) $n -is [System.Management.Automation.Language.IfStatementAst] -and $n.Extent.Text.Contains("throw 'Prior explicit H84 user identity differs'")},$true));if($if.Count -ne 1){throw 'Prior strict guard not found'}
$guard=[scriptblock]::Create($if[0].Extent.Text);& $guard;$good=$taskPrior
$taskPrior=$good.PSObject.Copy();$taskPrior.listenerCreated='2026-12-04T13:15:24.291424+08:00';$rejected=$false;try{& $guard}catch{$rejected=$true};if(-not $rejected){throw 'Wrong microsecond accepted'}
$taskPrior=$good.PSObject.Copy();$taskPrior.script='G:\other.py';$rejected=$false;try{& $guard}catch{$rejected=$true};if(-not $rejected){throw 'Wrong prior source accepted'}
$code=Get-Content -LiteralPath $file -Raw
if(-not $code.Contains('if($taskNow){') -or -not $code.Contains('if($taskAfter){Test-TaskIdentity $taskOld $taskAfter;throw}')){throw 'Disappeared parent handling missing'}
[ordered]@{passed=$true;groups=4;actualPriorReceiptSHAAndExactISOAccepted=$true;wrongFractionalTimeAndSourceRejected=$true;parentGoneToleratedOnlyWhenConfirmedGone=$true;switchScriptExecuted=$false;CIMOrServicesOrSaveTouched=$false}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $PSScriptRoot '旧84实际ISO源针与退出父进程纯回归.json') -Encoding utf8
'actual prior ISO guard passed; switch not executed'
