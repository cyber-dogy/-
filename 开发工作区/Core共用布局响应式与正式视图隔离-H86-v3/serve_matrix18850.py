import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
from http.server import ThreadingHTTPServer
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
INPUTS=[{'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Core共用推进布置与显式入口隔离-H86-v1\\H86仅18850布局候选冻结.json', 'sha256': '17efc25c17e52ad0beaa0b99fd4ddf61bcf891ef0d5b3d2ffcb3d5af320aad86', 'kind': 'freeze'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\DWL布置遭遇组标签共用布局窄修-v3\\遭遇组只读标签共用布局双alias候选冻结.json', 'sha256': '1a8623ce2ad52399d15a9eeebad6235912fa4c82b7bd85b1badf7fb907178381', 'kind': 'freeze'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\地图中等占区与显式折叠共用后继-v1\\共用地图适中占区与手动折叠候选冻结.json', 'sha256': '7ca1589e95e7826a4cc3e5dcca006d232e6470b5b5c6b7c6a4c1fe9a60a8cd75', 'kind': 'freeze'}, {'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\DWL共用布置保留Core双列窄后继-v2\\保留Core原双列CSS单alias候选冻结.json', 'sha256': '6cb878e4f2255a0ad2a84dea18303e28c49b03c9bf617b4405673c4009a09781', 'kind': 'freeze'}, {'kind': 'freeze', 'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Core共用推进布置与地图隔离-H86-v2\\H86-v2仅18850布局候选冻结.json', 'sha256': '38c0c20efa69762875446b96b85f62ef442161b99dc914c9a3dad3d25b45c04f'}, {'kind': 'freeze', 'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\小横窗台面预算与地图边界最小后继-v1\\小横窗单CSS候选冻结.json', 'sha256': 'e0d2d0418cee0da2b77652232139262009f9af6ea15dd1f29ff5a304c41d82d7'}, {'kind': 'html-view-source', 'path': 'G:\\诡镇奇谈\\自建过场\\开发工作区\\Doom正式单次开场整合-H84-v1\\app-user84\\诡镇氛围伴侣.html', 'sha256': '5da479fe68e9a16fd196b473216271d7c48fc5ba7d2948e1a72326a9fcb5614e', 'bytes': 30088}]
for r in INPUTS:
 assert H(r['path'])==r['sha256'],'sourceInputs changed'
 if r['kind']=='freeze':
  for m in json.loads(Path(r['path']).read_text('utf-8-sig'))['members']:assert H(m['path'])==m['sha256'] and Path(m['path']).stat().st_size==m['bytes']
 else:assert r['kind']=='html-view-source' and Path(r['path']).stat().st_size==r['bytes']
assert H(P/'aliases-checkpoint86.json')=='05c6ce90a4561ac16644e5d429dacd5cdbd70f276cba8c34ba8a4ffd09e072ca'
PLANS={'formal': ('H86来源HTTP计划.json', '1001c85bfa4c443792f14976295573850f8c301978b8328b83dab63485c1f735'), 'qa': ('H86-QA来源HTTP计划.json', '7f17d6ec013f448c52cfbea6a6004c91a043e928dbec51352a18834457d24fbb')}
for n,h in PLANS.values():assert H(P/n)==h
spec=importlib.util.spec_from_file_location('h86v2_handler_import_only',P.parent/'Core共用推进布置与地图隔离-H86-v2/serve_matrix18850.py')
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent);base=parent.base
def select_view(view):
 assert view in PLANS
 base.OVER=P/('app-'+view+'86');base.ALIASES=json.loads((P/'aliases-checkpoint86.json').read_text('utf-8'))
 base.PINS={r['url']:r for r in json.loads((P/PLANS[view][0]).read_text('utf-8'))['endpoints']}
select_view('formal')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,required=True);p.add_argument('--view',choices=['formal','qa'],default='formal');a=p.parse_args()
 assert a.port==18850,'H86-v3 only isolated loopback18850; all other ports refused'
 select_view(a.view)
 server=ThreadingHTTPServer(('127.0.0.1',18850),base.Handler);server.daemon_threads=True
 print('V.20261204.86 responsive candidate v3 only127.0.0.1:18850 view='+a.view+'; no save/source/media/PWA/public changes',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
