/* Source-bound defaults only. Existing sceneMusicTransport/ambientNative own playback and crossfades. */
(function(g){'use strict';if(g.MuseumNativeDefaultSoundscape)return;const X=g.MuseumNativeSoundscapeData,R=g.SourceOpeningCursor,D=g.COMPANION_DATA,P=g.CORE_AUTO_MUSIC;if(!X||!R||!D||!P?.trackProfiles)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[0])));
const same=(a,b)=>a.music===b.music&&a.ambient===b.ambient;let report={status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[1])),entries:[],writes:0};
function applyDefaults(){const entries=[],plans=[];let writes=0;const current=typeof live==='function'?live()?.id:null;
 for(const e of X.entries){const s=D.scenes.find(s=>s.id===e.sceneId),v=R.forScene(e.sceneId),C=v?.contract;let status;
 if(!s||s.campaign!=='dwl'||s.chapter!=='the_miskatonic_museum'||!C||C.sourceChainId!==e.sourceChainId||C.sourceFieldSHA256!==e.sourceFieldSHA256||s.text!==C.units.join('\n')||!s.text.includes(e.evidenceLiteral)||C.clips.length!==e.actualClipSet.length||!C.clips.every((c,i)=>c.audioKey===e.actualClipSet[i].audioKey&&c.sha256===e.actualClipSet[i].sha256&&c.path===e.actualClipSet[i].path&&c.voiceId===e.actualClipSet[i].voiceId&&c.speakerSeed===e.actualClipSet[i].speakerSeed&&(c.immutableIdentitySHA256??null)===e.actualClipSet[i].immutableIdentitySHA256&&c.durationSeconds===e.actualClipSet[i].durationSeconds)||!v.match(s,voiceTracks(s)))status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[2]));
 else if(current===s.id)status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[3]));
 else if(same(s,e.desiredDefault))status='already-applied';
 else if(!same(s,e.expectedBefore))status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[4]));
 else {const m=X.music.find(m=>m.id===e.desiredDefault.music),a=X.ambient.find(a=>a.id===e.desiredDefault.ambient),amb=e.desiredDefault.ambient==='none'?true:g.resolveAmbientPreset?.(e.desiredDefault.ambient),existing=D.music.find(t=>t.id===m?.id),profile=P.trackProfiles[m?.id];
  const musicOK=!!m&&(m.newDefinition?(!existing||existing.src===m.newDefinition.src)&&(!profile||profile.src===m.profile.src&&profile.sha256===m.sha256&&profile.gain===m.profile.gain&&profile.originalDefinitionSrc===m.profile.originalDefinitionSrc):!!existing&&existing.src===m.profile.originalDefinitionSrc&&profile?.src===m.src&&profile?.sha256===m.sha256);
  if(!musicOK)status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[5]));
  else if(!amb||a&&(amb.src!==a.src||amb.gain!==a.gain))status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[6]));
  else {status='ready';plans.push({s,e,m});}
 }entries.push({sceneId:e.sceneId,status});}
 for(const m of X.music.filter(m=>m.newDefinition&&plans.some(p=>p.m.id===m.id))){if(!D.music.some(t=>t.id===m.id)){D.music.push({...m.newDefinition});for(const id of ['music','sceneMusic']){const el=document.getElementById(id);if(el&&typeof option==='function')option(el,m.id,m.label);}}P.trackProfiles[m.id]??={...m.profile};}
 for(const p of plans){p.s.music=p.e.desiredDefault.music;p.s.ambient=p.e.desiredDefault.ambient;entries.find(e=>e.sceneId===p.e.sceneId).status=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_c8b11922e36243d9[7]));writes++;}
 return report={status:'checked-after-hydration',entries,writes,currentLiveUntouched:true,overridesUntouched:true,audioOwnerUntouched:true};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyDefaults,{once:true});else applyDefaults();
g.MuseumNativeDefaultSoundscape=Object.freeze({applyDefaults,get report(){return JSON.parse(JSON.stringify(report))},newTimer:false,newAudioOwner:false,changesCurrentAudio:false,changesOverrides:false,artisticApproved:false});
})(typeof window!=='undefined'?window:globalThis);
