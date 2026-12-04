import argparse,hashlib,importlib.util,json,sys
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.dont_write_bytecode=True
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('frozen_raw79_hint',here.parent/'顶部地点提示避开地图占区-V79-v5/serve_raw79_hint.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app-checkpoint80'
base.ALIASES=json.loads((here/'aliases-checkpoint80.json').read_text('utf-8'))
plan=json.loads((here/'H80来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-checkpoint80.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args();assert args.port==18836,'exact local preview port only'
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print('V.20261204.80 local preview on127.0.0.1:18836; no save/public/PWA change',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
