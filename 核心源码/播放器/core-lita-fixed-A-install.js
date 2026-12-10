/* Core selected-A repair. Source/ROLE/local clock only; no Audio, timer, paper or route owner. */
(function(W){'use strict';
 const X=W.CoreLitaFixedAData,clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ids=new Set(X.entries.map(e=>e.sceneId));
 const revision='six-existing-A-129-v1';let installed=false,pending=null,director=null,lastReason='core-0.1.13-not-verified';
 const D=W.COMPANION_DATA,V=W.ROLE_NARRATION,B=W.STORYBOARD_DATA,R=W.SourceOpeningCursor;
 function find(id){return D.scenes.find(s=>s.id===id)}
 const by=new Map(X.entries.map(e=>[e.sceneId,e]));
 function targetOK(e){const s=typeof scene==='function'?scene(e.sceneId):find(e.sceneId);return !!s&&!s.voice&&!s.image&&s.audioComplete===true&&s.campaign==='core'&&s.chapter===e.contract.chapterId&&s.sourceChainId===e.contract.sourceChainId&&s.sourceFieldSHA256===e.contract.sourceFieldSHA256&&s.text===e.expectedParentText&&same(s.units,e.roleScene.units)&&same(V.scenes[e.sceneId],e.roleScene)&&same(B.scenes[e.sceneId],e.board)&&Object.entries(e.voicePaths).every(([k,p])=>D.voices[k]===p&&V.voices[k]===p)&&R.forScene(e.sceneId)?.match(s,voiceTracks(s));}
 function valid(){return installed&&X.entries.every(targetOK)}
 // Require an actual committed core record and exact cache headers; never infer from an available manifest or online URL.
 async function proof(){
  if(!W.AHStore?.all||!W.caches?.open)throw Error('committed-core-cache-required');
  const records=(await W.AHStore.all('packs')).filter(p=>p.id==='core');if(records.length!==1)throw Error('unique-committed-core-record-required');
  const p=records[0],m=p.manifest;if(m?.id!=='core'||m.version!==X.requiredCoreVersion||typeof p.cacheName!=='string'||!p.cacheName.startsWith('ah-content-core-'+X.requiredCoreVersion+'-'))throw Error('core-0.1.13-required');
  const c=await W.caches.open(p.cacheName);
  for(const a of X.assets){const rows=m.files?.filter(f=>f.path===a.path)||[];if(rows.length!==1||rows[0].sha256!==a.sha256||rows[0].size!==a.size)throw Error('core-selected-A-tuple-mismatch');
   const res=await c.match(new URL(a.path,document.baseURI).href);if(!res?.ok||res.headers.get('X-AH-SHA256')!==a.sha256||res.headers.get('Content-Length')!==String(a.size))throw Error('core-selected-A-cache-proof-missing');}
  const latest=(await W.AHStore.all('packs')).filter(r=>r.id==='core');if(!same(latest,records))throw Error('committed-Core-record-changed-during-check');
  return true;
 }
 function ownWritable(o,k){const d=Object.getOwnPropertyDescriptor(o,k);return !!o&&(d?Object.hasOwn(d,'value')&&d.writable===true:Object.isExtensible(o));}
 function put(o,k,value){Object.defineProperty(o,k,{value,writable:true,enumerable:true,configurable:true});}
 function install(){
  if(installed){if(!valid())throw Error('installed-source-ROLE-clock-drift');return;}
  if(X.schema!=='core-six-existing-selected-A-local-clock/1'||!D?.scenes||!V?.voices||!B?.scenes||!R?.create||X.entries.length!==2||X.assets.length!==6)throw Error('exact-core-source-consumer-required');
  const prepared=[];
  for(const e of X.entries){const s=find(e.sceneId),effective=typeof scene==='function'?scene(e.sceneId):s;if(!effective||effective.voice||effective.image||effective.text!==e.expectedParentText||!same(effective.units,e.expectedParentROLE.units))throw Error('effective-Core-override-or-custom-source-conflict');if(!s||s.voice||s.text!==e.expectedParentText||!same(s.units,e.expectedParentROLE.units)||!same(V.scenes[e.sceneId],e.expectedParentROLE)||!same(B.scenes[e.sceneId],e.expectedParentBoard)||R.has(e.sceneId))throw Error('parent-Core-source-ROLE-board-conflict');
   const v={...D.voices,...e.voicePaths},next={...s,...clone(e.roleScene)},tracks=next.units.map(u=>({...u,src:v[u.audioPath]})),cursor=R.create(e.contract);if(!cursor.match(next,tracks))throw Error('exact-new-cursor-does-not-match');
   const writes=[[V.scenes,e.sceneId,clone(e.roleScene)],[B.scenes,e.sceneId,clone(e.board)],...Object.entries(e.roleScene).map(([k,v])=>[s,k,clone(v)]),...Object.entries(e.voicePaths).flatMap(([k,p])=>[[D.voices,k,p],[V.voices,k,p]])];
   for(const [o,k] of writes){if(!ownWritable(o,k))throw Error('Core-target-not-writable');const d=Object.getOwnPropertyDescriptor(o,k);if(d&&!d.configurable)throw Error('Core-target-not-configurable');}
   for(const [k,p] of Object.entries(e.voicePaths))if((D.voices[k]&&D.voices[k]!==p)||(V.voices[k]&&V.voices[k]!==p))throw Error('Core-voice-key-conflict');
   prepared.push({e,writes});
  }
  // All source, cursor and writable checks precede the first mutation. Original register has no callbacks.
  const rollback=[];try{for(const p of prepared)for(const [o,k,v] of p.writes){rollback.push([o,k,Object.getOwnPropertyDescriptor(o,k)]);put(o,k,v);}for(const p of prepared)R.register(p.e.contract);installed=true;}catch(error){for(const [o,k,d] of rollback.reverse()){if(d)Object.defineProperty(o,k,d);else delete o[k];}throw error;}
  if(!valid())throw Error('Core-fixed-A-postflight');
 }
 async function ensure(){if(pending)return pending;pending=(async()=>{try{await proof();install();lastReason='ready';return true;}catch(e){lastReason=String(e.message||e);return false;}finally{pending=null;}})();return pending;}
 function blocked(){notify('本段需要已安装的核心资源 0.1.13 与固定 A 声音，尚不能播放。');return {status:'blocked',reason:lastReason,noFallback:true};}
 const originalNarrate=narrate;narrate=async function(...args){const id=selected()?.id;if(ids.has(id)){if(!await ensure()||!valid())return blocked();if(selected()?.id!==id)return {status:'stale-selected-scene',noFallback:true};}return originalNarrate.apply(this,args);};
 // Content-refresh intentionally applies GEN before ROLE. Reassert only these two exact source scenes.
 const hydrate=W.applyGeneratedNarration;W.applyGeneratedNarration=function(g){const out=hydrate.apply(this,arguments);if(installed)for(const e of X.entries){const s=find(e.sceneId);if(s&&!s.voice&&s.text===e.expectedParentText){Object.assign(V.voices,e.voicePaths);Object.assign(D.voices,e.voicePaths);V.scenes[e.sceneId]=clone(e.roleScene);Object.assign(s,clone(e.roleScene));}}return out;};
 function attachDirector(){const d=W.directorDebug;if(!d?.registerPreEntryGate)throw Error('original-director-gate-required');if(director){if(director!==d||!d.hasPreEntryGate('core-lita-selected-A-129'))throw Error('Core-director-gate-drift');return true;}d.registerPreEntryGate('core-lita-selected-A-129',{matches:req=>req.ids.some(id=>ids.has(id)),check:async()=>await ensure()&&valid()?{status:'allowed',validate:()=>valid()}:blocked()});director=d;return true;}
 function cueBoundary(q){
  const e=by.get(q.scene?.id),i=q.roleUnitIndex;if(!installed||!e||!e.changedRoleIndices.includes(i)||q.scene.voice||q.scene.text!==e.expectedParentText||q.opening!==R.forScene(e.sceneId)||!q.opening?.match(q.scene,q.tracks))return null;
  const c=e.contract.clips[i],p=q.item?.coreLitaActualClipCueBindings?.[String(i)];if(!p||!Number.isFinite(p.secondsClip)||p.actualWAVSHA256!==c.sha256||p.audioKey!==c.audioKey||p.sourceUnitIndex!==c.sourceUnitIndex||p.sourceUnitTextSHA256!==c.sourceUnitTextSHA256||p.originalCueCharStart!==q.item.charStart||p.originalCueCharEnd!==q.item.charEnd||!q.audio)return null;
  const h=q.opening.resolve({scene:q.scene,tracks:q.tracks,roleUnitIndex:i,audio:q.audio});if(h.status!=='bound'||h.actualWAVSHA256!==c.sha256)return null;
  if(p.kind==='actual-clip-start-carry-over')return p.secondsClip===0&&p.triggerSourceCharUTF16===c.sourceCharStartUTF16?0:null;
  const t=e.contract.literalTokens.find(t=>t.roleUnitIndex===i&&t.tokenIndex===p.tokenIndex&&t.actualWAVSHA256===c.sha256&&t.sourceCharStartUTF16===p.triggerSourceCharUTF16&&t.startSecondsClip===p.secondsClip);
  return t&&!e.contract.unknownRawTokenIntervals.some(w=>w.roleUnitIndex===i&&w.startSecondsClip<=p.secondsClip&&p.secondsClip<w.endSecondsClip)?p.secondsClip:null;
 }
 W.CoreLitaFixedA=Object.freeze({revision,ensure,attachDirector,cueBoundary,get ready(){return valid()},get status(){return {installed,ready:valid(),reason:lastReason,automaticPlayback:false,ASRIsNotListening:true}}});
})(window);
