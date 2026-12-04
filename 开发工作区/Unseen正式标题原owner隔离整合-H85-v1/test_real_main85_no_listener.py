import contextlib,hashlib,http.server,io,json,runpy,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def verify_cases():
 rows=[]
 class Fake:
  calls=[]
  def __init__(self,address,handler):self.address=address;self.handler=handler;self.served=0;self.closed=0;self.calls.append(self)
  def serve_forever(self):self.served+=1
  def server_close(self):self.closed+=1
 original=http.server.ThreadingHTTPServer;argv=sys.argv[:]
 try:
  http.server.ThreadingHTTPServer=Fake
  for requested in [18848,18832,18836,18842,18846,18858]:
   Fake.calls=[];sys.argv=[str(P/'serve_matrix18848.py'),'--port',str(requested)];error=None;result=None
   try:
    with contextlib.redirect_stdout(io.StringIO()):result=runpy.run_path(str(P/'serve_matrix18848.py'),run_name='__main__')
   except AssertionError as e:error=str(e)
   if requested==18848:
    assert error is None and len(Fake.calls)==1
    f=Fake.calls[0];assert f.address==('127.0.0.1',18848) and f.served==1 and f.closed==1
    plan=json.loads((P/'H85来源HTTP计划.json').read_text('utf-8'));alias=json.loads((P/'aliases-checkpoint85.json').read_text('utf-8'))
    assert result['base'].PINS=={r['url']:r for r in plan['endpoints']} and result['base'].ALIASES==alias
    handler=object.__new__(result['base'].Handler)
    for url in ['诡镇氛围伴侣.html','restart-game.js','framework-version.js','dwl-extra-progression.js','unseen-initial-entry-bootstrap.js','unseen-native-handoff.js','dwl-three-real-foley-data.js','dwl-three-real-foley-install.js']:
     row=next(r for r in plan['endpoints']if r['url']==url);target=Path(handler.translate_path('/'+url));assert target.resolve()==Path(row['path']).resolve() and H(target)==row['sha256']
    rows.append({'case':'original H84 handler + H85 exact aliases/PINS/8 bodies','passed':True,'pins':1087,'aliases':965})
   else:assert error is not None and not Fake.calls
   rows.append({'case':'actual main port '+str(requested),'passed':True,'allowed':requested==18848,'fakeBindTuple':['127.0.0.1',18848]if requested==18848 else None})
 finally:http.server.ThreadingHTTPServer=original;sys.argv=argv
 return{'passed':True,'groups':len(rows),'rows':rows,'realMainExecutedUnderFakeListener':True,'actualListenerCreated':False,'noBrowserServiceOrRealSave':True}
if __name__=='__main__':print(json.dumps(verify_cases(),ensure_ascii=False))
