import argparse,hashlib,importlib.util,json
from http.server import ThreadingHTTPServer
from pathlib import Path
here=Path(__file__).parent
spec=importlib.util.spec_from_file_location('frozen_h48',here.parent/'DWL固定开场与迷失首批聚合-H48-v1/serve_checkpoint48.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
base=prior.base
base.OVER=here/'app-checkpoint49'
base.ALIASES=json.loads((here/'aliases-checkpoint49.json').read_text('utf-8'))
plan=json.loads((here/'H49来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-checkpoint49.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={row['url']:row for row in plan['endpoints']}
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=18833);args=parser.parse_args()
    assert 1024<=args.port<=65535
    server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
    print(f'H49 private on127.0.0.1:{args.port}; no official/public change',flush=True)
    try:server.serve_forever()
    finally:server.server_close()
