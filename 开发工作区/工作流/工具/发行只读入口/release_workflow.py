"""Single read-only release status/plan/preflight. No execution, network, media/bank reads or writes."""
from pathlib import Path
import argparse,hashlib,json,re,sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
CANONICAL={'index.html':'/','诡镇氛围伴侣.html':'/诡镇氛围伴侣','native-player-template.html':'/native-player-template'}
SUPPORT=['index.html','诡镇氛围伴侣.html','packs/core/manifest.json','packs/shared/manifest.json','rules-offline-manifest.json','dwl-native-profile.js']
CONTROLS={'_worker.js','_routes.json','_headers','404.html'}

class Refusal(ValueError):pass
def require(ok,message):
 if not ok:raise Refusal(message)
def local(value):
 p=Path(value);p=(p if p.is_absolute()else ROOT/p).resolve();require(p.is_relative_to(ROOT.resolve()),'project path outside G project: '+str(p));return p
def tuple_of(row):return row['size'],row['sha256'],row.get('mime')
def body_tuple(row):return row['size'],row['sha256']
def safe_alias(a):
 require(isinstance(a,str)and not a.startswith(('/','_'))and not any(c in a for c in ['..','\\','?', '#','%',':']),'unsafe logical alias: '+str(a));return a

class ReadOnly:
 def __init__(self):self.cache={};self.stamps={};self.counts={'metadataBodyReads':0,'codeBodyReads':0,'codeBodyBytes':0,'descriptorStats':0,'mediaBodyReads':0,'bankBodyReads':0,'writes':0,'networkRequests':0,'servicesStarted':0}
 def raw(self,value,kind='metadata'):
  p=local(value);require('native-data'not in p.name,'bank body is forbidden');require(p.suffix.lower()in(['.json']if kind=='metadata'else['.js','.json','.html','.svg']),'only metadata/framework code bodies may be read')
  limit=5*1024**2 if kind=='metadata'else 2999999;st=p.stat();require(st.st_size<=limit,'read ceiling; do not read bank/media/large framework source: '+str(p))
  key=str(p)
  if key not in self.cache:
   raw=p.read_bytes();self.cache[key]=raw;self.stamps[key]=(st.st_size,st.st_mtime_ns);self.counts['metadataBodyReads'if kind=='metadata'else'codeBodyReads']+=1
   if kind!='metadata':self.counts['codeBodyBytes']+=len(raw)
  return self.cache[key]
 def obj(self,p):return json.loads(self.raw(p))
 def sha(self,p,kind='metadata'):return hashlib.sha256(self.raw(p,kind)).hexdigest()
 def pin(self,p,expected):require(self.sha(p)==expected,'input SHA changed: '+str(p))
 def stat_descriptor(self,d):
  p=local(d['path']);st=p.stat();self.counts['descriptorStats']+=1;require(st.st_size==d['size'],'descriptor size changed: '+str(p))
 def stable(self):
  for p,stamp in self.stamps.items():
   s=Path(p).stat();require((s.st_size,s.st_mtime_ns)==stamp,'input changed during read; rerun: '+p)

def settings(args,io):
 catalog=io.obj(args.config or HERE/'profiles.json');profile=dict(catalog['profiles'].get(args.profile,{}))
 require(not args.profile or profile,'unknown profile')
 value=lambda cli,key:cli if cli is not None else profile.get(key)
 candidate=value(args.candidate,'candidate');parent=value(args.public_parent,'publicParent');out=value(args.delivery_root,'deliveryRoot');stage=value(args.public_stage,'publicStage')
 if args.delivery_root and not args.public_stage:stage=None
 overridden=bool(args.candidate or args.public_parent or args.public_stage or args.delivery_root)
 return dict(profile=args.profile,current=local(args.current or '发行版本/CURRENT.json'),candidate=local(candidate)if candidate else None,candidateSHA256=args.candidate_sha or(profile.get('candidateSHA256')if not args.candidate else None),publicParent=local(parent)if parent else None,deliveryRoot=local(out)if out else None,publicStage=local(stage)if stage else None,smallPlan=local(profile['smallPlan'])if profile.get('smallPlan')and not overridden else None,paths=profile.get('paths',{})if not overridden else{},pins=profile.get('pins',{})if not overridden else{},expected=profile.get('expected',{})if not overridden else{})

def current_status(s,io):
 c=io.obj(s['current']);tpath=local(c['transportPath']);io.pin(tpath,c['transportSHA256']);t=io.obj(tpath);require(t['runtimeBuildId']==c['runtimeBuildId'],'CURRENT runtime differs from T')
 return dict(version=c['version'],runtimeBuildId=c['runtimeBuildId'],CURRENTPath=str(s['current']),CURRENT_SHA256=io.sha(s['current']),transport=dict(path=str(tpath),sha256=c['transportSHA256']),scope='local CURRENT snapshot; no claim about current public deployment')

def pack_diff(old,new):
 before={r['path']:r for r in old['files']};after={r['path']:r for r in new['files']};require(len(before)==len(old['files'])and len(after)==len(new['files']),'duplicate pack path')
 retained=[p for p in before if p in after and tuple_of(before[p])==tuple_of(after[p])]
 changed=[p for p in before if p in after and tuple_of(before[p])!=tuple_of(after[p])]
 added=[p for p in after if p not in before];removed=[p for p in before if p not in after]
 return dict(fromVersion=old['version'],toVersion=new['version'],beforeFiles=len(before),afterFiles=len(after),retained=len(retained),new=len(added),changed=len(changed),removed=len(removed),oldPrefixExact=new['files'][:len(old['files'])]==old['files'],newPaths=added,changedPaths=changed,removedPaths=removed),[after[p]for p in added+changed]

def output_paths(s,label,parent_label,n):
 out=s['deliveryRoot'];require(out is not None,'--delivery-root or profile required');rev=label.rsplit('.',1)[-1];parent_rev=parent_label.rsplit('.',1)[-1];stage=s['publicStage']or out/(rev+'完整公网离线staging')
 paths=dict(deliveryRoot=str(out),publicStage=str(stage),frameworkZIP=str(stage/('framework-'+label.replace('V.','V',1)+'.zip')),routePrepZIP=str(out/('actual'+parent_rev+'-仅'+str(n)+'路由预备')/('framework-actual'+parent_rev+'-ONLY'+str(n)+'route-preparation.zip')),assetsDir=str(out/('待Root原R2选择-仅'+str(n)+'对象')),mediaReadPlan=str(out/(str(n)+'新对象唯一HTTPS计划.json')),smallReadPlan=str(out/('小正文'+rev)/('public'+rev+'-small.plan.json')))
 for k,v in s['paths'].items():paths[k]=str(local(v))
 return dict(paths=paths,existing={k:Path(v).exists()for k,v in paths.items()},plansOnly=True,noDirectoryCreated=True,existingArtifactsNeverOverwritten=True)

def make_plan(s,io,preflight=False):
 require(s['candidate']and s['publicParent'],'candidate and public-parent are required');io.pin(s['candidate'],s['candidateSHA256'])if s['candidateSHA256']else None
 for p,sha in s['pins'].items():io.pin(p,sha)
 T=io.obj(s['candidate']);rd=T['files']['runtime-manifest.json'];io.pin(rd['path'],rd['sha256']);rt=io.obj(rd['path']);parent=s['publicParent'];pp=io.obj(parent/'plan/publication-plan.json');pm=io.obj(parent/'pages/runtime-manifest.json');old_gateway=io.obj(parent/'plan/gateway-file-index.json');require(pp['runtimeBuildId']==pm['buildId']and pp['PagesFiles']['runtime-manifest.json']['sha256']==io.sha(parent/'pages/runtime-manifest.json'),'public parent identity mismatch')
 diffs={};candidate_bodies=[];manifest_versions={};bank_changed=False
 for pack in ['core','shared','dwl']:
  alias='packs/'+pack+'/manifest.json';io.pin(T['files'][alias]['path'],T['files'][alias]['sha256']);new=io.obj(T['files'][alias]['path']);old=io.obj(parent/'pages'/alias);diff,body_rows=pack_diff(old,new);diffs[pack]=diff;manifest_versions[pack]=new['version'];candidate_bodies.extend((pack,r)for r in body_rows)
  if pack=='dwl':bank_changed=new['nativeData']!=old['nativeData']
 gateway_by_body={body_tuple(v):(a,v)for a,v in old_gateway.items()};objects={};route_reuse=[]
 for pack,row in candidate_bodies:
  alias=safe_alias(row['path']);d=T['files'][alias];require(body_tuple(row)==body_tuple(d),'pack/T tuple mismatch: '+alias);io.stat_descriptor(d);key=body_tuple(row)
  if key in gateway_by_body:route_reuse.append(dict(alias=alias,reuseFromAlias=gateway_by_body[key][0],existingRoute=gateway_by_body[key][1]));continue
  ident=(pack,*key);ext=Path(alias).suffix.lower();require(ext and re.fullmatch('[a-f0-9]{64}',row['sha256']),'invalid immutable media tuple')
  rec=objects.setdefault(ident,dict(packId=pack,objectKey=pack+'/immutable/sha256/'+row['sha256']+ext,size=row['size'],sha256=row['sha256'],mime=row.get('mime'),aliases=[],source=d['path']))
  require(Path(rec['objectKey']).suffix==ext,'same body with conflicting extensions');rec['aliases'].append(alias)
 new_objects=list(objects.values());n=len(new_objects);byte_count=sum(r['size']for r in new_objects);out=output_paths(s,rt['displayVersion'],pm['displayVersion'],n)
 result=dict(schema='release-readonly-plan/1',profile=s['profile'],candidate=dict(path=str(s['candidate']),sha256=io.sha(s['candidate']),privateRuntime=rt['buildId'],displayVersion=rt['displayVersion'],transportFiles=len(T['files']),runtimeFiles=len(rt['files'])),publicParent=dict(path=str(parent),runtime=pm['buildId'],displayVersion=pm['displayVersion'],runtimeManifestSHA256=io.sha(parent/'pages/runtime-manifest.json'),existingGatewayRoutes=len(old_gateway)),packDiff=diffs,newObjects=new_objects,newObjectCount=n,newObjectBytes=byte_count,oldResourceRetention={p:dict(retained=d['retained'],changed=d['changed'],removed=d['removed'])for p,d in diffs.items()},reusableNewAliases=route_reuse,outputs=out,smallReadback=dict(status='awaiting-actual-public-stage',targets=None,maxGETs=None),publicRuntime=None)
 stage=s['publicStage'];ready=bool(stage and(stage/'plan/publication-plan.json').is_file());blockers=[]
 if bank_changed:blockers.append('native bank metadata changed; original source/clock gate must be reviewed separately, bank body not read')
 if not s['candidateSHA256']:blockers.append('candidate SHA is observation-only; supply --candidate-sha before preflight can pass')
 result['nativeBankChanged']=bank_changed
 if ready:
  pub=io.obj(stage/'plan/publication-plan.json');stage_rt=io.obj(stage/'pages/runtime-manifest.json');require(pub['sourceTransport']['sha256']==result['candidate']['sha256'],'stage source T differs');require(pub['publicRecovery']['buildId']==pm['buildId'],'stage recovery is not actual public parent');require(pub['runtimeBuildId']==stage_rt['buildId']and pub['PagesFiles']['runtime-manifest.json']['sha256']==io.sha(stage/'pages/runtime-manifest.json')and pub['runtimeManifestSHA256']==rd['sha256'],'stage public identity differs');result['publicRuntime']=stage_rt['buildId']
  rows=pub['PagesFiles'];oldrows=pp['PagesFiles'];delta=sorted(a for a,r in rows.items()if a not in oldrows or body_tuple(r)!=body_tuple(oldrows[a]));require(not(set(oldrows)-set(rows)),'framework removal requires explicit consumer review')
  targets=['runtime-manifest.json']+[a for a in delta if a!='runtime-manifest.json']+[a for a in SUPPORT if a not in delta];require(len(targets)==len(set(targets)),'duplicate small target');small_rows=[]
  for a in targets:
   safe_alias(a);require(Path(a).suffix in['.js','.json','.svg','.html']and(not a.endswith('.html')or a in CANONICAL),'non-small or noncanonical target');r=rows[a];small_rows.append(dict(logicalPath=a,size=r['size'],sha256=r['sha256']))
  body_bytes=sum(r['size']for r in small_rows);gets=len(targets)+sum(a in CANONICAL for a in targets);require(gets<=30 and body_bytes<3000000,'small readback needs separately reviewed batching; do not silently raise caps')
  result['smallReadback']=dict(status='planned-from-actual-public-stage',allClientDeltaTargets=delta,stableSupportTargets=[a for a in SUPPORT if a not in delta],targets=len(targets),bodyBytes=body_bytes,maxGETs=gets,rows=small_rows,limits=dict(totalBodyExclusive=3000000,GETs=30,perTargetSeconds=15,bytesPerSecond=262144,retries=0,threeCanonicalOnly=True,reservedCFRequests=0))
  require(len(pub['objects'])==n and pub['newObjectBytes']==byte_count,'producer/new object diff mismatch');require(all(pub['gateway'].get(a)==v for a,v in old_gateway.items()),'old gateway route changed')
  published={o['objectKey']:o for o in pub['objects']};require(len(published)==n,'duplicate immutable upload key')
  for o in new_objects:
   actual=published.get(o['objectKey']);require(actual and body_tuple(actual)==body_tuple(o)and set(actual['aliases'])==set(o['aliases']),'immutable object tuple/alias differs from candidate pack diff')
   for a in o['aliases']:
    route=pub['gateway'].get(a,{});require(route.get('object')==o['objectKey']and route.get('offset')==0 and body_tuple(route)==body_tuple(o)and route.get('objectSize')==o['size'],'new immutable route differs from planned exact object')
  for reuse in route_reuse:require(pub['gateway'].get(reuse['alias'])==reuse['existingRoute'],'reusable existing body was replaced or remapped')
  expected_routes=set(old_gateway)|{a for o in new_objects for a in o['aliases']}|{r['alias']for r in route_reuse};require(set(pub['gateway'])==expected_routes,'unplanned gateway alias added or removed')
  if s['smallPlan']:
   saved=io.obj(s['smallPlan']);require(saved['expectedPublicRuntime']==result['publicRuntime']and saved['expectedBodyBytes']==body_bytes,'existing small plan identity/bytes differ');require({(r['logicalPath'],r['size'],r['sha256'])for r in saved['rows']}=={(r['logicalPath'],r['size'],r['sha256'])for r in small_rows},'existing reader misses or adds a target')
  if preflight:
   for r in small_rows:
    b=io.raw(stage/'pages'/r['logicalPath'],'code');require(len(b)==r['size']and hashlib.sha256(b).hexdigest()==r['sha256'],'staged code body mismatch: '+r['logicalPath'])
   raw_old=io.raw(parent/'pages/_worker.js','code');raw_new=io.raw(stage/'pages/_worker.js','code');hits=[re.search(rb'const FILES=(.*?);\r?\nconst fail=',b,re.S)for b in [raw_old,raw_new]];require(all(hits),'original worker FILES anchor absent');before,after=hits;require(json.loads(before.group(1))==old_gateway and json.loads(after.group(1))==pub['gateway'],'worker FILES differs from plan');require(raw_old[:before.start(1)]+raw_old[before.end(1):]==raw_new[:after.start(1)]+raw_new[after.end(1):],'worker handler/outside FILES changed')
   result['workerRawOutsideFILESUnchanged']=True;actual={p.relative_to(stage/'pages').as_posix()for p in(stage/'pages').rglob('*')if p.is_file()};require(actual==set(rows)|CONTROLS,'full public page inventory differs');result['publicFrameworkFiles']=len(actual)
 else:blockers.append('actual public stage not prepared; no public identity or small-reader totals invented')
 expected=s['expected']
 checks={'privateRuntime':rt['buildId'],'publicParentRuntime':pm['buildId'],'publicRuntime':result['publicRuntime'],'newObjects':n,'newObjectBytes':byte_count,'retainedDWL':diffs['dwl']['retained'],'DWLFiles':diffs['dwl']['afterFiles'],'smallTargets':result['smallReadback']['targets'],'smallGETs':result['smallReadback']['maxGETs'],'smallBytes':result['smallReadback'].get('bodyBytes')}
 for k,v in expected.items():require(checks[k]==v,'profile expectation changed: '+k)
 if preflight:
  for a,d in T['files'].items():
   require(not Path(a).is_absolute()and'\\'not in a and'..'not in Path(a).parts,'unsafe T alias');io.stat_descriptor(d)
 result['preflightReady']=not blockers;result['blockers']=blockers;result['executionModeImplemented']=False;return result

def parser():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('mode',choices=['status','plan','preflight']);p.add_argument('--profile');p.add_argument('--config',type=Path);p.add_argument('--current',type=Path);p.add_argument('--candidate',type=Path);p.add_argument('--candidate-sha');p.add_argument('--public-parent',type=Path);p.add_argument('--public-stage',type=Path);p.add_argument('--delivery-root',type=Path);return p
def evaluate(args):
 io=ReadOnly();s=settings(args,io);current=current_status(s,io)
 if args.mode=='status':result=dict(mode='status',current=current,selectedProfile=s['profile'],readOnly=True,executionModeImplemented=False)
 else:
  plan=make_plan(s,io,args.mode=='preflight');relation='current-local'if current['transport']['sha256']==plan['candidate']['sha256']else'historical-or-not-local-CURRENT'
  if args.mode=='plan':result=dict(mode='plan',current=current,candidateRelation=relation,plan=plan)
  else:result=dict(mode='preflight',passed=plan['preflightReady'],current=current,candidateRelation=relation,candidate=plan['candidate'],publicParent=plan['publicParent']['runtime'],publicRuntime=plan['publicRuntime'],packDiff={p:{k:v for k,v in d.items()if not k.endswith('Paths')}for p,d in plan['packDiff'].items()},newObjects=plan['newObjectCount'],newObjectBytes=plan['newObjectBytes'],smallReadback={k:v for k,v in plan['smallReadback'].items()if k not in['rows','allClientDeltaTargets','stableSupportTargets']},publicFrameworkFiles=plan.get('publicFrameworkFiles'),workerRawOutsideFILESUnchanged=plan.get('workerRawOutsideFILESUnchanged'),outputs=plan['outputs'],blockers=plan['blockers'],executionModeImplemented=False)
 io.stable();result['IO']=io.counts;result['scope']='local read-only metadata/code verification; no public deployment, media-body, native-bank, GUI or listening claim';return result
def main(argv=None):
 try:
  result=evaluate(parser().parse_args(argv));print(json.dumps(result,ensure_ascii=False,indent=2));return 0 if result.get('passed',True)else 2
 except(Refusal,OSError,KeyError,ValueError)as e:print(json.dumps(dict(status='REFUSED-read-only',errorType=type(e).__name__,error=str(e),writes=0,network=0),ensure_ascii=False));return 2
if __name__=='__main__':raise SystemExit(main())
