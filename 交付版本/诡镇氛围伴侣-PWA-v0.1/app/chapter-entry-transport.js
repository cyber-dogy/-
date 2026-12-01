/* Existing transport hold only: no Audio, music mutation, game facts or storage. */
(function(g){'use strict';
function create({read,pause,resume,setPaused,next,notify}={}){
 if([read,pause,resume,setPaused,next].some(x=>typeof x!=='function'))throw Error('actual transport ports required');
 let active=null,serial=0,last=null;const audioIds=new WeakMap();let audioSerial=0;
 const audioState=a=>{if(!a)return null;if(!audioIds.has(a))audioIds.set(a,++audioSerial);return{objectId:audioIds.get(a),src:a.currentSrc||a.src||'',currentTime:Number(a.currentTime)||0,duration:Number.isFinite(a.duration)?a.duration:null,paused:!!a.paused,ended:!!a.ended,error:a.error?String(a.error.message||a.error.code):null};};
 const valid=h=>{const s=read(),b=h.before;return (b.ownerIdentity?s.ownerIdentity===b.ownerIdentity:h.externalOwnerProven)&&s.sourceIdentity===b.sourceIdentity&&s.queueToken===b.queueToken&&s.sceneId===b.sceneId&&s.liveStart===b.liveStart&&s.voiceToken===b.voiceToken;};
 function enforce(){const h=active;if(!h)return;const s=read();if(s.voiceToken!==h.before.voiceToken||s.queueToken!==h.before.queueToken)return;if(s.voiceState==='playing')pause();else if(s.voiceAudio&&!s.voiceAudio.paused)s.voiceAudio.pause();setPaused();}
 function wait(req){if(active)throw Error('one preparation transport hold required');const b=read(),h={id:++serial,entryRequestId:req.entryRequestId,before:b,wasPlaying:b.voiceState==='playing'||!!(b.voiceAudio&&!b.voiceAudio.paused&&!b.voiceAudio.ended),guard:req.transportCurrent||null,externalOwnerProven:typeof req.transportCurrent==='function',deferredNext:null,deferredAdvance:null,detach:null};active=h;const audio=b.voiceAudio;if(audio?.addEventListener){audio.addEventListener('playing',enforce);h.detach=()=>audio.removeEventListener('playing',enforce);}if(h.wasPlaying)enforce();last={status:'waiting-preparation',id:h.id};return h;}
 function release(h,disposition,committedGuard){if(active!==h)return;let guardCurrent=false;try{guardCurrent=(disposition==='confirmed'&&typeof committedGuard==='function'?committedGuard():!h.guard||h.guard())===true;}catch{}const canResume=valid(h)&&guardCurrent,d=h.deferredNext,advance=h.deferredAdvance;active=null;h.detach?.();last={status:disposition,id:h.id,oldTransportStillCurrent:canResume,resumed:false};if(disposition==='allowed')return;
  const cancelled=['cancelled','returned','confirmed','preparation-cancelled','pre-entry-cancelled'].includes(disposition);if(!cancelled||!canResume){last.requiresExplicitResume=h.wasPlaying;return;}
  if(advance){last.resumed=true;advance();return;}if(d!==null){last.resumed=true;next(d);return;}const s=read();if(h.wasPlaying&&s.voiceState==='paused'&&!s.voiceAudio?.ended){last.resumed=true;resume();}
 }
 function blockNext(token){if(!active||token!==active.before.voiceToken)return false;active.deferredNext=token;setPaused();return true;}
 function deferAdvance(token,fn){if(!active||token!==active.before.queueToken)return false;active.deferredAdvance=fn;return true;}
 function blockUserResume(){if(!active)return false;enforce();notify?.('请先完成或取消本幕准备。');return true;}
 return Object.freeze({wait,release,blockNext,deferAdvance,enforce,blockUserResume,isHeld:()=>!!active,status(){const s=read();return{waiting:!!active,entryRequestId:active?.entryRequestId||null,queueToken:s.queueToken,sceneId:s.sceneId,voiceToken:s.voiceToken,voiceState:s.voiceState,originalOwnerProven:!!(active?.before.ownerIdentity||active?.externalOwnerProven),deferredNext:active?.deferredNext??null,deferredAdvance:!!active?.deferredAdvance,voice:audioState(s.voiceAudio),music:audioState(s.musicAudio),last};},createsMedia:false,mutatesMusic:false});
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.ChapterEntryTransport=api;
})(typeof window!=='undefined'?window:globalThis);
