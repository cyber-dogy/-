import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
from http.server import ThreadingHTTPServer
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
PRIOR=HERE.parent/'Doom正式单次开场整合-H84-v1'
FREEZE=PRIOR/'H84本机最小候选冻结.json'
EXPECTED='abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(FREEZE)==EXPECTED,'H84 original input freeze changed'
for row in json.loads(FREEZE.read_text('utf-8'))['members']:
 assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
# v1 __main__ is known bad: import data/handler only, NEVER execute v1 script CLI.
spec=importlib.util.spec_from_file_location('frozen_h84_checkpoint_import_only',PRIOR/'serve_checkpoint84.py')
assert spec.name!='__main__'
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent)
base=parent.base
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert args.port==18836,'exact checkpoint loopback port 18836 only'
 server=ThreadingHTTPServer(('127.0.0.1',18836),base.Handler);server.daemon_threads=True
 print('V.20261204.84 local checkpoint on 127.0.0.1:18836; H84 HTTP bytes unchanged',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
