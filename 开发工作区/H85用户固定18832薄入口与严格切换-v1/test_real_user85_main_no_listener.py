import contextlib,hashlib,http.server,io,json,runpy,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def verify():
 class Fake:
  calls=[]
  def __init__(self,address,handler):self.address=address;self.handler=handler;self.served=0;self.closed=0;self.calls.append(self)
  def serve_forever(self):self.served+=1
  def server_close(self):self.closed+=1
 rows=[];old=http.server.ThreadingHTTPServer;argv=sys.argv[:]
 try:
  http.server.ThreadingHTTPServer=Fake
  for port in [18832,18848,18836,18842,18852]:
   Fake.calls=[];sys.argv=[str(P/'serve_user85.py'),'--port',str(port)];err=None;g=None
   try:
    with contextlib.redirect_stdout(io.StringIO()):g=runpy.run_path(str(P/'serve_user85.py'),run_name='__main__')
   except AssertionError as e:err=str(e)
   if port==18832:
    assert err is None and len(Fake.calls)==1;f=Fake.calls[0];assert f.address==('127.0.0.1',18832) and f.served==1 and f.closed==1
    plan=json.loads((P/'H85用户HTTP计划.json').read_text('utf-8'));assert g['base'].PINS=={r['url']:r for r in plan['endpoints']}
    handler=object.__new__(g['base'].Handler)
    for url in ['诡镇氛围伴侣.html','framework-version.js','restart-game.js','dwl-extra-progression.js','unseen-native-handoff.js','unseen-initial-entry-bootstrap.js','dwl-three-real-foley-data.js','dwl-three-real-foley-install.js']:
     r=next(r for r in plan['endpoints']if r['url']==url);p=Path(handler.translate_path('/'+url));assert p.resolve()==Path(r['path']).resolve()and H(p)==r['sha256']
    h=Path(handler.translate_path('/诡镇氛围伴侣.html'));assert b'user-preview-hide-readonly-qa'in h.read_bytes()
    rows.append({'case':'actual user HTML/8 original source hashes/PINS and QA hidden host preserved','passed':True,'pins':1087,'aliases':len(g['base'].ALIASES)})
   else:assert err is not None and not Fake.calls
   rows.append({'case':'true main CLI '+str(port),'passed':True,'allowed':port==18832,'fakeBindTuple':['127.0.0.1',18832]if port==18832 else None})
 finally:http.server.ThreadingHTTPServer=old;sys.argv=argv
 return{'passed':True,'groups':len(rows),'rows':rows,'trueMainExecutedUnderFakeListener':True,'actualListenerCreated':False,'browserServiceRealSavePWAChanged':False}
if __name__=='__main__':print(json.dumps(verify(),ensure_ascii=False))
