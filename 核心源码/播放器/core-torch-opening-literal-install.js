/* One source scene, original 30.8s continuous narrator take. No Audio/queue/state owner. */
(function(g){'use strict';if(g.CoreTorchOpeningLiteralClock?.installed)return;
 const X=g.CoreTorchOpeningLiteralData,R=g.SourceOpeningCursor,C=X?.contract;
 if(!X||!R||!C||R.metadataProjectionVersion!=='read-only-projection-v1'||R.unknownWindowAttributionVersion!=='per-clip-source-v1')throw Error('torch-opening-data-and-current-single-cursor-required');
 if(R.has(C.sceneId))throw Error('torch-opening-scene-cursor-already-registered');
 const cursor=R.register(C,{project:q=>X.project({...q,roleScene:g.ROLE_NARRATION?.scenes?.[C.sceneId]})});
 g.CoreTorchOpeningLiteralClock=Object.freeze({installed:true,sceneId:C.sceneId,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,actualMediaSHA256:C.clips[0].sha256,registry:R,cursor,roleUnitIndex:0,createsMedia:false,mutatesSourceOrROLE:false,wordTimesHumanVerified:false});
})(typeof window!=='undefined'?window:globalThis);
