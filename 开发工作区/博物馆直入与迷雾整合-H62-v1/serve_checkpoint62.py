import argparse,hashlib,importlib.util,json
from http.server import ThreadingHTTPServer
from pathlib import Path
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('frozen_h61',here.parent/'首三章短确认整合-H61-v1/serve_checkpoint61.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app-checkpoint62'
base.ALIASES=json.loads((here/'aliases-checkpoint62.json').read_text('utf-8'))
plan=json.loads((here/'H62来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-checkpoint62.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert 1024<=args.port<=65535
 if args.port==18832:
  base.OVER=here/'app-user62'
  up=json.loads((here/'H62用户HTTP计划.json').read_text('utf-8'))
  assert up['aliasesSHA256']==plan['aliasesSHA256']
  base.PINS={r['url']:r for r in up['endpoints']}
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print(f'H62 candidate on127.0.0.1:{args.port}; public unchanged',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
