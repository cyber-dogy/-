'use strict';
(()=>{
 const patch=window.CORE_SOUND_ENRICHMENT,data=window.SCENE_EFFECTS_DATA,library=window.SCENE_FX_LIBRARY;
 if(!patch||!data||!library||window.coreSoundEnrichmentDebug)return;
 const accepted=[],rejected=[],disabled=[],sourceTextsBefore={},owned=new Map(),timingOwned=new Map(),timingAccepted=[],timingRejected=[];
 const sceneSource=id=>allScenes().find(s=>s.id===id);
 const sourceText=e=>window.STORYBOARD_DATA?.scenes[e.sceneId]?.beats?.find(b=>b.unitIndex===e.sourceUnitIndex)?.text;
 const voiceMatch=e=>{const current=window.ROLE_NARRATION?.scenes?.[e.sceneId]?.units?.filter(u=>u.sourceUnitIndex===e.sourceUnitIndex)||[],expected=e.voiceTimingFingerprint||[];return current.length===expected.length&&expected.every((u,i)=>current[i]?.audioPath===u.audioPath&&current[i]?.sourceCharStart===u.sourceCharStart&&current[i]?.sourceCharEnd===u.sourceCharEnd&&Math.abs((current[i]?.durationSeconds||0)-u.durationSeconds)<.025)};
 const cuesById=(sid,id)=>[...new Set([...data.events,...(data.scenes[sid]?.events||[])].filter(e=>e.eventId===id))];
 for(const event of patch.events){
  const text=sourceText(event),preset=patch.fxPresets[event.type],rule=patch.replacements.find(r=>r.newEventId===event.eventId);
  const sourceOK=!!sceneSource(event.sceneId)&&text===event.sourceUnitText&&text.slice(event.charStart,event.charEnd)===event.textAnchor;
  if(!sourceOK||!preset?.ready||!rule||!voiceMatch(event)){rejected.push({eventId:event.eventId,reason:!sourceOK?'source-text-mismatch':!preset?.ready?'asset-not-ready':!rule?'replacement-rule-missing':'owned-audio-fingerprint-changed-needs-retiming'});continue;}
  const old=(rule.disableEventIds||[]).map(id=>data.events.find(e=>e.eventId===id));
  if(old.some(e=>!e||e.sceneId!==event.sceneId||e.sourceUnitIndex!==event.sourceUnitIndex)){rejected.push({eventId:event.eventId,reason:'old-cue-identity-mismatch'});continue;}
  sourceTextsBefore[event.sceneId+'|'+event.sourceUnitIndex]=text;
  library[event.type]={...preset};const target=data.scenes[event.sceneId]??={sceneId:event.sceneId,events:[]};target.events??=[];
  if(!data.events.some(e=>e.eventId===event.eventId))data.events.push({...event});
  if(!target.events.some(e=>e.eventId===event.eventId))target.events.push(data.events.find(e=>e.eventId===event.eventId));
  owned.set(event.eventId,{event,rule,oldStates:old.map(e=>({id:e.eventId,enabled:e.enabled,replacedByEventId:e.replacedByEventId}))});
  for(const oldCue of old){for(const e of cuesById(event.sceneId,oldCue.eventId)){e.enabled=false;e.replacedByEventId=event.eventId;}disabled.push(oldCue.eventId);}
  if(rule.legacyTypes?.length){data.legacySuppression??=[];if(!data.legacySuppression.some(r=>r.onlyWhenReplacementEnabled===event.type&&r.sceneId===event.sceneId))data.legacySuppression.push({campaignId:'core',sceneId:event.sceneId,sourceUnitIndex:event.sourceUnitIndex,types:[...rule.legacyTypes],onlyWhenReplacementEnabled:event.type,reason:'source-anchored acoustic narrative replaces generic/duplicate legacy sound'});}
  accepted.push(event.eventId);
 }
 // Update exact existing cues, not the entire source library or unrelated scenes.
 const timingFields=['timeSecondsOverride','timeAudioKey','durationLimitSeconds','releaseSeconds'];
 for(const timing of patch.existingCueTimingOverrides||[]){
  const matches=cuesById(timing.sceneId,timing.eventId),sourceOK=sourceText(timing)===timing.sourceUnitText&&matches.length&&matches.every(e=>e.sceneId===timing.sceneId&&e.sourceUnitIndex===timing.sourceUnitIndex&&e.type===timing.type&&e.textAnchor===timing.expectedTextAnchor);
  if(!sourceOK||!voiceMatch(timing)){timingRejected.push({eventId:timing.eventId,reason:!sourceOK?'existing-source-cue-identity-mismatch':'owned-audio-fingerprint-changed-needs-retiming'});continue;}
  const previous=matches.map(cue=>({cue,fields:Object.fromEntries(timingFields.map(k=>[k,{present:Object.hasOwn(cue,k),value:cue[k]}])),previousOwner:cue.soundTimingOwner}));
  for(const cue of matches){for(const k of timingFields)if(Object.hasOwn(timing,k))cue[k]=timing[k];cue.soundTimingOwner=timing.ownedRevision;}
  timingOwned.set(timing.eventId,{timing,previous});timingAccepted.push(timing.eventId);
 }
 const debug=window.coreSoundEnrichmentDebug={version:patch.version,accepted,rejected,disabledOldCueIds:disabled,newEvents:accepted.length,timingAccepted,timingRejected,originalTextUntouched:Object.entries(sourceTextsBefore).every(([key,t])=>{const split=key.lastIndexOf('|');return sourceText({sceneId:key.slice(0,split),sourceUnitIndex:+key.slice(split+1)})===t}),mechanicalSideEffectsAllowed:false,subjectiveListeningPassed:false,staleAudioFingerprints:[],staleTimingFingerprints:[]};
 const priorUpdate=window.SceneFoley?.update;
 if(priorUpdate)window.SceneFoley.update=function(scene,context){
  for(const[id,state]of owned){
   if(state.event.sceneId!==scene.id||debug.staleAudioFingerprints.includes(id))continue;
   if(!voiceMatch(state.event)||sourceText(state.event)!==state.event.sourceUnitText){
    for(const cue of cuesById(scene.id,id))cue.enabled=false;
    for(const saved of state.oldStates)for(const cue of cuesById(scene.id,saved.id).filter(e=>e.replacedByEventId===id)){cue.enabled=saved.enabled;if(saved.replacedByEventId===undefined)delete cue.replacedByEventId;else cue.replacedByEventId=saved.replacedByEventId;}
    debug.staleAudioFingerprints.push(id);
   }
  }
  for(const[id,state]of timingOwned){
   if(state.timing.sceneId!==scene.id||debug.staleTimingFingerprints.includes(id))continue;
   if(!voiceMatch(state.timing)||sourceText(state.timing)!==state.timing.sourceUnitText){
    for(const saved of state.previous)if(saved.cue.soundTimingOwner===state.timing.ownedRevision){for(const[k,v]of Object.entries(saved.fields)){if(v.present)saved.cue[k]=v.value;else delete saved.cue[k];}if(saved.previousOwner===undefined)delete saved.cue.soundTimingOwner;else saved.cue.soundTimingOwner=saved.previousOwner;}
    debug.staleTimingFingerprints.push(id);
   }
  }
  return priorUpdate.call(this,scene,context);
 };
})();
