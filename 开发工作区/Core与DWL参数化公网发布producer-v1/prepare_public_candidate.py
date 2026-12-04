"""Pinned HTTP candidate -> independent Pages/R2 publication artifacts.
Default: offline plan only. --apply materializes only Pages framework, never pack media.
No network, credentials, current public path, existing cache, service or Git operations.
"""
from pathlib import Path,PurePosixPath
import argparse,hashlib,json,re,os,shutil,tempfile,zipfile
ROOT=Path('G:/诡镇奇谈/自建过场');DEV=ROOT/'开发工作区'
DEFAULT_INDEX=DEV/'Cloudflare公网发布-v1/gateway-file-index.json'
DEFAULT_SITE=ROOT/'交付版本/Cloudflare公网发布/播放器框架'
PACKS=('shared','core','dwl');SHA=re.compile(r'[a-f0-9]{64}')
def digest(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(Path(p).read_text('utf-8-sig'))
def encoded(o):return (json.dumps(o,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
def require(ok,message):
 if not ok:raise ValueError(message)
def safe_url(value):
 require(isinstance(value,str) and value and len(value)<1024,'URL must be a finite relative path')
 require(not any(ord(c)<32 or ord(c)==127 for c in value),'URL control characters')
 require(not any(c in value for c in ['\\',':','?','#','%']) and not value.startswith('/'),'URL scheme/escape/query is not allowed')
 require(all(p not in ('','.','..')for p in value.split('/')) and PurePosixPath(value).as_posix()==value,'URL traversal or ambiguous segments')
 return value
def local_path(value):
 p=Path(value).resolve();require(p.is_relative_to(ROOT.resolve()) and p.is_file(),'Source must be an existing G project file');return p
def check_tuple(row):
 require(isinstance(row.get('size'),int) and not isinstance(row['size'],bool) and row['size']>0,'Invalid size')
 require(isinstance(row.get('sha256'),str) and SHA.fullmatch(row['sha256']),'Invalid SHA256')
def source(transport,url,actual_hash=False):
 safe_url(url);require(url in transport['files'],'HTTP source absent: '+url);row=transport['files'][url];check_tuple(row);p=local_path(row['path']);require(p.stat().st_size==row['size'],'Source size changed: '+url)
 if actual_hash:require(digest(p.read_bytes())==row['sha256'],'Source SHA changed: '+url)
 return p,row
def index_entry(row):
 require(isinstance(row,dict),'Legacy index row must be object');check_tuple(row)
 require(isinstance(row.get('object'),str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._/-]{0,255}',row['object']) and '..'not in row['object'].split('/'),'Unsafe legacy object key')
 require(isinstance(row.get('offset'),int) and row['offset']>=0 and isinstance(row.get('objectSize'),int) and row['offset']+row['size']<=row['objectSize'],'Legacy range outside exact object')
 require(isinstance(row.get('mime'),str) and '\n'not in row['mime'] and '\r'not in row['mime'],'Invalid legacy MIME');return row

def build(transport_path,transport_sha,legacy_index=DEFAULT_INDEX,legacy_site=DEFAULT_SITE):
 tp=local_path(transport_path);require(digest(tp.read_bytes())==transport_sha,'Exact transport SHA mismatch');T=load(tp);require(isinstance(T.get('files'),dict),'Missing HTTP table')
 for url,row in T['files'].items():safe_url(url)
 rp,rr=source(T,'runtime-manifest.json',True);runtime=load(rp);require(SHA.fullmatch(digest(rp.read_bytes())) and re.fullmatch(r'[a-f0-9]{8,64}',runtime['buildId']),'Invalid runtime identity');require(runtime['buildId']==T['runtimeBuildId'],'Transport/runtime build mismatch')
 require(re.fullmatch(r'V\.\d{8}\.\d+',runtime['displayVersion']),'Invalid display version');selected={};runtime_names=set()
 for r in runtime['files']:
  u=safe_url(r['path']);check_tuple(r);require(u not in runtime_names,'Duplicate runtime URL');runtime_names.add(u);p,x=source(T,u,True);require((r['size'],r['sha256'])==(x['size'],x['sha256']),'Runtime/HTTP exact tuple mismatch: '+u)
  require(p.suffix.lower() not in ['.py','.ps1','.pem','.key','.pfx','.exe','.dll','.sqlite','.db'],'Forbidden framework file');require(r['size']<25*1024**2,'Pages single-file limit');selected[u]={'path':str(p),'size':r['size'],'sha256':r['sha256']}
 selected['runtime-manifest.json']={'path':str(rp),'size':rr['size'],'sha256':rr['sha256']}
 config=load(source(T,'release-config.json',True)[0]);catalog=load(source(T,'packs/catalog.json',True)[0]);require(config['runtimeVersion']==runtime['version'],'Runtime/config version mismatch')
 identities=[]
 for name,owner in [('player-build.js','PLAYER_BUILD'),('player-version.js','PLAYER_AVAILABLE_BUILD')]:
  text=source(T,name,True)[0].read_text('utf-8');hit=re.fullmatch(r'\s*window\.'+owner+r'=(.*);\s*',text,re.S);require(bool(hit),'Unrecognized build identity owner');identities.append(json.loads(hit.group(1)))
 require(identities[0]==identities[1],'CURRENT/AVAILABLE identity mismatch; refuse publication')
 for label,values in [('config',config['packs']),('catalog',catalog['packs'])]:
  require(len({x['id'] for x in values})==len(values),'Duplicate pack ID in '+label)
  require({x['id'] for x in values if x.get('status')=='ready'}==set(PACKS),'Only shared/core/dwl may be ready: '+label)
 legacy_path=local_path(legacy_index);old=load(legacy_path);by_sha={}
 for u,r in old.items():safe_url(u);index_entry(r);by_sha.setdefault((r['sha256'],r['size']),r)
 manifests={};logical={};owners={};core_shared_preserved=[]
 for pack in PACKS:
  url=f'packs/{pack}/manifest.json';p,src=source(T,url,True);m=load(p);require(m.get('id',m.get('packId'))==pack and m.get('schemaVersion')==1,'Pack owner/schema mismatch')
  require(len({x['path'] for x in m['files']})==len(m['files']),'Duplicate URL within pack: '+pack)
  require(all(x in PACKS and x!=pack for x in m.get('dependencies',[])),'Unexpected package dependency')
  if pack=='dwl':require(m.get('nativeData') and m.get('dataFile') and m.get('campaignId')=='dwl','DWL typed manifest required')
  if pack in ('core','shared'):
   previous=local_path(Path(legacy_site)/url);require(previous.read_bytes()==p.read_bytes(),'Public Core/shared manifest bytes changed: '+pack);core_shared_preserved.append({'id':pack,'manifestSHA256':src['sha256'],'exactOldPublicBytes':True})
  for f in m['files']:
   u=safe_url(f['path']);check_tuple(f);p,x=source(T,u);require((f['size'],f['sha256'])==(x['size'],x['sha256']),'Manifest/HTTP tuple mismatch: '+u)
   require(not u.startswith('扩展内容包/') or u.startswith(('扩展内容包/01-狂热之夜/','扩展内容包/02-敦威治遗产/')),'Unexpected expansion media prefix')
   require(p.suffix.lower()in ('.png','.jpg','.jpeg','.svg','.wav','.mp3','.ogg','.json','.m4a','.webp','.pdf','.woff2','.ttf'), 'Unexpected pack file extension')
   require(u not in selected,'A pack object collides with a framework URL: '+u)
   if u in logical:require((logical[u]['size'],logical[u]['sha256'])==(f['size'],f['sha256']),'Cross-pack URL content collision')
   else:logical[u]={**f,'localPath':str(p)}
   owners.setdefault(u,[]).append(pack)
  manifests[pack]={'url':url,'path':str(local_path(T['files'][url]['path'])),'sha256':src['sha256'],'version':m['version'],'files':len(m['files']),'bytes':sum(f['size']for f in m['files'])}
 # Preserve original Core/shared packed ranges exactly; new content gets immutable individual objects.
 gateway={};objects={};reuse=[]
 for u,f in logical.items():
  legacy=old.get(u)
  if legacy and (legacy['sha256'],legacy['size'])!=(f['sha256'],f['size']):legacy=None
  if any(p in ('core','shared')for p in owners[u]):require(legacy is not None,'Existing Core/shared object not reusable: '+u)
  legacy=legacy or by_sha.get((f['sha256'],f['size']))
  if legacy:
   gateway[u]=dict(legacy);reuse.append({'url':u,**legacy});continue
  require(owners[u]==['dwl'],'New private object must belong only to DWL')
  ext=PurePosixPath(u).suffix.lower();key='dwl/immutable/sha256/'+f['sha256']+ext
  require(re.fullmatch(r'dwl/immutable/sha256/[a-f0-9]{64}\.[a-z0-9]+',key),'Invalid new object prefix')
  mime=f.get('mime')or T['files'][u].get('mime')or'application/octet-stream';require('\r'not in mime and '\n'not in mime,'Invalid MIME')
  gateway[u]={'object':key,'offset':0,'size':f['size'],'objectSize':f['size'],'sha256':f['sha256'],'mime':mime}
  r=objects.setdefault(key,{'objectKey':key,'sha256':f['sha256'],'size':f['size'],'localPath':f['localPath'],'mime':mime,'aliases':[],'requiredOwner':'dwl','localHashRequiredImmediatelyBeforeUpload':True});require((r['sha256'],r['size'])==(f['sha256'],f['size']),'Immutable key collision');r['aliases'].append(u)
 # Use the existing deployed gateway code with only its exact file table replaced.
 worker_path=local_path(Path(legacy_site)/'_worker.js');worker=worker_path.read_text('utf-8');match=re.search(r'const FILES=(.*?);\nconst fail=',worker,re.S);require(bool(match),'Original Pages gateway template not recognized');require(json.loads(match.group(1))==old,'Public gateway/index baseline mismatch')
 worker=worker[:match.start(1)]+json.dumps(gateway,ensure_ascii=False,separators=(',',':'))+worker[match.end(1):]
 for u in logical:require(u in gateway,'Missing gateway URL')
 require(set(selected).isdisjoint(logical) and set(selected)|set(logical)==set(T['files']),'HTTP closure has unused or missing URL; refuse silent extra payload')
 # Public recovery must point at the actually deployed framework, not an unrelated local-only parent.
 previous_path=local_path(Path(legacy_site)/'runtime-manifest.json');previous=load(previous_path)
 compact=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
 previous_commit=digest(compact(previous).encode('utf-8'));sw_path=source(T,'sw.js',True)[0];sw=sw_path.read_text('utf-8')
 for name,value in [('RELEASE_BUILD','__BUILD__'),('RUNTIME_PREVIOUS_BUILD_ID',previous['buildId']),('RUNTIME_PREVIOUS_COMMIT_SHA256',previous_commit)]:
  sw,count=re.subn(r"(?:const )?"+name+r"=(['\"])[^'\"]+\1",lambda hit:('const 'if hit.group(0).startswith('const ')else'')+name+'='+json.dumps(value),sw)
  require(count==1,'Exact original SW recovery constant missing: '+name)
 public_rows=[dict(f)for f in runtime['files']if f['path']!='sw.js'];public_build=digest(compact({'files':public_rows,'workerTemplateSHA':digest(sw.encode('utf-8'))}).encode('utf-8'))[:20]
 sw=sw.replace('RELEASE_BUILD="__BUILD__"','RELEASE_BUILD='+json.dumps(public_build));sw_sha=digest(sw.encode('utf-8'))
 public_runtime=dict(runtime);public_runtime.update(buildId=public_build,previousRuntimeBuildId=previous['buildId'],previousRuntimeCommitSHA256=previous_commit)
 public_runtime['files']=[{**f,'size':len(sw.encode('utf-8')),'sha256':sw_sha}if f['path']=='sw.js'else f for f in runtime['files']]
 for u,text in [('sw.js',sw),('runtime-manifest.json',compact(public_runtime)+'\n')]:
  original=selected[u];selected[u]={'derivedText':text,'sourcePath':original['path'],'sourceSHA256':original['sha256'],'size':len(text.encode('utf-8')),'sha256':digest(text.encode('utf-8')),'derivation':'Only release-build and actual-public recovery markers; original SW algorithms unchanged'}

 return {'schemaVersion':1,'sourceTransport':{'path':str(tp),'sha256':transport_sha},'legacyGateway':{'path':str(legacy_path),'sha256':digest(legacy_path.read_bytes()),'workerPath':str(worker_path),'workerSHA256':digest(worker_path.read_bytes())},'displayVersion':runtime['displayVersion'],'runtimeBuildId':public_build,'sourceRuntimeBuildId':runtime['buildId'],'publicRecovery':{'buildId':previous['buildId'],'commitSHA256':previous_commit,'manifestPath':str(previous_path),'rawSHA256':digest(previous_path.read_bytes())},'runtimeVersion':runtime['version'],'runtimeManifestSHA256':rr['sha256'],'runtimeRows':len(runtime_names),'PagesFiles':selected,'packs':manifests,'CoreSharedExact':core_shared_preserved,'gateway':gateway,'objects':list(objects.values()),'reuse':reuse,'newObjectBytes':sum(x['size']for x in objects.values()),'logicalPackURLs':len(logical),'R2Binding':'CONTENT','bucket':'arkham-tabletop-content','remoteHEADVerified':False,'publicPublished':False,'allLicensesVerified':False,'thirdPartyRightsNote':'Existing upstream music/derivatives and original card art/text still need applicable redistribution rights review; production permits are not copyright licenses.','sourceMediaRehashed':False,'immediatePerUploadSHARequired':True,'_workerText':worker}

def write_artifacts(plan,out,apply=False,make_zip=False):
 out=Path(out).resolve();require(out.is_relative_to(DEV.resolve()) and out!=DEV.resolve(),'Output must be a new independent dev subdirectory');require(not out.is_relative_to(DEFAULT_SITE.resolve()),'Current public staging is protected');owner=out/'producer-owner.json';identity={'producer':'CoreDWL-publication-plan-v1','transportSHA256':plan['sourceTransport']['sha256'],'legacyIndexSHA256':plan['legacyGateway']['sha256']}
 if out.exists() and any(out.iterdir()):require(owner.is_file() and load(owner)==identity,'Output is not owned by this exact candidate; use a new directory')
 out.mkdir(parents=True,exist_ok=True);owner.write_bytes(encoded(identity));meta=out/'plan';meta.mkdir(exist_ok=True)
 worker=plan.pop('_workerText');(meta/'_worker.js').write_text(worker,'utf-8');(meta/'gateway-file-index.json').write_bytes(encoded(plan['gateway']));(meta/'r2-new-object-plan.json').write_bytes(encoded({'schemaVersion':1,'bucket':plan['bucket'],'sourceTransport':plan['sourceTransport'],'objects':len(plan['objects']),'bytes':plan['newObjectBytes'],'rows':plan['objects'],'remoteVerified':False,'localHashRequiredImmediatelyBeforeEveryPUT':True}));(meta/'publication-plan.json').write_bytes(encoded(plan));
 (meta/'_routes.json').write_bytes(encoded({'version':1,'include':['/*'],'exclude':[]}))
 (meta/'_headers').write_text('/sw.js\n  Cache-Control: no-cache\n  Service-Worker-Allowed: /\n/runtime-manifest.json\n  Cache-Control: no-store\n/packs/*\n  Cache-Control: no-cache\n','utf-8')
 (meta/'404.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>内容暂未提供</title><p>此内容暂未提供。<a href="/">返回首页</a></p></html>','utf-8')
 artifact={'mode':'offline-apply-local-staging'if apply else'offline-dry-run-plan-only','runtimeBuildId':plan['runtimeBuildId'],'displayVersion':plan['displayVersion'],'PagesSourceFiles':len(plan['PagesFiles']),'PagesSourceBytes':sum(r['size']for r in plan['PagesFiles'].values()),'logicalPackURLs':plan['logicalPackURLs'],'reuseURLCount':len(plan['reuse']),'newObjects':len(plan['objects']),'newObjectBytes':plan['newObjectBytes'],'mediaCopied':0,'networkRequests':0,'uploaded':False,'publicManifestChanged':False,'allLicensesVerified':False}
 if apply:
  final=out/'pages';require(not final.exists(),'Pages staging already exists; it is never overwritten. Use a new output directory for a new build')
  stage=Path(tempfile.mkdtemp(prefix='pages-pending-',dir=out))
  try:
   for u,r in plan['PagesFiles'].items():
    dest=stage/u;dest.parent.mkdir(parents=True,exist_ok=True)
    if 'derivedText'in r:
     original=local_path(r['sourcePath']);require(digest(original.read_bytes())==r['sourceSHA256'],'Derived runtime parent changed');body=r['derivedText'].encode('utf-8');require(len(body)==r['size']and digest(body)==r['sha256'],'Derived runtime hash changed');dest.write_bytes(body)
    else:
     p=local_path(r['path']);require(p.stat().st_size==r['size'] and digest(p.read_bytes())==r['sha256'],'Runtime changed before apply: '+u);shutil.copyfile(p,dest)
    require(digest(dest.read_bytes())==r['sha256'],'Staged runtime SHA differs')
   for u in ('_worker.js','_routes.json','_headers','404.html'):shutil.copyfile(meta/u,stage/u)
   require({p.relative_to(stage).as_posix()for p in stage.rglob('*')if p.is_file()}==set(plan['PagesFiles'])|{'_worker.js','_routes.json','_headers','404.html'},'Pages static allowlist mismatch')
   os.replace(stage,final)
  except BaseException:
   # Keep a failed staging tree as evidence; never recursively delete an arbitrary target.
   raise
  artifact['PagesStaging']=str(final)
  if make_zip:
   z=out/('framework-'+plan['displayVersion'].replace('V.','V')+'.zip');require(not z.exists(),'ZIP already exists')
   with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=3)as archive:
    for p in sorted(final.rglob('*')):
     if p.is_file():archive.write(p,p.relative_to(final).as_posix())
   artifact['frameworkZIP']={'path':str(z),'size':z.stat().st_size,'sha256':digest(z.read_bytes())}
 (out/'producer-result.json').write_bytes(encoded(artifact));return artifact

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--transport',type=Path,required=True);ap.add_argument('--transport-sha256',required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--legacy-index',type=Path,default=DEFAULT_INDEX);ap.add_argument('--legacy-site',type=Path,default=DEFAULT_SITE);ap.add_argument('--apply',action='store_true',help='Local independent Pages materialization only; NEVER upload/deploy');ap.add_argument('--zip',action='store_true');a=ap.parse_args();require(not a.zip or a.apply,'--zip requires --apply');require(bool(SHA.fullmatch(a.transport_sha256)),'Invalid pinned transport SHA');plan=build(a.transport,a.transport_sha256,a.legacy_index,a.legacy_site);print(json.dumps(write_artifacts(plan,a.out,a.apply,a.zip),ensure_ascii=False))
if __name__=='__main__':main()
