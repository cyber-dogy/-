"""Exclusive Museum GPU controller. Actual library exit first, stage exits, always restore owned budget."""
from pathlib import Path
import os,sys,json,time,subprocess,psutil,datetime,traceback,tempfile
R=Path(r'G:/诡镇奇谈/自建过场');S=R/'语音工作室';O=Path(__file__).resolve().parent;PY=S/'.venv/Scripts/python.exe';LIB=S/'合成全库自制旁白.py';BUDGET=S/'资源预算.json';REASON='root-museum-fixed-voices-v1';LOCK=O/'controller.active.lock'
load=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
def save(p,d):
    p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);fd,n=tempfile.mkstemp(prefix='.'+p.name+'.museum-',dir=p.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf-8')as f:json.dump(d,f,ensure_ascii=False,indent=2);f.flush();os.fsync(f.fileno())
        os.replace(n,p)
    finally:
        if os.path.exists(n):os.unlink(n)
def actual(pid,script):
    try:return psutil.Process(pid).is_running()and any(Path(x).resolve()==Path(script).resolve()for x in psutil.Process(pid).cmdline()[1:]if x.endswith('.py'))
    except(psutil.Error,OSError):return False
if LOCK.exists():
    previous=load(LOCK);assert not psutil.pid_exists(previous['pid']),'Museum controller already active';LOCK.unlink()
with LOCK.open('x',encoding='utf-8')as f:json.dump({'pid':os.getpid(),'script':str(Path(__file__))},f)
original=load(BUDGET);record=load(S/'当前语音Worker.json');pid=int(record['pid']);assert pid==40556 and actual(pid,LIB),'Expected 40556 actual library identity changed before pause';assert not original.get('paused'),'Respect user pause';assert original['gpuMemoryGiB']<=5.5 and original['reservedFreeVRAMGiB']>=3
proc=psutil.Process(pid);save(O/'窗口前实际进程与预算.json',{'worker':record,'pid':pid,'actualExe':proc.exe(),'actualCmdline':proc.cmdline(),'budget':original,'nvidiaSMI':subprocess.check_output(['nvidia-smi','--query-gpu=memory.total,memory.used,memory.free','--format=csv,noheader,nounits'],text=True),'authorization':'ROOT/user explicitly authorized 2 original Museum refs +2 ICL +7 source-exact takes; one GPU only'})
env={**os.environ,'PYTHONUTF8':'1','PYTHONIOENCODING':'utf-8','PYTHONDONTWRITEBYTECODE':'1'};paused=False;child=None;success=False;codes={};our_scripts=[O/'render_museum_references.py',O/'render_seven_locked_takes.py']
def run_cpu(name,script,args=[]):
    with (O/(name+'.stdout.log')).open('wb')as out,(O/(name+'.stderr.log')).open('wb')as err:p=subprocess.run([str(PY),str(script),*args],cwd=O,env=env,stdout=out,stderr=err,timeout=90,creationflags=0x08000000)
    assert p.returncode==0,name+' preflight failed'
def gpu(stage,script,profile,args):
    global child
    now=load(BUDGET);assert now.get('paused')and now.get('pauseReason')==REASON
    window=O/('专用窗口-'+stage+'.json');save(window,{'allowGPU':True,'profileId':profile,'expiresUTC':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(minutes=30)).isoformat(),'authorizationNote':'Explicit user/ROOT Museum single-GPU original references and source-bound seven quotes; >=3GiB reserve, cap5.2GiB.'})
    with (O/(stage+'.stdout.log')).open('wb')as out,(O/(stage+'.stderr.log')).open('wb')as err:
        child=subprocess.Popen([str(PY),str(script),*args,'--execute','--window',str(window)],cwd=O,env=env,stdout=out,stderr=err,creationflags=0x08000000);save(O/'串行状态.json',{'state':stage+'-running','controllerPID':os.getpid(),'launcherPID':child.pid,'original40556Exited':True});codes[stage]=child.wait(timeout=1280)
    assert codes[stage]==0,stage+' failed '+str(codes[stage]);record=load(S/'当前语音Worker.json');assert not actual(int(record.get('pid',0)),script),'GPU stage worker still alive';save(O/(stage+'-实际进程退出.json'),{'launcherPID':child.pid,'actualWorkerPID':record.get('pid'),'exitCode':codes[stage],'actualWorkerExited':True})
try:
    run_cpu('reference-preflight',our_scripts[0],['--stage','check'])
    save(BUDGET,{**original,'paused':True,'pauseReason':REASON});paused=True;save(O/'串行状态.json',{'state':'waiting-library-safe-fragment-exit','controllerPID':os.getpid(),'previousWorkerPID':pid});deadline=time.monotonic()+180
    while actual(pid,LIB):
        if time.monotonic()>deadline:raise RuntimeError('Cooperative library exit timed out; no model started')
        time.sleep(.5)
    save(O/'全库原进程片段边界退出.json',{'actualPID':pid,'actualExited':True,'forcedTermination':False})
    gpu('design',our_scripts[0],'museum-original-design',['--stage','design'])
    gpu('prompt',our_scripts[0],'museum-original-prompt',['--stage','prompt'])
    run_cpu('register',O/'register_museum_profiles.py');run_cpu('takes-preflight',our_scripts[1])
    gpu('takes',our_scripts[1],'museum-role-takes',[])
    rows=load(O/'对白实际候选/实际七段角色对白.json');assert len(rows)==7;success=True
except BaseException as e:
    save(O/'运行错误.json',{'error':str(e),'traceback':traceback.format_exc(),'stages':codes});raise
finally:
    rec=load(S/'当前语音Worker.json');worker=int(rec.get('pid',0))
    for script in our_scripts:
        if actual(worker,script):psutil.Process(worker).terminate();psutil.Process(worker).wait(timeout=20)
    if child and child.poll()is None:child.terminate();child.wait(timeout=10)
    now=load(BUDGET)
    if paused and now.get('pauseReason')==REASON:
        save(BUDGET,{**now,'paused':False,'pauseReason':'museum-fixed-voices-exited-resume-library'})
        alive=[]
        for p in psutil.process_iter(['pid','cmdline']):
            try:
                if p.info['cmdline']and any(str(LIB).casefold()==x.casefold()for x in p.info['cmdline'][1:]):alive.append(p.pid)
            except psutil.Error:pass
        if not alive:
            logs=R/'开发工作区/语音恢复记录'/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'-Museum两参考七对白后');logs.mkdir(parents=True,exist_ok=True)
            with(logs/'stdout.log').open('wb')as out,(logs/'stderr.log').open('wb')as err:resumed=subprocess.Popen([str(PY),str(LIB),'--mode','batch','--device','balanced'],cwd=S,env=env,stdout=out,stderr=err,creationflags=0x08000000)
            save(S/'全库后台进程.json',{'pid':resumed.pid,'script':str(LIB),'logDirectory':str(logs),'startedAt':datetime.datetime.now().isoformat(),'singleGPU':True,'minFreeVRAMGiB':3});save(O/'串行状态.json',{'state':'library-resumed','actualMuseumReferencesAndICL':2 if success else None,'sevenTakesProduced':success,'stages':codes,'libraryLauncherPID':resumed.pid,'logs':str(logs)})
        else:save(O/'串行状态.json',{'state':'existing-library-kept','sevenTakesProduced':success,'libraryPIDs':alive,'stages':codes})
    else:save(O/'串行状态.json',{'state':'external-budget-preserved-no-auto-resume','sevenTakesProduced':success,'stages':codes})
    if LOCK.exists()and load(LOCK).get('pid')==os.getpid():LOCK.unlink()
