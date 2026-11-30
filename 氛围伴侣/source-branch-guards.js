'use strict';
(()=>{
 const unresolved=new Map([['web:card:02067:back_text',{
  campaign:'dwl',chapter:'the_house_always_wins',source:'文字素材/AHLCG-Narrator/data/dwl.json /cards/02067/back_text',
  reason:'原卡按是否已完成课外活动分为两条互斥剧情；整段播放会先找到摩尔根又说他不在。分支选播正在制作。',
  requiredFact:'extracurricular_activity_completed',originalSourceUnitIndexes:[0,1]
 }]]);
 const unregister=window.directorDebug?.registerQueueResolver('unresolved-explicit-source-branches',({id})=>{
  const entry=unresolved.get(id);if(!entry)return;
  voiceStop();notify('此卡需要先选择真实战役记录；已阻止两条互斥剧情连续播放。分支选播准备中。');
  return{ids:[]};
 });
 window.sourceBranchGuardDebug={get unresolved(){return [...unresolved].map(([id,item])=>({id,...item}))},destroy(){unregister?.()}};
})();
