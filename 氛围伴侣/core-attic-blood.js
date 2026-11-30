'use strict';
(()=>{
 const P=window.CORE_ATTIC_BLOOD,mgr=window.ambientNative;if(!P||!mgr||window.coreAtticBlood)return;const source=window.COMPANION_DATA?.scenes.find(s=>s.id===P.sceneId);if(source?.kind!=='room'||source.locationSide!=='已揭示'||source.text!==P.expectedSourceText)return;
 const history=[],seen=new Set();let blockedEntry=null;const entry=()=>[S.live,S.liveStart].join('|'),log=(type,detail={})=>{history.push({type,at:performance.now(),...detail});if(history.length>120)history.shift()};
 const currentFront=()=>S.live===P.sceneId&&live()?.locationSide==='已揭示'&&live()?.text===P.expectedSourceText;
 const visibleFront=()=>{if(!currentFront())return false;const t=window.storyboardDebug?.state;if(t?.sceneKey?.startsWith(P.sceneId+'|')&&t.visual?.roomFog>.05)return false;return true};
 const effectsOn=()=>window.storyboardDebug?.state?.autoFx!==false&&S.fxVolume>0&&S.ambientVolume>0;
 const bloodNodes=()=>[...mgr.nodes].filter(n=>n.profile?.id===P.preset.id);
 function hardCut(reason){const ns=bloodNodes();if(!ns.length)return;const other=mgr.current&&mgr.current.profile?.id!==P.preset.id;if(!other){mgr.stop();ambientAudio=null;S.ambientPlaying=false;refreshAudio()}else for(const n of ns)mgr.release(n);log('hard-cut',{reason,count:ns.length});}
 window.AMBIENT_PRESETS[P.preset.id]={...P.preset};for(const id of ['ambience','sceneAmbient']){const select=document.getElementById(id);if(select&&!select.querySelector('option[value="'+P.preset.id+'"]')){const o=document.createElement('option');o.value=P.preset.id;o.textContent=P.preset.label;select.append(o)}}
 const priorResolve=window.resolveAmbientPreset;window.resolveAmbientPreset=id=>id===P.preset.id?visibleFront()&&effectsOn()&&blockedEntry!==entry()?window.AMBIENT_PRESETS[P.preset.id]:priorResolve(P.safePresetId):priorResolve(id);
 const priorAuto=window.sceneAmbientAuto;window.sceneAmbientAuto=(s,options={})=>options.explicit!=null?priorAuto(s,options):s?.id===P.sceneId&&s.text===P.expectedSourceText?P.preset.id:priorAuto(s,options);source.ambient=P.preset.id;
 const priorEnter=enter;enter=function(...args){const target=selected();if(target?.id!==P.sceneId&&bloodNodes().length)hardCut('enter-different-scene-before-preview');return priorEnter(...args)};
 const priorStop=stopAmbient;stopAmbient=function(...args){if(currentFront()&&document.getElementById('ambience')?.value===P.preset.id){blockedEntry=entry();log('consumed-off',{entry:blockedEntry})}return priorStop(...args)};
 const priorUpdate=window.SceneFoley?.update;if(priorUpdate)window.SceneFoley.update=function(s,ctx){if(s.id===P.sceneId&&ctx.active&&ctx.index===P.sourceEvent.sourceUnitIndex){const key=[ctx.sceneKey,S.voiceToken,'char40'].join('|');const at=ctx.atFor({charStart:P.sourceEvent.charStart});if(ctx.offset>=at&&!seen.has(key)){seen.add(key);log('source-anchor-observed',{sourceCharStart:40,sourceOffset:ctx.offset,approximateAtFor:at,timingNotForcedAlignment:true,bloodBedActive:bloodNodes().some(n=>!n.audio.paused),extraAudioCreated:false})}}return priorUpdate.call(this,s,ctx)};
 const timer=setInterval(()=>{
  const ns=bloodNodes();if(!ns.length)return;
  if(!visibleFront()){hardCut('fog-unreveal-or-left-front');return}
  if(!effectsOn()||!S.ambientPlaying){blockedEntry=entry();const keepOn=S.ambientPlaying&&document.getElementById('ambience')?.value===P.preset.id;if(keepOn){const request=++ambientRequest;for(const n of ns){n.audio.volume=0;mgr.release(n)}void mgr.start(P.safePresetId,{volume:S.ambientVolume,duck:S.voice==='playing'?.4:1,fadeSeconds:.15}).then(audio=>{if(request===ambientRequest&&currentFront()&&blockedEntry===entry()){ambientAudio=audio||mgr.currentAudio;S.ambientPlaying=mgr.isPlaying;refreshAudio()}}).catch(()=>{});log('fallback-drywood-only',{reason:S.ambientVolume===0?'ambient0':S.fxVolume===0?'fx0':'fx-off',entry:blockedEntry});}else hardCut('environment-off');
  }
 },20);
 window.coreAtticBlood={version:1,debug(){return{sourceValid:source.text===P.expectedSourceText,live:S.live,visibleFront:visibleFront(),effectsOn:effectsOn(),blockedEntry,bloodNodes:bloodNodes().map(n=>({id:n.profile.id,src:n.audio.currentSrc||n.audio.src,time:n.audio.currentTime,volume:n.audio.volume,paused:n.audio.paused,pending:n.pending})),history:[...history],sourceAnchorCreatesExtraAudio:false,sourceWordTimingApproved:false,physicalMutation:false}}};
 addEventListener('pagehide',()=>clearInterval(timer));
})();
