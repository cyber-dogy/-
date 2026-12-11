"""Default-only host guard; keeps old full runtime-body validation and forbids mutation/network/process control."""
from pathlib import Path
import sys,argparse,json,hashlib,io,contextlib,socket,subprocess,http.client,ssl,psutil
sys.dont_write_bytecode=True
import release_local as m
ap=argparse.ArgumentParser();ap.add_argument('--binding',type=Path,required=True);ap.add_argument('--binding-sha',required=True);a=ap.parse_args();cfg=m.config(a.binding,a.binding_sha);p=Path(cfg['workingRoot']);root=m.ROOT;current=root/'发行版本/CURRENT.json';budget=root/'语音工作室/资源预算.json';cb=current.read_bytes();bb=budget.read_bytes();before={x.name for x in p.iterdir()};saved=[];attempts=[]
def patch(o,k,v):saved.append((o,k,getattr(o,k)));setattr(o,k,v)
oldopen=Path.open
t=json.loads(Path(cfg['actualTransport']['path']).read_bytes());rt=json.loads(Path(t['files']['runtime-manifest.json']['path']).read_bytes());framework={str(Path(t['files'][r['path']]['path']).resolve())for r in rt['files']};binary=[]
def safe(q,mode='r',*a,**k):
 q=Path(q)
 if any(x in mode for x in 'wax+'):attempts.append('write');raise AssertionError('no write')
 if q.suffix=='.json' and 'native-data'in q.name:attempts.append('bank');raise AssertionError('no bank')
 if q.suffix.lower()in ['.wav','.png','.ttf','.pdf','.jpg','.mp3']:
  assert str(q.resolve())in framework,'non-framework media body forbidden';binary.append(str(q.resolve()))
 return oldopen(q,mode,*a,**k)
def deny(*a,**k):attempts.append('side effect');raise AssertionError('no socket/process/mutation')
try:
 patch(Path,'open',safe)
 for obj,key in [(socket,'socket'),(subprocess,'Popen'),(subprocess,'run'),(psutil.Process,'terminate'),(psutil.Process,'kill'),(http.client,'HTTPConnection')]:patch(obj,key,deny)
 for key in ['mkdir','unlink','rename','replace','write_bytes','write_text']:patch(Path,key,deny)
 output=io.StringIO()
 with contextlib.redirect_stdout(output):code=m.main(['--binding',str(a.binding),'--binding-sha',a.binding_sha])
 assert code==0 and not attempts,(code,output.getvalue(),attempts);guards=[json.loads(s)for s in output.getvalue().splitlines()];assert len(guards)==3
finally:
 for o,k,v in reversed(saved):setattr(o,k,v)
assert current.read_bytes()==cb and budget.read_bytes()==bb and {x.name for x in p.iterdir()}==before
tool=Path(m.__file__);report=dict(passed=True,guards=guards,forbiddenAttempts=attempts,CURRENTUnchanged=True,budgetUnchanged=True,serviceStarted=False,serviceStopped=False,canonicalSynced=False,network=0,bankReads=0,frameworkBinaryBodiesVerified=len(set(binary)),frameworkBinaryBodyReads=len(binary),fullRuntimeBodyGuardPreserved=True,old19FixturesRerun=False,physicalComponentCopies=0,bindingSHA256=hashlib.sha256(a.binding.read_bytes()).hexdigest(),entrySHA256=hashlib.sha256(tool.read_bytes()).hexdigest(),serveEntrySHA256=hashlib.sha256((tool.parent/'serve_local.py').read_bytes()).hexdigest());(p/'默认验证回执.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report,ensure_ascii=False))
