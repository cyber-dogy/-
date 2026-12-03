/* Pure visual delta:54 existing cues, exactly minimumMotionSeconds/motionDurationSeconds. */
(function(g){'use strict';if(g.DWLExtraRemaining24Motion?.installed)return;
 const X=g.DWLExtraRemaining24MotionData,B=g.STORYBOARD_DATA,R=g.SourceOpeningCursor;
 if(!X||X.entries?.length!==54||!g.DWLExtraRemaining24?.installed||g.DWLExtraRemaining24.sourceChainId!==X.sourceChainId||!B?.scenes||!R)throw Error('remaining24-installed-parent-required-for-motion');
 const pending=X.entries.map(e=>{const v=R.forScene(e.sceneId),q=B.scenes[e.sceneId]?.beats?.[e.sourceUnitIndex]?.shotCues?.[e.shotIndex];if(!v||v.contract.sourceFieldSHA256!==e.sourceFieldSHA256||!q||q.shotId!==e.shotId||q.charStart!==e.charStart||q.charEnd!==e.charEnd||q.backgroundAssetId!==e.backgroundAssetId||!q.camera)throw Error('remaining24-motion-parent-cue-drift');const a=q.camera,old=a.minimumMotionSeconds===e.before.minimumMotionSeconds&&a.motionDurationSeconds===e.before.motionDurationSeconds,done=a.minimumMotionSeconds===e.after.minimumMotionSeconds&&a.motionDurationSeconds===e.after.motionDurationSeconds;if(!old&&!done)throw Error('remaining24-motion-visual-policy-conflict');return{q,after:e.after};});
 for(const{q,after}of pending)q.camera={...q.camera,...after};
 g.DWLExtraRemaining24Motion=Object.freeze({installed:true,shotCount:pending.length,changedFields:['minimumMotionSeconds','motionDurationSeconds'],sourceAudioOrCutChanged:false,newAudioOrClockOwner:false,nativeQA:0});
})(typeof window!=='undefined'?window:globalThis);
