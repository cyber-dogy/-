/* One scene, existing eight ROLE tracks. Read-only projection into the SAME trusted cursor. */
(function(g){'use strict';if(g.CoreProloguePhoneBarnLiteralClock?.installed)return;
 const X=g.CoreProloguePhoneBarnLiteralData,R=g.SourceOpeningCursor,C=X?.contract;
 if(!X||!R||!C||R.metadataProjectionVersion!=='read-only-projection-v1'||R.unknownWindowAttributionVersion!=='per-clip-source-v1')throw Error('core-prologue-literal-data-and-current-single-cursor-required');
 if(R.has(C.sceneId))throw Error('core-prologue-scene-cursor-already-registered');
 const cursor=R.register({...C,legacyFoleyTimingPolicy:'preserve-existing-role-unit-clock'},{project:q=>X.project({...q,roleScene:g.ROLE_NARRATION?.scenes?.[C.sceneId]})});
 g.CoreProloguePhoneBarnLiteralClock=Object.freeze({installed:true,sceneId:C.sceneId,sourceFieldSHA256:C.sourceFieldSHA256,trackSetFingerprint:C.trackSetFingerprint,registry:R,cursor,newLiteralClockRoleUnitIndex:4,newCutSourceUnitIndex:1,newCutSourceCharUTF16:17,newCutSecondsClip:4.06,otherSevenTracksHaveWholeClipBoundariesOnly:true,createsMedia:false,mutatesSourceOrROLE:false,wordTimesHumanVerified:false});
})(typeof window!=='undefined'?window:globalThis);
