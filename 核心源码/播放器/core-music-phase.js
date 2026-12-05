'use strict';
// Music follows an explicit current story phase; it does not track or move tabletop enemies.
(()=>{const data=window.COMPANION_DATA,P=window.coreProgression;if(!data||!P)return;
 const originals=new Map(data.scenes.map(s=>[s.id,s.music]));const roomIds=new Set(['01112','01115']);let last=null;
 const ownOverride=id=>Object.prototype.hasOwnProperty.call(S.overrides[id]||{},'music');
 function threat(){const c=P.getChapter('torch'),p=c.pending;if(!c.initialized||c.terminal)return false;if(p?.cardId==='01110')return false;return c.axes.act?.cardId==='01110'||p?.cardId==='01109'&&p.input?.tableConfigurationConfirmed===true;}
 function policy(s){if(s?.campaign!=='core'||s.chapter!=='torch')return null;
  if(/^web:card:01109:(flavor|back_flavor)$/.test(s.id))return {music:'46b0afe70197',reason:'灼热屏障及消散：压迫与异常，祭司尚未正式登场'};
  if(s.kind==='room'&&roomIds.has(s.cardId)){const danger=threat();return {music:danger?'combat':s.cardId==='01115'&&s.locationSide==='未揭示'?'46b0afe70197':'room',reason:danger?'实际行动3/已确认祭司配置的持续威胁':'探索或已结束威胁：回落房间氛围',sourcePhase:danger?'priest-threat-active':'exploration-or-threat-resolved'};}
  return null;
 }
 function prepare(s){const selectedPolicy=policy(s);if(!selectedPolicy)return null;const base=data.scenes.find(x=>x.id===s.id);if(base)base.music=selectedPolicy.music;last={sceneId:s.id,...selectedPolicy,userOverridePreserved:ownOverride(s.id),actualEnemyLifecycleManaged:false,entityMutation:false};return selectedPolicy;}
 // Establish quiet defaults before any first selection, avoiding premature power music.
 for(const s of data.scenes)if(s.campaign==='core'&&s.chapter==='torch')prepare(s);
 const previousEnter=enter;enter=async function(){prepare(selected());return previousEnter()};
 function refresh(){const s=live(),choice=prepare(s);if(!choice||ownOverride(s.id)||$('music').value===choice.music)return;$('music').value=choice.music;if(S.musicPlaying)void startMusic();}
 for(const event of ['companion:progression-change','companion:story-phase','companion:newgame'])document.addEventListener(event,()=>queueMicrotask(refresh));
 window.CoreMusicPhase={policy,refresh,get last(){return last?{...last}:null},get priestThreatActive(){return threat()},originals};
})();
