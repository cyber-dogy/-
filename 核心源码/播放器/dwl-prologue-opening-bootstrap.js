/* Loaded after voice-timing and all presentation wrappers. Uses existing Audio. */
(()=>{'use strict';if(window.DWLPrologueOpening?.installed)return;
 const cursor=window.SourceOpeningCursor?.forScene(window.DWLPrologueOpeningData?.contract.sceneId);if(!cursor)return;
 const C=cursor.contract,pageSessionId=globalThis.crypto?.randomUUID?.()||('page-'+Date.now()+'-'+Math.random().toString(36).slice(2));
 const scope=()=>({pageSessionId,sceneId:live()?.id,liveStart:S.liveStart,voiceToken:S.voiceToken,queueToken:window.directorDebug?.state.token});
 const valid=()=>cursor.match(live(),voiceTracks(live()||{}));
 const frameObservers=new Set();
 const evidence=window.SourceOpeningCompletion.create({contract:C,getScope:scope}),priorNext=nextVoice,priorStop=voiceStop;
 nextVoice=async function(token){const pending=priorNext(token);const a=voiceAudio,index=S.voiceIndex;if(token===S.voiceToken&&live()?.id===C.sceneId)evidence.observe(a,index,cursor.resolve({scene:live(),tracks:voiceTracks(live()||{}),roleUnitIndex:index,audio:a})?.status==='bound');await pending;};
 voiceStop=function(...args){const result=priorStop(...args);evidence.stopped();return result;};
 document.addEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2cb64b72cf40c719[0])),e=>evidence.settled(e.detail,valid()));
 document.addEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2cb64b72cf40c719[1])),e=>evidence.explicitSkip(e.detail,valid()));
 document.addEventListener('companion:newgame',()=>evidence.clear());

 const readReceipt=()=>valid()?evidence.getCurrentPresentationReceipt():null;
 const currentFrame=()=>{const s=live(),a=voiceAudio,index=S.voiceIndex;if(s?.id!==C.sceneId)return null;const head=a?cursor.resolve({scene:s,tracks:voiceTracks(s),roleUnitIndex:index,audio:a}):null;return Object.freeze({sceneId:s.id,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,roleUnitIndex:index,audioKey:head?.status==='bound'?C.clips[index].audioKey:null,audioSHA256:head?.status==='bound'?C.clips[index].sha256:null,currentTime:a?.currentTime??null,voiceState:S.voice,voiceToken:S.voiceToken,liveStart:S.liveStart,queueToken:window.directorDebug?.state.token,nativePaused:a?.paused??true,nativeEnded:a?.ended??false,nativeError:a?.error?.code??null,sourceBindingStatus:head?.status??'gap-or-idle',sourceCharUTF16:head?.sourceCharUTF16??null,sourceUnitIndex:head?.sourceUnitIndex??null,autoFx:window.storyboardDebug?.state.autoFx!==false,legacyStoryboardEffectsSuppressed:true});};
 const publishFrame=()=>{const frame=currentFrame();for(const fn of frameObservers)try{fn(frame)}catch{}};
 window.DWLPrologueOpening=Object.freeze({installed:true,completionPort:Object.freeze({getCurrentPresentationReceipt:readReceipt,subscribe:evidence.subscribe}),getCurrentPresentationReceipt:readReceipt,status:evidence.status,getCurrentPlaybackFrame:currentFrame,subscribePlayback(fn){frameObservers.add(fn);return()=>frameObservers.delete(fn);},publishCurrentFrame:publishFrame,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint});
})();
