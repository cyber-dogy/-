/* Existing scene defaults only: no playback, fades, timers, storage, source/ROLE/C changes. */
(function(g){'use strict';if(g.DWLMissingRoomMusicDefaults)return;
const X=g.DWLMissingRoomMusicData,D=g.COMPANION_DATA,P=g.CORE_AUTO_MUSIC,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let report={status:'candidate-not-applied',writes:0,entries:[]};
async function hash(x){if(!g.crypto?.subtle||!g.TextEncoder)return null;return Array.from(new Uint8Array(await g.crypto.subtle.digest('SHA-256',new g.TextEncoder().encode(JSON.stringify(x)))),n=>n.toString(16).padStart(2,'0')).join('');}
async function apply(){if(X?.schema!=='dwl-source-bound-missing-room-music-defaults/1'||!D?.scenes||!P?.trackProfiles||g.sceneMusicTransport?.ownsMusic!==true)return report={status:'original-owner-not-ready',writes:0,entries:[]};
 const plans=[],entries=[];const active=typeof g.live==='function'?g.live()?.id:null;
 for(const e of X.entries){const s=D.scenes.find(s=>s.id===e.sceneId),target=e.desiredDefault,track=X.tracks[target.music],actual=s&&{music:s.music??null,ambient:s.ambient??null},source=s&&Object.fromEntries(X.scopeKeys.map(k=>[k,s[k]??null]));let status;
  if(!s||await hash(source)!==e.expectedSourceScopeSHA256)status='source-scope-changed-preserved';
  else if(same(actual,target))status='already-applied';
  else if(s.id===active)status='current-live-preserved';
  else if(!same(actual,e.expectedBefore))status='existing-default-preserved';
  else if(!track||!same(D.music.find(t=>t.id===target.music),track.definition)||!Object.entries(track.profile).every(([k,v])=>P.trackProfiles[target.music]?.[k]===v))status='original-music-profile-unavailable-preserved';
  else {status='ready';plans.push({s,e,sourceJSON:JSON.stringify(source),actualJSON:JSON.stringify(actual)});}
  entries.push({sceneId:e.sceneId,status});
 }
 let writes=0;for(const {s,e,sourceJSON,actualJSON}of plans){if(JSON.stringify(Object.fromEntries(X.scopeKeys.map(k=>[k,s[k]??null])))!==sourceJSON||JSON.stringify({music:s.music??null,ambient:s.ambient??null})!==actualJSON||s.id===(typeof g.live==='function'?g.live()?.id:null)){entries.find(x=>x.sceneId===s.id).status='changed-during-validation-preserved';continue;}s.music=e.desiredDefault.music;writes++;entries.find(x=>x.sceneId===s.id).status='applied-exact-missing-default';}
 return report={status:'source-checked',writes,entries,newMedia:false,newAudioOwner:false,newTimer:false,overridesUntouched:true,sourceCROLEUntouched:true};
}
const ready=apply();g.DWLMissingRoomMusicDefaults=Object.freeze({apply,ready,get report(){return JSON.parse(JSON.stringify(report))}});
})(globalThis);
