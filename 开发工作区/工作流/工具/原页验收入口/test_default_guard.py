"""Bounded default-only guards. Never runs the native gate, starts a server, or reads media."""
from pathlib import Path
import sys,importlib.util,io,contextlib,json,hashlib,builtins,socket,subprocess
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;F=P.parents[1];ROOT=F.parents[1]
spec=importlib.util.spec_from_file_location('release_validate',P/'release_validate.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
T=F/'配音/133集成准备/candidate-V.20261211.133/transport-reference.candidate.json'
BASE=['--transport',str(T),'--sha','7a0754ff7ad56cda9c4214db9633a9bec4e22daf7b3a77e51f624d3d80e029bd','--expected-parent-sha','b6df95cbca4b6cb51a8b87db550463a60e4a0d6a0adf0e8b68ac75e1d2c7a950','--expected-parent-runtime','c0f7cb7e14caef235f4e']
rawopen=Path.open;rawbopen=builtins.open;rawsocket=socket.socket;rawrun=subprocess.run;rawpopen=subprocess.Popen
attempts=[];cases=[];current=ROOT/'发行版本/CURRENT.json';before=current.read_bytes()
def guarded_open(p,mode='r',*a,**k):
 p=Path(p)
 if any(x in mode for x in 'wax+') or p.suffix.lower() in ['.wav','.mp3','.flac','.ogg','.png','.ttf','.pt','.safetensors'] or p.suffix=='.json' and 'native-data' in p.name:
  attempts.append(str(p));raise AssertionError('forbidden body/write '+str(p))
 return rawopen(p,mode,*a,**k)
def guarded_builtin(p,mode='r',*a,**k):
 if isinstance(p,(str,Path)):return guarded_open(p,mode,*a,**k)
 return rawbopen(p,mode,*a,**k)
def denied(*a,**k):attempts.append('socket/subprocess');raise AssertionError('execution forbidden')
def case(name,args,expected=0,needle=None):
 out=io.StringIO()
 with contextlib.redirect_stdout(out):code=m.main(args)
 result=json.loads(out.getvalue());assert code==expected,(name,code,result)
 if needle:assert needle in result['error'],(name,result)
 if code==0:assert result['guardOnly'] and result['bankReads']==result['mediaReads']==0 and not result['serviceStarted'] and not result['subprocessStarted']
 cases.append(dict(name=name,exit=code,TFiles=result.get('TFiles'),runtimeFiles=result.get('runtimeFiles'),deferredBinary=len(result.get('deferredFrameworkBinaryTuples',[])),error=result.get('error')))
try:
 Path.open=guarded_open;builtins.open=guarded_builtin;socket.socket=denied;subprocess.run=denied;subprocess.Popen=denied
 case('unbound default',['preflight'])
 for mode in ['preflight','serve','gate']:case(mode+' actual133 default',[mode]+BASE+['--checks',str(P/'checks-133.json')])
 bad=BASE.copy();bad[3]='0'*64;case('changed actual T refused',['gate']+bad,2,'actual T pin changed')
 bad=BASE.copy();bad[5]='0'*64;case('wrong recovery parent refused',['gate']+bad,2,'expected parent SHA differs')
 bad=BASE.copy();bad[7]='wrong';case('wrong parent runtime refused',['gate']+bad,2,'expected parent runtime differs')
 case('future134 assertions not satisfied by old133',['gate']+BASE+['--checks',str(P/'checks-134.json')],2,'absent actual alias')
 case('execution cannot omit actual input',['gate','--run'],2,'execution requires exact actual input')
 assert not attempts;assert current.read_bytes()==before
finally:
 Path.open=rawopen;builtins.open=rawbopen;socket.socket=rawsocket;subprocess.run=rawrun;subprocess.Popen=rawpopen
report=dict(status='PASS-default-only-ports',cases=cases,forbiddenAttempts=attempts,bankReads=0,mediaReads=0,network=0,servicesStarted=0,subprocessesStarted=0,CURRENTUnchanged=True)
(P/'默认guard有限核.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report,ensure_ascii=False))
