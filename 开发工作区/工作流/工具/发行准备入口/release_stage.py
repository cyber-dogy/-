"""One local delivery entry. Default: metadata/binding preflight; explicit run only materializes owned staging."""
from pathlib import Path
import argparse,ast,hashlib,json,sys
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;ROOT=P.parents[3];F=ROOT/'开发工作区/工作流'
def require(ok,msg):
 if not ok:raise ValueError(msg)
def local(p):
 p=Path(p).resolve();require(p.is_relative_to(ROOT.resolve()),'G project input only');return p
def raw(p):
 p=local(p);require(p.stat().st_size<5*1024**2 and p.suffix in ['.json','.py'] and 'native-data'not in p.name,'small metadata/code only');return p.read_bytes()
def H(b):return hashlib.sha256(b).hexdigest()
def J(p):return json.loads(raw(p))
def pin(row):
 b=raw(row['path']);require(H(b)==row['sha256'],'input pin changed: '+str(row['path']));return b
def preflight(binding):
 c=J(binding);require(c['schema']=='single-producer-parameter-binding/1','binding schema');original=pin(c['sourceProducer']).decode('utf8');text=original
 for h in c['changes']:
  require(text.count(h['before'])==h['count'],'producer anchor changed');text=text.replace(h['before'],h['after'])
 require(H(text.encode())==c['derivedSourceSHA256'],'virtual producer hash changed');inverse=text
 for h in reversed(c['changes']):
  for at in reversed(h['afterPositions']):require(inverse[at:at+len(h['after'])]==h['after'],'inverse hunk changed');inverse=inverse[:at]+h['before']+inverse[at+len(h['after']):]
 require(inverse==original,'producer does not reverse byteexact');ast.parse(text)
 t=J(c['actualTransport']['path']);pin(c['actualTransport']);parent=local(c['publicParent']);pm=J(parent/'pages/runtime-manifest.json');pin(c['publicParentManifest']);pin(c['publicParentIndex']);require(pm['buildId']==c['expected']['publicParentRuntime'],'public recovery changed')
 manifest=J(t['files']['packs/dwl/manifest.json']['path']);old=J(parent/'pages/packs/dwl/manifest.json');rt=J(t['files']['runtime-manifest.json']['path']);e=c['expected'];require(t['runtimeBuildId']==rt['buildId']==e['privateRuntime'],'private runtime changed');require(manifest['files'][:len(old['files'])]==old['files'] and manifest['nativeData']==old['nativeData'],'retained resources/bank changed');added=manifest['files'][len(old['files']):];require(len(added)==e['newObjects'] and sum(r['size']for r in added)==e['newBytes'],'new objects changed');require(len(manifest['files'])==e['DWLFiles'] and manifest['version']==e['DWLVersion'] and len(rt['files'])==e['runtimeFiles'],'runtime/pack count changed')
 for alias in ['packs/core/manifest.json','packs/shared/manifest.json','rules-offline-manifest.json']:require(raw(t['files'][alias]['path'])==raw(parent/'pages'/alias),'stable manifest changed')
 for d in t['files'].values():q=local(d['path']);require(q.is_file() and q.stat().st_size==d['size'],'source descriptor changed')
 owner=local(c['executionRoot']);require(owner.is_relative_to(F.resolve()) and owner.is_dir(),'owned existing workflow output root required');return c,text,dict(guardOnly=True,actualT=c['actualTransport'],privateRuntime=rt['buildId'],publicRecovery=pm['buildId'],DWLVersion=manifest['version'],DWLFiles=len(manifest['files']),retainedDWL=len(old['files']),newObjects=len(added),newBytes=sum(r['size']for r in added),runtimeFiles=len(rt['files']),bankReads=0,mediaReads=0,network=0,writes=0,producerBodyCopied=False)
def main(argv=None):
 p=argparse.ArgumentParser();p.add_argument('--binding',type=Path,required=True);p.add_argument('--binding-sha');p.add_argument('--mode',choices=['preflight','stage','worker-prep','assets'],default='preflight');p.add_argument('--run',action='store_true');p.add_argument('--out',type=Path);a=p.parse_args(argv)
 try:
  if a.binding_sha:require(H(raw(a.binding))==a.binding_sha,'binding pin changed')
  c,text,summary=preflight(a.binding)
  if not a.run:print(json.dumps(summary,ensure_ascii=False));return 0
  require(a.mode!='preflight' and a.out,'run needs materialization mode and fresh out');out=local(a.out);require(out.is_relative_to(local(c['executionRoot'])) and not out.exists(),'fresh owned output only');budget=J(ROOT/'语音工作室/资源预算.json');require(budget.get('gameMode')is False and budget.get('paused')is False,'game/paused; no materialization')
  namespace=dict(__file__=str(local(c['executionRoot'])/'virtual-producer.py'),__name__='bound_offline_producer');exec(compile(text,c['sourceProducer']['path'],'exec'),namespace)
  namespace[{'stage':'stage','worker-prep':'prep','assets':'assets'}[a.mode]](out);return 0
 except(ValueError,OSError,KeyError)as e:print(json.dumps(dict(status='REFUSED',error=str(e)),ensure_ascii=False));return 2
if __name__=='__main__':raise SystemExit(main())
