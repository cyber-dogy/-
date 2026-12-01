"""Cooperative whole-library pause -> VoiceDesign exit -> Base ICL exit -> resume."""
from pathlib import Path
import os,sys,json,time,subprocess,psutil,datetime,traceback,tempfile
ROOT=Path(r'G:\诡镇奇谈\自建过场');STUDIO=ROOT/'语音工作室';HERE=Path(__file__).resolve().parent;PY=STUDIO/'.venv/Scripts/python.exe';LIB=STUDIO/'合成全库自制旁白.py';RENDER=HERE/'render_eight_source_takes.py';BUDGET=STUDIO/'资源预算.json';REASON='root-eight-house-continuous-narrator-v1'
load=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def save(p,d):
 p=Path(p);fd,n=tempfile.mkstemp(prefix='.'+p.name+'.serial-',dir=p.parent)
 try:
  with os.fdopen(fd,'w',encoding='utf-8') as f:json.dump(d,f,ensure_ascii=False,indent=2);f.flush();os.fsync(f.fileno())
  os.replace(n,p)
 finally:
  if os.path.exists(n):os.unlink(n)
def actual(pid,script):
 try:return psutil.Process(pid).is_running() and any(Path(arg).resolve()==script.resolve() for arg in psutil.Process(pid).cmdline()[1:] if arg.endswith('.py'))
 except (psutil.Error,OSError):return False
original=load(BUDGET);record=load(STUDIO/'当前语音Worker.json');previous=int(record['pid']);assert actual(previous,LIB),'Expected library worker is not actually alive';assert not original.get('paused'),'Respect existing user pause'
env={**os.environ,'PYTHONUTF8':'1','PYTHONIOENCODING':'utf-8'};paused=False;child=None;codes={};success=False
try:
 save(BUDGET,{**original,'paused':True,'pauseReason':REASON});paused=True;save(HERE/'串行状态.json',{'state':'waiting-real-library-exit','previousWorkerPID':previous,'controllerPID':os.getpid()});deadline=time.monotonic()+90
 while actual(previous,LIB):
  if time.monotonic()>deadline:raise RuntimeError('Cooperative library exit timed out; no GPU reference model started')
  time.sleep(.5)
 for stage in ['dialogue']:
  now=load(BUDGET);assert now.get('paused') and now.get('pauseReason')==REASON,'User changed resource budget'
  window=HERE/('专用窗口-'+stage+'.json');save(window,{'allowGPU':True,'profileId':'eight-house-narrator','expiresUTC':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(minutes=30)).isoformat(),'authorizationNote':'User authorized full project and five original fixed actor references; root owns exclusive single-GPU scheduling; >=3GiB reserve.'})
  with (HERE/(stage+'.stdout.log')).open('wb') as out,(HERE/(stage+'.stderr.log')).open('wb') as err:
   child=subprocess.Popen([str(PY),str(RENDER),'--execute','--window',str(window)],cwd=HERE,env=env,stdout=out,stderr=err,creationflags=0x08000000);save(HERE/'串行状态.json',{'state':stage+'-running','launcherPID':child.pid,'controllerPID':os.getpid(),'libraryOldPIDExited':True});codes[stage]=child.wait(timeout=1280)
  if codes[stage]:raise RuntimeError(stage+' stage failed: '+str(codes[stage]))
  current=load(STUDIO/'当前语音Worker.json');assert not actual(int(current.get('pid',0)),RENDER),'GPU stage did not release actual worker'
  save(HERE/(stage+'-进程退出.json'),{'launcherPID':child.pid,'exitCode':codes[stage],'actualWorkerPID':current.get('pid'),'actualWorkerExited':True})
 check=subprocess.run([str(PY),str(RENDER)],cwd=HERE,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=30,creationflags=0x08000000)
 assert check.returncode==0,check.stderr.decode('utf-8','replace');assert len(load(HERE/'旁白实际候选/实际八段旁白.json'))==8;success=True
except BaseException as e:
 save(HERE/'运行错误.json',{'error':str(e),'traceback':traceback.format_exc(),'stages':codes});raise
finally:
 active=load(STUDIO/'当前语音Worker.json');actualPID=int(active.get('pid',0))
 if actual(actualPID,RENDER):psutil.Process(actualPID).terminate();psutil.Process(actualPID).wait(timeout=20)
 if child and child.poll() is None:child.terminate();child.wait(timeout=10)
 now=load(BUDGET)
 if paused and now.get('pauseReason')==REASON:
  now.update(paused=False,pauseReason='eight-house-narrator-exited-resume-library');save(BUDGET,now)
  alive=[p.pid for p in psutil.process_iter(['cmdline']) if p.info['cmdline'] and any(str(LIB).casefold()==x.casefold() for x in p.info['cmdline'][1:])]
  if not alive:
   logs=ROOT/'开发工作区/语音恢复记录'/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'-百赌八连续旁白后');logs.mkdir(parents=True,exist_ok=True)
   with (logs/'stdout.log').open('wb') as out,(logs/'stderr.log').open('wb') as err:resumed=subprocess.Popen([str(PY),str(LIB),'--mode','batch','--device','balanced'],cwd=STUDIO,env=env,stdout=out,stderr=err,creationflags=0x08000000)
   save(STUDIO/'全库后台进程.json',{'pid':resumed.pid,'script':str(LIB),'logDirectory':str(logs),'startedAt':datetime.datetime.now().isoformat(),'singleGPU':True,'minFreeVRAMGiB':3});save(HERE/'串行状态.json',{'state':'library-resumed','eightCompleteNarratorTakesProduced':success,'stages':codes,'libraryLauncherPID':resumed.pid,'logs':str(logs)})
  else:save(HERE/'串行状态.json',{'state':'existing-library-kept','eightCompleteNarratorTakesProduced':success,'libraryPIDs':alive,'stages':codes})
 else:save(HERE/'串行状态.json',{'state':'user-budget-preserved-no-auto-resume','eightCompleteNarratorTakesProduced':success,'stages':codes})

