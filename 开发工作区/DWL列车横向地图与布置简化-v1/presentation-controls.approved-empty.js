'use strict';
(()=>{
 const screen=document.querySelector('.screen');if(!screen)return;
 const host=document.createElement('div');host.className='story-skip-slot';host.hidden=true;
 const button=document.createElement('button');button.type='button';button.id='skipStory';button.className='story-skip';
 button.textContent='跳过剧情';button.title='停止本次剧情朗读，保留画面与背景；不代选分支或执行桌游效果';host.append(button);screen.append(host);
 let skipping=false;
 function insertionTarget(){const current=live()?.id;if(current)return current;const ending=window.CoreNextChapter?.visible&&window.CoreNextChapter.element?.dataset.sourceScene;return ending||selected()?.id||null}
 function hasOwnNarration(id){const s=id&&scene(id),opening=window.SourceOpeningCursor?.forScene(id);if(opening&&s?.audioComplete===true&&opening.match(s,voiceTracks(s))&&s.units.every(u=>!!D.voices[u.audioPath]))return true;return !!s&&s.audioComplete===true&&(s.units||[]).length>0&&s.units.every(u=>/^(?:owned|role):/.test(u.audioPath||'')&&!!D.voices[u.audioPath])}
 function insertionBlocked(){return !!(window.coreProgression?.busy||window.CoreNextChapter?.busy||window.SceneDecision?.open)}
 function active(){return !!(window.directorDebug?.state.ids.length||S.voice==='playing'||S.voice==='paused'||window.arrivalLineDebug?.current)}
 function isUnseenEmptyEnvironment(id){const s=id&&scene(id),c=window.UnseenNativeSourceContract?.scenes?.[id];return s?.campaign==='dwl'&&s.chapter==='undimensioned_and_unseen'&&s.ambientOnly===true&&s.text===''&&s.units?.length===0&&c?.ambientOnly===true&&c.textExact===''&&s.sourceFieldSHA256===c.textSHA256}
 function isEssexApprovedEmptyEnvironment(id){const s=id&&scene(id),f=window.EssexInitialSetupData;return !!(s?.campaign==='dwl'&&s.chapter==='essex_county_express'&&s.ambientOnly===true&&s.text===''&&s.units?.length===0&&!s.voice&&s.source?.emptyPrintedFlavorConfirmed===true&&s.source.fileSHA256===f?.sourceFiles?.cn?.sha256&&f.ambientRooms?.some(r=>r.sceneId===id&&r.cardId===s.cardId));}
 function isLostApprovedEmptyEnvironment(id){const s=id&&scene(id),c=window.LostNativeSourceContract?.scenes?.[id],e=window.LostNativeReviewedMediaData?.emptySourceBaseline?.[id];return !!(s?.campaign==='dwl'&&s.chapter==='lost_in_time_and_space'&&s.ambientOnly===true&&s.text===''&&s.units?.length===0&&!s.voice&&c?.ambientOnly===true&&c.textExact===''&&e?.ambientOnly===true&&e.text===''&&s.sourceFieldSHA256===c.textSHA256&&s.sourceFieldSHA256===e.sourceFieldSHA256&&JSON.stringify(s.source)===JSON.stringify(e.source));}
 function refresh(){
  const isActive=active(),target=insertionTarget();if(!isActive&&(isLostApprovedEmptyEnvironment(target)||isUnseenEmptyEnvironment(target)||isEssexApprovedEmptyEnvironment(target))){host.hidden=true;button.disabled=true;button.title='本地点原文没有旁白，保留环境即可。';button.dataset.presentationMode='approved-empty-environment';return;}host.hidden=!isActive&&!target;button.textContent=isActive?'跳过剧情':'从本节开始';button.disabled=skipping||(!isActive&&(!hasOwnNarration(target)||insertionBlocked()));button.title=isActive?'跳过本次演绎；保留已授权推进的线下结算门槛':insertionBlocked()?'当前结算或场景切换正在启动，请稍后插播':isUnseenEmptyEnvironment(target)?'本节为空环境停留，没有旁白。':hasOwnNarration(target)?'仅重播当前场景，不初始化章节、不改变行动密谋或桌面状态':'本节自制配音尚未齐备，不能回退原录音或系统朗读';button.dataset.presentationMode=isActive?'skip':'insert-current-section';if(window.coreOpeningNavigation?.placeSkip(host))return;if(host.hidden)return;
  const r=screen.getBoundingClientRect(),style=getComputedStyle(screen),top=parseFloat(style.getPropertyValue('--scene-picture-top'))||0;
  const pictureHeight=parseFloat(style.getPropertyValue('--scene-picture-height'))||r.height;
  const bottomStart=top+pictureHeight*.89;
  const flow=!document.fullscreenElement&&(r.width<620||r.height-bottomStart<46);
  const parent=flow?screen.parentElement:screen;
  if(host.parentElement!==parent){if(flow)screen.insertAdjacentElement('afterend',host);else screen.append(host)}
  host.classList.toggle('is-flow',flow);
  if(!flow){
   let y=Math.min(bottomStart,Math.max(0,r.height-46));host.style.top=y+'px';
   const b=button.getBoundingClientRect(),map=document.querySelector('#sceneMap'),m=map&&!map.hidden?map.getBoundingClientRect():null;
   if(m&&m.width&&b.left<m.right&&b.right>m.left&&b.top<m.bottom&&b.bottom>m.top&&m.bottom-r.top+50<=r.height){y=m.bottom-r.top+6;host.style.top=y+'px'}
  }else host.style.removeProperty('top');
 }
 button.onclick=async()=>{
  if(skipping)return;
  if(!active()){if(insertionBlocked()){notify('当前结算或场景切换正在启动，请稍后插播。');return}const id=insertionTarget();if(!id||!hasOwnNarration(id)){notify('本节自制配音尚未齐备，暂不能插播；不会使用原录音或系统朗读。');return}skipping=true;refresh();try{let replayId=id;const prepare=window.ChapterPreparationDrawer?.prepareExplicitReplay;if(typeof prepare!=='function'){notify('本节配置应用入口尚未就绪，请保留当前画面稍后重试。');return;}let prepared;try{prepared=prepare({sceneId:id,intent:'narration-insert'});}catch(error){notify('本节配置暂未能校验，请核对本幕布置后重试：'+error.message);return;}if(prepared&&typeof prepared.then==='function'){notify('本节配置入口尚未完成同步校验，当前片段保留。');return;}if(!prepared||!['ready','none'].includes(prepared.status)){notify(prepared?.message||'待用配置需要重新核对；当前片段保留。');return;}replayId=prepared.replaySceneId||id;const oldSource=scene(id),newSource=scene(replayId);if(!newSource||newSource.campaign!==oldSource.campaign||newSource.chapter!==oldSource.chapter){notify('配置对应片段与当前章节不一致，请重新选择实际地点。');return;}if(!hasOwnNarration(replayId)){notify('配置已保存；对应卡面的自制配音尚未齐备，请从地图选择已备妥的片段。');return;}const pending=window.directorDebug?.playSequence([replayId],{intent:'narration-insert',forceNarration:true});Promise.resolve(pending).catch(error=>notify('本节插播未能开始，可稍后重试：'+error.message))}finally{skipping=false;refresh()}return}
  skipping=true;
  try{
   const current=live()?.id||null,ids=[...(window.directorDebug?.state.ids||[])],presentationPlan=window.directorDebug?.state.presentationPlan?structuredClone(window.directorDebug.state.presentationPlan):null;
   window.directorDebug?.cancelQueue('presentation-skipped');
   cueRequest++;voiceStop();effectEpoch++;window.stopPhoneEffect?.();
   for(const n of effectNodes){try{n.stop()}catch{}}effectNodes=[];S.fx=null;
   const skipScope={queueToken:window.directorDebug?.state.token,voiceToken:S.voiceToken,liveStart:S.liveStart,cueRequest,runId:window.coreProgression?.getState?.().runId};
   const isCurrent=()=>window.directorDebug?.state.token===skipScope.queueToken&&S.voiceToken===skipScope.voiceToken&&S.liveStart===skipScope.liveStart&&cueRequest===skipScope.cueRequest&&live()?.id===current&&window.coreProgression?.getState?.().runId===skipScope.runId;
   await window.storyboardDebug?.holdLastFrame(current);
   if(!isCurrent())return;
   refreshAudio();const initialSkip=await window.coreProgression?.skipInitialPresentation(presentationPlan,{sceneId:current,queue:ids,isCurrent});window.immersiveDebug?.refreshDock(live());
   document.dispatchEvent(new CustomEvent('companion:presentation-skipped',{detail:{sceneId:current,queue:ids,presentationPlan,scope:'presentation-only',gameEffectsApplied:false}}));
   notify(initialSkip?.continuingInitialAction?'开场已跳过，继续行动「被困于此」。':initialSkip?.continuingInitialPresentation?'本节已跳过，继续本幕尚未演出的起始剧情与卡牌。':initialSkip?.handled?'已停留本节末镜；线下效果仍由你确认。':'已停留本节末镜；后续合法衔接与线下结算选项保留。');
  }finally{skipping=false;refresh()}
 };
 document.addEventListener('companion:sequence-settled',refresh);
 document.addEventListener('fullscreenchange',refresh);new ResizeObserver(refresh).observe(screen);
 setInterval(refresh,180);refresh();
 window.presentationControlsDebug={get visible(){return !host.hidden},get flow(){return host.classList.contains('is-flow')},skip:()=>button.click()};
})();
