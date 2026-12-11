# 原页验收：单一参数入口

`release_validate.py` 集中同源服务与完整原页 gate；后继只传 actual T、父身份和增量检查表，不再复制逐版本服务／gate 主体。正式133输入及原脚本保持不动。本文133/早期134数字是方法建立时的例子；当前发行看CURRENT与集成验收末尾。134终版已实际单银行16门及原UI通过并发布，135另用自身T/pins/checks，不以本文旧数字替代核验。

## 默认只读

PowerShell使用已存在的Python，不使用WindowsApps别名：

```powershell
$validatePython = 'G:\诡镇奇谈\自建过场\语音工作室\.venv\Scripts\python.exe'
$entry = 'G:\诡镇奇谈\自建过场\开发工作区\工作流\工具\原页验收入口\release_validate.py'
$actualT = 'G:\诡镇奇谈\自建过场\开发工作区\工作流\配音\133集成准备\candidate-V.20261211.133\transport-reference.candidate.json'
$binding = @('--transport', $actualT, '--sha', '7a0754ff7ad56cda9c4214db9633a9bec4e22daf7b3a77e51f624d3d80e029bd', '--expected-parent-sha', 'b6df95cbca4b6cb51a8b87db550463a60e4a0d6a0adf0e8b68ac75e1d2c7a950', '--expected-parent-runtime', 'c0f7cb7e14caef235f4e')
& $validatePython $entry preflight @binding
```

`preflight`、`serve`、`gate` 未带 `--run` 时均只读。校实际T、编译回执、sourceSpec、显式父身份、全部描述符stat、runtime文字正文SHA、未变alias、原core/shared/rules、DWL旧tuple前缀和银行tuple保持；计数、版本、runtime从actualT推导。六个框架二进制正文只列延期核验tuple：默认不读PNG/TTF/WAV，不读native银行，不联网、不启动服务／子进程，不写CURRENT。新增runtime alias必须在额外检查表声明覆盖，旧133原门不能取消。

`checks-133.json`重放原133；`checks-134.json`补SURV、FOLEY002、C全文不变、恰一事件及Museum四个原方法存在检查（不执行推进），必须实际T含三新增alias。可加 `--checks-sha FULL_SHA` 固定表。旧133套134检查会先拒绝缺alias，不能用旧版本假过新功能。

## Root审核后执行

只有Root完成QA、实际compile并取得新T/SHA/父身份后，才使用同一个入口：

1. 同源：`serve @binding --checks ABS_CHECKS --checks-sha FULL_SHA --run --allow-service --port 18868`。先按原服务核全部runtime正文，包含6个框架二进制；不读native银行。绑定127.0.0.1，端口占用即拒绝，不杀现有进程、不改CURRENT。后续浏览器访问native路由产生的读取不计作“启动0银行”。
2. 原gate：`gate @binding --checks ABS_CHECKS --checks-sha FULL_SHA --run --allow-bank-read --out F目录内全新输出目录`。显式允许后，沿实际133用过的prepare/cold与原native policy，按manifest真实标签运行；只允许一次实际银行正文读取并核完整SHA/size，禁止PCM／模型读取。现成预算必须非游戏／非暂停。输出目录已存在则拒绝。
3. 结果：`native-gate.receipt.json`包含成功或失败诊断、实际T、脚本次数、原boot、Museum真实接口准入。受控AHStore/cache用prepare实际manifest与真实tuple响应头，不伪造cap；这仍不是真IDB、GUI或耳听。

参数化gate保留原133要求：原prepare200、errors空、实际DWL版本、Blood/ORDERED/ORDERED cap/FOLEY001/4cue/Museum ensure allowed与ready。增量检查只可增加。旧015–018fixture分支拒绝，不能绕过真实native gate。原脚本及上游fixture都有固定SHA，body变化会拒绝。

## 同次读取的覆盖摘要

同一已加载context完成Museum安装后，自动产 `native-gate.coverage.json`。按DWL章节列实际注册scene、board、beat、显式shotCue、有效cue（无shotCue的beat计1）、完整voiceTracks绑定数，以及缺board／缺语音／绑定抛错sceneId。语音查询沿当前 `scene(id)` 和 `voiceTracks` 消费者，不创建音频、不读取PCM、不开第二次银行。

此摘要仅技术可用性；没有分镜不等同没有背景图，静音环境场景单列，播放时延迟注册仍须原UI核。缺语音列表不能直接触发重新合成；先追真实源轨／身份／词钟。覆盖摘要不是素材美术、剧情或听审通过。

## 已核范围

`test_default_guard.py`：九项默认/错误身份/缺新alias检查，实际133在preflight/serve/gate三模式都1856T/439runtime，六二进制正文延期；禁止bank/媒体body/写入/socket/子进程端口0尝试，CURRENT保持。

`test_coverage_small.cjs`：仅抽取纯摘要函数的小元数据验证，区分2章节、缺board、缺语音、静音环境、beat回退cue，不执行gate。`node --check native_gate.cjs`通过。工具已用于134实际银行／服务，真实回执位于`集成/134终版原完整gate实际`；测试用例本身不代表这些实际执行结果。

方法溯源见 `provenance.json`。未来135只更新外部T/pins/checks，不再复制脚本；若native数据布局或原准入策略改变，需单独审方法，不能放宽旧门。
