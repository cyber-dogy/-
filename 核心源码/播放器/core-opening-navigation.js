'use strict';
// Presentation navigation is separate from act/agenda payment and world state.
(()=>{
 const P=window.coreProgression,screen=document.querySelector('.screen'),dock=window.immersiveDebug?.dock;if(!P||!screen||!dock)return;
 const PROLOGUE='web:scenario:core_prologue:step:prologue:text',OPENING='web:scenario:torch:step:prologue:text',STUDY='room:core:01111:flavor';
 const footer=document.createElement('section');footer.className='core-scene-footer';footer.setAttribute('aria-label','剧情与任务操作');
 const lower=document.createElement('div');lower.className='core-scene-footer-lower';const skipSlot=document.createElement('div');skipSlot.className='core-scene-skip';
 const nav=document.createElement('nav');nav.className='core-presentation-nav';nav.setAttribute('aria-label','演绎场景导航，不改变行动密谋进度');
 const previous=document.createElement('button'),next=document.createElement('button');previous.id='previousPresentation';next.id='nextPresentation';previous.type=next.type='button';nav.append(previous,next);lower.append(skipSlot,nav);footer.append(dock,lower);
 screen.classList.add('core-navigation-active');let navigating=false;
 function getFooterActions(s){
  const ch=s.chapter==='core_prologue'?'torch':s.chapter;if(!P.config[ch])return P.getFooterActions(s.chapter);
  const c=P.getChapter(ch),actions=s.chapter==='core_prologue'?[]:P.getFooterActions(ch);
  // Initial storytelling offers only its real start/resume/entry; axes stay independent but hidden.
  const waitingForInitialCards=!c.initialized||!!c.initialReadPending?.length;
  const waitingForStudy=P.hasPendingInitialStudy(ch);
  const visible=actions.filter(action=>action.kind!=='axis-waiting'&&(!(waitingForInitialCards||waitingForStudy)||!action.axis)).map(action=>ch==='torch'&&action.kind==='initial-resume'?{...action,label:'继续「被困于此」'}:action);
  if(s.chapter!=='core_prologue'&&waitingForStudy&&!c.initialReadPending?.length)visible.push({id:'enter-initial-study',kind:'initial-study',label:c.initialStudy?.active?'书房入场中':'进入书房',disabled:c.initialStudy?.active===true,execute:()=>P.enterInitialStudy(ch)});
  return visible;
 }
 function initialStudyNavigationReady(){const c=P.getChapter('torch');return !!c.initialized&&!c.initialReadPending?.length&&(!c.initialStudy||['natural-ended','explicitly-skipped-initial'].includes(c.initialStudy.coverage?.reason))&&canEnterLocation(STUDY,{silent:true})}
 function targets(){const s=live();if(s?.campaign!=='core')return null;
  if(s.id===PROLOGUE)return {next:OPENING,nextLabel:'下一幕',nextTitle:'进入《聚集于此》正式开场；首次完整开场才初始化起始卡'};
  if(s.id===OPENING)return {previous:PROLOGUE,next:initialStudyNavigationReady()?STUDY:null,nextLabel:'下一幕',nextTitle:'仅切换书房演出；不将中断的开场算完成，不改变实牌进度'};
  if(s.chapter==='torch')return {previous:OPENING,previousTitle:'重播正式开场；不回退已推进的实牌',next:null};
  return null;
 }
 async function go(id){if(!id||navigating)return;if(id===STUDY&&!initialStudyNavigationReady()){if(canEnterLocation(STUDY,{silent:false}))notify('请先完成正式开场与起始卡演出，或使用“跳过剧情”完成本章演绎初始化。');return {status:'study-navigation-unavailable'}}navigating=true;try{
  // The trusted lexical gate holds the original voice/queue until preparation commits.
  if(id===OPENING&&!P.getChapter('torch').initialized)await P.startChapter('torch',OPENING);
  else await window.directorDebug.playBranch(id,{intent:'presentation-navigation',forceNarration:true});
 }finally{navigating=false;refresh()}}
 previous.onclick=()=>go(previous.dataset.target);next.onclick=()=>go(next.dataset.target);
 function placeSkip(host){if(host.parentElement!==skipSlot)skipSlot.append(host);host.classList.remove('is-flow');host.style.removeProperty('top');return true}
 function refresh(){
  const s=live(),t=targets();screen.classList.toggle('core-prologue-view',s?.id===PROLOGUE);nav.hidden=!t;for(const [button,key,label]of [[previous,'previous','上一幕'],[next,'next','下一幕']]){const id=t?.[key];button.textContent=label;button.dataset.target=id||'';button.disabled=!id||navigating;button.title=t?.[key+'Title']||'仅切换剧情演出，不执行桌游结算';button.hidden=!id}
  const full=document.fullscreenElement===screen;footer.classList.toggle('is-fullscreen',full);
  if(footer.parentElement!==screen)screen.append(footer)
  if(!window.CinematicControlLayout){const h=Math.max(96,Math.ceil(footer.getBoundingClientRect().height)),value=h+'px';if(screen.style.getPropertyValue('--core-footer-height')!==value)screen.style.setProperty('--core-footer-height',value)}
  const host=document.querySelector('.story-skip-slot');if(host)placeSkip(host);
 }
 // Independent room framing: keep the five-person movie intact and use evidence desk for the room hold.
 const room=window.STORYBOARD_DATA?.scenes?.[STUDY];if(room){room.backgroundAssetId='env_core_study_trapped_search';room.characterAssetIds=[];room.optionalCharacterAssetIds=[];
  for(const beat of room.beats||[]){beat.backgroundAssetId='env_core_study_trapped_search';beat.characterAssetIds=[];beat.optionalCharacterAssetIds=[];beat.camera={...beat.camera,loopForRoom:true,type:'slow_push',focusPoint:{x:.62,y:.46}};for(const shot of beat.shotCues||[]){shot.backgroundAssetId=shot.bgAsset='env_core_study_trapped_search';shot.characterAssetIds=[];shot.characterAssets=[];shot.optionalCharacterAssetIds=[];shot.camera={...shot.camera,loopForRoom:true,type:'slow_push',focusPoint:{x:.62,y:.46}}}}
 }
 function coveredRoom(id){return id===STUDY&&['natural-ended','explicitly-skipped-initial'].includes(P.getChapter('torch').initialStudy?.coverage?.reason)}
 function canEnterLocation(id,options={}){const target=scene(id),c=P.getChapter('torch');
  if(target?.campaign!=='core'||target.chapter!=='torch'||target.kind!=='room')return true;
  const parlor=window.CoreParlorRevealPolicy;if(parlor?.blocks(id)){if(!options.silent)notify('客厅被屏障封锁：只能按行动2背面的主线揭示，不能主动翻开。可查看未揭示面。');return false}if(parlor?.isBack(id))return true;
  const act=c.initialized?c.axes.act?.cardId:null;
  if(act==='01108'&&target.cardId!=='01111'){if(!options.silent)notify('被困于书房：行动1尚未推进。请先按实体条件推进；卡文/分镜预览仍可查看。');return false}
  const removed=act==='01108'?false:['01109','01110'].includes(act)||window.coreLinkage?.getSnapshot()?.locationStates?.['01111']?.removed===true;
  if(target.cardId==='01111'&&removed){if(!options.silent)notify('书房已按01108B移除，不能返回。可查看旧卡文/过场；重开或明确恢复到行动1才能重新进入。');return false}
  return true;
 }
 const mist=document.createElement('div');mist.className='core-hall-entry-mist';mist.hidden=true;screen.append(mist);let mistSerial=0;
 document.addEventListener('companion:sequence-settled',()=>{mistSerial++;mist.hidden=true});document.addEventListener('companion:newgame',()=>{mistSerial++;mist.hidden=true});
 const previousEnter=enter;enter=async function(){if(!canEnterLocation(S.selected,{intent:'room-entry'}))return false;const result=await previousEnter();if(!result)return result;
  const p=P.getChapter('torch').pending;if(S.live!=='room:core:01112:flavor'||p?.cardId!=='01108'||p.phase!=='presentation'||window.coreLinkage.mode==='off')return result;
  const serial=++mistSerial,request=cueRequest,queueToken=window.directorDebug.state.token,start=performance.now();mist.hidden=false;
  while(performance.now()-start<1100){if(serial!==mistSerial||request!==cueRequest||queueToken!==window.directorDebug.state.token){mist.hidden=true;return false}const t=(performance.now()-start)/1100;mist.style.opacity=String(.62*(1-t)*(1-t));await new Promise(r=>setTimeout(r,25))}
  mist.hidden=true;return result;
 };if($('enter'))$('enter').onclick=()=>enter();
 function prepareMechanicalAction(action,chapter){
  if(action.disabled||P.busy)return false;
  if(action.kind==='start'&&window.directorDebug.hasPreEntryGate?.('core-chapter-preparation'))return true;
  if(S.voice==='playing'||S.voice==='paused'||window.directorDebug.state.ids.length){
   window.directorDebug.cancelQueue('explicit-progression-input');cueRequest++;voiceStop();effectEpoch++;window.stopPhoneEffect?.();for(const n of effectNodes){try{n.stop()}catch{}}effectNodes=[];S.fx=null;
  }return true;
 }
 window.coreOpeningNavigation={prepareMechanicalAction,getFooterActions,placeSkip,refresh,go,footer,nav,studySceneId:STUDY,canEnterLocation,coveredRoom,skipEnvironmentQueue:(id,q)=>id===STUDY&&q.environmentOnlyIds?.has(id)&&P.hasPendingInitialStudy('torch')&&q.intent!=='initial-study-followup'&&window.coreLinkage.mode!=='verified-auto'};
 document.addEventListener('fullscreenchange',refresh);document.addEventListener('companion:progression-change',refresh);document.addEventListener('companion:sequence-settled',refresh);new ResizeObserver(refresh).observe(screen);setInterval(refresh,180);refresh();window.immersiveDebug.refreshDock(live()||selected());
})();
