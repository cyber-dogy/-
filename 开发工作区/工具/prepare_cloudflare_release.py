from pathlib import Path, PurePosixPath
import json, hashlib, struct, os, zipfile, datetime, tempfile
R=Path(r'G:\诡镇奇谈\自建过场');S=R/'交付版本'/'诡镇氛围伴侣-PWA-v0.1';A=S/'app';W=R/'开发工作区'/'Cloudflare公网发布-v1';OUT=R/'交付版本'/'Cloudflare公网发布';SITE=OUT/'播放器框架';CONTENT=OUT/'R2素材包'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();L=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def safe(p):
 q=PurePosixPath(p);assert not q.is_absolute() and all(x not in ('','.','..')for x in q.parts)and '\\'not in p and ':'not in p;return p
def link(source,dest):
 dest.parent.mkdir(parents=True,exist_ok=True)
 assert dest.resolve().is_relative_to(OUT.resolve()) and source.resolve()!=dest.resolve()
 if dest.exists() and H(dest)==H(source):return
 fd,tmp=tempfile.mkstemp(prefix='.'+dest.name+'.publish-link-',dir=dest.parent);os.close(fd);os.unlink(tmp)
 try:os.link(source,tmp);os.replace(tmp,dest)
 finally:
  if os.path.exists(tmp):os.unlink(tmp)
SITE.mkdir(parents=True,exist_ok=True);CONTENT.mkdir(parents=True,exist_ok=True)
runtime=L(A/'runtime-manifest.json');selected={};index={};objects=[];packRows=[]
for f in runtime['files']:
 rel=safe(f['path']);p=A/rel;assert p.is_file() and p.stat().st_size==f['size'] and H(p)==f['sha256'],rel
 assert p.suffix.lower()not in ['.pem','.key','.pfx','.p12','.sqlite','.db','.py','.exe','.dll']
 selected[rel]=f;link(p,SITE/rel)
for rel in ['runtime-manifest.json','sw.js']:link(A/rel,SITE/rel)
for pack in ['shared','core']:
 m=L(A/'packs'/pack/'manifest.json');src=S/'资源包'/(pack+'-'+m['version']+'.ahpack');sha=H(src);key=pack+'-'+m['version']+'-'+sha[:16]+'.ahpack'
 with src.open('rb')as f:
  assert f.read(8)==b'AHPACK1\n';n=struct.unpack('>I',f.read(4))[0];header=json.loads(f.read(n));assert header==m;offset=12+n
  for row in m['files']:
   rel=safe(row['path']);body=f.read(row['size']);assert len(body)==row['size'] and hashlib.sha256(body).hexdigest()==row['sha256'];actual=A/rel;assert H(actual)==row['sha256'] and actual.stat().st_size==row['size']
   target={'object':key,'offset':offset,'size':row['size'],'objectSize':src.stat().st_size,'sha256':row['sha256'],'mime':row.get('mime')or'application/octet-stream'}
   if rel in index:assert index[rel]['sha256']==target['sha256']
   else:index[rel]=target
   offset+=row['size']
  assert offset==src.stat().st_size and f.read()==b''
 link(src,CONTENT/key);objects.append({'key':key,'localPath':str(CONTENT/key),'bytes':src.stat().st_size,'sha256':sha,'packId':pack,'version':m['version'],'files':len(m['files'])});packRows.append(m)
# Dashboard accepts objects below 300 MB. Split large packs only at whole-file boundaries.
chunked=[];temporaryChunkBytes=0
for obj in objects:
 if obj['bytes']<=299_000_000:
  chunked.append(obj);continue
 entries=sorted(((key,v)for key,v in index.items()if v['object']==obj['key']),key=lambda t:t[1]['offset']);groups=[];start=0;rows=[]
 for rel,v in entries:
  if rows and v['offset']+v['size']-start>250_000_000:
   groups.append((start,v['offset'],rows));start=v['offset'];rows=[]
  rows.append((rel,v))
 groups.append((start,obj['bytes'],rows))
 for part,(begin,end,rows)in enumerate(groups,1):
  key=obj['key'].removesuffix('.ahpack')+f'.part{part:02d}.ahdata';dest=CONTENT/key
  with Path(obj['localPath']).open('rb')as reader:
   reader.seek(begin);remaining=end-begin;digest=hashlib.sha256()
   if dest.exists():
    with dest.open('rb')as existing:
     while remaining:
      body=reader.read(min(1024*1024,remaining));assert body and existing.read(len(body))==body;digest.update(body);remaining-=len(body)
     assert existing.read()==b''
   else:
    with dest.open('wb')as writer:
     while remaining:
      body=reader.read(min(1024*1024,remaining));assert body;writer.write(body);digest.update(body);remaining-=len(body)
  for rel,v in rows:v.update({'object':key,'offset':v['offset']-begin,'objectSize':end-begin})
  chunked.append({**obj,'key':key,'localPath':str(dest),'bytes':end-begin,'sha256':digest.hexdigest(),'files':len(rows),'sourcePackSHA256':obj['sha256'],'sourceByteRange':[begin,end-1],'part':part,'parts':len(groups)});temporaryChunkBytes+=end-begin
 source=Path(obj['localPath']).resolve();assert source.is_relative_to(CONTENT.resolve()) and H(source)==obj['sha256'];source.unlink() # redundant hard link only; original .ahpack remains
objects=chunked
worker=r'''/* Only exact files in the approved pack manifests can be read from private R2 objects. */
const FILES=__FILE_INDEX__;
const fail=(text,status=404,headers={})=>new Response(text,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',...headers}});
function byteRange(text,size){if(!text)return{start:0,end:size-1,partial:false};const m=/^bytes=(\d*)-(\d*)$/.exec(text.trim());if(!m||!m[1]&&!m[2])return null;let start,end;if(!m[1]){const n=Number(m[2]);if(!Number.isSafeInteger(n)||n<1)return null;start=Math.max(0,size-n);end=size-1}else{start=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1}return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<size?{start,end,partial:true}:null}
export default {async fetch(request,env){
 if(!['GET','HEAD'].includes(request.method))return fail('Method not allowed',405,{'Allow':'GET, HEAD'});
 let path;try{path=decodeURIComponent(new URL(request.url).pathname).replace(/^\//,'')}catch{return fail('Invalid path',400)}
 if(!Object.prototype.hasOwnProperty.call(FILES,path))return env.ASSETS.fetch(request);
 const f=FILES[path],etag='"'+f.sha256+'"',range=byteRange(!request.headers.get('If-Range')||request.headers.get('If-Range')===etag?request.headers.get('Range'):null,f.size);
 if(!range)return fail('Range not satisfiable',416,{'Content-Range':'bytes */'+f.size,'Accept-Ranges':'bytes'});
 if(!env.CONTENT)return fail('素材服务尚未完成绑定，请稍后重试。',503,{'Retry-After':'60'});
 const obj=request.method==='HEAD'||(!range.partial&&request.headers.get('If-None-Match')===etag)?await env.CONTENT.head(f.object):await env.CONTENT.get(f.object,{range:{offset:f.offset+range.start,length:range.end-range.start+1}});
 if(!obj)return fail('素材正在上传，请稍后重试。',503,{'Retry-After':'60'});
 if(obj.size!==f.objectSize)return fail('素材包大小不符，暂未启用。',503);
 const headers=new Headers({'Content-Type':f.mime,'Content-Length':String(range.end-range.start+1),'Accept-Ranges':'bytes','ETag':etag,'Cache-Control':'public, max-age=3600, must-revalidate','X-Content-Type-Options':'nosniff'});
 if(range.partial)headers.set('Content-Range',`bytes ${range.start}-${range.end}/${f.size}`);
 if(!range.partial&&request.headers.get('If-None-Match')===etag){headers.delete('Content-Length');return new Response(null,{status:304,headers})}
 return new Response(request.method==='HEAD'?null:obj.body,{status:range.partial?206:200,headers});
}};
'''.replace('__FILE_INDEX__',json.dumps(index,ensure_ascii=False,separators=(',',':')))
(SITE/'_worker.js').write_text(worker,encoding='utf-8')
roots=sorted({p.split('/')[0]for p in index});assert all('/'in p for p in index);routes={'version':1,'include':sorted(set('/'+x+'/*'for x in roots)|set('/'+__import__('urllib.parse',fromlist=['quote']).quote(x,safe='')+'/*'for x in roots)),'exclude':[]};assert len(routes['include'])<=100;(SITE/'_routes.json').write_text(json.dumps(routes,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(SITE/'_headers').write_text('/sw.js\n  Cache-Control: no-cache\n  Service-Worker-Allowed: /\n/runtime-manifest.json\n  Cache-Control: no-store\n/packs/*\n  Cache-Control: no-cache\n',encoding='utf-8')
(SITE/'404.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>内容暂未提供</title><body style="background:#071310;color:#e8dcba;font:20px serif;padding:10vw">此内容暂未提供。<p><a style="color:inherit" href="/">返回诡镇奇谈</a></p></body></html>',encoding='utf-8')
allfiles=sorted(p for p in SITE.rglob('*')if p.is_file());assert len(allfiles)<1000 and max(p.stat().st_size for p in allfiles)<25*1024**2
allow=set(selected)|{'runtime-manifest.json','sw.js','_worker.js','_routes.json','_headers','404.html'};assert{p.relative_to(SITE).as_posix()for p in allfiles}==allow
zipPath=OUT/('arkham-tabletop-cyberdogy-framework-'+runtime['displayVersion'].replace('V.','V')+'.zip')
with zipfile.ZipFile(zipPath,'w',zipfile.ZIP_DEFLATED,compresslevel=3)as z:
 for p in allfiles:z.write(p,p.relative_to(SITE).as_posix())
record={'project':'arkham-tabletop-cyberdogy','intendedURL':'https://arkham-tabletop-cyberdogy.pages.dev','published':False,'accountSubscriptionConfirmed':False,'builtAt':datetime.datetime.now().astimezone().isoformat(),'frameworkVersion':runtime['displayVersion'],'runtimeBuildId':runtime['buildId'],'runtimeFiles':len(runtime['files']),'runtimeBytes':sum(f['size']for f in runtime['files']),'frameworkFiles':len(allfiles),'frameworkZip':{'path':str(zipPath),'bytes':zipPath.stat().st_size,'sha256':H(zipPath)},'R2Binding':'CONTENT','R2Objects':objects,'gatewayEntries':len(index),'sameOriginMedia':True,'oldPCAndLANPWAUntouched':True,'modelsPrivateKeysAndArchivesExcluded':True,'temporaryUploadChunkBytes':temporaryChunkBytes,'hardLinksUsed':True,'logicalContentPacks':2,'R2DashboardMaxObjectBytes':299_000_000,'allRuntimeAndPackBodySHAsActuallyChecked':True,'R2ObjectAndRangeNativeProof':False,'remaining':['R2 subscription by user','Create private R2 bucket and upload these two exact .ahpack objects','Set Pages production CONTENT binding to bucket','Upload framework ZIP and deploy','Actual public HTTPS, byte-range audio, offline install and framework/pack update verification']}
(OUT/'公网发布准备清单.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');(W/'gateway-file-index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:record[k]for k in ['frameworkVersion','runtimeBuildId','frameworkFiles','runtimeBytes','frameworkZip','gatewayEntries','R2Objects']},ensure_ascii=True))
