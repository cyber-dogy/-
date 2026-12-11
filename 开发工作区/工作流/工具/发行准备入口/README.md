# 本地发行准备与回读：参数入口

`release_stage.py` + 一份producer JSON绑定，虚拟复用已实际用过的133 producer；`release_readback.py` + 一份reader JSON绑定，虚拟复用已用过的media/small reader。不写新版本主体、不复制媒体银行、不执行服务、上传、发布、激活或网络设置操作。配置记录每个精确hunk与反向位置，运行时重核原源码SHA、正向虚拟SHA、反向原始字节；原源码保持冻结。

## 默认只读

```powershell
$releasePython = 'G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$releaseTools = 'G:\诡镇奇谈\自建过场\开发工作区\工作流\工具\发行准备入口'
$delivery = 'G:\诡镇奇谈\自建过场\开发工作区\工作流\配音\交付134'
& $releasePython "$releaseTools\release_stage.py" --binding "$delivery\producer-binding.json" --binding-sha a856f6b4bf02f552fbb145b64e981bae6e348b34bdbbb1f1fd1f10370f3c222c
& $releasePython "$releaseTools\release_readback.py" --binding "$delivery\reader-bindings.json" --binding-sha 57b36320624fdffd911b2eab66ff748473dd8a0e97aa23b3c8f85614750e5d79 --reader small-1
```

stage入口未带 `--run` 时仅代码绑定、元数据、描述符stat核验，不执行原producer，因此不读取框架二进制、媒体、银行、ZIP，不写文件或联网。默认禁端口回执在交付目录。reader默认只运行原reader本地校验；media只核小计划，small核其指定的小正文，不读图片／音频／银行／ZIP，不请求URL。

## 显式执行边界

- 本地制作只用 `release_stage.py --mode stage|worker-prep|assets --run --out 全新私有目录`，仍需同一binding和SHA；预算必须非游戏／非暂停。沿原producer实际核所需框架二进制、规则页面、ZIP CRC/SHA。assets仅为新增对象建同盘硬链接，不复制旧素材。
- HTTPS只由Root在QA与原UI通过、已真实部署之后执行：media选 `--reader media --run --deployment 实际route预备UUID --out 全新回执目录`；small选 `--reader small-1|small-2 --run --production 实际finalUUID`。失败保原回执，不自动重试。只支持既有固定域名，不读凭据。
- 134 attempt1目前被Root明确冻结，禁止上述HTTPS执行或发布；热页Act2故障还未闭合。本文命令默认只读可复验，不代表最终可发布。

## 134 reader分批原因

实际公网差异有34小正文，再保6项稳定支撑，共40目标／969,553B。三个精确HTML canonical最多43GET，超过旧单批30GET。故分为两组：20目标／321,852B／20GET，以及20目标／647,701B／23GET。并集恰40、无重叠；原每批30GET、总body<3MB、256KiB/s、每目标15秒、0重试和仅三canonical限制均保持。Root后续须顺序完成两组，不能以一组代整体通过。

`test_readers_controlled.py --binding ... --pages ...` 可复用到以后绑定：沿原execute、实际staged小正文和受控传输核全部SHA及canonical，不访问网络。它是方法有限核，不等于真实HTTPS、SW更新、GUI或iOS试听。

以后后继版本新增绑定JSON与小计划即可；若原策略改变需显式审查，不通过改旧冻结源码或提高旧上限解决。
