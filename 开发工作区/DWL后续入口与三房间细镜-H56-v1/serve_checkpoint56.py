import argparse,hashlib,importlib.util,json
from http.server import ThreadingHTTPServer
from pathlib import Path
here=Path(__file__).parent
spec=importlib.util.spec_from_file_location('frozen_h50',here.parent/'DWL顶部规则提示去重-H53-v1/serve_checkpoint53.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app-checkpoint56';base.ALIASES=json.loads((here/'aliases-checkpoint56.json').read_text('utf-8'))
plan=json.loads((here/'H56来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-checkpoint56.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={m['url']:m for m in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=18833);args=parser.parse_args()
 assert 1024<=args.port<=65535
 if args.port==18832:
  base.OVER=here/'app-user56'
  user_plan=json.loads((here/'H56用户HTTP计划.json').read_text('utf-8'))
  assert user_plan['aliasesSHA256']==plan['aliasesSHA256']
  base.PINS={m['url']:m for m in user_plan['endpoints']}
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print(f'H56 local preview on127.0.0.1:{args.port}; public unchanged',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
