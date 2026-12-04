"""Switch only the owned localhost18850 append-only media preview; validate bodies and scripts."""
from pathlib import Path
from html.parser import HTMLParser
import argparse,hashlib,json,psutil,subprocess,time,urllib.parse,urllib.request
D=Path(__file__).resolve().parents[1];H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
ap=argparse.ArgumentParser(allow_abbrev=False)
for k in ['plan','previous-plan','freeze','output']:ap.add_argument('--'+k,type=Path,required=True)
for k in ['plan-sha256','previous-plan-sha256','freeze-sha256','version']:ap.add_argument('--'+k,required=True)
ap.add_argument('--old-listener',type=int,required=True);ap.add_argument('--body-count',type=int,required=True);ap.add_argument('--script-count',type=int,required=True);ap.add_argument('--late-script',action='append',required=True);a=ap.parse_args()
for p in [a.plan,a.previous_plan,a.freeze,a.output]:assert p.resolve().is_relative_to(D.resolve())
assert not a.output.exists() and H(a.plan)==a.plan_sha256 and H(a.previous_plan)==a.previous_plan_sha256 and H(a.freeze)==a.freeze_sha256
for row in J(a.freeze)['members']:assert H(row['path'])==row['sha256']
q,prior=J(a.plan),J(a.previous_plan);assert q['version']==a.version and q['parentServer']==prior['parentServer'] and q['parentServerSHA256']==prior['parentServerSHA256'] and len(q['patches'])==a.body_count
assert set(prior['patches'])<=set(q['patches']) and {k for k in prior['patches'] if q['patches'][k]!=prior['patches'][k]}<={'framework-version.js','诡镇氛围伴侣.html'}
for row in q['patches'].values():assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['size']
server=a.plan.parent/'serve_preview18850.py';oldserver=a.previous_plan.parent/'serve_preview18850.py';assert server.exists()
class Scripts(HTMLParser):
 def __init__(self):super().__init__();self.src=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if tag=='script' and attrs.get('src'):self.src.append(attrs['src'])
def scripts(raw):p=Scripts();p.feed(raw.decode('utf-8'));return p.src
def request(url,method='GET'):
 with urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:18850/'+urllib.parse.quote(url,safe='/?=&'),method=method),timeout=8) as r:return r.read(),r.status
page='诡镇氛围伴侣.html';oldsrc=scripts(request(page)[0]);newsrc=scripts(Path(q['patches'][page]['path']).read_bytes());assert newsrc==oldsrc+a.late_script and len(newsrc)==a.script_count
active=[c for c in psutil.net_connections('tcp') if c.status=='LISTEN' and c.laddr.port==18850];assert len(active)==1 and active[0].pid==a.old_listener
owned=[psutil.Process(a.old_listener)]
def matches(p):return str(oldserver) in p.cmdline() and a.previous_plan_sha256 in p.cmdline()
assert matches(owned[0]);parent=owned[0].parent()
if parent and matches(parent):owned.append(parent)
identities=[dict(pid=p.pid,command=p.cmdline(),createTime=p.create_time(),exe=p.exe()) for p in owned];runtime=owned[0].exe();check=subprocess.run([runtime,'-B',str(server),'--verify-only','--expected-plan-sha256',a.plan_sha256],check=True,capture_output=True,text=True);assert json.loads(check.stdout)['passed'] is True
a.output.parent.mkdir(parents=True,exist_ok=True);outlog=a.output.with_suffix('.stdout.log').open('ab');errlog=a.output.with_suffix('.stderr.log').open('ab')
owned[0].terminate();owned[0].wait(10)
for p in owned[1:]:p.wait(10)
proc=subprocess.Popen([runtime,'-B',str(server),'--expected-plan-sha256',a.plan_sha256],cwd=str(server.parent),stdout=outlog,stderr=errlog,creationflags=subprocess.CREATE_NO_WINDOW)
try:
 for _ in range(40):
  assert proc.poll() is None
  try:
   if a.version.encode() in request('framework-version.js')[0]:break
  except OSError:pass
  time.sleep(.1)
 else:raise RuntimeError('New preview failed readiness')
 listeners=[c for c in psutil.net_connections('tcp') if c.status=='LISTEN' and c.laddr.port==18850];assert len(listeners)==1 and listeners[0].pid==proc.pid
 bodies=[]
 for url,row in q['patches'].items():
  body,status=request(url);assert status==200 and len(body)==row['size'] and hashlib.sha256(body).hexdigest()==row['sha256'];bodies.append(dict(url=url,bytes=len(body),sha256=row['sha256']))
 for url in newsrc:assert request(url,'HEAD')[1]==200
 report=dict(passed=True,version=a.version,actualListenerPID=proc.pid,directRuntimeNoRedirector=True,oldOwnedTreeExited=identities,planSHA256=a.plan_sha256,combinationFreezeSHA256=a.freeze_sha256,bodyCount=len(bodies),HTTPBodies=bodies,scriptCount=len(newsrc),originalScriptPrefix=len(oldsrc),lateScriptOrder=a.late_script,previousPatchPrefixRetainedExceptHTMLVersion=True,publicChanged=False,Hall18852Changed=False,actualBrowserVisualOrAudioAccepted=False,verificationToolSHA256=H(__file__))
 a.output.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode());print(json.dumps(dict(passed=True,version=a.version,listenerPID=proc.pid,HTTPBodies=len(bodies),scripts=len(newsrc),reportSHA256=H(a.output)),ensure_ascii=False))
except Exception:
 if proc.poll() is None:proc.terminate();proc.wait(10)
 restored=subprocess.Popen([runtime,'-B',str(oldserver),'--expected-plan-sha256',a.previous_plan_sha256],cwd=str(oldserver.parent),stdout=outlog,stderr=errlog,creationflags=subprocess.CREATE_NO_WINDOW)
 print(json.dumps(dict(rollbackLaunched=True,actualRuntimePID=restored.pid)));raise
