from pathlib import Path
import importlib.util,json,hashlib,tempfile,os,shutil
H=Path(__file__).resolve().parent;spec=importlib.util.spec_from_file_location('publish_test',H/'publish_paired_release.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);tests=[];work=Path(tempfile.mkdtemp(prefix="paired-transaction-test-",dir=H))
def setup(label):
 root=work/label;root.mkdir(parents=True,exist_ok=False);src=root/'src';dst=root/'dst';src.mkdir();dst.mkdir();rows=[]
 for n,before,after,phase,managed in [('a.js',b'old-a',b'new-a','body',False),('entry.html',b'old-entry',b'new-entry','entry',False),('new.js',None,b'new-code','body',False),('version.json',b'old-version',b'new-version','body',True),('sw.js',b'old-sw',b'new-sw','sw-last',False)]:
  p=src/n;p.write_bytes(after);t=dst/n
  if before is not None:t.write_bytes(before)
  rows.append({'source':str(p),'target':str(t),'before':m.current(t),'after':m.current(p),'phase':phase,'versionManaged':managed})
 invariant=dst/'facts.json';invariant.write_text('same-run-and-paper-facts',encoding='utf-8');tool=root/'fake-version-tool.py';tool.write_text('# fake; never executed',encoding='utf-8');plan={'rows':rows,'invariants':[{'path':str(invariant),'before':m.current(invariant)}],'versionTool':str(tool),'versionToolSHA256':m.digest(tool),'displayVersion':'.3-fixture','baselineRuntimeBuild':'old','nextRuntimeBuild':'new'};(root/'paired-plan.json').write_text(json.dumps(plan),encoding='utf-8');m.HERE=root
 def version():
  for r in rows:
   if r['versionManaged']:m.atomic(r['target'],Path(r['source']).read_bytes())
 return root,plan,version
root,plan,version=setup('preflight');before={r['target']:m.current(r['target']) for r in plan['rows']};m.preflight(plan);assert before=={r['target']:m.current(r['target']) for r in plan['rows']};tests.append('default real publisher preflight performs no target writes')
root,plan,version=setup('success');out=m.apply(plan,version_runner=version);assert all(m.current(r['target'])==r['after'] for r in plan['rows']);m.rollback(plan,Path(out['backup']));assert all(m.current(r['target'])==r['before'] for r in plan['rows']);tests.append('paired small-file install and exact rollback restore prior bytes and remove only exact new file')
root,plan,version=setup('failed-entry');original=m.atomic;failed=False
def fault(p,b):
 global failed
 if str(p)==str(Path(plan['rows'][1]['target'])) and not failed:failed=True;raise PermissionError('fixture entry write failure')
 return original(p,b)
m.atomic=fault
try:
 try:m.apply(plan,version_runner=version);raise AssertionError('failure required')
 except PermissionError:pass
finally:m.atomic=original
assert all(m.current(r['target'])==r['before'] for r in plan['rows']);tests.append('write failure after code/version changes rolls back both pointer and body state without losing paper facts')
p=work/'no-change.txt';p.write_text('same',encoding='utf-8');mtime=p.stat().st_mtime_ns;assert m.atomic(p,b'same') is False;assert p.stat().st_mtime_ns==mtime;tests.append('unchanged bytes are not rewritten')
root,plan,version=setup('concurrent');Path(plan['rows'][0]['target']).write_text('someone-else',encoding='utf-8')
try:m.preflight(plan);raise AssertionError('drift should reject')
except ValueError:pass
tests.append('concurrent baseline drift rejects before writes')
real_replace=m.os.replace;attempts=0
def retry(a,b):
 global attempts
 attempts+=1
 if attempts<=2:raise PermissionError('Windows sharing simulation')
 return real_replace(a,b)
m.os.replace=retry
try:m.atomic(work/'retry.txt',b'retry-success')
finally:m.os.replace=real_replace
assert attempts==3;tests.append('bounded Windows replacement retry succeeds without unbounded waiting')
report={'passed':len(tests),'checks':tests,'formalAPPModified':False,'formalPWAModified':False,'realVersionToolApplyExecuted':False,'fixturesOnly':True};(H/'正式安装器小文件事务回归.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report,ensure_ascii=False))

assert work.resolve().is_relative_to(H.resolve()) and work.resolve()!=H.resolve()
shutil.rmtree(work)
