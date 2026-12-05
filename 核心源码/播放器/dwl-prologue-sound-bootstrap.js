/* APP classic-script bootstrap. Uses the frozen opening native-frame hook and the sole phoneEffects set. */
(()=>{'use strict';if(window.DWLPrologueSoundBootstrap?.installed)return;
 const B=window.DWLPrologueSoundBootstrapData,opening=window.DWLPrologueOpening,api=window.DWLPrologueSoundscape;
 if(!B||!opening?.subscribePlayback||!opening.getCurrentPlaybackFrame||!api?.createNativePort||typeof effect!=='function'||typeof phoneEffects==='undefined'||typeof voiceStop!=='function'||typeof stopPhoneEffect!=='function')throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[0])));
 if(opening.sourceFieldSHA256!==B.openingSourceFieldSHA256||opening.trackSetFingerprint!==B.openingTrackSetFingerprint)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[1])));
 const C=B.catalog,cursor=window.SourceOpeningCursor?.forScene(C.sceneId);if(!cursor||cursor.contract.trackSetFingerprint!==B.openingTrackSetFingerprint)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[2])));
 const aliases=new Map(B.aliases.map(a=>[a.catalogSourcePath+'|'+a.sha256,a])),types=new Set(C.cues.map(c=>c.assetId)),out=document.createElement('output');out.id=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[3]));out.style.cssText=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[4]));document.getElementById((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[5])))?.append(out);
 let owner=null,alive=true,currentId=null,between=false,enabled=false,lastFrame=null,lastError=null,lastPaint=0,observedAudio=null,detachAudio=null;const page=globalThis.crypto?.randomUUID?.()||('page-'+Date.now()+'-'+Math.random().toString(36).slice(2));
 const fxPort=api.createNativePort({catalog:C,library:window.SCENE_FX_LIBRARY,sceneFoley:window.SceneFoley,effectFn:(type,options)=>effect(type,options),getNodes:()=>phoneEffects,resolveAsset:(p,sha)=>{const a=aliases.get(p+'|'+sha);return a?new URL(a.encodedRelativeURL,document.baseURI).href:null;}});
 const status=()=>({installed:alive,currentPlaybackId:currentId,lastError,lastFrame,owner:owner?.state,actualSharedFX:[...phoneEffects].filter(n=>types.has(n.type)).map(n=>({type:n.type,currentTime:n.audio.currentTime||0,paused:n.audio.paused,readyState:n.audio.readyState??null,ended:n.audio.ended===true,volume:n.audio.volume,releaseAt:n.releaseAt??null})),extraAudioPoolCreated:false,published:false});
 function show(force=false){if(!document.getElementById((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[6]))))return;const now=performance.now();if(!force&&now-lastPaint<180)return;lastPaint=now;out.textContent=JSON.stringify(status(),null,2);}
 owner=api.create({catalog:C,fxPort,onStatus:()=>show()});
 const key=f=>page+'|'+f.sceneId+'|'+f.liveStart+'|'+f.voiceToken;
 function valid(f){return f&&f.sceneId===C.sceneId&&f.sourceFieldSHA256===B.openingSourceFieldSHA256&&f.trackSetFingerprint===B.openingTrackSetFingerprint;}
 function mapped(f){const c=cursor.contract.clips[f.roleUnitIndex];if(!c||f.audioKey!==c.audioKey||f.audioSHA256!==c.sha256||f.sourceUnitIndex!==c.sourceUnitIndex)return null;return{sceneId:f.sceneId,playbackId:currentId,roleRevisionSHA256:B.openingTrackSetFingerprint,roleUnitIndex:f.roleUnitIndex,actualVoiceAudioSHA256:f.audioSHA256,audioKey:f.audioKey,sourceUnitTextSHA256:c.sourceUnitTextSHA256,elapsedSecondsClip:f.currentTime,state:f.voiceState,seeking:!!voiceAudio?.seeking};}
 function detach(){detachAudio?.();detachAudio=null;observedAudio=null;}
 function observeNativeAudio(){const a=voiceAudio;if(a===observedAudio)return;detach();observedAudio=a;if(!a?.addEventListener)return;const seek=()=>{if(!alive||a!==voiceAudio||a!==observedAudio)return;const f=opening.getCurrentPlaybackFrame();if(!valid(f)||f.sourceBindingStatus!=='bound'||key(f)!==currentId)return;const p=mapped(f);if(p)owner.seek(p);show(true);};a.addEventListener('seeking',seek);detachAudio=()=>a.removeEventListener('seeking',seek);}
 function stop(reason){owner.stop();currentId=null;between=false;detach();show(true);}
 function frame(f){if(!alive)return;if(f&&(f.voiceToken!==S.voiceToken||f.liveStart!==S.liveStart||f.sceneId!==live()?.id))return;lastFrame=f?{...f}:null;
  if(!valid(f)){if(currentId)stop((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[7])));show();return;}
  if(typeof f.autoFx!=='boolean'){lastError='missing-observed-autoFx';if(currentId)stop('missing-fx-switch');show();return;}
  if(enabled!==f.autoFx){enabled=f.autoFx;owner.enable(enabled);}
  if(f.sourceBindingStatus!=='bound'||!f.audioKey||f.nativeEnded||f.nativeError){if(currentId&&!between){owner.betweenClips();between=true;}detach();show();return;}
  const p=mapped(f);if(!p){lastError=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[8]));if(currentId)stop('clip-mismatch');show();return;}
  if(f.voiceState!=='playing'&&f.voiceState!=='paused'){if(currentId&&!between){owner.betweenClips();between=true;}show();return;}
  if(f.voiceState==='playing'&&f.nativePaused){if(currentId&&!between){owner.betweenClips();between=true;}show();return;}
  const id=key(f);if(id!==currentId){owner.begin({id,confirmedUserStart:true});currentId=id;p.playbackId=id;owner.seek(p);/* attaching mid-clip never catches up an already passed cue */}
  between=false;observeNativeAudio();owner.tick(p);show();
 }
 const priorStop=voiceStop,priorPhoneStop=stopPhoneEffect;
 const stopWrapper=function(...args){if(alive)stop('voiceStop');return priorStop.apply(this,args);};voiceStop=stopWrapper;
 // Existing storyboard/voice-timing pause calls stopPhoneEffect, which would arm a wall-clock
 // fade on paused FX. Undo only the newly armed fade of our already-paused three node types.
 const phoneWrapper=function(...args){if(!alive)return priorPhoneStop.apply(this,args);const f=opening.getCurrentPlaybackFrame(),protect=valid(f)&&f.sourceBindingStatus==='bound'&&currentId===key(f)&&S.voice==='paused';const own=protect?[...phoneEffects].filter(n=>types.has(n.type)&&n.releaseAt==null):[];if(own.length)owner.pause();const r=priorPhoneStop.apply(this,args);for(const n of own)if(phoneEffects.has(n)){delete n.releaseAt;n.releaseSeconds=C.cues.find(c=>c.assetId===n.type).fadeOutSeconds;}show(true);return r;};stopPhoneEffect=phoneWrapper;
 const unsub=opening.subscribePlayback(f=>{try{frame(f);}catch(e){lastError=String(e.message||e);stop('bootstrap-frame-error');}}),skip=e=>{if(e.detail?.sceneId===C.sceneId){owner.skipScene();show(true);}},fresh=()=>stop('newgame');document.addEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[9])),skip);document.addEventListener('companion:newgame',fresh);
 function dispose(){if(!alive)return;stop('disposed');alive=false;unsub?.();detach();owner.dispose();document.removeEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_4f6111e4fe35b3f2[10])),skip);document.removeEventListener('companion:newgame',fresh);if(voiceStop===stopWrapper)voiceStop=priorStop;if(stopPhoneEffect===phoneWrapper)stopPhoneEffect=priorPhoneStop;show(true);}
 window.DWLPrologueSoundBootstrap=Object.freeze({installed:true,status,getState:status,dispose,sourceFieldSHA256:B.openingSourceFieldSHA256,trackSetFingerprint:B.openingTrackSetFingerprint});show(true);
})();