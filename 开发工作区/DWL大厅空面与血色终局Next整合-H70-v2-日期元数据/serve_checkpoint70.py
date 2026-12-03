import argparse,hashlib,importlib.util,json,sys
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.dont_write_bytecode=True
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('frozen_h70_v1',here.parent/'DWL大厅空面与血色终局Next整合-H70-v1/serve_checkpoint70.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app-checkpoint70'
base.ALIASES=json.loads((here/'aliases-checkpoint70.json').read_text('utf-8'))
plan=json.loads((here/'H70来源HTTP计划.json').read_text('utf-8'));assert hashlib.sha256((here/'aliases-checkpoint70.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args();assert 1024<=args.port<=65535
 if args.port==18832:
  base.OVER=here/'app-user70';up=json.loads((here/'H70用户HTTP计划.json').read_text('utf-8'));assert up['aliasesSHA256']==plan['aliasesSHA256'];base.PINS={r['url']:r for r in up['endpoints']}
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print(f'H70 prepared on127.0.0.1:{args.port}; public unchanged',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
