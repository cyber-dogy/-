'use strict';
// Staging decision adapter only. It never constructs Audio or changes story/canvas state.
(()=>{
 const DATA=window.ENTITY_SFX_DATA||{entries:{},sources:{},defaults:{}},KEY='arkham-entity-event-sfx-v1';
 let settings={...DATA.defaults},seen=new Set(),lifecycles=new Map(),mutedAssets=new Set(),attached=false,handlers=null,lastGame=null,resetVersion=0;
 const history=[];
 try{const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');if(saved){settings={...settings,...saved.settings};seen=new Set((saved.seen||[]).filter(k=>!k.includes('|lifecycle|')).slice(-512));lifecycles=new Map(saved.lifecycles||[]);for(const k of saved.seen||[]){const p=k.split('|');if(p[1]==='lifecycle')lifecycles.set([p[0],p[2],p[3]].join('|'),p[4]);}mutedAssets=new Set(saved.mutedAssets||[]);lastGame=saved.gameId||null;}}catch{}
 function save(){try{sessionStorage.setItem(KEY,JSON.stringify({settings,seen:[...seen],lifecycles:[...lifecycles],mutedAssets:[...mutedAssets],gameId:lastGame}))}catch{}}
 function result(status,reason,detail={},cue=null){const r={status,reason,eventId:detail.eventId||null,entityId:detail.entityId||null,assetId:detail.assetId||null,cue};history.push({...r,cue:cue?{cueId:cue.cueId,effectType:cue.effectType}:null});if(history.length>128)history.shift();return r;}
 function consider(type,detail={},context={}){
  type=String(type||'').replace(/^companion:/,'');
  if(!['entity-appeared','entity-defeated'].includes(type))return result('ignored','not-an-appearance-or-defeat',detail);
  if(!detail.gameId||!detail.entityId||!detail.assetId||!detail.eventId)return result('ignored','stable-game-entity-event-identities-required',detail);
  const entity=detail.entity||{};
  if(entity.entityId&&entity.entityId!==detail.entityId||entity.assetId&&entity.assetId!==detail.assetId)return result('ignored','identity-mismatch',detail);
  if(['focus','hover','hover-open','pinned','closed','scene-view','mode'].includes(detail.reason)||['focus','hover','discard','leave'].includes(detail.cause))return result('ignored','not-a-real-entity-transition',detail);
  if(type==='entity-appeared'&&entity.status!=='active')return result('ignored','appearance-must-be-active',detail);
  if(type==='entity-defeated'&&(entity.status!=='defeated'||detail.cause!=='defeated'||detail.countsAsDefeat===false))return result('ignored','discard-leave-or-unconfirmed-defeat-is-not-defeat',detail);
  const currentGame=context.currentGameId||window.sessionCastDebug?.state?.gameId||lastGame;if(currentGame&&currentGame!==detail.gameId)return result('ignored','stale-game-event',detail);if(!lastGame)lastGame=detail.gameId;
  const keys=[detail.gameId+'|event|'+detail.eventId];
  if(detail.commandId)keys.push(detail.gameId+'|command|'+detail.commandId+'|'+detail.entityId+'|'+type);
  const generation=entity.order??detail.order??entity.enteredAt??detail.enteredAt;
  const lifecycleKey=detail.gameId+'|'+detail.entityId+'|'+type,prior=lifecycles.get(lifecycleKey);
  if(keys.some(k=>seen.has(k))||generation!=null&&prior!=null&&(String(prior)===String(generation)||Number.isFinite(Number(prior))&&Number.isFinite(Number(generation))&&Number(prior)>=Number(generation)))return result('duplicate','event-command-or-entity-lifecycle-already-consumed',detail);
  keys.forEach(k=>seen.add(k));while(seen.size>512)seen.delete(seen.values().next().value);if(generation!=null)lifecycles.set(lifecycleKey,generation);save();
  // Suppressed events are consumed too, so closing the drawer cannot resurrect an old cue.
  if(type==='entity-appeared'&&(context.storyboardOwnsAppearance===true||context.scriptedAppearanceHandled===true||context.suppressAppearanceForEntityIds?.includes(detail.entityId)||context.suppressAppearanceForAssetIds?.includes(detail.assetId)))return result('suppressed','appearance-already-owned-by-storyboard-foley',detail);
  if(!settings.enabled||mutedAssets.has(detail.assetId))return result('disabled','entity-sound-switch-off',detail);
  const mapping=DATA.entries[detail.assetId],phase=type==='entity-appeared'?'appeared':'defeated',rule=mapping?.[phase];
  if(!rule?.enabled||!rule.cueId)return result('silent',rule?.reason||'no-verified-matching-source',detail);
  if(phase==='defeated'&&!settings.allowDefeatSounds)return result('disabled','defeat-sound-switch-off',detail);let cueId=rule.cueId;
  if(rule.allowContextualFootsteps&&context.explicitPhysicalEntry===true){const step={wood:'fx_detail_footstep_wood',forest_leaves:'fx_detail_footstep_forest',dirt:'fx_detail_footstep_soft'}[context.surface];if(step)cueId=step;}
  const source=DATA.sources[cueId];if(!source?.ready)return result('silent','verified-source-not-ready',detail);
  if(source.sourceKind.includes('authored-monster')&&!settings.allowAuthoredMonsterGrowls)return result('disabled','authored-monster-sound-switch-off',detail);
  if(source.sourceKind.includes('animal-recording')&&!settings.allowRatSqueaks)return result('disabled','animal-recording-switch-off',detail);
  if((['edited-recording','layered-recording-foley'].includes(source.sourceKind)||source.sourceKind.includes('physical-foley'))&&!settings.allowPhysicalFoley)return result('disabled','physical-foley-switch-off',detail);
  const locationKey=type==='entity-appeared'?(detail.toLocationKey||entity.locationKey||null):(detail.fromLocationKey||null);
  const cue={cueId,effectType:source.effectType,src:source.src,sourceKind:source.sourceKind,sourceSha256:source.sha256,gameId:detail.gameId,eventId:detail.eventId,entityId:detail.entityId,assetId:detail.assetId,commandId:detail.commandId||null,locationKey,phase,absoluteLevel:rule.absoluteLevel,attackSeconds:rule.attackSeconds,releaseSeconds:rule.releaseSeconds,durationLimitSeconds:rule.durationLimitSeconds,description:rule.description,minimumSpacingSeconds:.45};
  return result('request','matched-verified-existing-source',detail,cue);
 }
 function configure(next={}){for(const key of Object.keys(DATA.defaults||{}))if(key in next)settings[key]=!!next[key];save();return{...settings};}
 function muteAsset(id,value=true){if(value)mutedAssets.add(id);else mutedAssets.delete(id);save();}
 function reset(game){const version=++resetVersion,isNewGameEvent=game?.type==='companion:newgame';seen.clear();lifecycles.clear();lastGame=typeof game==='string'?game:isNewGameEvent?null:window.sessionCastDebug?.state?.gameId||null;save();if(isNewGameEvent)Promise.resolve().then(()=>{if(version!==resetVersion)return;lastGame=window.sessionCastDebug?.state?.gameId||null;save();});}
 function attach({getContext=()=>({}),onCue=null}={}){if(attached)return false;const handle=e=>{try{const planned=consider(e.type,e.detail,getContext(e)||{});if(planned.status!=='request')return;if(onCue)onCue(planned.cue);else document.dispatchEvent(new CustomEvent('companion:entity-sfx-request',{detail:planned.cue}));}catch(error){document.dispatchEvent(new CustomEvent('companion:entity-sfx-error',{detail:{eventId:e.detail?.eventId||null,entityId:e.detail?.entityId||null,message:error.message}}));}};handlers={handle};for(const type of['companion:entity-appeared','companion:entity-defeated'])document.addEventListener(type,handle);document.addEventListener('companion:newgame',reset);attached=true;return true;}
 function detach(){if(!attached)return;for(const type of['companion:entity-appeared','companion:entity-defeated'])document.removeEventListener(type,handlers.handle);document.removeEventListener('companion:newgame',reset);handlers=null;attached=false;}
 window.EntityEventSfx={data:DATA,consider,configure,muteAsset,reset,attach,detach,get attached(){return attached},get settings(){return{...settings}},get history(){return[...history]},get cacheStats(){return{recentKeys:seen.size,recentKeyLimit:512,entityPhaseRecords:lifecycles.size,gameId:lastGame}}};
})();
