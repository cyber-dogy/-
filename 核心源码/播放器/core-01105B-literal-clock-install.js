/* Trusted single-scene wiring; metadata projection only. No mutation of ROLE/D, media, facts or queues. */
(function(g){'use strict';if(g.Core01105BLiteralClock?.installed)return;
 const X=g.Core01105BLiteralClockData,R=g.SourceOpeningCursor,C=X?.contract;
 if(!X||!R||!C||R.metadataProjectionVersion!=='read-only-projection-v1'||R.unknownTokenTimePolicy!=='raw-intervals-unknown-v1')throw Error('01105B-literal-data-and-one-existing-cursor-required');
 if(R.has(C.sceneId))throw Error('01105B-cursor-already-registered');
 let lastStatus='registered-awaiting-exact-source';
 const cursor=R.register(C,{project({scene,tracks}){
  const role=g.ROLE_NARRATION?.scenes?.[C.sceneId];
  if(scene?.id!==C.sceneId||scene.text!==C.units[0]||!Array.isArray(scene.units)||JSON.stringify(scene.units)!==JSON.stringify(role?.units))throw Error('01105B-active-unit-does-not-match-current-ROLE');
  const p=X.project({sourceUnits:[scene.text],roleScene:role,tracks});lastStatus='exact-legacy-ROLE-projected-read-only';return{scene:{...scene,units:p.scene.units},tracks:p.tracks};
 }});
 g.Core01105BLiteralClock=Object.freeze({installed:true,sceneId:C.sceneId,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,actualMediaSHA256:C.clips[0].sha256,registry:R,cursor,get status(){return lastStatus},createsMedia:false,mutatesSourceOrROLE:false,wordTimesHumanVerified:false});
})(typeof window!=='undefined'?window:globalThis);
