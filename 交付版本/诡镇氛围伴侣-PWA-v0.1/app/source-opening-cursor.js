/* Trusted framework cursor. No Audio owner, queue, save, route or heard writes. */
(function(g){'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x)),path=x=>{try{return decodeURIComponent(new URL(x,'http://local/').pathname).replace(/\\/g,'/')}catch{return''}};
 function create(C){
  if(C.schemaVersion!=='source-opening-cursor/1'||C.insideTokenInterpolation!==false)throw Error('unsupported opening contract');
  const clips=C.clips, by=clips.map(c=>C.literalTokens.filter(t=>t.roleUnitIndex===c.roleUnitIndex).sort((a,b)=>a.startSecondsClip-b.startSecondsClip||a.tokenIndex-b.tokenIndex));
  for(const [i,c]of clips.entries()){
   if(c.roleUnitIndex!==i||C.units[c.sourceUnitIndex].slice(c.sourceCharStartUTF16,c.sourceCharEndUTF16)!==c.sourceTextExact)throw Error('opening source mismatch');
   for(const t of by[i])if(t.actualWAVSHA256!==c.sha256||t.sourceUnitTextSHA256!==c.sourceUnitTextSHA256||t.sourceUnitIndex!==c.sourceUnitIndex||!t.noTokenInternalInterpolation||t.clockDomain!=='this-exact-ROLE-clip-local-seconds'||C.units[c.sourceUnitIndex].slice(t.sourceCharStartUTF16,t.sourceCharEndUTF16)!==t.sourceTextExact||!(t.startSecondsClip>=0&&t.endSecondsClip>t.startSecondsClip&&t.endSecondsClip<=c.durationSeconds+.001))throw Error('opening token drift');
  }
  function match(scene,tracks){return scene?.id===C.sceneId&&scene.units?.length===clips.length&&tracks?.length===clips.length&&clips.every((c,i)=>{const t=tracks[i],u=scene.units[i];return u.text===c.sourceTextExact&&u.audioSHA256===c.sha256&&u.audioPath===c.audioKey&&u.sourceUnitIndex===c.sourceUnitIndex&&u.sourceCharStart===c.sourceCharStartUTF16&&u.sourceCharEnd===c.sourceCharEndUTF16&&u.voiceId===c.voiceId&&u.speakerSeed===c.speakerSeed&&t.sourceUnitIndex===c.sourceUnitIndex&&path(t.src).endsWith('/'+c.path)});}
  function resolve({scene,tracks,roleUnitIndex,audio}){
   if(!match(scene,tracks))return{status:'blocked',reason:'source-or-ROLE-set-changed'};
   const c=clips[roleUnitIndex];if(!c||!audio||!path(audio.currentSrc||audio.src).endsWith('/'+c.path))return{status:'blocked',reason:'native-media-path-mismatch'};
   if(Number.isFinite(audio.duration)&&Math.abs(audio.duration-c.durationSeconds)>.15)return{status:'blocked',reason:'native-duration-mismatch'};
   const sec=Number(audio.currentTime);if(!Number.isFinite(sec)||sec<0||sec>c.durationSeconds+.15)return{status:'blocked',reason:'native-clock-invalid'};
   let at=c.sourceCharStartUTF16,anchor=null;
   for(const t of by[roleUnitIndex]){if(sec<t.startSecondsClip)break;const n=sec<t.endSecondsClip?t.sourceCharStartUTF16:t.sourceCharEndUTF16;if(n>=at){at=n;anchor=t;}}
   if(sec>=c.durationSeconds-.001)at=c.sourceCharEndUTF16;
   return{status:'bound',roleUnitIndex,sourceUnitIndex:c.sourceUnitIndex,sourceUnitTextSHA256:c.sourceUnitTextSHA256,sourceCharUTF16:at,clipStart:c.sourceCharStartUTF16,clipEnd:c.sourceCharEndUTF16,secondsClip:sec,actualWAVSHA256:c.sha256,clockDomain:'actual-native-clip-local',basis:anchor?'whole-literal-token-DTW-estimate':'actual-whole-clip-boundary',tokenIndex:anchor?.tokenIndex??null,insideTokenInterpolation:false,wordTimesHumanVerified:false};
  }
  function boundary(index,p){const c=clips[index];if(!c||!Number.isInteger(p))return null;if(p<=c.sourceCharStartUTF16)return 0;if(p===c.sourceCharEndUTF16)return c.durationSeconds;if(p>c.sourceCharEndUTF16)return null;const a=[];for(const t of by[index]){if(t.sourceCharStartUTF16===p)a.push(t.startSecondsClip);if(t.sourceCharEndUTF16===p)a.push(t.endSecondsClip);}return new Set(a).size===1?a[0]:null;}
  return Object.freeze({contract:clone(C),match,resolve,boundary});
 }
 const registry=new Map();const api={create,register(C){const v=create(C);registry.set(C.sceneId,v);return v;},has:id=>registry.has(id),forScene:id=>registry.get(id)||null,resolve(q){return registry.get(q.scene?.id)?.resolve(q)||null;}};
 if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.SourceOpeningCursor=api;
})(typeof window!=='undefined'?window:globalThis);
