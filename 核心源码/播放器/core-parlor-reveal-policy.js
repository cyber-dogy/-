'use strict';
// Printed Act2B authority. Game/board/entity state is read-only; unauthorized restored display is recovered once.
(()=>{if(window.CoreParlorRevealPolicy)return;const FRONT='room:core:01115:flavor',BACK='room:core:01115:back_flavor';
 function evidence(){const P=window.coreProgression,c=P?.getChapter('torch');if(!c?.initialized)return{revealed:false,reason:'chapter-not-initialized'};if(c.axes?.act?.cardId==='01110')return{revealed:true,reason:'explicit-current-act3',chapterRunId:c.chapterRunId};const p=c.pending;if(p?.cardId==='01109'&&p.configurationRevealHandled===true)return{revealed:true,reason:'actual-act2B-mechanics-reveal',chapterRunId:c.chapterRunId,token:p.token};for(const[key,v]of Object.entries(window.coreLocationProjections?.getLedger?.()||{})){if(key.split('|')[1]===c.chapterRunId&&v.cardId==='01109'&&v.sourceSide==='B'&&['applied','duplicate'].includes(v.status))return{revealed:true,reason:'current-run-validated-act2B-projection',chapterRunId:c.chapterRunId,token:v.token}}return{revealed:false,reason:'barrier-source-not-advanced',chapterRunId:c.chapterRunId};}
 const controls=id=>id==='01115',front=id=>id===FRONT||id==='web:card:01115:flavor',back=id=>id===BACK||id==='web:card:01115:back_flavor';
 function blocks(id){return front(id)&&!evidence().revealed}
 function face(id){return controls(id)?(evidence().revealed?'flavor':'back_flavor'):null}
 function getLocationState(id,prior={}){return controls(id)?{...prior,revealed:evidence().revealed,sourceControlledReveal:true,manualRevealAllowed:false}:prior}
 const recoveryEvents=[];
 function recoverDisplay(reason='restored-display'){
  if(!blocks(S.live))return {status:'not-required'};
  const previous={live:S.live,selected:S.selected},safe=scene(BACK);if(!safe)return {status:'missing-safe-back'};
  window.directorDebug?.cancelQueue?.('unauthorized-restored-parlor');cueRequest++;voiceStop();
  S.selected=BACK;S.live=BACK;S.liveStart=performance.now();S.subtitle='';S.fx=null;
  const T=window.storyboardDebug?.state;if(T){const autoFx=T.autoFx;T.autoFx=false;try{T.visual=null;T.previous=null;T.scenePrevious=null;T.previousTime=0;T.scenePreviousTime=0;T.manual=null;T.presentationHold=null;T.pendingFx=[];T.sceneKey='';T.shotKey='';window.storyboardDebug.update(safe);T.previous=null;T.scenePrevious=null;T.pendingFx=[];}finally{T.autoFx=autoFx}}
  if($('liveName'))$('liveName').textContent='当前画面 · '+safe.title;inspector();list();window.sceneMapDebug?.refresh?.();
  const result={status:'recovered-safe-back',reason,previous,live:BACK,sourcePermission:evidence(),at:Date.now(),newNarration:false,newAmbient:false,gameStateMutation:false};recoveryEvents.push(result);if(recoveryEvents.length>20)recoveryEvents.shift();notify('客厅尚未按屏障主线揭示，已恢复未揭示安全预览；本局进度保留。');return result;
 }
 function refresh(event){if(event?.detail?.type==='progress-restored')recoverDisplay('explicit-progress-restored');window.sceneMapDebug?.refresh?.()}

 window.CoreParlorRevealPolicy={evidence,controls,blocks,isBack:back,face,getLocationState,manualFaceToggleAllowed:()=>false,frontSceneId:FRONT,backSceneId:BACK,recoverDisplay,get recoveryEvents(){return recoveryEvents.map(x=>({...x}))}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>recoverDisplay('DOMContentLoaded-after-update-restore'),{once:true});else queueMicrotask(()=>recoverDisplay('ready-complete-hotload'));
 document.addEventListener('companion:progression-change',refresh);document.addEventListener('companion:newgame',()=>queueMicrotask(refresh));
})();
