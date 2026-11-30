(()=>{
 let sceneKey='',fired=new Set(),lastEffectAt=-Infinity;const history=[];
 function suppressed(scene,index,type){return(window.SCENE_EFFECTS_DATA?.legacySuppression||[]).some(rule=>(!rule.campaignId||rule.campaignId===scene.campaign)&&(!rule.sceneId||rule.sceneId===scene.id)&&(rule.sourceUnitIndex==null||rule.sourceUnitIndex===index)&&rule.types?.includes(type)&&(!rule.onlyWhenReplacementEnabled||window.SCENE_EFFECTS_DATA.events.some(e=>e.sceneId===scene.id&&e.enabled&&e.type===rule.onlyWhenReplacementEnabled)))}
 function update(scene,context){
  if(context.sceneKey!==sceneKey){sceneKey=context.sceneKey;fired.clear();lastEffectAt=-Infinity}
  if(!context.active||S.voice!=='playing')return;
  const events=window.SCENE_EFFECTS_DATA?.scenes?.[scene.id]?.events||[];
  for(const cue of events){if(!cue.enabled||cue.sourceUnitIndex!==context.index||!window.SCENE_FX_LIBRARY?.[cue.type]?.ready)continue;const key=cue.onceKey||cue.eventId,at=context.atFor(cue);if(context.offset<at||fired.has(key))continue;fired.add(key);
   if(context.offset-at>1.1)continue;const now=performance.now();if(now-lastEffectAt<(cue.minimumSpacingSeconds||0)*1000)continue;lastEffectAt=now;
   effect(cue.type,{absoluteLevel:cue.level,attackSeconds:cue.attackSeconds,releaseSeconds:cue.releaseSeconds,durationLimitSeconds:cue.durationLimitSeconds});history.push({sceneId:scene.id,type:cue.type,key,sourceUnitIndex:context.index,charStart:cue.charStart,time:now});if(history.length>150)history.shift();
  }
 }
 window.SceneFoley={update,suppressed,get fired(){return new Set(fired)},get history(){return [...history]},reset(){sceneKey='';fired.clear()}};
})();
