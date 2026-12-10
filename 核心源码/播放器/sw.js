/* Offline transport for the immutable runtime and explicitly committed content packs. */
'use strict';
importScripts('rules-offline-cache.js');
importScripts('pack-storage.js');self.window=self;importScripts('dwl-native-profile.js','native-pack-data-policy.js','release-payload-policy.js','native-entry-response.js');
const RELEASE_BUILD="367b29daeddd9e72630b";let runtimeName='ah-runtime-'+RELEASE_BUILD;
const BASE=new URL('./',self.location),clean=url=>{const u=new URL(url);u.search='';u.hash='';return u.href};
async function runtime(){if(!runtimeName){const names=(await caches.keys()).filter(x=>x.startsWith('ah-runtime-'));runtimeName=names.sort().at(-1)}return runtimeName}
async function verifiedRuntimeBytes(cache,file){
 const response=await cache.match(new URL(file.path,BASE));if(!response||response.status!==200)return null;
 try{const bytes=await response.arrayBuffer();return bytes.byteLength===file.size&&await AHStore.hash(bytes)===file.sha256?bytes:null;}catch{return null;}
}
async function installRuntime(){
 const response=await fetch(new URL('runtime-manifest.json',BASE),{cache:'no-store'});if(!response.ok)throw Error('Runtime manifest unavailable');
 const m=await response.json();if(m.buildId!==RELEASE_BUILD||!/^[a-f0-9]{8,64}$/.test(m.buildId))throw Error('Runtime build identity mismatch');
 if(!Array.isArray(m.files)||!m.files.length)throw Error('Runtime file table unavailable');
 const paths=new Set();for(const f of m.files){const u=new URL(f.path,BASE);if(typeof f.path!=='string'||!f.path||f.path.startsWith('/')||f.path.split('/').some(p=>!p||p==='.'||p==='..')||/[\\?#%:\x00-\x1f]/.test(f.path)||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname)||paths.has(u.href)||!Number.isSafeInteger(f.size)||f.size<0||!/^[a-f0-9]{64}$/.test(f.sha256||''))throw Error('Runtime path or tuple invalid');paths.add(u.href);}
 const name='ah-runtime-'+m.buildId,cache=await caches.open(name),counts={stagedReused:0,previousReused:0,fetched:0};
 await cache.put(new URL('__ah-runtime-install-state__.json',BASE),new Response(JSON.stringify({schema:'ah-runtime-stage/1',baseURL:BASE.href,buildId:m.buildId,startedAt:Date.now()}),{headers:{'Content-Type':'application/json'}}));
 let previous=null,previousFiles=new Map();
 if(RUNTIME_PREVIOUS_BUILD_ID&&m.previousRuntimeBuildId===RUNTIME_PREVIOUS_BUILD_ID&&m.previousRuntimeCommitSHA256===RUNTIME_PREVIOUS_COMMIT_SHA256){
  const old=await inspectCommittedRuntime('ah-runtime-'+RUNTIME_PREVIOUS_BUILD_ID,RUNTIME_PREVIOUS_BUILD_ID,RUNTIME_PREVIOUS_COMMIT_SHA256);
  if(old){previous=await caches.open('ah-runtime-'+RUNTIME_PREVIOUS_BUILD_ID);previousFiles=new Map(old.files.map(f=>[f.path,f]));}
 }
 for(const f of m.files){
  const u=new URL(f.path,BASE);let bytes=await verifiedRuntimeBytes(cache,f);
  if(bytes){counts.stagedReused++;}else{
   const old=previousFiles.get(f.path);if(previous&&old&&old.size===f.size&&old.sha256===f.sha256){bytes=await verifiedRuntimeBytes(previous,f);if(bytes)counts.previousReused++;}
   if(!bytes){const a=await fetch(u,{cache:'no-store'});if(!a.ok||a.status!==200)throw Error('Runtime file unavailable: '+f.path);bytes=await a.arrayBuffer();if(bytes.byteLength!==f.size||await AHStore.hash(bytes)!==f.sha256)throw Error('Runtime integrity mismatch: '+f.path);counts.fetched++;}
  }
  await cache.put(u,new Response(bytes,{headers:{'Content-Type':f.mime||'application/octet-stream'}}));
 }
 // A failed fetch/write leaves only a resumable stage. The complete manifest is the commit point.
 await cache.put(new URL('runtime-manifest.json',BASE),new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}));
 await cache.delete(new URL('__ah-runtime-install-state__.json',BASE));runtimeName=name;
 if(!self.registration.active)await self.skipWaiting();return counts;
}
self.addEventListener('install',event=>event.waitUntil(installRuntime()));
const RUNTIME_PREVIOUS_BUILD_ID="62e7ec228f9f6b68d496",RUNTIME_PREVIOUS_COMMIT_SHA256="8bdd25717af47e84b46279608fdd0aca1eb39e9ea0e5a525d373d62120507dee";
/* Cleanup runs in the owning worker. Unknown/foreign caches remain untouched. */
const runtimeStageKey=new URL('__ah-runtime-install-state__.json',BASE);
let lastRuntimeCleanup=null,runtimeCleanupRunning=null;
async function currentRuntimeClientBuild(manifest,current){
 const file=manifest.files.find(f=>f.path==='player-build.js');if(!file||file.size>4096)return null;
 const response=await(await caches.open(current)).match(new URL('player-build.js',BASE));if(!response)return null;
 const bytes=await response.arrayBuffer();if(bytes.byteLength!==file.size||await AHStore.hash(bytes)!==file.sha256)return null;
 const text=new TextDecoder().decode(bytes),match=/^window\.PLAYER_BUILD=(\{[^\n]+\});\s*$/.exec(text);if(!match)return null;
 let value;try{value=JSON.parse(match[1])}catch{return null}return/^[a-f0-9]{8,64}$/.test(value?.id||'')?value.id:null;
}
function proveRuntimeClient(client,expected){return new Promise(resolve=>{
 const channel=new MessageChannel();let timer,done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);try{channel.port1.close();channel.port2.close()}catch{}resolve(ok)};
 timer=setTimeout(()=>finish(false),2500);channel.port1.onmessage=event=>finish(event.data?.schema==='ah-runtime-client/1'&&event.data.playerBuildId===expected);
 try{client.postMessage({type:'AH_RUNTIME_CLIENT_PROOF'},[channel.port2])}catch{finish(false)}
})}
async function runtimeCleanupSafetyReason(expectedPlayerBuildId=null,verifiedClients=new Set()){
 if(self.registration.installing||self.registration.waiting)return'pending-runtime-worker';
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const controlled=new Set((await self.clients.matchAll({type:'window',includeUncontrolled:false})).map(c=>c.id));
 for(const client of windows){try{if(!client.id||!client.url)return'unknown-window-client';const u=new URL(client.url);if(u.protocol==='about:')return'unknown-window-client';if(u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)){if(/\/(?:诡镇氛围伴侣|native-player-template)\.html$/.test(decodeURIComponent(u.pathname)))return'live-player-client';if(!controlled.has(client.id))return'legacy-or-uncontrolled-window-client';if(expectedPlayerBuildId&&!verifiedClients.has(client.id)){if(!await proveRuntimeClient(client,expectedPlayerBuildId))return'client-runtime-build-unverified';verifiedClients.add(client.id)}}}catch{return'unknown-window-client';}}
 const lease=await AHStore.get('locks','package-operation');
 if(lease?.expires>Date.now())return'active-package-operation';
 return null;
}
async function inspectCommittedRuntime(name,id,expectedCommitSHA=null){
 if(!await caches.has(name))return null;
 const cache=await caches.open(name),response=await cache.match(new URL('runtime-manifest.json',BASE));
 if(!response)return null;
 const bytes=await response.arrayBuffer();
 if(expectedCommitSHA&&await AHStore.hash(bytes)!==expectedCommitSHA)return null;
 let m;try{m=JSON.parse(new TextDecoder().decode(bytes));}catch{return null;}
 if(m?.buildId!==id||!Array.isArray(m.files)||!m.files.length)return null;
 const keys=new Set((await cache.keys()).map(q=>q.url)),allowed=new Set([new URL('runtime-manifest.json',BASE).href,runtimeStageKey.href]);
 for(const f of m.files){if(typeof f.path!=='string'||f.path.startsWith('/')||f.path.includes('..')||!Number.isSafeInteger(f.size)||f.size<0||!/^[a-f0-9]{64}$/.test(f.sha256||''))return null;const u=new URL(f.path,BASE);if(u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname)||!keys.has(u.href))return null;allowed.add(u.href);}
 // Shared origin cache names can collide across scopes; never erase mixed-scope keys.
 for(const url of keys)if(!allowed.has(url))return null;
 return m;
}
async function inspectOwnedFailedRuntimeStage(name,id){
 if(!/^[a-f0-9]{8,64}$/.test(id))return false;
 const cache=await caches.open(name);
 if(await cache.match(new URL('runtime-manifest.json',BASE)))return false;
 const response=await cache.match(runtimeStageKey);if(!response)return false;
 let marker;try{marker=await response.json()}catch{return false}
 if(marker?.schema!=='ah-runtime-stage/1'||marker.baseURL!==BASE.href||marker.buildId!==id||!Number.isFinite(marker.startedAt)||marker.startedAt>Date.now())return false;
 for(const request of await cache.keys()){let u;try{u=new URL(request.url)}catch{return false}if(u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return false;}
 return true;
}
async function cleanupRuntimeOnActivation(){
 const current='ah-runtime-'+RELEASE_BUILD,previous=RUNTIME_PREVIOUS_BUILD_ID?'ah-runtime-'+RUNTIME_PREVIOUS_BUILD_ID:null,result={current,previous,deleted:[],kept:[],warnings:[],reason:'not-started',recoveryVerified:false};
 try{
  let blocked=await runtimeCleanupSafetyReason();if(blocked){result.reason=blocked;return result;}
  const currentManifest=await inspectCommittedRuntime(current,RELEASE_BUILD);
  if(!currentManifest){result.reason='current-runtime-not-committed-complete';return result;}
  if(currentManifest.previousRuntimeBuildId!==RUNTIME_PREVIOUS_BUILD_ID||currentManifest.previousRuntimeCommitSHA256!==RUNTIME_PREVIOUS_COMMIT_SHA256){result.reason='current-recovery-declaration-mismatch';return result;}
  const clientBuild=await currentRuntimeClientBuild(currentManifest,current),verifiedClients=new Set();if(!clientBuild){result.reason='current-client-build-proof-unavailable';return result;}
  blocked=await runtimeCleanupSafetyReason(clientBuild,verifiedClients);if(blocked){result.reason=blocked;return result;}
  const ancestry=new Map();let ancestor=RUNTIME_PREVIOUS_BUILD_ID,commitSHA=RUNTIME_PREVIOUS_COMMIT_SHA256;
  for(let depth=1;depth<=64&&/^[a-f0-9]{8,64}$/.test(ancestor||'')&&/^[a-f0-9]{64}$/.test(commitSHA||'');depth++){
   const name='ah-runtime-'+ancestor;if(name===current||ancestry.has(name))break;
   const m=await inspectCommittedRuntime(name,ancestor,commitSHA);if(!m)break;
   ancestry.set(name,depth);ancestor=m.previousRuntimeBuildId;commitSHA=m.previousRuntimeCommitSHA256;
  }
  result.recoveryVerified=!!previous&&ancestry.has(previous);
  // Preserve every committed ancestor until the independently verified rules owner has migrated local bodies.
  if(typeof self.AHRuleDocuments?.migrateLocal!=='function'){result.reason='rules-migration-owner-unavailable';return result;}
  const rulesMigration=await self.AHRuleDocuments.migrateLocal(await caches.open(current),{guard:async()=>await runtimeCleanupSafetyReason(clientBuild,verifiedClients)===null});
  result.rulesMigration={complete:rulesMigration?.complete===true,migrated:rulesMigration?.migrated===true,copiedFiles:Number.isSafeInteger(rulesMigration?.copiedFiles)?rulesMigration.copiedFiles:0};
  if(rulesMigration?.complete!==true){result.reason='rules-migration-deferred';return result;}
  // Delete oldest first so an interrupted cleanup preserves the remaining SHA chain.
  const names=(await caches.keys()).sort((a,b)=>(ancestry.get(b)||0)-(ancestry.get(a)||0)||a.localeCompare(b));
  for(const name of names){
   if(!name.startsWith('ah-runtime-')||name===current||name===previous){result.kept.push(name);continue;}
   const id=name.slice('ah-runtime-'.length),committed=await inspectCommittedRuntime(name,id);
   if(committed?!result.recoveryVerified||!ancestry.has(name):!await inspectOwnedFailedRuntimeStage(name,id)){result.kept.push(name);continue;}
   blocked=await runtimeCleanupSafetyReason(clientBuild,verifiedClients);if(blocked){result.reason=blocked;return result;}
   try{if(await caches.delete(name))result.deleted.push(name);}catch(e){result.warnings.push({name,error:String(e.message||e)});result.reason='deferred-delete-failed';return result;}
  }
  result.reason='complete';
 }catch(e){result.reason='safety-check-failed';result.warnings.push({error:String(e.message||e)});}
 return result;
}
function requestRuntimeCleanup(){if(!runtimeCleanupRunning)runtimeCleanupRunning=cleanupRuntimeOnActivation().then(r=>{lastRuntimeCleanup=r;return r}).finally(()=>{runtimeCleanupRunning=null});return runtimeCleanupRunning;}
self.addEventListener('message',event=>{if(event.data?.type!=='AH_RUNTIME_CLEANUP')return;event.waitUntil((async()=>{
 let reason='controlled-home-client-required',client;try{client=event.source?.id&&await self.clients.get(event.source.id);const u=client&&new URL(client.url),controlled=await self.clients.matchAll({type:'window',includeUncontrolled:false});if(u&&u.origin===BASE.origin&&(u.pathname===BASE.pathname||u.pathname===new URL('index.html',BASE).pathname)&&controlled.some(c=>c.id===client.id)){const r=await requestRuntimeCleanup();event.ports?.[0]?.postMessage({schema:'ah-runtime-cleanup-result/1',ok:r.reason==='complete',reason:r.reason,removed:r.deleted.length,kept:r.kept.length,warnings:r.warnings.length,recoveryVerified:r.recoveryVerified});return;}}catch{reason='runtime-cleanup-request-failed'}
 event.ports?.[0]?.postMessage({schema:'ah-runtime-cleanup-result/1',ok:false,reason,removed:0,kept:0,warnings:0});
 })());});

self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();lastRuntimeCleanup={reason:'deferred-to-controlled-home-background'};})()));
async function ranged(request,response){const text=request.headers.get('Range');if(!text||!/^bytes=/i.test(text))return response;const full=await response.arrayBuffer(),size=full.byteLength,m=/^bytes=(\d*)-(\d*)$/i.exec(text.trim());if(!m)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});let start,end;if(!m[1]){const n=Number(m[2]);if(!n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});start=Math.max(0,size-n);end=size-1}else{start=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1}if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});const headers=new Headers(response.headers);headers.set('Content-Range',`bytes ${start}-${end}/${size}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');return new Response(full.slice(start,end+1),{status:206,headers})}
// Only explicit pack metadata checks bypass the immutable runtime cache. No cache/index writes here.
async function cachedAt(key){const name=await runtime();let r=name?await(await caches.open(name)).match(key):null;if(!r&&self.AHRuleDocuments)try{r=await AHRuleDocuments.cached(key,name?await caches.open(name):null)}catch{}if(!r)for(const p of await AHStore.all('packs')){r=await(await caches.open(p.cacheName)).match(key);if(r)break}return r}
async function metadataRequest(q,key){let r;try{r=await fetch(q,{cache:'no-store'});if(!r.ok||r.status!==200)r=null}catch{}const fresh=!!r;if(!r)r=await cachedAt(key);if(!r)return new Response('资源包更新检查需联网',{status:503});const h=new Headers(r.headers);h.set('X-AH-Pack-Metadata',fresh?'network':'offline-fallback');return new Response(r.body,{status:r.status,headers:h})}
async function expectedPackFile(q,key,sha){try{const r=await fetch(q,{cache:'no-store'});if(r.ok&&r.status===200)return r}catch{}for(const p of await AHStore.all('packs')){const r=await(await caches.open(p.cacheName)).match(key);if(r?.headers.get('X-AH-SHA256')===sha)return r}return new Response('未取得匹配SHA的新资源，原离线包保留',{status:503})}
self.addEventListener('fetch',event=>{const q=event.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return;const relative=u.pathname.slice(BASE.pathname.length);if(u.searchParams.get('ah-pack-check')==='1'&&/^(?:packs\/catalog\.json|packs\/[a-z0-9_-]+\/manifest\.json)$/.test(relative)){event.respondWith(metadataRequest(q,clean(q.url)));return}const expected=u.searchParams.get('ah-pack-file');if(/^[a-f0-9]{64}$/.test(expected||'')&&!relative.startsWith('packs/')){event.respondWith(expectedPackFile(q,clean(q.url),expected));return}event.respondWith((async()=>{if(q.mode==='navigate'&&u.pathname===new URL('诡镇氛围伴侣.html',BASE).pathname){const lock=await AHStore.get('locks','package-operation');if(lock?.expires>Date.now())return Response.redirect(new URL('index.html',BASE),303)}const key=clean(q.url),name=await runtime();let response=name?await (await caches.open(name)).match(key):null;if(!response&&q.mode==='navigate'&&u.pathname==='/'&&BASE.pathname==='/'&&name){response=await(await caches.open(name)).match(new URL('index.html',BASE));}if(!response&&self.AHRuleDocuments)try{response=await AHRuleDocuments.cached(q,name?await caches.open(name):null)}catch(e){console.warn('Rules cache unavailable',e)}if(!response){for(const p of await AHStore.all('packs')){response=await (await caches.open(p.cacheName)).match(key);if(response)break}}if(q.mode==='navigate'&&u.pathname===new URL('诡镇氛围伴侣.html',BASE).pathname&&response)return AHNativeEntryResponse.prepare(q,response,{baseURL:BASE.href,runtimeCache:await caches.open(name)});if(response)return ranged(q,response);try{return await fetch(q)}catch{return new Response('此内容尚未保存到本机。联网后回首页补齐资源包。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})}})())});
self.addEventListener('message',event=>{if(event.data?.type==='AH_CAN_MODIFY')event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true}),players=clients.filter(c=>decodeURIComponent(new URL(c.url).pathname).endsWith('/诡镇氛围伴侣.html'));event.ports[0]?.postMessage({ok:players.length===0,players:players.length})})())});
