'use strict';
// Read-only location preview for the two unrevealed entrances in Act2A.
(()=>{const allowed=new Set(['01113','01114']);let last=null;
 function resolve(scene,visual){if(scene?.id!=='web:card:01109:flavor'||!allowed.has(visual?.locationPreviewCardId)||visual.fogPolicy!=='follow-location-reveal')return {};
  const id=visual.locationPreviewCardId,map=window.sceneMapDebug?.getLocationState?.(id),board=window.coreLinkage?.getSnapshot?.().locationStates?.[id],revealed=map?.revealed===true||board?.revealed===true;
  const asset=revealed?visual.revealedBackgroundAssetId:visual.unrevealedBackgroundAssetId;
  if(!asset||!window.STORYBOARD_DATA?.assets?.[asset])return {roomFog:1};
  last={sceneId:scene.id,locationCardId:id,revealed,backgroundAssetId:asset,unknownDefaultsToFog:!map&&!board,entityMutation:false};
  return {backgroundAssetId:asset,roomFog:revealed?0:.86,locationPreviewRevealed:revealed};
 }
 window.CinematicLocationFog={resolve,get last(){return last?{...last}:null}};
})();
