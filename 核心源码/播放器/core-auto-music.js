'use strict';
(()=>{
 const P=window.CORE_AUTO_MUSIC;if(!P||window.sceneMusicTransport)return;if(window.seamlessAudioDebug?.supportsExternalOwner!==true){window.sceneMusicTransportUnavailable={reason:'loop-owner-yield-guard-required'};return;}
 const nodes=new Set(),history=[],rules=new Map(P.sceneRules.map(r=>[r.sceneId,r]));let seq=0,current=null,job=null,stopped=true,lastTick=performance.now(),master=0,lastPolicy=null;
 const log=(type,detail={})=>{history.push({type,at:performance.now(),...detail});if(history.length>240)history.shift()};
 const sourceOK=r=>{const beats=window.STORYBOARD_DATA?.scenes[r.sceneId]?.beats||[];return r.expectedSourceUnits.length===beats.length&&r.expectedSourceUnits.every(u=>beats.find(b=>b.unitIndex===u.unitIndex)?.text===u.text)};
 const manual=s=>!!s&&Object.prototype.hasOwnProperty.call(S.overrides[s.id]||{},'music');
 function autoChoice(s){
  const r=rules.get(s?.id);if(!P.enabled||!r||!sourceOK(r)||manual(s))return null;
  const c=window.coreProgression?.getChapter(r.chapter);let id=null,reason='';
  if(r.mode==='torch-space'){
   if(!c?.initialized)return {id:null,reason:'torch-stage-unknown-preserve-baseline'};
   const danger=window.CoreMusicPhase?.priestThreatActive===true;id=danger?P.ids.threat:P.ids.hall;reason=danger?'verified-priest-threat':'known-exploration-or-threat-resolved';
  }else if(r.mode==='torch-verified-threat'){
   if(c?.initialized&&window.CoreMusicPhase?.priestThreatActive===true){id=P.ids.threat;reason='verified-priest-threat';}else return {id:null,reason:'card-preview-does-not-establish-threat'};
  }else if(r.mode==='forest-with-verified-final-override'){
   const final=c?.initialized&&c.sharedFinal===true&&!c.terminal;id=final?P.ids.threat:P.ids.forest;reason=final?'verified-shared-final-threat':'literal-cold-forest-source';
  }else if(r.mode==='verified-costly-ending'){
   if(c?.terminal&&c.resolution===r.resolution){id=P.ids.ending;reason='verified-matching-costly-resolution';}else return {id:null,reason:'preview-does-not-select-ending'};
  }
  return id?{id,reason,sceneId:s.id,sourceVerified:true,tabletopMutation:false}:null;
 }
 function desired(){const s=live(),choice=autoChoice(s),explicit=manual(s),basePolicy=!explicit&&window.CoreMusicPhase?.policy(s);let id=explicit?S.overrides[s.id].music:choice?.id||basePolicy?.music||s?.music||currentMusic()?.id;let t=id==='custom'?S.customMusic:D.music.find(t=>t.id===id);if(!t)t=currentMusic();if(!t?.src)return null;
  const profile=P.trackProfiles[t.id],use=profile&&profile.originalDefinitionSrc===t.src?profile:{id:t.id,src:t.src,gain:1};lastPolicy={sceneId:s?.id||null,trackId:t.id,src:use.src,manualOverride:explicit,choice:choice||null,calibrated:use===profile,physicalMutations:false};return{track:t,profile:use,key:new URL(use.src,location.href).href};}
 const setVolume=(audio,value)=>{const helper=window.AHMediaVolume;if(helper?.set)helper.set(audio,value);else audio.volume=value;};
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function release(n,reason='released'){if(!nodes.has(n))return;n.cancelReady?.();n.cancelReady=null;n.audio.oncanplay=null;n.audio.onerror=null;n.audio.onended=null;n.audio.pause();window.AHMediaVolume?.release?.(n.audio);n.audio.removeAttribute('src');n.audio.load();nodes.delete(n);if(current===n)current=null;log('release',{id:n.id,trackId:n.track.id,reason});}
 function transition(n,to,seconds){n.from=n.weight;n.to=to;n.began=performance.now();n.seconds=Math.max(.02,seconds);n.transitioning=true;n.retiring=to===0;}
 function render(){const now=performance.now(),dt=Math.min(.12,Math.max(0,(now-lastTick)/1000));lastTick=now;const target=Math.max(0,Math.min(1,S.musicVolume*(S.duck??1))),tau=target<master?P.transport.duckAttackSeconds:P.transport.duckReleaseSeconds;if(S.musicVolume===0)master=0;else master+=(target-master)*(1-Math.exp(-dt/Math.max(.001,tau)));if(Math.abs(master-target)<.00001)master=target;
  for(const n of [...nodes]){if(n.pending){setVolume(n.audio,0);continue}if(n.transitioning){const t=Math.min(1,(now-n.began)/(n.seconds*1000));n.weight=n.from+(n.to-n.from)*smooth(t);if(t>=1){n.transitioning=false;n.weight=n.to;if(n.retiring){release(n,'fade-complete');continue}}}setVolume(n.audio,stopped||!S.musicPlaying||n.pausedRetained?0:Math.max(0,Math.min(1,master*(n.profile.gain??1)*n.weight)));}
 }
 function make(info,token){const audio=window.AHMediaVolume?.create?window.AHMediaVolume.create(info.profile.src,0):new Audio(info.profile.src),n={id:++make.serial,track:info.track,profile:info.profile,key:info.key,audio,token,weight:0,from:0,to:0,pending:true,transitioning:false,retiring:false,pausedRetained:false};audio.preload='auto';audio.loop=false;nodes.add(n);try{setVolume(audio,0);}catch(error){release(n,'volume-setup-failed');throw error;}return n;}make.serial=0;
 function ready(n){return new Promise((resolve,reject)=>{let done=false,timer;const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);n.audio.oncanplay=null;n.cancelReady=null;error?reject(error):resolve()};n.cancelReady=()=>finish(Object.assign(Error('cancelled'),{cancelled:true}));n.audio.oncanplay=()=>finish();n.audio.onerror=()=>finish(Error('无法读取 '+n.track.name));timer=setTimeout(()=>finish(Error('音频准备超时')),P.transport.pendingTimeoutSeconds*1000);if(n.audio.readyState>=2)finish();else n.audio.load();});}
 const valid=token=>token===seq&&!stopped;
 function cancelPending(){for(const n of [...nodes])if(n.pending)release(n,'obsolete-pending');job=null;}
 async function perform(info,token,kind){
  let n;const loopOwner=kind==='loop'?current:null;
  try{
   const existing=kind==='loop'?null:[...nodes].find(n=>!n.pending&&n.key===info.key);
   if(existing){n=existing;n.token=token;n.profile=info.profile;n.track=info.track;n.pausedRetained=false;n.retiring=false;current=n;musicAudio=n.audio;await n.audio.play();if(!valid(token))return null;for(const other of nodes)if(other!==n&&!other.pending)transition(other,0,P.transport.crossTrackSeconds);transition(n,1,n.weight===0?P.transport.resumeSeconds:P.transport.crossTrackSeconds);S.musicPlaying=true;refreshAudio();log('reuse',{id:n.id,trackId:n.track.id,time:n.audio.currentTime,reason:kind});return n.audio;}
   n=make(info,token);log('request',{id:n.id,trackId:n.track.id,token,kind});await ready(n);if(!valid(token)){release(n,'stale-before-play');return null;}
   let audible=[...nodes].filter(x=>x!==n&&!x.pending&&!x.audio.paused&&!x.pausedRetained);
   if(audible.length>1){render();const keep=audible.sort((a,b)=>b.weight-a.weight)[0];for(const other of audible)if(other!==keep)transition(other,0,P.transport.rapidCollapseSeconds);transition(keep,1,P.transport.rapidCollapseSeconds);await new Promise(r=>setTimeout(r,P.transport.rapidCollapseSeconds*1000+25));if(!valid(token)){release(n,'stale-during-collapse');return null;}for(const other of [...nodes])if(other!==n&&other!==keep)release(other,'rapid-switch-collapse');audible=[keep];log('rapid-collapse',{keptId:keep.id,incomingId:n.id});}
   for(const other of [...nodes])if(other!==n&&other.pausedRetained)release(other,'different-track-after-stop');
   await n.audio.play();if(!valid(token)||!nodes.has(n)){release(n,'stale-play-promise');return null;}
   n.pending=false;current=n;musicAudio=n.audio;S.musicPlaying=true;
   const fade=kind==='loop'?Math.min(P.transport.loopSeconds,Math.max(.15,audible[0]?.audio.duration-audible[0]?.audio.currentTime||P.transport.loopSeconds)):audible.length?P.transport.crossTrackSeconds:P.transport.resumeSeconds;
   for(const other of [...nodes])if(other!==n&&!other.pending)transition(other,0,fade);transition(n,1,fade);refreshAudio();log('playing',{id:n.id,trackId:n.track.id,token,kind,fadeSeconds:fade,outgoingIds:audible.map(x=>x.id),policy:lastPolicy});
   n.audio.onended=()=>{if(current===n&&!stopped&&S.musicPlaying){log('loop-fallback',{id:n.id});n.audio.currentTime=0;void n.audio.play().catch(()=>{if(current===n)stopMusic()});}};
   return n.audio;
  }catch(error){if(n&&nodes.has(n))release(n,'load-or-play-failed');if(valid(token)&&!error.cancelled){
    const recover=loopOwner&&current===loopOwner&&nodes.has(loopOwner)&&!loopOwner.pending&&!loopOwner.pausedRetained&&!loopOwner.retiring;
    if(recover){
     // Keep the current owner and playback intent when only the next loop failed.
     loopOwner.loopRetryAfter=performance.now()+Math.max(1000,P.transport.loopSeconds*1000);S.musicPlaying=true;
     if(loopOwner.audio.paused||loopOwner.audio.ended){
      loopOwner.token=token;loopOwner.audio.currentTime=0;
      try{await loopOwner.audio.play();if(!valid(token)||current!==loopOwner){if(loopOwner.token===token)loopOwner.audio.pause();return null;}log('loop-recovered',{id:loopOwner.id,token});}
      catch(restartError){if(valid(token)&&current===loopOwner){log('loop-recovery-failed',{id:loopOwner.id,token,message:restartError.message});stopMusic();}}
     }
    }else S.musicPlaying=[...nodes].some(x=>!x.pending&&!x.audio.paused);
    if(valid(token)){notify(error.message);log('error',{token,message:error.message});refreshAudio();}
   }return null;}
 }
 function request(info,{kind='scene',automatic=false}={}){
  if(!info)return Promise.resolve(null);if(automatic&&(stopped||!S.musicPlaying))return Promise.resolve(null);
  if(job?.key===info.key&&job.kind!=='loop')return job.promise;
  if(job?.kind==='loop'&&current?.key===info.key)return Promise.resolve(current.audio);
  if(current?.key===info.key&&!current.audio.paused&&!current.retiring&&S.musicPlaying){current.profile=info.profile;current.track=info.track;render();return Promise.resolve(current.audio);}
  const token=++seq;++musicRequest;stopped=false;cancelPending();const next={key:info.key,token,kind,promise:null};job=next;next.promise=perform(info,token,kind).finally(()=>{if(job===next)job=null});return next.promise;
 }
 const priorRefresh=refreshAudio;
 refreshAudio=function(){priorRefresh();render()};
 startMusic=function(options={}){const info=desired();if(!info){notify('先选择可用配乐。');return Promise.resolve(null);}if(document.getElementById('music').value!==info.track.id&&D.music.some(x=>x.id===info.track.id))document.getElementById('music').value=info.track.id;return request(info,{automatic:options.automatic===true});};
 stopMusic=function(){++seq;++musicRequest;stopped=true;cancelPending();const keep=current&&nodes.has(current)?current:null;for(const n of [...nodes]){n.audio.pause();setVolume(n.audio,0);if(n!==keep)release(n,'stop-outgoing');}if(keep){keep.pausedRetained=true;keep.pending=false;keep.transitioning=false;keep.retiring=false;keep.weight=0;musicAudio=keep.audio;}S.musicPlaying=false;log('stop',{retainedId:keep?.id||null,position:keep?.audio.currentTime||0});refreshAudio();};
 const timer=setInterval(()=>{render();if(stopped||!S.musicPlaying||!current||current.pending||current.audio.paused||job)return;const n=current,d=n.audio.duration;if(!Number.isFinite(d))return;if(d<8){n.audio.loop=true;return}n.audio.loop=false;if(performance.now()>=(n.loopRetryAfter||0)&&d-n.audio.currentTime<=P.transport.loopSeconds&&n.weight>.98&&!n.retiring){const info={track:n.track,profile:n.profile,key:n.key};const token=++seq;const j={key:n.key,token,kind:'loop',promise:null};job=j;j.promise=perform(info,token,'loop').finally(()=>{if(job===j)job=null});}},20);
 // Root's loop interval yields through its single guard; pause any obsolete pre-existing partner.
 window.seamlessAudioDebug?.partner?.pause();
 function refreshPhase(){if(S.musicPlaying&&!stopped)void startMusic({automatic:true});}
 for(const event of ['companion:progression-change','companion:story-phase','companion:newgame'])document.addEventListener(event,()=>queueMicrotask(refreshPhase));
 window.sceneMusicTransport={ownsMusic:true,version:P.version,resolve:()=>desired(),getPolicy:s=>autoChoice(s),debug(){return{version:P.version,requestToken:seq,musicRequest,stopped,master,currentId:current?.id||null,pendingJob:job?{key:job.key,kind:job.kind,token:job.token}:null,lastPolicy,nodes:[...nodes].map(n=>({id:n.id,trackId:n.track.id,src:n.audio.currentSrc||n.audio.src,pending:n.pending,paused:n.audio.paused,pausedRetained:n.pausedRetained,weight:n.weight,volume:n.audio.volume,currentTime:n.audio.currentTime,duration:Number.isFinite(n.audio.duration)?n.audio.duration:null,retiring:n.retiring,rate:n.audio.playbackRate,loop:n.audio.loop,profileGain:n.profile.gain??1})),history:[...history],physicalMutations:false}}};
 addEventListener('pagehide',()=>{++seq;stopped=true;clearInterval(timer);for(const n of [...nodes])release(n,'pagehide')});
})();
