'use strict';
// Candidate integration. No Audio, queue, story progression or cast position ownership.
(()=>{
 if(window.EntitySfxIntegration)return;
 const engine=window.EntityEventSfx,storageKey='arkham-entity-event-sfx-options-v1';
 if(!engine||!window.SCENE_FX_LIBRARY){console.warn('角色事件声音组件依赖尚未就绪');return;}
 Object.assign(window.SCENE_FX_LIBRARY,window.ENTITY_FX_PRESETS||{});
 let settings={appeared:true,defeated:true},lastStarted=-Infinity,disposed=false,timer=null;
 const tracked=new Set(),history=[],listeners=[];let panel=null;
 try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved)for(const k of Object.keys(settings))if(typeof saved[k]==='boolean')settings[k]=saved[k];}catch{}
 const canonical=id=>/^char_lita(?:_chandler)?(?:_conversation)?$/.test(String(id))||/^char_lita_chandler_/.test(String(id))?'char_lita_chandler':String(id||'');
 function record(status,reason,cue={},extra={}){const row={status,reason,time:performance.now(),eventId:cue.eventId||null,entityId:cue.entityId||null,assetId:cue.assetId||null,phase:cue.phase||null,locationKey:cue.locationKey||null,effectType:cue.effectType||null,...extra};history.push(row);if(history.length>128)history.shift();document.dispatchEvent(new CustomEvent('companion:entity-sfx-integration-result',{detail:row}));return row;}
 function current(){const scene=typeof live==='function'?live():null,cast=window.sessionCastDebug?.getRenderCast(scene);return{scene,cast,locationKey:cast?.locationKey||null,valid:!!scene&&scene.campaign==='core'&&!!cast?.locationKey&&(scene.kind==='room'||scene.playMode==='arrival'),paused:typeof S!=='undefined'&&S.voice==='paused'||!!window.arrivalLineDebug?.current?.audio?.paused};}
 function activeOwnership(assetId){
  const id=canonical(assetId),{scene}=current(),T=window.storyboardDebug?.state,B=window.STORYBOARD_DATA;
  if(!scene||!T||!B||!T.autoFx||scene.image||scene.voice||!String(T.sceneKey).startsWith(scene.id+'|'))return{owned:false,reason:null,actorIds:[]};
  const board=B.scenes?.[scene.id]||window.DIRECTOR_DATA?.roomStoryboards?.[scene.id],beat=board?.beats?.find(b=>b.unitIndex===T.unitIndex)||board?.beats?.[0];
  if(!beat)return{owned:false,reason:null,actorIds:[]};
  const shot=beat.shotCues?.length?beat.shotCues[T.shotIndex]||beat.shotCues[0]:beat;
  const actorIds=[...new Set([...(shot.characterAssetIds??beat.characterAssetIds??[]),...(shot.optionalCharacterAssetIds??beat.optionalCharacterAssetIds??[])].map(canonical))];
  const cues=window.SCENE_EFFECTS_DATA?.scenes?.[scene.id]?.events||[];
  const activeCues=cues.filter(c=>c.enabled&&c.doNotDuplicateActorArrival&&c.sourceUnitIndex===T.unitIndex&&window.SCENE_FX_LIBRARY?.[c.type]?.ready);
  const explicitlyBound=activeCues.some(c=>[c.actorAssetId,c.characterAssetId,...(c.actorAssetIds||[]),...(c.characterAssetIds||[])].filter(Boolean).map(canonical).includes(id));
  if(typeof S!=='undefined'&&S.voice==='playing'&&(explicitlyBound||actorIds.includes(id)&&activeCues.length))return{owned:true,reason:'active-semantic-foley-explicit-same-actor',actorIds};
  // Mirror legacy actor-entry ownership only for the explicit actor currently scripted.
  const legacy=/rats/.test(id)?'monster_rats':/byakhee|nightgaunt|horror/.test(id)?'monster_wings':/umordhoth|dark_young/.test(id)?'monster_ritual':/ghoul|monster_/.test(id)?'monster_growl':null;
  if(actorIds.includes(id)&&legacy&&!window.SceneFoley?.suppressed(scene,T.unitIndex,legacy))return{owned:true,reason:'scripted-legacy-same-actor',actorIds};
  return{owned:false,reason:null,actorIds};
 }
 function context(event){const ownership=activeOwnership(event.detail?.assetId);return{currentGameId:window.sessionCastDebug?.state?.gameId,suppressAppearanceForAssetIds:ownership.owned?[event.detail.assetId]:[]};}
 function nodes(){try{return typeof phoneEffects!=='undefined'?[...phoneEffects]:[];}catch{return[];}}
 function stopTracked(reason,phase=null){for(const item of [...tracked]){if(phase&&item.cue.phase!==phase)continue;try{item.node.stop();}catch{}tracked.delete(item);record('cancelled',reason,item.cue);}}
 function cleanup(){const c=current();for(const item of [...tracked]){if(!nodes().includes(item.node)){tracked.delete(item);continue;}if(!c.valid||c.locationKey!==item.locationKey||c.scene.id!==item.sceneId||c.paused){try{item.node.stop();}catch{}tracked.delete(item);record('cancelled',c.paused?'paused-active-media':'viewed-scene-changed',item.cue);}}}
 function onCue(cue){
  const c=current();if(!c.valid)return record('suppressed','not-a-current-room-or-arrival',cue);
  if(!cue.locationKey||cue.locationKey!==c.locationKey)return record('suppressed','offscreen-or-missing-location',cue,{viewedLocationKey:c.locationKey});
  if(c.paused)return record('suppressed','playback-paused',cue);
  if(!settings[cue.phase])return record('suppressed',cue.phase==='appeared'?'appearance-option-off':'defeat-option-off',cue);
  if(document.hidden)return record('suppressed','document-hidden',cue);
  const now=performance.now();if(now-lastStarted<(cue.minimumSpacingSeconds||.45)*1000)return record('suppressed','batch-minimum-spacing-consumed-no-queue',cue);
  const before=new Set(nodes());lastStarted=now;
  try{
   // effect() constructs the native node synchronously, then awaits play().
   const playing=effect(cue.effectType,{absoluteLevel:cue.absoluteLevel,attackSeconds:cue.attackSeconds,releaseSeconds:cue.releaseSeconds,durationLimitSeconds:cue.durationLimitSeconds});
   const made=nodes().filter(n=>!before.has(n)&&n.type===cue.effectType);
   for(const node of made)tracked.add({node,cue,sceneId:c.scene.id,locationKey:c.locationKey});
   record('requested',made.length?'native-media-created':'effect-requested-awaiting-result',cue,{nativeNodes:made.length});
   Promise.resolve(playing).then(()=>{for(const node of made)if(nodes().includes(node)&&!node.audio.paused)record('playing','native-play-resolved',cue,{src:node.audio.currentSrc,duration:node.audio.duration});cleanup();}).catch(error=>record('error','effect-promise-rejected',cue,{message:error.message}));
  }catch(error){record('error','effect-threw',cue,{message:error.message});}
 }
 function configure(next={}){for(const k of Object.keys(settings))if(k in next)settings[k]=!!next[k];try{localStorage.setItem(storageKey,JSON.stringify(settings));}catch{}for(const k of Object.keys(settings)){const input=panel?.querySelector('[data-entity-sfx-option="'+k+'"]');if(input)input.checked=settings[k];if(!settings[k])stopTracked('sound-option-disabled',k);}return{...settings};}
 function mountSettings(){const host=document.getElementById('settingsAudio');if(!host)return;panel=document.createElement('div');panel.className='entity-sfx-settings';panel.dataset.entitySfxSettings='true';for(const [key,text]of[['appeared','角色入场音效'],['defeated','怪物消灭音效']]){const label=document.createElement('label'),check=document.createElement('input');label.className='inline';check.type='checkbox';check.checked=settings[key];check.dataset.entitySfxOption=key;check.addEventListener('change',()=>configure({[key]:check.checked}));label.append(check,document.createTextNode(' '+text));panel.append(label);}host.append(panel);}
 function listen(type,fn){document.addEventListener(type,fn);listeners.push([type,fn]);}
 listen('companion:newgame',()=>{stopTracked('new-game');lastStarted=-Infinity;});
 listen('visibilitychange',()=>{if(document.hidden)stopTracked('document-hidden');});
 engine.attach({getContext:context,onCue});mountSettings();timer=setInterval(cleanup,80);
 window.EntitySfxIntegration={configure,activeOwnership,canonicalAssetId:canonical,get settings(){return{...settings}},get history(){return[...history]},get trackedCount(){return tracked.size},cleanup,destroy(){if(disposed)return;disposed=true;clearInterval(timer);engine.detach();stopTracked('integration-destroyed');for(const [type,fn]of listeners)document.removeEventListener(type,fn);panel?.remove();}};
})();
