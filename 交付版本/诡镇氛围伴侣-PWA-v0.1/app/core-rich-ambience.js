'use strict';
(()=>{
 const P=window.CORE_RICH_AMBIENCE;if(!P||!window.AMBIENT_PRESETS||!window.sceneAmbientAuto||window.coreRichAmbienceDebug)return;
 const prior=window.sceneAmbientAuto,accepted=[],rejected=[],map=new Map();
 for(const a of Object.values(P.assets))if(a.ready&&a.src&&!window.AMBIENT_PRESETS[a.id])window.AMBIENT_PRESETS[a.id]={...a};
 for(const r of P.roomMappings){const s=window.COMPANION_DATA?.scenes.find(s=>s.id===r.sceneId);if(s?.campaign==='core'&&s.kind==='room'&&s.text===r.expectedSourceText&&window.AMBIENT_PRESETS[r.presetId]){map.set(r.sceneId,r);accepted.push(r.sceneId)}else rejected.push({sceneId:r.sceneId,reason:'exact-room-source-mismatch'});}
 window.sceneAmbientAuto=(scene,options={})=>{if(options.explicit!=null)return prior(scene,options);const r=map.get(scene?.id);if(r&&scene.campaign==='core'&&scene.kind==='room'&&scene.text===r.expectedSourceText)return r.presetId;return prior(scene,options)};
 window.coreRichAmbienceDebug={version:P.version,presetCount:Object.keys(P.assets).length,acceptedRoomMappings:accepted,rejectedRoomMappings:rejected,manualOnly:P.manualOnly.map(a=>a.id),semanticAutomationEnabled:false,ruleSideEffectsAllowed:false,baseResolve:prior,subjectiveListeningApproved:false};
})();
