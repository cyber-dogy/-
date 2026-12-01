/* Read-only current-page media evidence. Not a game/run owner or heard store. */
(function(g){'use strict';const clone=x=>x==null?null:JSON.parse(JSON.stringify(x));
function create({contract:C,getScope}){
 let attempt=null,receipt=null,skip=null,count=0;const observed=new WeakSet(),listeners=new Set(),history=[];
 const actualPath=(audio,c)=>{try{return decodeURIComponent(new URL(audio.currentSrc||audio.src,'http://local/').pathname).replace(/\\/g,'/').endsWith('/'+c.path)}catch{return false}};
 const same=(a,b)=>a&&b&&a.sceneId===b.sceneId&&a.liveStart===b.liveStart&&a.voiceToken===b.voiceToken&&a.pageSessionId===b.pageSessionId;
 function trace(event,extra={}){history.push({event,scope:clone(getScope()),attemptId:attempt?.id||null,ended:[...(attempt?.ended||[])],partial:!!attempt?.partial,waitingExplicitSkip:!!skip,...extra});if(history.length>80)history.shift();}
 const publish=()=>{for(const fn of listeners)try{fn(getCurrentPresentationReceipt())}catch{}};
 function getCurrentPresentationReceipt(){return receipt&&same(receipt.context,getScope())&&getScope().queueToken===receipt.postSettlementQueueToken?clone(receipt):null;}
 function context(s){return{scope:'current-page-presentation',campaignId:C.campaignId,chapterId:C.chapterId,runId:null,chapterRunId:null,pageSessionId:s.pageSessionId,queueToken:s.queueToken,voiceToken:s.voiceToken,liveStart:s.liveStart,sceneId:C.sceneId};}
 function clear(reason='explicit-clear'){trace('clear',{reason});attempt=null;receipt=null;skip=null;publish();}
 function observe(audio,index,valid){if(!audio){trace('observe-empty-drain-ignored',{index});return;}const scope=getScope();trace('observe',{index,valid,src:audio.currentSrc||audio.src,currentTime:audio.currentTime,duration:Number.isFinite(audio.duration)?audio.duration:null});if(!valid||scope?.sceneId!==C.sceneId){clear('observe-source-or-scope-mismatch');return;}if(observed.has(audio))return;
  if(index===0&&(!attempt||!same(attempt.context,scope)||attempt.firstAudio!==audio)){receipt=null;skip=null;attempt={context:context(scope),id:scope.pageSessionId+':opening-'+(++count),ended:new Set(),partial:false,firstAudio:audio};publish();}
  const own=attempt,c=C.clips[index];if(!own||!same(own.context,scope)||!c||!actualPath(audio,c)||index!==own.ended.size){if(own)own.partial=true;return;}
  observed.add(audio);if(Number(audio.currentTime)>.15)own.partial=true;
  audio.addEventListener('seeking',()=>{if(attempt===own){own.partial=true;trace('seeking',{index});}});
  audio.addEventListener('error',()=>{if(attempt===own){own.partial=true;receipt=null;trace('native-error',{index});publish();}});
  audio.addEventListener('ended',()=>{trace('native-ended',{index,src:audio.currentSrc||audio.src,currentTime:audio.currentTime,duration:audio.duration});if(attempt!==own||!same(own.context,getScope()))return;if(!actualPath(audio,c)||index!==own.ended.size||!Number.isFinite(audio.duration)||Math.abs(audio.duration-c.durationSeconds)>.15||audio.currentTime<c.durationSeconds-.15){own.partial=true;return;}own.ended.add(index);});
 }
 function settled(detail,valid){const s=getScope();trace('sequence-settled',{detail:clone(detail),valid});if(!detail?.ids?.includes(C.sceneId))return;
  if(detail.status==='presentation-skipped'){receipt=null;skip=valid&&s?.sceneId===C.sceneId?{context:context(s),id:attempt?.id||s.pageSessionId+':opening-'+(++count),postCancelQueueToken:s.queueToken}:null;publish();return;}
  if(detail.status!=='completed'){clear('sequence-'+detail.status);return;}
  const a=attempt;if(!a||a.partial||a.ended.size!==C.clips.length||!same(a.context,s)||s.queueToken!==a.context.queueToken+1||!valid){clear('natural-ended-proof-incomplete');return;}
  trace('natural-proof-complete');receipt={presentationId:a.id,context:clone(a.context),sceneId:C.sceneId,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,disposition:'native-ended',postSettlementQueueToken:s.queueToken,sequenceSettled:true,nativeAllTracksEnded:true,explicitPresentationSkip:false,gameEffectsApplied:false,allActualTrackSHA256:C.clips.map(c=>c.sha256),seekOrErrorObserved:false,canonicalRunClaimed:false};publish();
 }
 function explicitSkip(detail,valid){const s=getScope(),p=skip;trace('late-explicit-skip',{detail:clone(detail),valid});if(!p||!valid||detail?.sceneId!==C.sceneId||detail.scope!=='presentation-only'||detail.gameEffectsApplied!==false||!same(p.context,s)||s.queueToken!==p.postCancelQueueToken){clear();return;}
  receipt={presentationId:p.id,context:clone(p.context),sceneId:C.sceneId,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,disposition:'explicit-skip',postSettlementQueueToken:s.queueToken,sequenceSettled:true,nativeAllTracksEnded:false,explicitPresentationSkip:true,gameEffectsApplied:false,canonicalRunClaimed:false};skip=null;publish();
 }
 function stopped(){trace('voice-stop-after-native');if(skip){const s=getScope();if(s?.sceneId===skip.context.sceneId&&s.liveStart===skip.context.liveStart&&s.pageSessionId===skip.context.pageSessionId&&s.queueToken===skip.postCancelQueueToken&&s.voiceToken===skip.context.voiceToken+1){skip.context.voiceToken=s.voiceToken;return;}}clear();}
 return Object.freeze({observe,settled,explicitSkip,stopped,clear,getCurrentPresentationReceipt,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},status:()=>({attempt:!!attempt,ended:attempt?.ended.size||0,partial:!!attempt?.partial,waitingExplicitSkip:!!skip,receipt:!!getCurrentPresentationReceipt(),history:clone(history)})});
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.SourceOpeningCompletion=api;
})(typeof window!=='undefined'?window:globalThis);
