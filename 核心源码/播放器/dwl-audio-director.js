/* Append-only E candidate. No CORE event or scene policy is rewritten. */
(()=>{'use strict';const p=window.DWL_AUDIO_DIRECTOR_PATCH,d=window.SCENE_EFFECTS_DATA,lib=window.SCENE_FX_LIBRARY,data=window.COMPANION_DATA;
 if(!p||!d||!lib||!data||!window.AMBIENT_PRESETS)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_64333495a5d95954[0])));
 if(window.dwlAudioDirectorDebug?.version===p.version)return;
 const coreBefore=JSON.stringify(d.events.filter(e=>e.campaignId==='core'));
 Object.assign(lib,p.fxPresets);Object.assign(window.AMBIENT_PRESETS,p.ambientPresets);
 const currentIds=new Set(d.events.map(e=>e.eventId));for(const e of p.events)if(!currentIds.has(e.eventId)){d.events.push(e);currentIds.add(e.eventId)}
 for(const [id,entry]of Object.entries(p.scenes))if(!d.scenes[id])d.scenes[id]=entry;
 for(const entry of p.sceneAudio){const scene=data.scenes.find(s=>s.id===entry.sceneId);if(scene?.campaign==='dwl'){scene.music=entry.musicId;scene.ambient=entry.ambientId;}}
 for(const select of ['ambience','sceneAmbient'].map(id=>document.getElementById(id)).filter(Boolean))for(const profile of Object.values(p.ambientPresets))if(![...select.options].some(o=>o.value===profile.id)){const option=document.createElement('option');option.value=profile.id;option.textContent=profile.label;select.append(option)}
 const priorUpdate=window.SceneFoley?.update;if(priorUpdate)window.SceneFoley.update=function(scene,context){if(scene?.campaign==='dwl'&&window.storyboardDebug?.state?.autoFx===false)return;return priorUpdate.call(this,scene,context)};
 const unchanged=coreBefore===JSON.stringify(d.events.filter(e=>e.campaignId==='core'));if(!unchanged)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_64333495a5d95954[1])));
 window.dwlAudioDirectorDebug={version:p.version,scenes:p.sceneAudio.length,shots:p.shotCoverage.length,events:p.events.length,coreUnchanged:unchanged,get policy(){return p.sceneAudio.map(x=>({...x}))},get pending(){return p.pendingOrIntentionallyDisabled.map(x=>({...x}))}};
})();
