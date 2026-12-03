/* Trusted framework cursor. No Audio owner, queue, save, route or heard writes. */
(function(g){'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x)),path=x=>{try{return decodeURIComponent(new URL(x,'http://local/').pathname).replace(/\\/g,'/')}catch{return''}};
 function create(C,{project}={}){
  if(C.schemaVersion!=='source-opening-cursor/1'||C.insideTokenInterpolation!==false)throw Error('unsupported opening contract');
  const clips=C.clips, by=clips.map(c=>C.literalTokens.filter(t=>t.roleUnitIndex===c.roleUnitIndex).sort((a,b)=>a.startSecondsClip-b.startSecondsClip||a.tokenIndex-b.tokenIndex));
  for(const [i,c]of clips.entries()){
   if(c.roleUnitIndex!==i||C.units[c.sourceUnitIndex].slice(c.sourceCharStartUTF16,c.sourceCharEndUTF16)!==c.sourceTextExact)throw Error('opening source mismatch');
   for(const t of by[i])if(t.actualWAVSHA256!==c.sha256||t.sourceUnitTextSHA256!==c.sourceUnitTextSHA256||t.sourceUnitIndex!==c.sourceUnitIndex||!t.noTokenInternalInterpolation||t.clockDomain!==(C.mediaBindingKind==='existing-GEN-complete-narrator-take'?'this-exact-GEN-clip-local-seconds':'this-exact-ROLE-clip-local-seconds')||C.units[c.sourceUnitIndex].slice(t.sourceCharStartUTF16,t.sourceCharEndUTF16)!==t.sourceTextExact||!(t.startSecondsClip>=0&&t.endSecondsClip>t.startSecondsClip&&t.endSecondsClip<=c.durationSeconds+.001))throw Error('opening token drift');
  }
  const unknownByClip=clips.map(()=>[]);
  if(C.rejectedTokenTimePolicy==='raw-intervals-unknown-v1')for(const w of C.unknownRawTokenIntervals||[]){
   const c=w.roleUnitIndex!=null?(Number.isInteger(w.roleUnitIndex)?clips[w.roleUnitIndex]:null):clips.length===1?clips[0]:null;
   if(!c)throw Error('unknown-window-clip-attribution-required');
   if(w.sourceUnitIndex!=null&&w.sourceUnitIndex!==c.sourceUnitIndex||w.sourceUnitTextSHA256!=null&&w.sourceUnitTextSHA256!==c.sourceUnitTextSHA256||w.actualWAVSHA256!=null&&w.actualWAVSHA256!==c.sha256||w.audioKey!=null&&w.audioKey!==c.audioKey)throw Error('unknown-window-source-or-media-attribution-mismatch');
   if(!(Number.isFinite(w.startSecondsClip)&&Number.isFinite(w.endSecondsClip)&&w.startSecondsClip>=0&&w.endSecondsClip>w.startSecondsClip&&w.endSecondsClip<=c.durationSeconds+.001))throw Error('unknown-window-invalid-local-time');
   unknownByClip[c.roleUnitIndex].push(w);
  }
  function projection(scene,tracks){return typeof project==='function'?project({scene,tracks}):{scene,tracks};}
  function match(scene,tracks){try{({scene,tracks}=projection(scene,tracks));}catch{return false;}return scene?.id===C.sceneId&&scene.units?.length===clips.length&&tracks?.length===clips.length&&clips.every((c,i)=>{const t=tracks[i],u=scene.units[i];return u.text===c.sourceTextExact&&u.audioSHA256===c.sha256&&u.audioPath===c.audioKey&&u.sourceUnitIndex===c.sourceUnitIndex&&u.sourceCharStart===c.sourceCharStartUTF16&&u.sourceCharEnd===c.sourceCharEndUTF16&&u.voiceId===c.voiceId&&u.speakerSeed===c.speakerSeed&&t.sourceUnitIndex===c.sourceUnitIndex&&path(t.src).endsWith('/'+c.path)});}
  function resolve({scene,tracks,roleUnitIndex,audio}){
   if(!match(scene,tracks))return{status:'blocked',reason:'source-or-ROLE-set-changed'};
   ({scene,tracks}=projection(scene,tracks));
   const c=clips[roleUnitIndex];if(!c||!audio||!path(audio.currentSrc||audio.src).endsWith('/'+c.path))return{status:'blocked',reason:'native-media-path-mismatch'};
   if(Number.isFinite(audio.duration)&&Math.abs(audio.duration-c.durationSeconds)>.15)return{status:'blocked',reason:'native-duration-mismatch'};
   const sec=Number(audio.currentTime);if(!Number.isFinite(sec)||sec<0||sec>c.durationSeconds+.15)return{status:'blocked',reason:'native-clock-invalid'};
   // Explicit opt-in only. Rejected raw DTW windows are not source character times.
   if(C.rejectedTokenTimePolicy==='raw-intervals-unknown-v1'){
    const v=unknownByClip[roleUnitIndex].find(t=>Number.isFinite(t.startSecondsClip)&&Number.isFinite(t.endSecondsClip)&&t.startSecondsClip<=sec&&sec<t.endSecondsClip);
    if(v)return{status:'unknown',reason:'unmatched-or-ambiguous-whole-DTW-token',roleUnitIndex,sourceUnitIndex:c.sourceUnitIndex,sourceUnitTextSHA256:c.sourceUnitTextSHA256,sourceCharUTF16:null,secondsClip:sec,actualWAVSHA256:c.sha256,clockDomain:'actual-native-clip-local',basis:'raw-DTW-unknown-window-not-source-word-time',tokenIndex:null,insideTokenInterpolation:false,wordTimesHumanVerified:false};
   }
   let at=c.sourceCharStartUTF16,anchor=null;
   for(const t of by[roleUnitIndex]){if(sec<t.startSecondsClip)break;const n=sec<t.endSecondsClip?t.sourceCharStartUTF16:t.sourceCharEndUTF16;if(n>=at){at=n;anchor=t;}}
   if(sec>=c.durationSeconds-.001)at=c.sourceCharEndUTF16;
   return{status:'bound',roleUnitIndex,sourceUnitIndex:c.sourceUnitIndex,sourceUnitTextSHA256:c.sourceUnitTextSHA256,sourceCharUTF16:at,clipStart:c.sourceCharStartUTF16,clipEnd:c.sourceCharEndUTF16,secondsClip:sec,actualWAVSHA256:c.sha256,clockDomain:'actual-native-clip-local',basis:anchor?'whole-literal-token-DTW-estimate':'actual-whole-clip-boundary',tokenIndex:anchor?.tokenIndex??null,insideTokenInterpolation:false,wordTimesHumanVerified:false};
  }
  function boundary(index,p){const c=clips[index];if(!c||!Number.isInteger(p))return null;if(p<=c.sourceCharStartUTF16)return 0;if(p===c.sourceCharEndUTF16)return c.durationSeconds;if(p>c.sourceCharEndUTF16)return null;const a=[];for(const t of by[index]){if(t.sourceCharStartUTF16===p)a.push(t.startSecondsClip);if(t.sourceCharEndUTF16===p)a.push(t.endSecondsClip);}return new Set(a).size===1?a[0]:null;}
  return Object.freeze({contract:clone(C),match,resolve,boundary});
 }
 const registry=new Map();const api={existingGENClockVersion:'exact-existing-GEN-v1',metadataProjectionVersion:'read-only-projection-v1',unknownTokenTimePolicy:'raw-intervals-unknown-v1',unknownWindowAttributionVersion:'per-clip-source-v1',create,register(C,options){const v=create(C,options);registry.set(C.sceneId,v);return v;},has:id=>registry.has(id),forScene:id=>registry.get(id)||null,resolve(q){return registry.get(q.scene?.id)?.resolve(q)||null;}};
 if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.SourceOpeningCursor=api;
})(typeof window!=='undefined'?window:globalThis);
