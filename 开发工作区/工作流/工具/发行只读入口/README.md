# 发行方法的单一只读入口

以后发行的状态、差量计划和写入前核对先从这里开始：`release_workflow.py`。发行差异集中在`profiles.json`参数，不再按版本复制producer、reader、owner脚本来做同一轮只读检查。目前只实现`status`、`plan`、`preflight`，没有执行模式，不启动服务、不访问网络、不上传、复制、删除或改CURRENT。

```powershell
$releaseTool = 'G:\诡镇奇谈\自建过场\开发工作区\工作流\工具\发行只读入口\release_workflow.py'
$releasePython = 'G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
& $releasePython -B -X utf8 $releaseTool status
& $releasePython -B -X utf8 $releaseTool plan --profile 133
& $releasePython -B -X utf8 $releaseTool preflight --profile 133
```

`status`读当前真实CURRENT及其T，既不照抄历史版本，也不声称公网或进程已更新。`plan`从候选T和实际public父的Core/shared/DWL manifest自动计算packdiff、旧资源保留、新体去重和可复用旧route，再打印完整框架、旧客户端路由预备ZIP、上传目录及两个reader计划路径；只生成路径字符串。`preflight`还核候选/父/现成stage针、manifest正文SHA、全部T路径/stat、每个新immutable对象与route、旧route保持、实际小正文代码SHA，以及worker表外原始字节。媒体只stat和比已声明tuple，绝不读PCM/PNG/银行/ZIP正文。

## 已实际重放的两版

| profile | public父→新public | DWL保留＋新体 | 新体字节 | 小正文／最多GET | 稳定保留 |
|---|---|---|---|---|---|
| 132 | ce259…→8d331… | 854＋14＝868；3PNG＋11WAV | 11,551,136 | 25／28；1,749,183B | Core386、shared150、rules52；原路由1348 |
| 133 | 8d331…→0aa068… | 868＋2＝870；2PNG | 4,184,502 | 27／30；712,245B | Core386、shared150、rules52；原路由1362 |

132正文包括全部19个非reserved客户端差异＋6稳定支撑；133为21差异＋6支撑。总量直接从实际public stage元数据计算，与原reader计划逐tuple对照，不把25或27硬塞到程序。限额仍为<3MB／最多30GET／每目标15秒／256KiB/s／无重试／仅三个精确HTML canonical；超过则报告需要单独审查分批，不自动放宽。

同内容的新alias优先计划复用现有gateway对象或range；新体按pack＋SHA＋size分组，避免把同一原体重复列上传。旧路径变化、移除、bank元数据变化都会明确列出；本工具不清理它们。bank变更会保留计划但让完整preflight待原源/词钟准入核对，不能因只读通过代替这个步骤。

## 新一轮参数

新候选可以传参数，不需复制Python文件；也可以只新增一个profile记录，复用同一个入口：

```powershell
& $releasePython -B -X utf8 $releaseTool plan `
  --candidate 'G:\诡镇奇谈\自建过场\开发工作区\某新候选\transport-reference.candidate.json' `
  --candidate-sha '<Root实际候选完整SHA256>' `
  --public-parent 'G:\诡镇奇谈\自建过场\开发工作区\工作流\配音\交付133\133完整公网离线staging' `
  --delivery-root 'G:\诡镇奇谈\自建过场\开发工作区\工作流\配音\下一交付目录'
```

`--current`可指定只读CURRENT快照。已有真实新public stage时另传`--public-stage`。未生成stage就只显示packdiff及计划路径，public identity／小正文总量保持未知，preflight不会冒称完整通过。候选未提供SHA时只当观察，不作为preflight准入。明确覆写输入参数会解除旧profile的预期版本计数，防止把旧版硬约束错误套给新候选。

已验证范围是当前Core/shared/DWL形态及132、133两例。后续别的资源布局或执行步骤仍在此单点扩展后另审，不从这两个历史profile推断已被支持。实际ZIP body、媒体全SHA、上传/回读、exact-owner/CAS切换及真正GUI/耳听仍用经批准的原流程；这里不能把它们省掉，也不会调用旧执行脚本。

## 验证与接力

`test_readonly.py`只运行6个聚焦检查：当前status、实际132和133两轮重放、错T针拒绝、新输出目录参数不创建目录/不虚构ID、bank名读入拒绝。强制禁写/媒体银行body/网络端口下全部通过，记录`两版只读重放与禁止端口核.json`。没有重跑旧19／31或大银行fixture，没改已编133输入。

public计划中的`runtimeManifestSHA256`是私有输入manifest身份，实际public原文SHA取`PagesFiles['runtime-manifest.json'].sha256`；入口分别校验，不能混用。状态始终是本地证据，不探测实时公网部署。

下一阶段执行模式另审：优先沿原producer/reader/exact-owner/CAS作为共享实现，参数驱动；先核fresh输入、预算和已存在输出，再唯一执行。不要为本工具加一个默认会上传、开服务或覆盖目录的快捷开关。
