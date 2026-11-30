'use strict';
(()=>{const patch=window.SCENE_AUDIO_DETAILS,data=window.SCENE_EFFECTS_DATA,library=window.SCENE_FX_LIBRARY;if(!patch||!data||!library||window.sceneAudioDetailsDebug)return;
 const ids=new Set(data.events.map(e=>e.eventId)),accepted=[],rejected=[];
 Object.assign(library,patch.fxPresets);
 for(const event of patch.events){
  const scene=allScenes().find(s=>s.id===event.sceneId),board=window.STORYBOARD_DATA?.scenes[event.sceneId];
  const text=board?.beats?.find(b=>b.unitIndex===event.sourceUnitIndex)?.text;
  if(!scene||!text||text!==event.sourceUnitText||text.slice(event.charStart,event.charEnd)!==event.textAnchor||!library[event.type]?.ready){rejected.push({eventId:event.eventId,reason:'source or real-ready preset mismatch'});continue;}
  if(ids.has(event.eventId))continue;
  ids.add(event.eventId);data.events.push(event);const target=data.scenes[event.sceneId]??={sceneId:event.sceneId,events:[]};target.events??=[];if(!target.events.some(e=>e.eventId===event.eventId))target.events.push(event);accepted.push(event.eventId);
 }
 data.legacySuppression??=[];for(const rule of patch.legacySuppression)if(data.events.some(e=>e.sceneId===rule.sceneId&&e.enabled&&e.type===rule.onlyWhenReplacementEnabled))data.legacySuppression.push(rule);
 const priorUpdate=window.SceneFoley?.update;if(priorUpdate)window.SceneFoley.update=function(scene,context){if(window.storyboardDebug?.state?.autoFx===false)return;return priorUpdate.call(this,scene,context)};
 window.sceneAudioDetailsDebug={version:patch.version,accepted,rejected,phoneChains:Object.keys(patch.fxPresets).filter(id=>id.includes('telephone_memory')),sourcePresetIds:Object.keys(patch.fxPresets).filter(id=>!id.includes('telephone_memory')),excludedDuplicateCues:patch.excludedDuplicateCues||[],withheldNewAssets:patch.withheldNewAssets||[],counts:patch.counts,sourceTextPreserved:true,mechanicalSideEffectsAllowed:false};
})();
