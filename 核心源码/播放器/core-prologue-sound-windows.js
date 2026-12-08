'use strict';
(()=>{
 const P=window.CORE_PROLOGUE_SOUND_WINDOWS,F=window.SceneFoley;if(!P||!F||window.corePrologueSoundWindows)return;
 const nodes=new Set(),history=[],blocked=new Set();const MASTER='core_prologue_semantic_windows';let armed=false;let enabled=P.enabled!==false,runKey='',current=null,serial=0,lastContext=null,ownershipCache=null;
 const log=(type,detail={})=>{history.push({type,at:performance.now(),...detail});if(history.length>180)history.shift()};
 const sourceValid=()=>{const text=window.STORYBOARD_DATA?.scenes[P.sceneId]?.beats?.find(b=>b.unitIndex===P.sourceUnitIndex)?.text;return text===P.sourceUnitText&&P.windows.every(w=>text.slice(w.charStart,w.charEnd)===w.textAnchor)};
 const voiceValid=()=>{const a=window.ROLE_NARRATION?.scenes[P.sceneId]?.units?.filter(u=>u.sourceUnitIndex===P.sourceUnitIndex)||[],b=P.voiceTimingFingerprint;return a.length===b.length&&b.every((x,i)=>a[i]?.audioPath===x.audioPath&&a[i]?.sourceCharStart===x.sourceCharStart&&a[i]?.sourceCharEnd===x.sourceCharEnd&&Math.abs((a[i]?.durationSeconds||0)-x.durationSeconds)<.025)};
 const owned=()=>enabled&&sourceValid()&&voiceValid()&&P.windows.every(w=>window.AMBIENT_PRESETS?.[w.presetId]?.ready&&window.resolveAmbientPreset?.(w.presetId)?.src);
 const epoch=()=>[S.live,S.liveStart,S.voiceToken].join('|');
 const manualOverride=()=>S.overrides?.[P.sceneId]?.ambient!=null&&S.overrides[P.sceneId].ambient!==MASTER;
 const gate=()=>window.storyboardDebug?.state?.autoFx!==false&&armed&&S.ambientPlaying&&S.ambientVolume>0&&S.fxVolume>0&&!manualOverride();
 function release(n){if(!nodes.has(n))return;n.audio.onended=null;n.audio.onerror=null;n.audio.pause();window.AHMediaVolume.release(n.audio);n.audio.removeAttribute('src');n.audio.load();nodes.delete(n);if(current===n)current=null;log('released',{nodeId:n.id,windowId:n.window.id,reason:n.reason})}
 function retire(n,reason,seconds=P.exitFadeSeconds){if(!n||n.retiring)return;n.reason=reason;n.retiring=true;n.retireFrom=n.phaseGain;n.retireAt=performance.now();n.retireSeconds=Math.max(.04,seconds);if(current===n)current=null;if(n.pending||n.audio.paused)release(n);else log('fade-out',{nodeId:n.id,windowId:n.window.id,reason,seconds})}
 function cancel(reason,seconds=P.exitFadeSeconds){if(current){blocked.add(current.window.id);retire(current,reason,seconds)}for(const n of nodes)if(!n.retiring)retire(n,reason,seconds)}
 async function start(w,ctx,startAt,endAt){
  const profile=window.resolveAmbientPreset(w.presetId),audio=window.AHMediaVolume.create(profile.src,0),n={id:++serial,window:w,profile,audio,runKey,phaseGain:0,pending:true,retiring:false,pausedByVoice:false,startAt,endAt};audio.loop=true;audio.preload='auto';window.AHMediaVolume.set(audio,0);nodes.add(n);current=n;
  audio.onerror=()=>{blocked.add(w.id);log('media-error',{nodeId:n.id,windowId:w.id,src:profile.src});release(n)};
  log('load',{nodeId:n.id,windowId:w.id,sourceOffset:ctx.offset,sourceStart:startAt,sourceEnd:endAt});
  try{await audio.play();n.pending=false;if(!nodes.has(n)||n.runKey!==epoch()||!owned()||!gate()||S.voice!=='playing'||blocked.has(w.id)||current!==n){release(n);return}log('playing',{nodeId:n.id,windowId:w.id,sourceOffset:lastContext?.offset,voiceIndex:S.voiceIndex,voiceTime:voiceAudio?.currentTime,src:profile.src});}catch(error){blocked.add(w.id);log('play-failed',{nodeId:n.id,windowId:w.id,error:String(error)});release(n)}
 }
 function update(scene,ctx){
  const key=epoch();if(key!==runKey){cancel('playback-epoch-changed',P.sceneLeaveFadeSeconds);runKey=key;blocked.clear();lastContext=null;}
  if(scene?.id!==P.sceneId||!owned()){cancel(scene?.id!==P.sceneId?'left-scene':'source-or-owned-audio-invalid');return}
  if(!ctx.active){if(S.voice!=='playing'&&S.voice!=='paused')cancel('voice-idle');return}
  lastContext={index:ctx.index,offset:ctx.offset,voiceIndex:S.voiceIndex,voiceTime:voiceAudio?.currentTime,at:performance.now()};
  if(ctx.index!==P.sourceUnitIndex){cancel('left-source-unit',P.sceneLeaveFadeSeconds);return}
  const w=P.windows.find(w=>ctx.offset>=ctx.atFor({charStart:w.charStart})-.002&&ctx.offset<ctx.atFor({charStart:w.charEnd}));
  if(!w){if(current)retire(current,'left-semantic-window',P.sceneLeaveFadeSeconds);return}
  if(!gate()){blocked.add(w.id);cancel(manualOverride()?'manual-environment-choice':'fx-or-environment-off');return}
  if(S.voice==='paused')return;
  if(current?.window.id!==w.id){if(current)retire(current,'next-semantic-window',P.sceneLeaveFadeSeconds);if(blocked.has(w.id))return;start(w,ctx,ctx.atFor({charStart:w.charStart}),ctx.atFor({charStart:w.charEnd}));}
  if(current?.window.id===w.id){const n=current;n.phaseGain=Math.min(1,Math.max(0,(ctx.offset-n.startAt)/w.attackSeconds),Math.max(0,(n.endAt-ctx.offset)/w.sourceReleaseSeconds));n.phaseGain=Math.sin(n.phaseGain*Math.PI/2);}
 }
 // The original prologue intentionally has no permanent ambience. Arm a source-window controller,
 // never a fake silent Audio or an unrelated constant recording, under the existing environment switch.
 const sourceScene=window.COMPANION_DATA?.scenes.find(s=>s.id===P.sceneId),baseAmbient=sourceScene?.ambient||'none';
 window.AMBIENT_PRESETS[MASTER]={id:MASTER,label:'序章 · 跟随热夏／愤怒片段',kind:'source-semantic-windows',ready:true,src:null,gain:1};
 for(const id of ['ambience','sceneAmbient']){const select=document.getElementById(id);if(select&&!select.querySelector('option[value="'+MASTER+'"]')){const option=document.createElement('option');option.value=MASTER;option.textContent='序章 · 跟随热夏／愤怒片段';select.append(option);}}
 if(sourceScene&&owned())sourceScene.ambient=MASTER;
 const priorStartAmbient=startAmbient,priorStopAmbient=stopAmbient;
 startAmbient=async function(){
  const kind=document.getElementById('ambience')?.value;
  if(kind===MASTER){
   if(!owned()){armed=false;document.getElementById('ambience').value=baseAmbient;return priorStartAmbient();}
   ++ambientRequest;armed=true;window.ambientNative?.silence(.4);ambientAudio=null;S.ambientPlaying=true;refreshAudio();log('armed',{sceneId:S.live});return;
  }
  if(armed){armed=false;cancel('manual-environment-choice');S.ambientPlaying=false;}
  return priorStartAmbient();
 };
 stopAmbient=function(invalidate=true){armed=false;cancel('environment-off');return priorStopAmbient(invalidate)};
 const priorUpdate=F.update,priorSuppressed=F.suppressed;
 F.update=function(scene,ctx){update(scene,ctx);return priorUpdate.call(this,scene,ctx)};
 F.suppressed=function(scene,index,type){const replacementOwns=scene?.id===P.sceneId&&index===P.sourceUnitIndex&&owned()&&P.windows.some(w=>w.legacyTypes.includes(type));return replacementOwns||priorSuppressed.call(this,scene,index,type)};
 const timer=setInterval(()=>{
  const valid=owned(),isScene=S.live===P.sceneId,sameEpoch=epoch()===runKey;
  if(!valid||!isScene||!sameEpoch||!['playing','paused'].includes(S.voice))cancel(!valid?'source-or-feature-disabled':!sameEpoch?'transport-token-changed':!isScene?'left-scene':'transport-idle');
  else if(!gate())cancel(manualOverride()?'manual-environment-choice':'fx-or-environment-off');
  for(const n of [...nodes]){
   if(n.pending)continue;
   if(S.voice==='paused'&&!n.retiring){if(!n.pausedByVoice){n.audio.pause();n.pausedByVoice=true;log('paused',{nodeId:n.id,windowId:n.window.id,time:n.audio.currentTime})}continue}
   if(n.pausedByVoice&&!n.retiring){n.pausedByVoice=false;const ownEpoch=n.runKey;n.audio.play().then(()=>{if(!nodes.has(n)||ownEpoch!==epoch()||!gate()||S.voice!=='playing'){n.audio.pause();if(nodes.has(n))retire(n,'resume-no-longer-current')}else log('resumed',{nodeId:n.id,windowId:n.window.id,time:n.audio.currentTime})}).catch(()=>release(n));}
   let phase=n.phaseGain;
   if(n.retiring){const p=Math.min(1,(performance.now()-n.retireAt)/(n.retireSeconds*1000));phase=n.retireFrom*Math.cos(p*Math.PI/2);if(p>=1){release(n);continue}}
   // The existing environmental master and narration duck are respected. FX0 also mutes this semantic layer.
   window.AHMediaVolume.set(n.audio,Math.max(0,Math.min(1,S.ambientVolume*(S.fxVolume/.55)*P.voiceDuck*n.window.level*(n.profile.gain||1)*phase)));
  }
 },20);
 window.corePrologueSoundWindows={version:P.version,get enabled(){return enabled},setEnabled(value){enabled=!!value;if(!enabled){cancel('feature-disabled');if(armed)stopAmbient();}},debug(){return{enabled,ambientMasterArmed:armed,masterPresetId:MASTER,gates:{autoFx:window.storyboardDebug?.state?.autoFx,ambientPlaying:S.ambientPlaying,ambientVolume:S.ambientVolume,fxVolume:S.fxVolume,manualOverride:manualOverride(),ambience:document.getElementById("ambience")?.value,override:S.overrides?.[P.sceneId]},sourceValid:sourceValid(),voiceValid:voiceValid(),replacementOwns:!!owned(),runKey,blockedWindows:[...blocked],lastContext,nodes:[...nodes].map(n=>({id:n.id,windowId:n.window.id,pending:n.pending,retiring:n.retiring,paused:n.audio.paused,pausedByVoice:n.pausedByVoice,currentTime:n.audio.currentTime,volume:n.audio.volume,phaseGain:n.phaseGain,src:n.audio.currentSrc||n.audio.src,rate:n.audio.playbackRate})),history:[...history],mechanicalChanges:false,subjectiveListeningApproved:false}}};
 addEventListener('pagehide',()=>{clearInterval(timer);for(const n of [...nodes])release(n)});
})();

