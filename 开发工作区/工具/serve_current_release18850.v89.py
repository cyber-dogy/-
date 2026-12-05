"""Single local user endpoint for the exact CURRENT formal/PWA release. Never writes browser state."""
from pathlib import Path
from http.server import ThreadingHTTPServer
import argparse,hashlib,json,importlib.util,sys
D=Path(__file__).resolve().parents[1];ROOT=D.parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_bytes())
def main():
 ap=argparse.ArgumentParser(allow_abbrev=False);ap.add_argument('--expected-current-sha256',required=True);ap.add_argument('--verify-only',action='store_true');a=ap.parse_args()
 current=ROOT/'发行版本/CURRENT.json';assert H(current)==a.expected_current_sha256;c=J(current)
 t=Path(c['transportPath']);assert t.resolve().is_relative_to(D.resolve()) and H(t)==c['transportSHA256'];T=J(t)
 rm=T['files']['runtime-manifest.json'];assert H(rm['path'])==rm['sha256'] and Path(rm['path']).stat().st_size==rm['size'];r=J(rm['path']);assert r['buildId']==T['runtimeBuildId']==c['runtimeBuildId'] and r['displayVersion']==c['version']=='V.20261205.89'
 for row in r['files']:
  f=T['files'][row['path']];assert f['sha256']==row['sha256'] and f['size']==row['size'] and H(f['path'])==row['sha256']
 for u,f in T['files'].items():
  p=Path(u);assert not p.is_absolute()and'..'not in p.parts;assert Path(f['path']).is_file()and Path(f['path']).stat().st_size==f['size']
 original=D/'H49独立包接线候选-v2/serve_qa18834.py';argv=sys.argv[:]
 try:
  sys.argv=[str(original),'--transport',str(t)];spec=importlib.util.spec_from_file_location('release_range_transport',original);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
 finally:sys.argv=argv
 base.FILES=T['files'] # no QA-only routes; root is formal index.html, SW owns original native injection.
 class Handler(base.Handler):
  def send_header(self,name,value):
   if name=='X-AH-Isolated-Test':return
   return super().send_header(name,value)
 if a.verify_only:
  print(json.dumps(dict(passed=True,port=18850,version=c['version'],runtimeBuildId=T['runtimeBuildId'],referenceFiles=len(T['files']),root='index.html',exactCurrentTransportSHA256=H(t),runtimeBodiesSHA256Verified=True,noBrowserStorageTouched=True,listenerStarted=False)));return
 server=ThreadingHTTPServer(('127.0.0.1',18850),Handler);server.daemon_threads=True
 print('Current '+c['version']+' formal/PWA http://127.0.0.1:18850/ ; same origin, original package/SW flow',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
if __name__=='__main__':main()
