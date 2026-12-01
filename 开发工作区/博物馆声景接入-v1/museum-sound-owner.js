(function(g){'use strict';
function create({catalog,sourceChainId,runId,teamId,getPlayback=()=>({state:'idle'}),getVolumes=()=>({music:1,fx:1}),AudioCtor=g.Audio,clock=()=>performance.now(),onStatus=()=>{},musicFactory=g.HouseAudioOwner}){
 if(!catalog||!sourceChainId||!runId||!teamId||!musicFactory?.create)throw Error('museum sound source scope and trusted music factory required');
 const clone=x=>JSON.parse(JSON.stringify(x)),clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),musicRows=catalog.assets.filter(a=>a.kind==='music'),fxRows=new Map(catalog.assets.filter(a=>a.kind==='ambient-one-shot').map(a=>[a.jobId,a]));
 let enabled=false,disposed=false,epoch=0,profile='quiet-interior',holdToken=null,sessionBed=false,manualPaused=false,wasPaused=false,pauseAt=0,nextAmbient=null,serial=0,duckGain=1,lastTick=clock(),subscription=null,fxSerial=0;
 const fx=new Map(),records=[],history=[];const minDelay=catalog.ambientSpacingSeconds[0]*1000,maxDelay=catalog.ambientSpacingSeconds[1]*1000;
 const say=e=>{const out={...e,at:clock(),gameFactsChanged:false};history.push(out);if(history.length>40)history.shift();onStatus(clone(out))};
 function seed(s){let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619)}return(n>>>0)/4294967296;}
 function schedule(){nextAmbient=clock()+minDelay+(maxDelay-minDelay)*seed(sourceChainId+'|'+runId+'|'+holdToken+'|'+(++serial));}
 const music=musicFactory.create({catalog:{music:musicRows.map(a=>({...a,startingGainFromDirectorContract:a.startingGain})),sfx:[]},getPlayback:()=>({state:'idle'}),getVolumes:()=>({music:clamp(getVolumes().music??1)*duckGain,fx:0}),AudioCtor,clock,onStatus:e=>say({component:'music',...e})});
 function clearFx(reason){epoch++;for(const x of fx.values()){x.audio.pause();x.stopped=true;}fx.clear();say({kind:'ambient-cleared',reason});}
 function chooseProfile(h){if(h?.themeWithheld)return'quiet-interior';return Object.hasOwn(catalog.profiles,h?.nodeKey)?h.nodeKey:'quiet-interior';}
 function bed(){if(!enabled||disposed||(!holdToken&&!sessionBed))return;const p=catalog.profiles[profile],row=musicRows.find(a=>a.jobId===p.music);if(!row)throw Error('Missing declared museum music');music.setHold({auditionOnly:true,music:{jobId:row.jobId,gain:row.startingGain,crossfadeSeconds:2.5,duckUnderNarration:1}},{token:holdToken||'narrative-bed',paused:wasPaused});}
 function enable(value){if(disposed)return{status:'disposed'};enabled=value===true;music.enable(enabled);if(enabled){sessionBed=true;bed();if(nextAmbient===null)schedule();}else{clearFx('opt-out');nextAmbient=null;}return{status:enabled?'sound-enabled':'sound-disabled',gameFactsChanged:false};}
 function setHold(h,{token=null,auditionOnly=false,confirmed=false}={}){
  if(disposed)return{status:'disposed'};
  if(auditionOnly!==true&&!(h?.status==='ready'&&h.sourceChainId===sourceChainId&&h.runId===runId&&h.teamId===teamId))return{status:'blocked-current-hold-scope-required',gameFactsChanged:false};
  if(auditionOnly&&confirmed!==true)return{status:'explicit-profile-audition-required',gameFactsChanged:false};
  const p=chooseProfile(h),key=token||[runId,teamId,h.nodeKey,h.face||'',auditionOnly?'audition':'actual'].join('|');
  if(key===holdToken&&p===profile){bed();return{status:'same-hold-preserved',gameFactsChanged:false};}
  clearFx('room-changed');profile=p;holdToken=key;sessionBed=true;serial=0;schedule();bed();say({kind:'hold-sound-selected',profile,themeWithheld:h.themeWithheld===true,auditionOnly});return{status:'hold-sound-ready',profile,gameFactsChanged:false};
 }
 function auditionProfile(p,{confirmed=false}={}){if(!confirmed||!Object.hasOwn(catalog.profiles,p))return{status:'explicit-known-profile-required'};enable(true);return setHold({nodeKey:p,face:'audition'},{auditionOnly:true,confirmed:true,token:'audition|'+p});}
 function launch(row){const ownEpoch=epoch,a=new AudioCtor(row.src),record={id:++fxSerial,type:row.jobId,src:row.src,audio:a,playPromise:'pending',playingEventSeen:false,error:null,stopped:false};a.volume=0;a.preload='metadata';a.loop=false;fx.set(record.id,record);records.push(record);while(records.length>30)records.shift();a.onplaying=()=>{record.playingEventSeen=true};a.onended=()=>fx.delete(record.id);a.onerror=()=>{record.error={code:a.error?.code||null,message:a.error?.message||'native sound error'};fx.delete(record.id);};
  try{Promise.resolve(a.play()).then(()=>{record.playPromise='resolved';if(disposed||!enabled||epoch!==ownEpoch||!fx.has(record.id)){a.pause();record.stopped=true;}},e=>{record.playPromise='rejected';record.error={message:String(e.message||e)};fx.delete(record.id);});}catch(e){record.playPromise='rejected';record.error={message:String(e.message||e)};fx.delete(record.id);}
  say({kind:'sparse-room-sound',assetId:row.jobId,profile,ambientOnly:true});
 }
 function auditionAmbient(jobId,{confirmed=false}={}){if(disposed||!confirmed||!enabled||!fxRows.has(jobId))return{status:'explicit-enabled-known-ambient-required'};if(['playing','loading','preparing','paused'].includes(getPlayback()?.state))return{status:'ambient-suppressed-during-narration'};clearFx('explicit-ambient-audition');launch(fxRows.get(jobId));schedule();return{status:'ambient-audition-only',gameFactsChanged:false};}
 function pause(){manualPaused=true;tick();}
 function resume(){manualPaused=false;tick();}
 function stop(reason='explicit-stop'){clearFx(reason);music.stop(reason);holdToken=null;sessionBed=false;nextAmbient=null;manualPaused=false;wasPaused=false;duckGain=1;say({kind:'sound-stopped',reason});}
 function tick(){if(disposed)return;const now=clock(),p=getPlayback()||{state:'idle'},ticket=p.ownerTicket;
  if(ticket&&(ticket.sourceChainId!==sourceChainId||ticket.runId!==runId||ticket.teamId!==teamId)){stop('foreign-owner-context');return;}
  const dt=Math.max(0,Math.min(1,(now-lastTick)/1000));lastTick=now;const speaking=['playing','loading','preparing','between-clips'].includes(p.state)||p.gap===true,paused=manualPaused||p.state==='paused';
  const target=(speaking||p.state==='paused') ? .38 : 1;duckGain+= (target-duckGain)*(1-Math.exp(-dt/(target < duckGain ? .18 : 1.4)));
  if(paused&&!wasPaused){pauseAt=now;wasPaused=true;music.pause();for(const x of fx.values())x.audio.pause();}
  if(!paused&&wasPaused){if(nextAmbient!==null)nextAmbient+=now-pauseAt;wasPaused=false;music.resume();for(const x of fx.values())Promise.resolve(x.audio.play()).catch(e=>{x.error={message:String(e.message||e)};fx.delete(x.id)});}
  music.tick();const vol=clamp(getVolumes().fx??1);
  for(const x of fx.values()){const a=x.audio,t=a.currentTime||0,d=Number.isFinite(a.duration)?a.duration:null;const envelope=d?Math.min(1,t/.08,Math.max(0,(d-t)/.55)):0;a.volume=clamp((fxRows.get(x.type)?.defaultGain||.13)*vol*envelope);}
  if(!enabled||wasPaused||!holdToken||nextAmbient===null)return;
  if(speaking){if(now>=nextAmbient)nextAmbient=now+minDelay;return;}
  if(now>=nextAmbient){const ids=catalog.profiles[profile].ambient||[];if(ids.length&&fx.size===0)launch(fxRows.get(ids[Math.floor(seed(holdToken+'|'+serial+'|asset')*ids.length)]));schedule();}
 }
 function onLifecycle(e){if(disposed)return;const t=e.playback?.ownerTicket;if(t&&(t.sourceChainId!==sourceChainId||t.runId!==runId||t.teamId!==teamId)){stop('foreign-owner-context');return;}if(e.type==='hold')setHold(e.hold);else if(e.type==='stopped'){if(e.reason==='new-source-owner'){clearFx('source-transition');schedule();}else stop(e.reason||'media-stopped');}else if(e.type==='source-preparing'){sessionBed=true;clearFx('narration-started');bed();}tick();}
 function attachMedia(media){subscription?.();if(!media?.subscribeLifecycle)throw Error('lifecycle media port required');subscription=media.subscribeLifecycle(onLifecycle);return()=>{subscription?.();subscription=null;};}
 function state(){return clone({enabled,profile,holdToken,sessionBed,paused:wasPaused,nextAmbientInSeconds:nextAmbient===null?null:Math.max(0,(nextAmbient-clock())/1000),duckGain,music:music.state,activeAmbientEffects:fx.size,nativeAmbient:records.map(x=>({id:x.id,type:x.type,src:x.src,readyState:x.audio.readyState??null,durationSeconds:Number.isFinite(x.audio.duration)?x.audio.duration:null,currentTimeSeconds:x.audio.currentTime||0,paused:x.audio.paused,ended:x.audio.ended===true,volume:x.audio.volume,playingEventSeen:x.playingEventSeen,playPromise:x.playPromise,error:x.error,stopped:x.stopped})),history,unknownExhibitThemeUsed:false,gameFactsChanged:false,artisticApproved:false,productionInstalled:false});}
 return{enable,setHold,auditionProfile,auditionAmbient,pause,resume,stop,tick,onLifecycle,attachMedia,get state(){return state()},dispose(){if(disposed)return;stop('disposed');subscription?.();subscription=null;disposed=true;music.dispose();}};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;g.MuseumSoundOwner=api;
})(typeof window!=='undefined'?window:globalThis);
