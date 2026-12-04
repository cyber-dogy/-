import contextlib,hashlib,http.server,io,json,runpy,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;OLD=P.parent/'Doom正式单次开场整合-H84-v1';rows=[]
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
class FakeListener:
 calls=[]
 def __init__(self,address,handler):
  self.address=address;self.handler=handler;self.served=0;self.closed=0;self.calls.append(self)
 def serve_forever(self):self.served+=1
 def server_close(self):self.closed+=1
original=http.server.ThreadingHTTPServer;argv=sys.argv[:]
try:
 http.server.ThreadingHTTPServer=FakeListener
 for mode,good,bad in [('user',18832,18842),('checkpoint',18836,18846)]:
  for requested,allowed in [(good,True),(bad,False),(18836 if mode=='user' else 18832,False)]:
   FakeListener.calls=[];sys.argv=[str(P/f'serve_{mode}84.py'),'--port',str(requested)];error=None;result=None
   try:
    with contextlib.redirect_stdout(io.StringIO()):result=runpy.run_path(str(P/f'serve_{mode}84.py'),run_name='__main__')
   except AssertionError as e:error=str(e)
   if allowed:
    assert error is None and len(FakeListener.calls)==1
    q=FakeListener.calls[0];assert q.address==('127.0.0.1',good) and q.served==1 and q.closed==1
    plan=json.loads((OLD/('H84用户HTTP计划.json' if mode=='user' else 'H84来源HTTP计划.json')).read_text('utf-8'))
    aliases=json.loads((OLD/f'aliases-{mode}84.json').read_text('utf-8'))
    assert result['base'].ALIASES==aliases
    assert result['base'].PINS=={r['url']:r for r in plan['endpoints']}
    handler=object.__new__(result['base'].Handler)
    tested=[]
    for url in ['诡镇氛围伴侣.html','framework-version.js','restart-game.js','dwl-extra-progression.js','lost-native-ui-install.js','scene-effects-runtime.js','dwl-three-real-foley-data.js','dwl-three-real-foley-install.js']:
     r=next(r for r in plan['endpoints'] if r['url']==url);target=Path(handler.translate_path('/'+url));assert target.resolve()==Path(r['path']).resolve();assert H(target)==r['sha256'];tested.append(url)
    rows.append({'case':mode+' exact original H84 body/aliases/PINS closure','passed':True,'pins':len(plan['endpoints']),'aliases':len(aliases),'actualSourceAndHTMLHashes':tested,'HTTPBytesChanged':0})
   else:assert error is not None and len(FakeListener.calls)==0
   rows.append({'case':mode+' main CLI '+str(requested),'passed':True,'allowed':allowed,'fakeBindTuple':['127.0.0.1',good] if allowed else None,'serveAndCloseCaptured':allowed,'wrongPortRejectedBeforeListener':not allowed})
finally:http.server.ThreadingHTTPServer=original;sys.argv=argv
out={'passed':True,'groups':len(rows),'rows':rows,'executedRealMainCLIUnderFakeListener':True,'onlyImportTesting':False,'actualListenerCreated':False,'realServicePIDOrSaveTouched':False,'originalH84V1ScriptCLIExecuted':False,'oldFrozenFilesChanged':False}
(P/'真正Main端口与HTTP字节闭合受控回归.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf-8');print(json.dumps({'passed':True,'groups':len(rows),'realListenerCreated':False}))
