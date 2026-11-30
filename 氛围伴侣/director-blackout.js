'use strict';
// Native source-bound director layer. No cast, rule, sound or location mutation.
(()=>{
 if(window.DirectorBlackout)return;
 const CFG=Object.freeze({sceneId:'web:card:02044:back_flavor',unitIndex:0,text:'你还没来得及行动，就听到了从校园北部传来的尖叫声。你急忙朝声音传来的方向赶去，每一步都感到视线愈发黑暗。突然那怪物进入了你的视野，你感到身体被黑暗占据，一股力量让你失去了意识。你眼前一片漆黑，晕了过去。',sourceSHA256:'7bbc159c1c9177100c5fba53bd5af8e6f315b07453394028264d50e1e5cdaca5',releaseSeconds:.8});
 const state={alpha:0,sceneId:null,sceneKey:null,unitIndex:null,sourceChar:null,mode:'idle',timingBasis:'none',approximate:false,epoch:0,release:null,lastNow:null,blockedManual:null,lastManualKey:null,activeAudio:null,lastPaint:null};
 const history=[];const observed=new WeakSet();let entering=false;
 const now=()=>performance.now(),clamp=x=>Math.max(0,Math.min(1,x));
 const keyOf=s=>s?.id?`${s.id}|${S.liveStart}`:null;
 function record(type,details={}){history.push({type,at:now(),...details});if(history.length>120)history.splice(0,history.length-120)}
 function alphaAtChar(char){if(char<=39)return 0;if(char<51)return .35*(char-39)/12;if(char<=64)return .35;if(char<88)return .35+.65*(char-64)/24;return 1}
 function clear(reason='clear',{blockManual=true}={}){
  const changed=state.alpha!==0||state.mode!=='idle';state.epoch++;state.alpha=0;state.release=null;state.activeAudio=null;state.sourceChar=null;state.mode='idle';state.timingBasis='none';state.approximate=false;state.lastNow=now();
  state.blockedManual=blockManual?state.lastManualKey:null;
  if(changed)record('clear',{reason});
 }
 function enteringScene(target){
  const same=target?.id===live()?.id;
  if(same){clear('explicit-reentry-or-replay',{blockManual:false});return}
  const alpha=state.alpha;state.epoch++;state.activeAudio=null;state.sourceChar=null;state.blockedManual=null;state.lastManualKey=null;state.sceneKey=null;state.sceneId=target?.id||null;state.lastNow=now();
  if(alpha>0){state.release={from:alpha,elapsed:0,targetId:target?.id||null};state.mode='releasing';record('release-start',{alpha,targetId:target?.id})}
  else{state.release=null;state.alpha=0;state.mode='idle'}
 }
 function stepRelease(voiceState){
  const tick=now(),delta=Math.max(0,Math.min(.25,(tick-(state.lastNow??tick))/1000));state.lastNow=tick;
  if(!state.release)return;
  if(voiceState!=='paused')state.release.elapsed+=delta;
  state.alpha=state.release.from*(1-clamp(state.release.elapsed/CFG.releaseSeconds));
  if(state.release.elapsed>=CFG.releaseSeconds){state.release=null;state.alpha=0;state.mode='idle';record('release-finished')}
 }
 function sourceMatches(s,context){return s?.id===CFG.sceneId&&context.index===CFG.unitIndex&&s.text===CFG.text&&context.beat?.text===CFG.text}
 function setSourceChar(char,mode,timingBasis){state.sourceChar=Math.max(0,Math.min(CFG.text.length,char));state.alpha=alphaAtChar(state.sourceChar);state.mode=mode;state.timingBasis=timingBasis;state.approximate=true;state.release=null}
 function observeEnded(audio,context,sceneKey,start,end){
  if(observed.has(audio))return;observed.add(audio);const epoch=state.epoch,token=context.voiceToken;
  audio.addEventListener('ended',()=>{
   if(epoch!==state.epoch||token!==S.voiceToken||state.sceneKey!==sceneKey||state.activeAudio!==audio)return;
   setSourceChar(end,'held-after-natural-end','real audio ended + source span; sentence-internal position approximate');state.activeAudio=null;
   record('natural-clip-end',{sceneKey,sourceChar:end,alpha:state.alpha});
  },{once:true});
 }
 function update(s,context){
  stepRelease(context.voiceState);
  const sceneKey=context.sceneKey||keyOf(s),manualKey=`${sceneKey}|${context.index}|${context.shotIndex}`;
  if(state.sceneKey!==sceneKey){state.sceneKey=sceneKey;state.sceneId=s?.id||null;state.unitIndex=context.index;state.activeAudio=null;state.blockedManual=null;state.lastManualKey=null}
  if(!sourceMatches(s,context)){
   // Only an intentional new-scene release may remain on a different scene.
   if(!state.release&&state.alpha>0)clear('source-scene-unit-or-text-mismatch');
   return state.alpha;
  }
  if(context.voiceState==='paused')return state.alpha;
  if(context.active&&context.audio&&Number.isFinite(context.audio.duration)&&context.audio.duration>0){
   const track=context.track||{},hasSpan=Number.isFinite(track.sourceCharStart)&&Number.isFinite(track.sourceCharEnd),start=hasSpan?track.sourceCharStart:0,end=hasSpan?track.sourceCharEnd:CFG.text.length;
   if(start<0||end>CFG.text.length||end<=start){clear('invalid-source-span');return 0}
   const char=start+clamp(context.audio.currentTime/context.audio.duration)*(end-start);state.activeAudio=context.audio;state.blockedManual=null;
   observeEnded(context.audio,context,sceneKey,start,end);setSourceChar(char,'audio','actual clip currentTime/duration + verified source span; sentence-internal position approximate');return state.alpha;
  }
  if(context.manual){
   state.lastManualKey=manualKey;
   if(state.blockedManual===manualKey)return 0;
   if(Number.isFinite(context.shot?.charStart)){setSourceChar(context.shot.charStart,'manual-preview','manual shot.charStart; no narration/audio alignment claim');return state.alpha}
  }
  // Narration gaps and natural final hold preserve the last source-derived value.
  return state.alpha;
 }
 function manualSelection(){state.blockedManual=null;record('manual-selection')}
 function paint(c){const alpha=clamp(state.alpha);if(alpha<=0)return;c.save();c.globalAlpha=alpha;c.fillStyle='#000';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore();state.lastPaint={alpha,width:c.canvas.width,height:c.canvas.height}}
 const priorEnter=enter,priorStop=voiceStop;
 enter=function(...args){const target=selected();if(!target)return priorEnter.apply(this,args);enteringScene(target);const previous=entering;entering=true;try{return priorEnter.apply(this,args)}finally{entering=previous}};
 voiceStop=function(...args){if(!entering)clear('voice-stop-or-stop-all');return priorStop.apply(this,args)};
 document.addEventListener('companion:newgame',()=>clear('newgame'));
 window.DirectorBlackout={update,paint,clear,manualSelection,alphaAtChar,get config(){return{...CFG}},get state(){return{...state,activeAudio:state.activeAudio?{currentTime:state.activeAudio.currentTime,duration:state.activeAudio.duration}:null,release:state.release?{...state.release}:null}},get history(){return history.map(x=>({...x}))}};
})();
