"""One parameterized same-origin/native-gate entry. Default is read-only; execution needs explicit flags."""
from pathlib import Path
import argparse,hashlib,json,sys
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;ROOT=P.parents[3]
BASELINE_ALIASES={'dwl-ordered-visual-data.js','dwl-ordered-visual-install.js','prologue-door-reuse.install.js','museum-original-actor-partitions.data.js','museum-original-actor-partitions.adapter.js','museum-original-actor-partitions.entry.js','dwl-blood-resolution-art-data.js','dwl-blood-resolution-art-install.js'}
DERIVED={'framework-version.js','player-build.js','player-version.js','native-framework-load-plan.json','sw.js','runtime-manifest.json'}
class Refusal(ValueError):pass
def require(ok,msg):
 if not ok:raise Refusal(msg)
def local(p):
 p=Path(p).resolve();require(p.is_relative_to(ROOT.resolve()),'path outside project');return p
def H(p):
 p=local(p);require(not(p.suffix=='.json'and'native-data'in p.name) and p.suffix.lower()in['.json','.js','.py','.cjs','.html','.svg']and p.stat().st_size<5*1024**2,'small metadata/code pin only, no bank/media');return hashlib.sha256(p.read_bytes()).hexdigest()
def meta(p):
 p=local(p);require(p.suffix=='.json'and not(p.suffix=='.json'and'native-data'in p.name) and p.stat().st_size<5*1024**2,'metadata only, no bank');return json.loads(p.read_bytes())
TEXT_RUNTIME={'.js','.cjs','.json','.html','.svg','.css','.txt','.webmanifest'}
def body(d,allow_framework_binary=False):
 p=local(d['path']);require((p.suffix in TEXT_RUNTIME or allow_framework_binary and p.suffix in['.png','.ttf','.wav'])and not(p.suffix=='.json'and'native-data'in p.name) and d['size']<3*1024**2,'runtime code only');b=p.read_bytes();require(len(b)==d['size']and hashlib.sha256(b).hexdigest()==d['sha256'],'runtime/source body changed: '+str(p));return b
def checked_meta(d):body(d);return meta(d['path'])
def parse_checks(path,sha=None):
 if path is None:return dict(schema='native-gate-assertions/1',name='builtin133-baseline-only',coverageAliases=[],checks=[]),None
 p=local(path);require(p.stat().st_size<=65536,'checks config too large');require(not sha or H(p)==sha,'checks pin changed');c=meta(p);require(c['schema']=='native-gate-assertions/1'and isinstance(c['checks'],list)and len(c['checks'])<=100,'bad checks schema')
 for check in c['checks']:
  require(check['type']in['truthy','equals','contractSHA','eventCount'],'unsupported semantic assertion')
  if check['type']in['truthy','equals']:require(isinstance(check.get('path'),str)and all(re.fullmatch(r'[A-Za-z_$][\w$]*',x)and x not in['__proto__','constructor','prototype']for x in check['path'].split('.')),'unsafe assertion path')
  if check['type']=='equals':require('value'in check,'equals needs value')
  if check['type']=='contractSHA':require(isinstance(check.get('sceneId'),str)and re.fullmatch('[a-f0-9]{64}',check.get('sha256','')),'contractSHA needs scene and exact SHA')
  if check['type']=='eventCount':require(isinstance(check.get('sceneId'),str)and isinstance(check.get('eventId'),str)and type(check.get('count'))is int and check['count']>=0,'eventCount needs exact scene/event/count')
 require(not c.get('coverageAliases')or c['checks'],'alias coverage needs semantic assertions');return c,dict(path=str(p),sha256=H(p))
import re
def validate(a,code_bodies=True):
 tp=local(a.transport);require(re.fullmatch('[a-f0-9]{64}',a.sha or''),'exact transport SHA required');require(H(tp)==a.sha,'actual T pin changed');t=meta(tp);receipt=meta(tp.parent/'编译回执.json');require(receipt['transport']['sha256']==a.sha,'compile receipt T differs');spec_path=local(receipt['sourceSpec']['path']);require(H(spec_path)==receipt['sourceSpec']['sha256'],'source spec changed');spec=meta(spec_path);parent=spec['parentTransport'];require(parent['sha256']==a.expected_parent_sha,'explicit expected parent SHA differs');require(H(parent['path'])==parent['sha256'],'actual parent T changed');base=meta(parent['path']);require(base['runtimeBuildId']==a.expected_parent_runtime,'explicit expected parent runtime differs')
 allowed={r['alias']for r in spec['sourceEdits']+spec['sourceAdditions']}|DERIVED;require(set(t['files'])==set(base['files'])|{r['alias']for r in spec['sourceAdditions']},'unreviewed T addition/removal')
 for alias,d in base['files'].items():
  if alias not in allowed:require(t['files'][alias]==d,'unplanned changed alias '+alias)
 for alias,d in t['files'].items():
  require(not Path(alias).is_absolute()and'\\'not in alias and'..'not in Path(alias).parts,'unsafe T alias');p=local(d['path']);require(p.is_file()and p.stat().st_size==d['size'],'descriptor size changed '+alias)
 rt=checked_meta(t['files']['runtime-manifest.json']);oldrt=checked_meta(base['files']['runtime-manifest.json']);require(rt['buildId']==t['runtimeBuildId']and rt['previousRuntimeBuildId']==base['runtimeBuildId'],'runtime identity chain differs');require(len(rt['files'])==len(oldrt['files'])+len(spec['newRuntimeAliases']),'runtime alias count differs');require({r['path']for r in rt['files']}=={r['path']for r in oldrt['files']}|set(spec['newRuntimeAliases']),'unreviewed runtime alias addition/removal')
 deferred=[]
 for r in rt['files']:
  d=t['files'][r['path']];require(d['size']==r['size']and d['sha256']==r['sha256'],'runtime row differs')
  if code_bodies:
   if Path(d['path']).suffix in TEXT_RUNTIME or a.run and a.mode=='serve':body(d,a.run and a.mode=='serve')
   else:deferred.append(dict(alias=r['path'],size=d['size'],sha256=d['sha256']))
 for alias in['packs/core/manifest.json','packs/shared/manifest.json','rules-offline-manifest.json']:require(t['files'][alias]==base['files'][alias],'original133 stable manifest changed: '+alias)
 manifest=checked_meta(t['files']['packs/dwl/manifest.json']);old=checked_meta(base['files']['packs/dwl/manifest.json']);require(manifest['files'][:len(old['files'])]==old['files']and manifest['nativeData']==old['nativeData'],'DWL retained tuples/bank differ; dedicated policy review needed');require(re.fullmatch(r'0\.1\.\d+',manifest['version']),'unsupported original gate version tag')
 checks,check_pin=parse_checks(a.checks,a.checks_sha);covered=BASELINE_ALIASES|set(checks.get('coverageAliases',[]));require(set(spec['newRuntimeAliases'])<=covered,'new runtime aliases need semantic assertion coverage config')
 for alias in checks.get('requiredAliases',[]):require(alias in t['files'],'checks require an absent actual alias: '+alias)
 return dict(transport=dict(path=str(tp),sha256=a.sha),runtimeBuildId=rt['buildId'],displayVersion=rt['displayVersion'],parentTransport=parent,parentRuntime=base['runtimeBuildId'],TFiles=len(t['files']),runtimeFiles=len(rt['files']),packVersion=manifest['version'],packFiles=len(manifest['files']),newRuntimeAliases=spec['newRuntimeAliases'],bankTuple=manifest['nativeData'],sourceSpec=receipt['sourceSpec'],checks=checks,checksPin=check_pin,deferredFrameworkBinaryTuples=deferred),t
def budget():
 b=meta(ROOT/'语音工作室/资源预算.json');require(b.get('gameMode')is False and b.get('paused')is False,'game or paused: no service/bank run')
def serve(request,t,port):
 import importlib.util
 original=ROOT/'开发工作区/任务运行/Root128图标shared011同源统一编译-v2/serve128v2_sameorigin18868.py';require(H(original)=='6e5a065faedff940963df21c332b43d751ef4f3d6501baafa62acc5bddd0dd7a','original same-origin handler changed')
 s=importlib.util.spec_from_file_location('immutable_original_sameorigin',original);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);m.namespace['TFILE']=Path(request['transport']['path']);base=m.handler_for(t['files'],port).__bases__[0]
 class Handler(base):
  def send_header(self,key,value):return super().send_header(key,str(port)+'; private-'+request['displayVersion']+'; not-CURRENT'if key.lower()=='x-ah-isolated-test'else value)
 server=m.ExclusiveServer(('127.0.0.1',port),Handler,bind_and_activate=False)
 try:server.server_bind();server.server_activate()
 except OSError as e:server.server_close();raise Refusal('loopback port occupied; no existing process stopped: '+str(e))
 server.daemon_threads=True;print(json.dumps(dict(listening=True,loopback='127.0.0.1',port=port,version=request['displayVersion'],runtime=request['runtimeBuildId'],CURRENTChanged=False)),flush=True)
 try:server.serve_forever()
 finally:server.server_close()
def parser():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('mode',choices=['preflight','serve','gate']);p.add_argument('--transport',type=Path);p.add_argument('--sha');p.add_argument('--expected-parent-sha');p.add_argument('--expected-parent-runtime');p.add_argument('--checks',type=Path);p.add_argument('--checks-sha');p.add_argument('--port',type=int,default=18868);p.add_argument('--run',action='store_true');p.add_argument('--allow-service',action='store_true');p.add_argument('--allow-bank-read',action='store_true');p.add_argument('--out',type=Path);return p
def main(argv=None):
 a=parser().parse_args(argv)
 try:
  if not a.transport:
   require(not a.run,'execution requires exact actual input');print(json.dumps(dict(guardOnly=True,boundActualT=False,bankReads=0,mediaReads=0,network=0,serviceStarted=False,subprocessStarted=False,requiredInputs=['--transport','--sha','--expected-parent-sha','--expected-parent-runtime'],semanticChecks='133 baseline retained; extend with --checks'),ensure_ascii=False));return 0
  request,t=validate(a);require(1024<=a.port<=65535,'invalid private loopback port')
  if not a.run:print(json.dumps(dict(guardOnly=True,mode=a.mode,**{k:v for k,v in request.items()if k not in['checks','bankTuple','sourceSpec']},additionalChecksDeferred=len(request['checks']['checks']),bankReads=0,mediaReads=0,network=0,serviceStarted=False,subprocessStarted=False),ensure_ascii=False));return 0
  budget();require(a.mode!='preflight','preflight never executes')
  if a.mode=='serve':require(a.allow_service and not a.allow_bank_read,'explicit --allow-service only');serve(request,t,a.port);return 0
  require(a.allow_bank_read and not a.allow_service and a.out,'explicit --allow-bank-read and fresh --out required');out=local(a.out);require(out.is_relative_to((ROOT/'开发工作区/工作流').resolve())and not out.exists(),'fresh owned workflow output only');request['out']=str(out)
  import subprocess
  result=subprocess.run(['node',str(P/'native_gate.cjs'),'--run','--allow-bank-read'],input=json.dumps(request,ensure_ascii=False),text=True,encoding='utf-8',cwd=P,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));return result.returncode
 except(Refusal,OSError,KeyError,ValueError)as e:print(json.dumps(dict(status='REFUSED',errorType=type(e).__name__,error=str(e),noTakeover=True),ensure_ascii=False));return 2
if __name__=='__main__':raise SystemExit(main())
