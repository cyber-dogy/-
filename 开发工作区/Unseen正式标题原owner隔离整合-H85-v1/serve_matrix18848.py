import argparse,hashlib,importlib.util,json,sys
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
PARENTS=[{'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Doom正式单次开场整合-H84-v1\\H84本机最小候选冻结.json', 'sha256': 'abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Unseen独立正式标题同owner接续候选-v1\\Unseen正式标题原owner单alias候选冻结.json', 'sha256': '41bf6f9beaee88b8f9c00b27b5bfed4389b191bd1d225f33284089a1cb89fea4'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\H84固定本机端口薄入口与用户切换-v2\\H84固定端口薄入口候选冻结.json', 'sha256': '11155b6f95a8b760ce3b4e21f48e2567b0fe3381d0053b0acc50d7f80940aedc'}]
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
for item in PARENTS:
 assert H(item['path'])==item['sha256'],'input freeze drift'
 for row in json.loads(Path(item['path']).read_text('utf-8'))['members']:
  assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
assert H(HERE/'aliases-checkpoint85.json')=='b641f98887113ccc81d95aa5d6a42bae0327f6cf04b42b56f79fdf60955c2ff5'
assert H(HERE/'H85来源HTTP计划.json')=='d4fde0ef927ee2b785995a62f63649217d65f4107f886813881bc56b89b8956f'
# Import ONLY the fixed-port H84 v2 wrapper; no frozen broken v1 CLI is executed.
spec=importlib.util.spec_from_file_location('fixed_h84_checkpoint_import_only',HERE.parent/'H84固定本机端口薄入口与用户切换-v2/serve_checkpoint84.py')
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent);base=parent.base
base.OVER=HERE/'app-checkpoint85'
base.ALIASES=json.loads((HERE/'aliases-checkpoint85.json').read_text('utf-8'))
plan=json.loads((HERE/'H85来源HTTP计划.json').read_text('utf-8'));base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert args.port==18848,'H85 isolated loopback 18848 only; all user/other QA ports refused'
 server=ThreadingHTTPServer(('127.0.0.1',18848),base.Handler);server.daemon_threads=True
 print('V.20261204.85 isolated RAW on127.0.0.1:18848; no save/PWA/public change',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
