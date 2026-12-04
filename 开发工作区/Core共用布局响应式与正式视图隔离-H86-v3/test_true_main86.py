"""Actual Main under an inert listener; never runs a browser or binds a port."""
from pathlib import Path
import contextlib,hashlib,http.server,io,json,runpy,sys
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def verify_cases():
    class Fake:
        calls=[]
        def __init__(self,address,handler):self.address=address;self.handler=handler;self.served=0;self.closed=0;self.calls.append(self)
        def serve_forever(self):self.served+=1
        def server_close(self):self.closed+=1
    old=http.server.ThreadingHTTPServer;argv=sys.argv[:];rows=[]
    try:
        http.server.ThreadingHTTPServer=Fake
        for view in ['formal','qa']:
            for port in [18850,18832,18836,18842,18846,18848,18858]:
                Fake.calls=[];sys.argv=[str(P/'serve_matrix18850.py'),'--port',str(port)]
                if view=='qa':sys.argv+=['--view','qa']
                error=None;loaded=None
                try:
                    with contextlib.redirect_stdout(io.StringIO()):loaded=runpy.run_path(str(P/'serve_matrix18850.py'),run_name='__main__')
                except AssertionError as e:error=str(e)
                if port==18850:
                    assert not error and len(Fake.calls)==1
                    f=Fake.calls[0];assert f.address==('127.0.0.1',18850) and f.served==f.closed==1
                    name='H86来源HTTP计划.json' if view=='formal' else 'H86-QA来源HTTP计划.json';plan=json.loads((P/name).read_text('utf-8'))
                    aliases=json.loads((P/'aliases-checkpoint86.json').read_text('utf-8'))
                    assert loaded['base'].PINS=={r['url']:r for r in plan['endpoints']} and loaded['base'].ALIASES==aliases
                    assert len(loaded['base'].PINS)==1087 and len(aliases)==969
                    handler=object.__new__(loaded['base'].Handler)
                    for url in ['诡镇氛围伴侣.html','framework-version.js','advance-conditions.js','chapter-preparation-view.js','chapter-preparation-view.css','companion.js','player-updates.js','restart-game.js','lost-planner.native.js','dwl-three-real-foley-data.js','dwl-three-real-foley-install.js','cinematic-map-proportions.js','cinematic-map-proportions.css','scene-map.js']:
                        r=loaded['base'].PINS[url];p=Path(handler.translate_path('/'+url));assert p.resolve()==Path(r['path']).resolve() and H(p)==r['sha256']
                    body=Path(handler.translate_path('/诡镇氛围伴侣.html')).read_bytes()
                    assert (b'user-preview-hide-readonly-qa' in body)==(view=='formal')
                    assert b'readMuseumFogGates' in body or b'museum-fog-diagnostic-bootstrap.js' in body
                    rows.append(dict(name=view+' exact HTML/14 original handler responses/PINS/default presentation',passed=True))
                else:assert error and not Fake.calls
                rows.append(dict(name=view+' true Main port '+str(port),passed=True,allowed=port==18850))
    finally:http.server.ThreadingHTTPServer=old;sys.argv=argv
    return dict(passed=True,groups=len(rows),checks=rows,actualListenerCreated=False,realMainExecutedUnderFakeListener=True,
        defaultFormalHasExactExistingUserHideQA=True,explicitQAStillAvailable=True,browserServiceOrRealSaveTouched=False)
if __name__=='__main__':print(json.dumps(verify_cases(),ensure_ascii=False))
