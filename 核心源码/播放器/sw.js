/* Offline transport for the immutable runtime and explicitly committed content packs. */
'use strict';importScripts('pack-storage.js');self.window=self;importScripts('dwl-native-profile.js','native-pack-data-policy.js','release-payload-policy.js','native-entry-response.js');
const RELEASE_BUILD="7761b0bfe9abe58e47e4";let runtimeName='ah-runtime-'+RELEASE_BUILD;
const BASE=new URL('./',self.location),clean=url=>{const u=new URL(url);u.search='';u.hash='';return u.href};
async function runtime(){if(!runtimeName){const names=(await caches.keys()).filter(x=>x.startsWith('ah-runtime-'));runtimeName=names.sort().at(-1)}return runtimeName}
self.addEventListener('install',event=>event.waitUntil((async()=>{const response=await fetch(new URL('runtime-manifest.json',BASE),{cache:'no-store'});if(!response.ok)throw Error('Runtime manifest unavailable');const m=await response.json();const name='ah-runtime-'+m.buildId;const cache=await caches.open(name);for(const f of m.files){const u=new URL(f.path,BASE);if(u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))throw Error('Runtime path escaped');const a=await fetch(u,{cache:'no-store'});if(!a.ok||a.status!==200)throw Error('Runtime file unavailable: '+f.path);const b=await a.arrayBuffer();if(b.byteLength!==f.size||await AHStore.hash(b)!==f.sha256)throw Error('Runtime integrity mismatch: '+f.path);await cache.put(u,new Response(b,{headers:{'Content-Type':f.mime||'application/octet-stream'}}))}await cache.put(new URL('runtime-manifest.json',BASE),new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}));runtimeName=name;if(!self.registration.active)await self.skipWaiting()})()));
const RUNTIME_PREVIOUS_BUILD_ID="7ea9792ce949f5c8ac05",RUNTIME_PREVIOUS_COMMIT_SHA256="bd01a3e057df225286145667837cbdbebfe3506990497980babe40faa87eda93";
/* Existing SW activation owner; no content/stage deletion, timers, save writes or skipWaiting. */
let lastRuntimeCleanup=null;
async function runtimeCleanupSafetyReason(){
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 for(const client of windows){try{if(!client.url)return'live-window-client';const u=new URL(client.url);if(u.protocol==='about:'||u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname))return'live-window-client';}catch{return'unknown-window-client';}}
 const lease=await AHStore.get('locks','package-operation');
 if(lease?.expires>Date.now())return'active-package-operation';
 return null;
}
async function inspectCommittedRuntime(name,id,expectedCommitSHA=null){
 if(!await caches.has(name))return null;
 const cache=await caches.open(name),response=await cache.match(new URL('runtime-manifest.json',BASE));
 if(!response)return null; // An install stage or a different app scope is never cleanup material.
 const bytes=await response.arrayBuffer();
 if(expectedCommitSHA&&await AHStore.hash(bytes)!==expectedCommitSHA)return null;
 let m;try{m=JSON.parse(new TextDecoder().decode(bytes));}catch{return null;}
 if(m?.buildId!==id||!Array.isArray(m.files)||!m.files.length)return null;
 const keys=new Set((await cache.keys()).map(q=>q.url));
 for(const f of m.files){if(typeof f.path!=='string'||f.path.startsWith('/')||f.path.includes('..')||!Number.isSafeInteger(f.size)||f.size<0||!/^[a-f0-9]{64}$/.test(f.sha256||''))return null;const u=new URL(f.path,BASE);if(u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname)||!keys.has(u.href))return null;}
 return m;
}
async function cleanupRuntimeOnActivation(){
 const current='ah-runtime-'+RELEASE_BUILD,previous=RUNTIME_PREVIOUS_BUILD_ID?'ah-runtime-'+RUNTIME_PREVIOUS_BUILD_ID:null,result={current,previous,deleted:[],kept:[],warnings:[],reason:'not-started'};
 try{
  let blocked=await runtimeCleanupSafetyReason();if(blocked){result.reason=blocked;return result;}
  if(!await inspectCommittedRuntime(current,RELEASE_BUILD)){result.reason='current-runtime-not-committed-complete';return result;}
  if(!previous||previous===current||!await inspectCommittedRuntime(previous,RUNTIME_PREVIOUS_BUILD_ID,RUNTIME_PREVIOUS_COMMIT_SHA256)){result.reason='previous-recovery-runtime-not-verified';return result;}
  for(const name of (await caches.keys()).sort()){
   if(!name.startsWith('ah-runtime-')||name===current||name===previous){result.kept.push(name);continue;}
   if(!await inspectCommittedRuntime(name,name.slice('ah-runtime-'.length))){result.kept.push(name);continue;}
   blocked=await runtimeCleanupSafetyReason();if(blocked){result.reason=blocked;return result;}
   try{if(await caches.delete(name))result.deleted.push(name);}catch(e){result.warnings.push({name,error:String(e.message||e)});}
  }
  result.reason='complete';
 }catch(e){result.reason='safety-check-failed';result.warnings.push({error:String(e.message||e)});}
 return result;
}

self.addEventListener('activate',event=>event.waitUntil((async()=>{lastRuntimeCleanup=await cleanupRuntimeOnActivation();await self.clients.claim();})()));
async function ranged(request,response){const text=request.headers.get('Range');if(!text||!/^bytes=/i.test(text))return response;const full=await response.arrayBuffer(),size=full.byteLength,m=/^bytes=(\d*)-(\d*)$/i.exec(text.trim());if(!m)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});let start,end;if(!m[1]){const n=Number(m[2]);if(!n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});start=Math.max(0,size-n);end=size-1}else{start=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1}if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});const headers=new Headers(response.headers);headers.set('Content-Range',`bytes ${start}-${end}/${size}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');return new Response(full.slice(start,end+1),{status:206,headers})}
// Only explicit pack metadata checks bypass the immutable runtime cache. No cache/index writes here.
async function cachedAt(key){const name=await runtime();let r=name?await(await caches.open(name)).match(key):null;if(!r)for(const p of await AHStore.all('packs')){r=await(await caches.open(p.cacheName)).match(key);if(r)break}return r}
async function metadataRequest(q,key){let r;try{r=await fetch(q,{cache:'no-store'});if(!r.ok||r.status!==200)r=null}catch{}const fresh=!!r;if(!r)r=await cachedAt(key);if(!r)return new Response('资源包更新检查需联网',{status:503});const h=new Headers(r.headers);h.set('X-AH-Pack-Metadata',fresh?'network':'offline-fallback');return new Response(r.body,{status:r.status,headers:h})}
async function expectedPackFile(q,key,sha){try{const r=await fetch(q,{cache:'no-store'});if(r.ok&&r.status===200)return r}catch{}for(const p of await AHStore.all('packs')){const r=await(await caches.open(p.cacheName)).match(key);if(r?.headers.get('X-AH-SHA256')===sha)return r}return new Response('未取得匹配SHA的新资源，原离线包保留',{status:503})}
self.addEventListener('fetch',event=>{const q=event.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;const relative=u.pathname.slice(BASE.pathname.length);if(u.searchParams.get('ah-pack-check')==='1'&&/^(?:packs\/catalog\.json|packs\/[a-z0-9_-]+\/manifest\.json)$/.test(relative)){event.respondWith(metadataRequest(q,clean(q.url)));return}const expected=u.searchParams.get('ah-pack-file');if(/^[a-f0-9]{64}$/.test(expected||'')&&!relative.startsWith('packs/')){event.respondWith(expectedPackFile(q,clean(q.url),expected));return}event.respondWith((async()=>{if(q.mode==='navigate'&&u.pathname===new URL('诡镇氛围伴侣.html',BASE).pathname){const lock=await AHStore.get('locks','package-operation');if(lock?.expires>Date.now())return Response.redirect(new URL('index.html',BASE),303)}const key=clean(q.url),name=await runtime();let response=name?await (await caches.open(name)).match(key):null;if(!response&&q.mode==='navigate'&&u.pathname==='/'&&BASE.pathname==='/'&&name){response=await(await caches.open(name)).match(new URL('index.html',BASE));}if(!response){for(const p of await AHStore.all('packs')){response=await (await caches.open(p.cacheName)).match(key);if(response)break}}if(q.mode==='navigate'&&u.pathname===new URL('诡镇氛围伴侣.html',BASE).pathname&&response)return AHNativeEntryResponse.prepare(q,response,{baseURL:BASE.href,runtimeCache:await caches.open(name)});if(response)return ranged(q,response);try{return await fetch(q)}catch{return new Response('此内容尚未保存到本机。联网后回首页补齐资源包。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})}})())});
self.addEventListener('message',event=>{if(event.data?.type==='AH_CAN_MODIFY')event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true}),players=clients.filter(c=>decodeURIComponent(new URL(c.url).pathname).endsWith('/诡镇氛围伴侣.html'));event.ports[0]?.postMessage({ok:players.length===0,players:players.length})})())});
