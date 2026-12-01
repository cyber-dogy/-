"""Small paired framework delta. Default is read-only; --apply belongs to ROOT after native approval."""
from pathlib import Path
import argparse,datetime,hashlib,json,os,subprocess,sys,tempfile,time
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text('utf-8-sig'))
def current(p):
 p=Path(p);return {'sha256':digest(p),'size':p.stat().st_size} if p.is_file() else None
def safe(p):
 p=Path(p).absolute()
 if not p.resolve().is_relative_to(ROOT.resolve()) or p.resolve()==ROOT.resolve():raise ValueError('outside project: '+str(p))
 q=p
 while q!=ROOT:
  if q.is_symlink() or (hasattr(q,'is_junction') and q.is_junction()):raise ValueError('linked path rejected: '+str(q))
  q=q.parent
 return p
def atomic(p,data):
 p=safe(p);p.parent.mkdir(parents=True,exist_ok=True)
 if p.is_file() and p.read_bytes()==data:return False
 fd,temp=tempfile.mkstemp(prefix='.'+p.name+'.paired-',dir=p.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
  for attempt in range(7):
   try:os.replace(temp,p);return True
   except PermissionError:
    if attempt==6:raise
    time.sleep(min(.08*2**attempt,.6))
 finally:
  if os.path.exists(temp):os.unlink(temp)
def write_json(p,value):atomic(p,(json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode())
def preflight(plan):
 for r in plan['rows']:
  if current(safe(r['source']))!=r['after']:raise ValueError('candidate drift '+r['source'])
  if current(safe(r['target']))!=r['before']:raise ValueError('baseline drift '+r['target'])
 for r in plan['invariants']:
  if current(safe(r['path']))!=r['before']:raise ValueError('protected invariant drift '+r['path'])
 if digest(safe(plan['versionTool']))!=plan['versionToolSHA256']:raise ValueError('canonical version tool drift')
 return {'ok':True,'mode':'paired-read-only-preflight','displayVersion':plan['displayVersion'],'baselineRuntimeBuild':plan['baselineRuntimeBuild'],'nextRuntimeBuild':plan['nextRuntimeBuild'],'changedFiles':len(plan['rows']),'newBytes':sum(r['after']['size'] for r in plan['rows']),'mediaBodyCopies':0,'fullDeployExecuted':False,'DWLFullPackageReady':False}
def rollback(plan,backup):
 backup=safe(backup);j=load(backup/'journal.json')
 if j['planSHA256']!=digest(HERE/'paired-plan.json'):raise ValueError('rollback plan changed')
 for i,r in reversed(list(enumerate(plan['rows']))):
  p=safe(r['target']);c=current(p)
  if c==r['before']:continue
  if c!=r['after']:raise ValueError('rollback refuses concurrent bytes '+str(p))
  if r['before'] is None:p.unlink() # exact bounded new file only
  else:
   old=backup/'before'/str(i)
   if current(old)!=r['before']:raise ValueError('backup corrupt')
   atomic(p,old.read_bytes())
 for r in plan['invariants']:
  if current(r['path'])!=r['before']:raise ValueError('protected invariant changed during rollback')
 j['status']='rolled-back';write_json(backup/'journal.json',j)
 return {'ok':True,'mode':'rollback','backup':str(backup)}
def apply(plan,version_runner=None):
 preflight(plan);backup=HERE/('安装备份-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'));backup.mkdir();j={'planSHA256':digest(HERE/'paired-plan.json'),'status':'prepared','written':[]};write_json(backup/'journal.json',j)
 for i,r in enumerate(plan['rows']):
  if r['before'] is not None:atomic(backup/'before'/str(i),safe(r['target']).read_bytes())
 try:
  # All source/runtime bodies first. Canonical tool is invoked exactly once just before pointer switches.
  for i,r in enumerate(plan['rows']):
   if r.get('versionManaged') or r['phase']!='body':continue
   if current(r['target'])!=r['before']:raise ValueError('concurrent target change')
   atomic(r['target'],safe(r['source']).read_bytes());j['written'].append(i)
  for r in plan['rows']:
   if r.get('versionManaged') and current(r['target'])!=r['before']:raise ValueError('version changed concurrently')
  if version_runner:version_runner()
  else:subprocess.run([sys.executable,plan['versionTool'],'--apply'],check=True,capture_output=True,text=True)
  for i,r in enumerate(plan['rows']):
   if r.get('versionManaged'):
    if current(r['target'])!=r['after']:raise ValueError('canonical version tool did not emit expected .3')
    j['written'].append(i)
  for phase in ['entry','manifest','sw-last']:
   for i,r in enumerate(plan['rows']):
    if r.get('versionManaged') or r['phase']!=phase:continue
    if current(r['target'])!=r['before']:raise ValueError('concurrent pointer change')
    atomic(r['target'],safe(r['source']).read_bytes());j['written'].append(i)
    j['status']='installing';write_json(backup/'journal.json',j)
  for r in plan['rows']:
   if current(r['target'])!=r['after']:raise ValueError('installed byte mismatch '+r['target'])
  for r in plan['invariants']:
   if current(r['path'])!=r['before']:raise ValueError('protected invariant changed')
  j['status']='installed';write_json(backup/'journal.json',j)
  return {'ok':True,'mode':'paired-install','backup':str(backup),'displayVersion':plan['displayVersion'],'nextRuntimeBuild':plan['nextRuntimeBuild'],'mediaBodyCopies':0}
 except Exception as e:
  j['status']='failed';j['error']=str(e);write_json(backup/'journal.json',j)
  try:rollback(plan,backup)
  except Exception as re:j['rollbackError']=str(re);write_json(backup/'journal.json',j)
  raise
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--apply',action='store_true');p.add_argument('--rollback',type=Path);a=p.parse_args();plan=load(HERE/'paired-plan.json')
 if a.apply and a.rollback:p.error('choose one operation')
 print(json.dumps(rollback(plan,a.rollback) if a.rollback else apply(plan) if a.apply else preflight(plan),ensure_ascii=False))
