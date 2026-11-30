/* Read committed IndexedDB + CacheStorage only; never infer installed from online playback. */
(()=>{'use strict';if(window.AHLocalPacks)return;
const BASE=new URL('./',document.currentScript?.src||location.href);let snapshot={checking:true,packs:[],error:null},running=null,dirty=false;
const emit=()=>document.dispatchEvent(new CustomEvent('local-packs:changed',{detail:snapshot}));
const clone=x=>JSON.parse(JSON.stringify(x));
function signature(m){return JSON.stringify([m.version,m.campaignId,[...(m.campaignIds||[])].sort(),[...(m.dependencies||[])].sort(),m.files.map(f=>[f.path,f.size,f.sha256])]);}
async function inspect(){
 await AHPacks.ready;const catalog=AHPacks.getCatalog(),rows=await AHStore.all('packs'),records=new Map(rows.map(r=>[r.id,r])),own=new Map();
 for(const entry of catalog.packs){
  const r=records.get(entry.id),result={id:entry.id,title:entry.title||entry.id,campaignIds:entry.campaignIds||[entry.campaignId],installed:false,hasRecord:!!r,ownComplete:false,reason:'not-installed',detail:entry.manifest?'请先在设置中导入本地资源包。':'资源包待提供。'};
  own.set(entry.id,result);if(!r)continue;
  try{
   const m=AHPacks.validateManifest(r.manifest);if(r.id!==m.id||!r.installedAt||!Number.isFinite(Date.parse(r.installedAt))||typeof r.cacheName!=='string'||!r.cacheName.startsWith('ah-content-'+m.id+'-'+m.version+'-'))throw Error('提交记录无效');
   if(['core','shared'].includes(m.id)){const trusted=AHPacks.getRuntimeManifest?.(m.id);if(!trusted||signature(m)!==signature(trusted)){const e=Error('本机包版本或清单与当前播放器不匹配，需要更新');e.code='pack-update-required';throw e;}}
   if(!await caches.has(r.cacheName))throw Error('本地缓存不完整');const cache=await caches.open(r.cacheName);
   for(const f of m.files){const response=await cache.match(new URL(f.path,BASE));if(!response||response.headers.get('X-AH-SHA256')!==f.sha256||Number(response.headers.get('Content-Length'))!==f.size)throw Error('本地文件缺失或完整性标记不符');}
   if(m.dataFile){const response=await cache.match(new URL(m.dataFile,BASE)),payload=await response.json(),v=window.AHPayloadPolicy?.validate(payload,m);if(!v?.ok)throw Error('剧情数据与播放器不兼容');}
   result.ownComplete=true;result.manifest=clone(m);result.cacheName=r.cacheName;result.reason=null;result.detail='本地文件与提交记录已核对。';
  }catch(e){result.reason=e.code==='pack-update-required'||/更新播放器|版本|不兼容/.test(e.message)?'update-required':'incomplete-or-incompatible';result.detail=e.message+(result.reason==='update-required'?'；请检查播放器更新或导入匹配版本资源包。':'；请在设置中补齐或移除不完整副本后导入。');}
 }
 function complete(id,seen=new Set()){
  const r=own.get(id);if(!r?.ownComplete||seen.has(id))return false;seen.add(id);
  const deps=new Set([...(r.manifest.dependencies||[]),...(id!=='shared'?['shared']:[])]);
  return [...deps].every(dep=>complete(dep,new Set(seen)));
 }
 for(const r of own.values()){
  r.installed=complete(r.id);if(r.ownComplete&&!r.installed){r.reason='missing-dependency';r.detail='请先完整导入共用氛围资源（shared）及此包要求的依赖。';}
  r.label=r.installed?'已安装':r.reason==='update-required'?'待更新':'待安装';
 }
 snapshot={checking:false,packs:[...own.values()],error:null};
}
function refresh(){dirty=true;if(running)return running;running=(async()=>{do{dirty=false;try{await inspect()}catch(e){snapshot={checking:false,packs:[],error:e.message}}}while(dirty);emit();return snapshot})().finally(()=>{running=null});return running;}
function get(campaign){return snapshot.packs.find(p=>p.id===campaign||p.campaignIds.includes(campaign))||{id:campaign,installed:false,label:'待安装',detail:snapshot.checking?'正在检查本机资源包…':snapshot.error?'本机资源检查失败：'+snapshot.error:'资源包待提供。'};}
function selected(){let prefs;try{const values=window.AHSave?.export?.().values||{};prefs=JSON.parse(values['arkham-companion-prefs']||localStorage.getItem('arkham-companion-prefs')||'{}')}catch{}const id=prefs?.campaign;return AHPacks.getCatalog()?.packs.some(p=>p.id!=='shared'&&(p.id===id||p.campaignIds?.includes(id)))?id:AHPacks.getConfig()?.defaultCampaign||'core';}
function select(campaign){if(!get(campaign).installed)return false;let prefs={};try{prefs=JSON.parse(localStorage.getItem('arkham-companion-prefs')||'{}')}catch{}if(!prefs||typeof prefs!=='object'||Array.isArray(prefs))prefs={};prefs.campaign=campaign;localStorage.setItem('arkham-companion-prefs',JSON.stringify(prefs));document.dispatchEvent(new CustomEvent('home:campaign-selected',{detail:{campaign}}));return true;}
function guide(campaign){if(!document.getElementById('importPack')){sessionStorage.setItem('ah-home-import-pack-once',campaign);window.AHPacks?.openManager();return '请在首页设置中导入本地资源包。'}const p=get(campaign),dialog=document.getElementById('campaignDialog');if(dialog?.open)dialog.close();const settings=document.getElementById('settingsDialog');if(settings&&!settings.open)settings.showModal();const text=campaign==='core'&&p.reason!=='update-required'?'请先从文件完整导入共用氛围资源（shared）和狂热之夜（core）。':p.detail;const note=document.getElementById('status');if(note)note.textContent=text;document.getElementById('importPack')?.closest('label')?.focus();return text;}
window.AHLocalPacks={refresh,get,selected,select,guide,get snapshot(){return clone(snapshot)},get ready(){return ready}};
for(const event of ['release:pack-installed','release:pack-changed','release:pack-removed','release:operation-end'])document.addEventListener(event,refresh);
window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
const ready=refresh();
})();
