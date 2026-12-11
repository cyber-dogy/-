# 本地发行：统一薄绑定入口

`release_local.py` 虚拟复用已使用过的133 common／activate／sync／serve四组件；`serve_local.py` 是共享服务入口。每次版本只新增绑定JSON、CURRENT准备稿、fresh owner与canonical计划，不再复制四个版本脚本。原exact-owner／CAS／只回滚自有写入／六个HEAD门保留；原126 helper固定SHA，不放宽身份和源文件检查。

默认 `release_local.py --binding ABS --binding-sha SHA` 顺序运行三个旧方法的默认guard，不启动或停止服务，不改CURRENT／canonical，不联网。`--action activate`、`--action sync`、`--action serve` 可单项只读；实际激活只允许 `--action activate --execute`，实际同步只允许 `--action sync --sync`，两者均由Root最终执行。错误action＋flag先拒绝。

绑定逐hunk保存源SHA、虚拟派生SHA及反向字节位置，执行前正反完整核。四组件只在内存Module中加载；workingRoot下的virtual-*.py物理文件不创建。shared serve从已激活CURRENT的 `localActivationBinding` 读取绑定，再走原serve的expected-CURRENT SHA、完整runtime正文与独占18850门。原激活launch命令参数形状保持，便于今后fresh owner按相同规则核验。

prepared CURRENT增加一个本地绑定路径字段，userServer指共享入口；未激活时只保存在私有目录。绑定本身及两个入口的SHA在原input/script pins链中重核。服务运行期间不得原地修改已激活绑定或通用入口；方法变更必须另审，不能导致旧服务不可回滚。

## 当前134准备

[134本地准备](../../配音/134本地准备/README.md)绑定实际attempt2 T c52a／runtime33c2，发行父133。fresh宿主owner只读观测，不从旧回执取PID。默认三个guard及禁止写入/socket/Popen/terminate的有限核通过，CURRENT／预算保持；原完整runtime正文校验仍读六个框架二进制各三遍，不能冒称“0媒体读取”，但未读取素材包银行或原角色音轨。未重跑旧19个owner／CAS suite。

共享serve读取controlled prepared CURRENT的窄针另过，未真正启服务。上述证据均不代替Root实际激活、六HEAD就绪、canonical提交及GUI收尾。
