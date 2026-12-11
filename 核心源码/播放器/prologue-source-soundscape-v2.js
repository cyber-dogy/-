/* Three source-bound sparse cues; delegates every native FX node to the existing companion effect owner. */
(function(g){'use strict';
const copy=x=>JSON.parse(JSON.stringify(x));
function createNativePort({catalog:C,library,sceneFoley,effectFn,getNodes,resolveAsset}){
 if(!library||!sceneFoley||typeof sceneFoley.update!=='function'||typeof effectFn!=='function'||typeof getNodes!=='function'||typeof resolveAsset!=='function')throw Error('existing FX owner and trusted SHA resolver required');
 const ownerKey=Symbol.for('dwl.prologue.exact-sound-owner');if(sceneFoley[ownerKey])throw Error('duplicate prologue FX owner');
 const installed=[],owner={},priorUpdate=sceneFoley.update;let live=true;
 // Resolve all three media aliases before muting the legacy path. No source-path fallback.
 const presets=C.assets.map(a=>{const src=resolveAsset(a.actualPath,a.actualSHA256);if(typeof src!=='string'||!src)throw Error('missing trusted sound alias:'+a.assetId);if(Object.hasOwn(library,a.assetId))throw Error('FX id already owned:'+a.assetId);return[a,{id:a.assetId,src,ready:true,defaultLevel:1,sha256:a.actualSHA256,source:a.source,loop:false}];});
 function wrapper(scene,context){if(live&&scene?.id===C.sceneId)return;return priorUpdate.call(this,scene,context);}
 for(const[a,p]of presets){library[a.assetId]=p;installed.push(p);}sceneFoley[ownerKey]=owner;sceneFoley.update=wrapper;
 function play(cue,isCurrent){if(!live||!isCurrent())return null;const before=new Set(getNodes());const pending=effectFn(cue.assetId,{absoluteLevel:cue.absoluteLevelAtFxSlider055,attackSeconds:cue.fadeInSeconds,releaseSeconds:cue.fadeOutSeconds,durationLimitSeconds:cue.durationLimitSeconds});const fresh=[...getNodes()].filter(n=>!before.has(n)&&n.type===cue.assetId);if(fresh.length!==1){for(const n of fresh)n.stop();throw Error('existing FX owner did not yield exactly one declared node');}const n=fresh[0];let stopped=false;const playback=n.playbackRequest||{revision:0,playing:true};const native={playingEventSeen:false,endedEventSeen:false,errorEventSeen:false};n.audio.addEventListener?.('playing',()=>native.playingEventSeen=true);n.audio.addEventListener?.('ended',()=>native.endedEventSeen=true);n.audio.addEventListener?.('error',()=>native.errorEventSeen=true);
  const stop=()=>{if(stopped)return;stopped=true;playback.playing=false;playback.revision++;n.stop();};
  const initialRevision=playback.revision;Promise.resolve(pending).then(()=>{if(!live||!isCurrent())stop();else if(!playback.playing)n.audio.pause();},()=>{if(playback.revision===initialRevision&&playback.playing)stop();});
  return{cueId:cue.cueId,pause(){if(!stopped){playback.playing=false;playback.revision++;n.audio.pause();}},resume(){if(stopped||!live||!isCurrent()||!new Set(getNodes()).has(n))return;playback.playing=true;const revision=++playback.revision;try{Promise.resolve(n.audio.play()).then(()=>{if(!live||!isCurrent())stop();else if(!playback.playing)n.audio.pause();},()=>{if(revision===playback.revision&&playback.playing)stop();});}catch(e){if(revision===playback.revision&&playback.playing)stop();}},stop,get state(){return{cueId:cue.cueId,stopped:stopped||!new Set(getNodes()).has(n),paused:n.audio.paused,currentTimeSeconds:n.audio.currentTime||0,volume:n.audio.volume,type:n.type,readyState:n.audio.readyState??null,ended:native.endedEventSeen||n.audio.ended===true,nativePlayingEventSeen:native.playingEventSeen,nativeErrorEventSeen:native.errorEventSeen};}};
 }
 return{play,get legacySuppressed(){return live;},dispose(){if(!live)return;live=false;if(sceneFoley.update===wrapper)sceneFoley.update=priorUpdate;if(sceneFoley[ownerKey]===owner)delete sceneFoley[ownerKey];for(const p of installed)if(library[p.id]===p)delete library[p.id];}};
}
function create({catalog:C,fxPort:port,onStatus=()=>{}}){
 if(C?.schemaVersion!=='dwl-prologue-source-soundscape/1'||!(C.cues.length===3||(C.cues.length===4&&C.literalDoorExtension==='dwl-prologue-door-entry-literal-v1'&&C.cues[3].cueId==='dwl-prologue-literal:fx_dwl_prologue_door_entry_literal_v1'&&C.cues[3].assetId==='fx_dwl_prologue_door_entry_literal_v1'&&C.cues[3].atSecondsClip===15.16&&C.cues[3].triggerSourceCharUTF16===66))||!port?.legacySuppressed||typeof port.play!=='function')throw Error('exact source catalog and legacy-suppressing existing FX port required');
 let enabled=false,disposed=false,epoch=0,playbackId=null,paused=false,currentRole=null;const fired=new Set(),active=new Map(),history=[];
 const note=(kind,extra={})=>{const e={kind,...extra,noPaperFactsChanged:true};history.push(e);if(history.length>40)history.shift();onStatus(copy(e));};
 const clear=why=>{epoch++;for(const h of active.values())h.stop();active.clear();note('fx-cancelled',{reason:why});};
 const current=(cue,e,pid)=>()=>!disposed&&enabled&&e===epoch&&pid===playbackId&&fired.has(cue.cueId);
 function begin({id,confirmedUserStart=false}={}){if(disposed)return{status:'disposed'};if(!confirmedUserStart||typeof id!=='string'||!id)return{status:'explicit-current-playback-id-required'};if(id===playbackId)return{status:'same-playback-kept',fired:[...fired]};clear('new-explicit-playback');playbackId=id;fired.clear();paused=false;currentRole=null;return{status:'ready'};}
 function enable(v){if(disposed)return;enabled=v===true;if(!enabled)clear('disabled');}
 function pause(){if(disposed||paused)return;paused=true;for(const h of active.values())h.pause();note('paused-same-native-FX-nodes');}
 function resume(){if(disposed||!paused)return;paused=false;for(const h of active.values())h.resume();note('resumed-same-native-FX-nodes-no-new-cue');}
 function betweenClips(){if(disposed)return;clear('actual-native-gap-no-tail');currentRole=null;}
 function skipScene(){if(disposed)return;for(const c of C.cues)fired.add(c.cueId);clear('explicit-scene-skip');paused=false;}
 function stop(){if(disposed)return;clear('explicit-stop');paused=false;playbackId=null;currentRole=null;/* old once keys are retained until next explicit begin */}
 function seek(p){if(disposed)return;clear('explicit-seek');for(const c of C.cues)if(c.roleUnitIndex===p.roleUnitIndex&&c.atSecondsClip<=p.elapsedSecondsClip)fired.add(c.cueId);}
 function tick(p){if(disposed||!playbackId)return{status:'inactive'};if(!p||p.playbackId!==playbackId||p.sceneId!==C.sceneId)return{status:'blocked-owner'};if(p.roleRevisionSHA256!==C.roleRevisionSHA256){clear('current-source-revision-changed');return{status:'blocked-owner'};}
  const rows=C.cues.filter(c=>c.roleUnitIndex===p.roleUnitIndex);if(rows.some(c=>c.actualVoiceAudioSHA256!==p.actualVoiceAudioSHA256||c.actualVoiceAudioKey!==p.audioKey||c.sourceUnitTextSHA256!==p.sourceUnitTextSHA256)){clear('actual-voice-fingerprint-or-source-mismatch');return{status:'blocked-fingerprint'};}
  if(p.state==='paused'){pause();return{status:'paused'};}if(p.state!=='playing')return{status:'no-active-voice-clip'};if(paused)resume();
  if(!Number.isFinite(p.elapsedSecondsClip)||p.elapsedSecondsClip<0)return{status:'blocked-clock'};
  if(currentRole!==null&&currentRole!==p.roleUnitIndex)clear('next-voice-clip-no-tail');currentRole=p.roleUnitIndex;
  if(p.seeking===true){seek(p);return{status:'seek-no-catch-up'};}
  for(const[cid,h]of active)if(h.state.stopped){note('cue-finished-or-cancelled',{cueId:cid,native:h.state});active.delete(cid);}
  for(const c of rows){if(fired.has(c.cueId)||p.elapsedSecondsClip<c.atSecondsClip)continue;fired.add(c.cueId);const late=p.elapsedSecondsClip-c.atSecondsClip;if(!enabled||late>C.policy.maxLatenessSeconds){note('cue-consumed-silent',{cueId:c.cueId,reason:!enabled?'disabled':'stale-or-seek'});continue;}if(active.size){note('cue-consumed-silent',{cueId:c.cueId,reason:'one-FX-owner-slot-busy'});continue;}
   const e=epoch,pid=playbackId,h=port.play(c,current(c,e,pid));if(h){active.set(c.cueId,h);note('cue-started',{cueId:c.cueId,actualVoiceAudioSHA256:c.actualVoiceAudioSHA256,atSecondsClip:c.atSecondsClip});}
  }
  return{status:'checked',fired:[...fired]};
 }
 return{begin,enable,tick,pause,resume,seek,betweenClips,skipScene,stop,get state(){return copy({enabled,disposed,playbackId,paused,currentRole,fired:[...fired],active:[...active.values()].map(h=>h.state),history,legacySuppressed:port.legacySuppressed,newAudioOwner:false});},dispose(){if(disposed)return;stop();disposed=true;port.dispose();}};
}
const api={create,createNativePort};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.DWLPrologueSoundscape=api;
})(typeof window!=='undefined'?window:globalThis);