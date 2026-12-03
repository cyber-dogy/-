/* Exact default tuples after hydration. Existing audio engines/overrides remain owners. */
(function(g){'use strict';if(g.DWLExtra35DefaultSoundscape)return;const X=g.DWLExtra35DefaultSoundscapeData,R=g.SourceOpeningCursor,D=g.COMPANION_DATA;if(!X||!R||!D)throw Error('existing-source-registry-and-hydrated-data-required');
let report={status:'pending-end-of-initial-data-load',entries:[],writes:0};const equal=(a,b)=>a.music===b.music&&a.ambient===b.ambient;
function applyDefaults(){const entries=[];let writes=0;const current=typeof live==='function'?live()?.id:null;
 for(const p of X.entries){const s=D.scenes.find(s=>s.id===p.sceneId),C=R.forScene(p.sceneId)?.contract;let status;
  if(!s||s.campaign!=='dwl'||s.chapter!=='extracurricular_activity'||!C||C.sourceFieldSHA256!==p.sourceFieldSHA256||s.text!==C.units.join('\n')||!s.text.includes(p.evidenceLiteral)){status='blocked-current-source-or-unregistered-clock';}
  else if(s.id===current){status='deferred-current-live-scene';}
  else if(equal(s,p.desiredDefault)){status='already-applied';}
  else if(!equal(s,p.expectedBefore)){status='blocked-nonbaseline-default';}
  else{const m=X.assets.music.find(a=>a.id===p.desiredDefault.music),t=D.music.find(t=>t.id===p.desiredDefault.music),profile=g.CORE_AUTO_MUSIC?.trackProfiles?.[t?.id],a=X.assets.ambient.find(a=>a.id===p.desiredDefault.ambient),amb=p.desiredDefault.ambient==='none'?true:g.resolveAmbientPreset?.(p.desiredDefault.ambient);
   if(!m||!t||!profile||t.src!==m.profile.originalDefinitionSrc||profile.src!==m.src||profile.sha256!==m.sha256||!amb||a&&(amb.src!==a.src||amb.gain!==a.gain)){status='blocked-existing-balanced-media-or-ambient-preset';}
   else{s.music=p.desiredDefault.music;s.ambient=p.desiredDefault.ambient;writes++;status='applied-exact-default-tuple';}
  }entries.push({sceneId:p.sceneId,status});
 }return report={status:'checked-after-hydration',entries,writes,currentLiveUntouched:true,overridesUntouched:true,audioOwnerUntouched:true};}
if(g.document?.readyState==='loading')g.document.addEventListener('DOMContentLoaded',applyDefaults,{once:true});else applyDefaults();
g.DWLExtra35DefaultSoundscape=Object.freeze({version:1,scope:X.scope,applyDefaults,get report(){return JSON.parse(JSON.stringify(report))},changesCurrentAudio:false,changesOverrides:false,newTimer:false,newPlaybackOwner:false,artisticApproved:false});
})(typeof window!=='undefined'?window:globalThis);
