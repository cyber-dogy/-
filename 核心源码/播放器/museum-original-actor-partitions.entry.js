/* 132 candidate. Load after original Museum installers/director; pack019 keeps exact old playback. */
(function(W){'use strict';
 const X=W.MuseumOriginalActorPartitionsData,A=W.MuseumOriginalPartitionAdapter,
  D=W.COMPANION_DATA,V=W.ROLE_NARRATION,G=W.GENERATED_NARRATION,B=W.STORYBOARD_DATA,R=W.SourceOpeningCursor,
  same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=x=>JSON.parse(JSON.stringify(x));
 if(!A?.prepare||!A?.nativeMediaBinding||X?.entries?.length!==3||!W.directorDebug?.registerPreEntryGate)throw Error('Museum partition dependencies missing');
 const ids=new Set(X.entries.map(e=>e.sceneId)),nativeBindings=new Map(X.entries.map(e=>[e.sceneId,A.nativeMediaBinding(e)]));if(ids.size!==3)throw Error('three exact Museum native scopes required');let installed=false,pending=null,drift=false,nativeAdmitted=false;
 const find=id=>D.scenes.find(s=>s.id===id),effective=id=>typeof scene==='function'?scene(id):find(id);
 function valid(){return installed&&!drift&&X.entries.every(e=>{const s=effective(e.sceneId);return s&&!s.voice&&!s.image&&s.text===e.roleScene.text&&same(s.units,e.roleScene.units)&&same(V.scenes[e.sceneId],e.roleScene)&&same(B.scenes[e.sceneId],e.board)&&R.forScene(e.sceneId)?.match(s,voiceTracks(s));});}
 function isNativeMediaScope(id){return ids.has(id);}
 function getNativeMediaBinding(id){if(!isNativeMediaScope(id)||!nativeAdmitted||!valid())return null;const e=X.entries.find(e=>e.sceneId===id),b=nativeBindings.get(id);try{return b&&b.roleScene===e.roleScene&&same(b.clips,A.nativeMediaBinding(e).clips)?b:null;}catch{return null;}}
 async function checkAssets(){
  if(!W.AHStore?.all)return null;
  const records=(await W.AHStore.all('packs')).filter(p=>p.id==='dwl');
  if(!records.length)return null;if(records.length!==1)throw Error('unique committed DWL record required');
  const version=records[0].manifest?.version,legacy=/^0\.1\.(\d+)$/.exec(version||'');
  if(legacy&&Number(legacy[1])<20)return null;if(!['0.1.20','0.1.21','0.1.22'].includes(version))throw Error('unsupported DWL partition version');
  const p=records[0],m=p.manifest;if(m.id!=='dwl'||!p.cacheName?.startsWith('ah-content-dwl-'+version+'-'))throw Error('exact committed DWL020/021 required');
  if(!W.caches?.open)throw Error('committed cache unavailable');const c=await W.caches.open(p.cacheName),assets=X.entries.flatMap(e=>e.assetTuples);
  for(const a of assets){const rows=(m.files||[]).filter(f=>f.path===a.path);if(rows.length!==1||rows[0].sha256!==a.sha256||rows[0].size!==a.size)throw Error('Museum partition manifest tuple mismatch');
   const r=await c.match(new URL(a.path,document.baseURI).href);if(!r?.ok||r.headers.get('X-AH-SHA256')!==a.sha256||r.headers.get('Content-Length')!==String(a.size))throw Error('Museum partition cache proof missing');}
  if(!same(records,(await W.AHStore.all('packs')).filter(p=>p.id==='dwl')))throw Error('DWL pack changed during verification');return assets;
 }
 async function ensure(){if(pending)return pending;nativeAdmitted=false;pending=(async()=>{try{
  const assets=await checkAssets();if(!assets)return installed?{status:'blocked',reason:'installed pack withdrawn'}:{status:'allowed',fallback019:true};
  if(installed){nativeAdmitted=valid();return nativeAdmitted?{status:'allowed',validate:valid}:{status:'blocked',reason:'installed partition drift'};}
  for(const e of X.entries){const s=effective(e.sceneId);if(!s||s.voice||s.image||s.text!==e.roleScene.text||!same(s.units,e.expectedRoleScene.units))throw Error('effective Museum override conflict');}
  const env={D,V,G,B,R,isPlaying:id=>typeof live==='function'&&live()?.id===id&&typeof S!=='undefined'&&['playing','paused'].includes(S.voice),voiceTracks};
  const tx=X.entries.map(e=>A.prepare(e,env,assets));try{for(const t of tx)t.commit();installed=true;if(!valid())throw Error('Museum partition postflight');}catch(e){for(const t of [...tx].reverse())t.rollback();installed=false;throw e;}nativeAdmitted=true;return {status:'allowed',validate:valid};
 }catch(e){return {status:'blocked',reason:String(e.message||e),noFallback:true};}finally{pending=null;}})();return pending;}
 const priorHydrate=W.applyGeneratedNarration;
 W.applyGeneratedNarration=function(g){const out=priorHydrate.apply(this,arguments);if(installed)for(const e of X.entries){const s=find(e.sceneId),incoming=g?.scenes?.[e.sceneId];
  if(incoming&&!same(incoming,e.expectedGENScene)&&!same(incoming,e.expectedRoleScene)&&!same(incoming,e.roleScene)){drift=true;continue;}
  if(s&&!s.voice&&!s.image&&s.text===e.roleScene.text&&same(V.scenes[e.sceneId],e.roleScene)&&same(G.scenes[e.sceneId],e.expectedGENScene)){Object.assign(s,clone(e.roleScene));Object.assign(D.voices,e.voicePaths);}else drift=true;}
  return out;};
 const priorNarrate=narrate;narrate=async function(...args){const id=selected()?.id,token=typeof S!=='undefined'?S.voiceToken:null,request=typeof cueRequest!=='undefined'?cueRequest:null;if(ids.has(id)){const q=await ensure();if(selected()?.id!==id||(typeof S!=='undefined'&&S.voiceToken!==token)||(typeof cueRequest!=='undefined'&&cueRequest!==request))return {status:'stale-selection-or-owner'};if(q.status!=='allowed'){notify('本段角色配音尚未就绪，请检查敦威治资源包。');return q;}}return priorNarrate.apply(this,args);};
 W.directorDebug.registerPreEntryGate('museum-original-actor-partitions-132',{matches:req=>req.ids.some(id=>ids.has(id)),check:ensure});
 W.MuseumOriginalActorPartitions=Object.freeze({ensure,isNativeMediaScope,getNativeMediaBinding,get installed(){return installed},get ready(){return valid()}});
})(window);
