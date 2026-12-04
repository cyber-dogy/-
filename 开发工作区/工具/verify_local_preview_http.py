"""Read-only localhost preview body, script and WAV Range verification. No browser acceptance."""
from pathlib import Path
import argparse,hashlib,json,urllib.parse,urllib.request
ap=argparse.ArgumentParser(allow_abbrev=False);ap.add_argument('--plan',type=Path,required=True);ap.add_argument('--plan-sha256',required=True);ap.add_argument('--port',type=int,choices=[18850,18852],required=True);ap.add_argument('--choices',type=int,required=True);ap.add_argument('--scripts',type=int,required=True);ap.add_argument('--range-wav',action='append',required=True);ap.add_argument('--output',type=Path,required=True);a=ap.parse_args()
D=Path(__file__).resolve().parents[1];H=lambda b:hashlib.sha256(b).hexdigest();assert a.plan.resolve().is_relative_to(D.resolve())and a.output.resolve().is_relative_to(D.resolve())and not a.output.exists();assert H(a.plan.read_bytes())==a.plan_sha256
q=json.loads(a.plan.read_text('utf-8-sig'));assert q.get('port',a.port)==a.port;root='http://127.0.0.1:'+str(a.port)+'/'
def get(url,method='GET',headers=None):
 assert not url.startswith(('http:','https:','//'))
 with urllib.request.urlopen(urllib.request.Request(root+urllib.parse.quote(url,safe='/?:=&%'),method=method,headers=headers or {}),timeout=15) as response:return response.read(),response.status,dict(response.headers)
rows=[]
for url,row in q['patches'].items():
 b,status,_=get(url);assert status==200 and len(b)==row['size'] and H(b)==row['sha256'];rows.append(dict(url=url,bytes=len(b),sha256=H(b)))
b,status,_=get('');assert status==200 and H(b)==q['patches']['index.html']['sha256']and b.count(b'<a href=')==a.choices
scripts=json.loads((a.plan.parent/'script-order.json').read_text('utf-8-sig'))['final'];assert len(scripts)==a.scripts
for url in scripts:assert get(url,'HEAD')[1]==200
for url in a.range_wav:
 b,status,headers=get(url,headers={'Range':'bytes=0-43'});assert status==206 and len(b)==44 and b[:4]==b'RIFF' and headers['Content-Range'].startswith('bytes 0-43/')
report=dict(passed=True,url=root,planSHA256=a.plan_sha256,HTTPBodies=rows,bodyCount=len(rows),scriptHEADs=len(scripts),WAVRangeCases=len(a.range_wav),rangeURLs=a.range_wav,choices=a.choices,serviceStartedByVerifier=False,actualBrowserOrListeningPassed=False,wholeChapterUnlocked=False,verificationToolSHA256=H(Path(__file__).read_bytes()))
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode());print(json.dumps(dict(passed=True,bodies=len(rows),scripts=len(scripts),range=len(a.range_wav),reportSHA256=H(a.output.read_bytes())),ensure_ascii=False))
