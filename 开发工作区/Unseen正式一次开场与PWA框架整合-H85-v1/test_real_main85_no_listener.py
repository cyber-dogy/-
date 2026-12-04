import contextlib,http.server,io,json,runpy,sys,hashlib
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent
class Fake:
 calls=[]
 def __init__(self,address,handler):self.address=address;self.handler=handler;self.served=0;self.closed=0;Fake.calls.append(self)
 def serve_forever(self):self.served+=1
 def server_close(self):self.closed+=1
old=http.server.ThreadingHTTPServer;argv=sys.argv[:];rows=[]
try:
 http.server.ThreadingHTTPServer=Fake
 for port in [18846,18832,18836,18842,18844,18848,18858]:
  Fake.calls=[];sys.argv=[str(P/'serve_staging.py'),'--port',str(port)];error=None
  try:
   with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):r=runpy.run_path(str(P/'serve_staging.py'),run_name='__main__')
  except SystemExit as e:error=e.code
  if port==18846:
   assert error is None and len(Fake.calls)==1
   f=Fake.calls[0];assert f.address==('127.0.0.1',18846) and f.served==f.closed==1
   T=json.loads((P/'transport-reference.candidate.json').read_text('utf-8'));assert r['base'].FILES==T['files']
   for u in ['restart-game.js','framework-version.js','player-build.js','player-version.js','sw.js','runtime-manifest.json','packs/dwl/manifest.json','cinematic-map-proportions.css']:
    x=T['files'][u];b=Path(x['path']).read_bytes();assert len(b)==x['size'] and hashlib.sha256(b).hexdigest()==x['sha256']
  else:assert error==2 and Fake.calls==[]
  rows.append({'port':port,'acceptedUnderFakeListener':port==18846,'passed':True})
finally:http.server.ThreadingHTTPServer=old;sys.argv=argv
out={'passed':True,'rows':rows,'actualMainExecuted':True,'actualNetworkListener':False,'realCacheOrSaveTouched':False}
(P/'真正Main固定18846受控.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(out,ensure_ascii=False))
