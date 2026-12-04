"""Switch a frozen material-only localhost18852 preview, preserving the actual18850 owner."""
from pathlib import Path
from html.parser import HTMLParser
import argparse,hashlib,json,psutil,subprocess,time,urllib.request
D=Path(__file__).resolve().parents[1];H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
ap=argparse.ArgumentParser(allow_abbrev=False)
for k in ['plan','previous-plan','freeze','output']:ap.add_argument('--'+k,type=Path,required=True)
for k in ['plan-sha256','previous-plan-sha256','freeze-sha256']:ap.add_argument('--'+k,required=True)
for k in ['old-listener','protected-main-listener','choices','patches']:ap.add_argument('--'+k,type=int,required=True)
ap.add_argument('--appended-script',action='append',default=[])
a=ap.parse_args();assert 1<=a.choices<=52 and not a.output.exists()
for p in [a.plan,a.previous_plan,a.freeze,a.output]:assert p.resolve().is_relative_to(D.resolve())
assert H(a.plan)==a.plan_sha256 and H(a.previous_plan)==a.previous_plan_sha256 and H(a.freeze)==a.freeze_sha256
for row in J(a.freeze)['members']:assert H(row['path'])==row['sha256']
q,prior=J(a.plan),J(a.previous_plan);assert q['port']==prior['port']==18852 and q['bind']==prior['bind']=='127.0.0.1' and len(q['sceneIds'])==len(set(q['sceneIds']))==a.choices and len(q['patches'])==a.patches
for row in q['patches'].values():assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['size']
if not a.appended_script:
 assert all(q['patches']['诡镇氛围伴侣.html'][key]==prior['patches']['诡镇氛围伴侣.html'][key]for key in ['sha256','size'])
 assert (a.plan.parent/'script-order.json').read_bytes()==(a.previous_plan.parent/'script-order.json').read_bytes()
else:
 assert len(set(a.appended_script))==len(a.appended_script) and all(url in q['patches'] and url not in prior['patches'] and url.endswith('.js') and all(c.isalnum() or c in '-_.' for c in url) for url in a.appended_script)
 page='诡镇氛围伴侣.html';before=Path(prior['patches'][page]['path']).read_bytes();after=Path(q['patches'][page]['path']).read_bytes()
 assert hashlib.sha256(before).hexdigest()==prior['patches'][page]['sha256'] and len(before)==prior['patches'][page]['size']
 tags=''.join('<script src="'+url+'"></script>\n' for url in a.appended_script).encode()
 assert after==before+tags,'Only the explicitly named late scripts may append to the exact original player HTML bytes'
 old_order=J(a.previous_plan.parent/'script-order.json')['final'];new_order=J(a.plan.parent/'script-order.json')['final'];assert new_order==old_order+a.appended_script
 class Scripts(HTMLParser):
  def __init__(self):super().__init__();self.urls=[]
  def handle_starttag(self,tag,attrs):
   attrs=dict(attrs)
   if tag=='script' and attrs.get('src'):self.urls.append(attrs['src'])
 parser=Scripts();parser.feed(after.decode('utf-8'));assert parser.urls==new_order
server=a.plan.parent/'serve_preview18852.py';oldserver=a.previous_plan.parent/'serve_preview18852.py';old=psutil.Process(a.old_listener);command=old.cmdline();assert str(oldserver) in command and a.previous_plan_sha256 in command
connections=psutil.net_connections('tcp');assert len([c for c in connections if c.status=='LISTEN' and c.laddr.port==18852 and c.pid==a.old_listener])==1 and any(c.status=='LISTEN' and c.laddr.port==18850 and c.pid==a.protected_main_listener for c in connections)
runtime=old.exe();check=subprocess.run([runtime,'-B',str(server),'--verify-only','--expected-plan-sha256',a.plan_sha256],check=True,capture_output=True,text=True);assert json.loads(check.stdout)['passed'] is True
a.output.parent.mkdir(parents=True,exist_ok=True);stdout=a.output.with_suffix('.stdout.log').open('ab');stderr=a.output.with_suffix('.stderr.log').open('ab');old.terminate();old.wait(10)
proc=subprocess.Popen([runtime,'-B',str(server),'--expected-plan-sha256',a.plan_sha256],cwd=str(server.parent),stdout=stdout,stderr=stderr,creationflags=subprocess.CREATE_NO_WINDOW)
try:
 for _ in range(40):
  assert proc.poll() is None
  try:
   with urllib.request.urlopen('http://127.0.0.1:18852/',timeout=4)as r:body=r.read()
   if hashlib.sha256(body).hexdigest()==q['patches']['index.html']['sha256'] and body.count(b'<a href=')==a.choices:break
  except OSError:pass
  time.sleep(.1)
 else:raise RuntimeError('Exact isolated chooser not ready')
 listeners=psutil.net_connections('tcp');assert any(c.status=='LISTEN' and c.laddr.port==18852 and c.pid==proc.pid for c in listeners) and any(c.status=='LISTEN' and c.laddr.port==18850 and c.pid==a.protected_main_listener for c in listeners)
 report=dict(passed=True,oldOwnedPIDExited=a.old_listener,oldOwnedCommand=command,actualListenerPID=proc.pid,planSHA256=a.plan_sha256,freezeSHA256=a.freeze_sha256,sceneChoices=a.choices,patches=a.patches,main18850PIDUnchanged=a.protected_main_listener,originalHTMLAndScriptOrderBytesRetained=not a.appended_script,explicitLateScriptAppendOnly=a.appended_script,wholeChapterUnlocked=False,publicChanged=False,actualBrowserOrAudioListeningPassed=False,verificationToolSHA256=H(__file__))
 a.output.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode());print(json.dumps(dict(passed=True,listenerPID=proc.pid,choices=a.choices,reportSHA256=H(a.output)),ensure_ascii=False))
except Exception:
 if proc.poll() is None:proc.terminate();proc.wait(10)
 restored=subprocess.Popen([runtime,'-B',str(oldserver),'--expected-plan-sha256',a.previous_plan_sha256],cwd=str(oldserver.parent),stdout=stdout,stderr=stderr,creationflags=subprocess.CREATE_NO_WINDOW)
 print(json.dumps(dict(rollbackLaunched=True,pid=restored.pid)));raise
