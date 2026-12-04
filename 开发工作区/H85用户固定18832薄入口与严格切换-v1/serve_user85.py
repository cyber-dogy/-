import argparse,hashlib,importlib.util,json,sys
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
PARENTS=[{'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Unseen正式标题原owner隔离整合-H85-v1\\H85仅RAW18848候选冻结.json', 'sha256': 'aa2c17dce4ffd6d3bed10c45a8858d0bcbc284175cc79884094b3d4681a3cfc0'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Doom正式单次开场整合-H84-v1\\H84本机最小候选冻结.json', 'sha256': 'abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\H84固定本机端口薄入口与用户切换-v2\\H84固定端口薄入口候选冻结.json', 'sha256': '11155b6f95a8b760ce3b4e21f48e2567b0fe3381d0053b0acc50d7f80940aedc'}]
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
for item in PARENTS:
 assert H(item['path'])==item['sha256'],'input freeze drift'
 for row in json.loads(Path(item['path']).read_text('utf-8'))['members']:
  assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
RAW=HERE.parent/'Unseen正式标题原owner隔离整合-H85-v1'
assert H(RAW/'aliases-checkpoint85.json')=='b641f98887113ccc81d95aa5d6a42bae0327f6cf04b42b56f79fdf60955c2ff5'
assert H(HERE/'H85用户HTTP计划.json')=='198cee01ca349f0cadc2e06e1bd22395a840d06e133072d2866bdd85a6dbbdeb'
# Import only the verified fixed-port H84 v2 user wrapper. Never execute broken v1 CLI.
spec=importlib.util.spec_from_file_location('fixed_h84_user_import_only',HERE.parent/'H84固定本机端口薄入口与用户切换-v2/serve_user84.py')
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent);base=parent.base
base.OVER=HERE.parent/'Doom正式单次开场整合-H84-v1/app-user84'
base.ALIASES=json.loads((RAW/'aliases-checkpoint85.json').read_text('utf-8'))
plan=json.loads((HERE/'H85用户HTTP计划.json').read_text('utf-8'));base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert args.port==18832,'H85 user loopback18832 only; QA and other ports refused'
 server=ThreadingHTTPServer(('127.0.0.1',18832),base.Handler);server.daemon_threads=True
 print('V.20261204.85 local user on127.0.0.1:18832; original run/manual start preserved',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
