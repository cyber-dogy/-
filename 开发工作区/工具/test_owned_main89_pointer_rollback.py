"""Execute actual switcher main with controlled process/socket/HTTP doubles; no real service touched."""
from pathlib import Path
import importlib.util,json,hashlib,sys,types
from unittest.mock import patch
P=Path(__file__).resolve().parent;D=P.parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();HB=lambda b:hashlib.sha256(b).hexdigest()
helper=P/'switch_owned_main89_loopback.py';outdir=D/'任务运行/DWL89安全切换指针回退受控核-v1';assert not outdir.exists();outdir.mkdir(parents=True)
class ProcError(Exception):pass
class Gone(ProcError):pass
class Timeout(ProcError):pass
def run(fail_new):
 name='failure-old-body-rollback'if fail_new else'success-child-listener';folder=outdir/name;folder.mkdir();fakeDev=folder/'project/开发工作区';fakeDev.mkdir(parents=True);current=fakeDev.parent/'发行版本/CURRENT.json';current.parent.mkdir();current.write_bytes(b'CURRENT89');previous=fakeDev/'CURRENT88.before.json';previous.write_bytes(b'CURRENT88')
 spec=importlib.util.spec_from_file_location('switcher_'+name,helper);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 processes={};active=[10];starts=[];stops=[]
 oldcmd=['python.exe','old.py'];newcmd=['python.exe','new.py']
 class Process:
  def __init__(self,pid,cmd=None,parent=None):
   if cmd is None:
    if pid not in processes:raise Gone()
    self.__dict__=processes[pid].__dict__;return
   self.pid=pid;self.cmd=cmd;self.parent=parent;self.created=1 if pid==10 else 100;self.alive=True;processes[pid]=self
  def create_time(self):return self.created
  def exe(self):return'python.exe'
  def cmdline(self):return self.cmd
  def parents(self):return[self.parent]if self.parent else[]
  def terminate(self):
   stops.append(self.pid);self.alive=False;processes.pop(self.pid,None)
   if active[0]==self.pid:active[0]=None
  def wait(self,*args):return 0
  def kill(self):self.terminate()
 Process(10,oldcmd)
 class Popen:
  def __init__(self,cmd,**kwargs):
   self.pid=20 if cmd==newcmd else 30;launch=Process(self.pid,cmd);listener=Process(self.pid+1,cmd,launch);active[0]=listener.pid;starts.append(cmd)
 def connections(*args):return[]if active[0]is None else[types.SimpleNamespace(status='LISTEN',laddr=types.SimpleNamespace(port=18850,ip='127.0.0.1'),pid=active[0])]
 oldhtml=b'<script src="old.js"></script>';oldver=b'87';newhtml=b'<script src="new.js"></script>';newver=b'88'
 class Response:
  def __init__(self,b):self.b=b
  def __enter__(self):return self
  def __exit__(self,*args):pass
  def read(self):return self.b
 def urlopen(url,**kwargs):
  assert active[0]is not None
  old=active[0]in[10,31]
  b=(oldver if old else newver)if'version'in url else(oldhtml if old else b'BAD'if fail_new else newhtml)
  return Response(b)
 url='http://127.0.0.1:18850/'
 q=dict(port=18850,bind='127.0.0.1',pins=[dict(path=str(helper),sha256=H(helper))],oldIdentity=dict(pid=10,create_time=1,exe='python.exe',cmdline=oldcmd),newCommand=newcmd,newListenerExpected=dict(exe='python.exe',cmdline=newcmd),verifyCommand=['verify'],cwd=str(folder),scripts=1,httpBodies=[dict(url=url,sha256=HB(newhtml)),dict(url=url+'framework-version.js',sha256=HB(newver))],rollbackHTTPBodies=[dict(url=url,sha256=HB(oldhtml)),dict(url=url+'framework-version.js',sha256=HB(oldver))])
 q['releasePointerRollback']={'path':str(current),'previousFile':str(previous),'expectedNewSHA256':H(current),'previousSHA256':H(previous)}
 plan=fakeDev/'plan.json';plan.write_text(json.dumps(q));output=fakeDev/'receipt.json'
 fakeps=types.SimpleNamespace(Process=Process,net_connections=connections,Error=ProcError,NoSuchProcess=Gone,TimeoutExpired=Timeout)
 fakesub=types.SimpleNamespace(Popen=Popen,run=lambda *a,**k:types.SimpleNamespace(stdout='{"passed":true}'),CREATE_NO_WINDOW=0)
 argv=['switcher','--plan',str(plan),'--plan-sha256',H(plan),'--output',str(output),'--execute']
 failed=False
 with patch.object(sys,'argv',argv),patch.dict(m.__dict__,D=fakeDev,psutil=fakeps,subprocess=fakesub,time=types.SimpleNamespace(time=lambda:100,sleep=lambda n:None),urllib=types.SimpleNamespace(request=types.SimpleNamespace(urlopen=urlopen))):
  try:m.main()
  except RuntimeError:
   assert fail_new;failed=True
 receipt=json.loads(output.read_bytes())
 if fail_new:
  assert failed and active[0]==31 and stops==[10,21,20] and starts==[newcmd,oldcmd]
  assert receipt['rollbackVersionAndBodiesVerified']and receipt['rollbackListener']['pid']==31
  assert receipt['releasePointerRestored']and current.read_bytes()==b'CURRENT88'
 else:assert active[0]==21 and stops==[10]and starts==[newcmd]and receipt['passed']and current.read_bytes()==b'CURRENT89'
 return dict(name=name,passed=True,activeControlledPID=active[0],stoppedControlledPIDs=stops,receiptSHA256=H(output))
result=dict(passed=True,cases=[run(False),run(True)],executedActualSwitcherMain=True,allProcessesSocketsAndHTTPControlled=True,noRealServiceStartedOrStopped=True)
p=outdir/'真实切换main受控子进程与失败回退双路.json';p.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(dict(passed=True,reportPath=str(p),sha256=H(p)),ensure_ascii=False))
