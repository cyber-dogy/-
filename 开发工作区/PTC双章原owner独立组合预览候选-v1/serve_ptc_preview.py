import argparse,hashlib,importlib.util,json
from pathlib import Path
from http.server import ThreadingHTTPServer
here=Path(__file__).parent
spec=importlib.util.spec_from_file_location('ptc_preview_parent',here.parent/'首三章短确认整合-H61-v1/serve_checkpoint61.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app';base.ALIASES=json.loads((here/'aliases-preview.json').read_text('utf-8'))
plan=json.loads((here/'独立预览完整HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-preview.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={x['url']:x for x in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert 1024<=args.port<=65535 and args.port not in [8765,8767,8768,8839,18832,18833,18834,18836], 'isolated ROOT-chosen unused port required'
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print(f'PTC independent candidate at127.0.0.1:{args.port}; not published',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
