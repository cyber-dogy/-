(()=>{
 const b=document.createElement('button');b.id='restartGame';b.textContent='↻ 重开本局';b.title='清空本局已播记录与场景状态，保留队伍，回到本章开场';document.querySelector('.headtools').insertBefore(b,$('settingsButton'));
 function openingFor(chapter,campaign=S.campaign){const starts={core_prologue:'web:scenario:core_prologue:step:prologue:text',torch:'web:scenario:torch:step:prologue:text',tentacles:'web:scenario:tentacles:step:intro:text'};
  if(campaign==='core'&&chapter==='arkham'){
   const valid=id=>/^web:scenario:arkham:step:intro_[12]:text$/.test(id||'');
   const recorded=window.coreProgression?.getChapter('arkham')?.openingId;
   if(valid(recorded))return scene(recorded);
   const actual=live()||selected(),queue=directorDebug.state;
   if(actual?.campaign==='core'&&actual.chapter==='arkham'){
    if(valid(actual.id))return scene(actual.id);
    if(queue.ids?.includes(actual.id)&&valid(queue.ids[0]))return scene(queue.ids[0]);
   }
   return null; // Heard previews are not an authoritative campaign branch.
  }
  return (campaign==='core'?scene(starts[chapter]):null)||allScenes().find(s=>s.campaign===campaign&&s.chapter===chapter&&s.kind==='story')||null;
 }
 const KEY='arkham-restart-title-v1',screen=document.querySelector('.screen');
 const startButton=document.createElement('button');startButton.id='restartTitleStart';startButton.type='button';startButton.className='restart-title-start';startButton.textContent='开始';startButton.hidden=true;screen.append(startButton);
 let restarting=false,serial=0,state={waiting:false,target:null,starting:false};
 try{const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');if(saved?.version===1&&saved.waiting&&saved.target)state={waiting:true,target:saved.target,starting:false}}catch{}
 function save(){try{if(state.waiting)sessionStorage.setItem(KEY,JSON.stringify({version:1,waiting:true,target:state.target}));else sessionStorage.removeItem(KEY)}catch{}}
 function paintTitleState(){screen.classList.toggle('restart-title-standby',state.waiting);startButton.hidden=!state.waiting;startButton.disabled=state.starting;startButton.title=state.target?.librarySelection?'开始所选片段；本幕准备仍由原章节入口核验':state.target?.openingId?'开始本章正式开场，不改变已选声音和联动偏好':'开始本章；未知开场路线由你按战役日志核对'}
 function clearDisplay(){S.live=null;S.selected=null;S.subtitle='';S.fx=null;S.liveStart=performance.now();const T=window.storyboardDebug?.state;if(T){T.visual=null;T.previous=null;T.scenePrevious=null;T.sceneKey='';T.shotKey='';T.manual=null;T.presentationHold=null;T.pendingFx=[]}if($('liveName'))$('liveName').textContent='待开始';inspector();list()}
 function blockWaiting(){if(!state.waiting)return false;notify('本局已回到标题，点击画面中的“开始”进入剧情。');return true}
 const baseBranch=directorDebug.playBranch,baseSequence=directorDebug.playSequence,baseNarrate=narrate,baseEnter=enter;
 directorDebug.playBranch=function(id,options){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseBranch.call(this,id,options)};
 directorDebug.playSequence=function(ids,options){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseSequence.call(this,ids,options)};
 narrate=function(){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseNarrate()};$('narrate').onclick=()=>narrate();
 enter=async function(){if(blockWaiting())return false;return baseEnter()};if($('enter'))$('enter').onclick=()=>enter();
 // Native tree cues use a lexical director function; stop them before that call while waiting.
 function selectStandbyCue(id){
  if(!state.waiting)return{status:'not-waiting'};if(S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return{status:'active-session'};
  const cue=scene(id);if(!cue||!cue.campaign||cue.campaign==='*'){notify('此片段的章节源尚未就绪，请保留待开始状态。');return{status:'missing-source-cue'};}
  const paper=directorDebug.getPaperSidebarEntry?.(cue);if(paper&&paper.status!=='preparation-required'){notify('本幕布置尚未就绪，请稍后重试。');return paper;}const selectedId=paper?paper.openingId:cue.id;
  S.campaign=cue.campaign;S.chapter=cue.chapter;S.selected=selectedId;$('campaign').value=S.campaign;chapters();$('chapter').value=S.chapter;
  const target={campaign:cue.campaign,chapter:cue.chapter,openingId:selectedId,librarySelection:!paper};
  serial++;state={waiting:true,target,starting:false};S.selected=selectedId;S.kind='all';inspector();list();if(typeof safeStorage==='function')safeStorage();save();paintTitleState();notify(paper?'本幕尚未布置。点击画面中的“开始”先确认布置，再进入本章开场。':'已选择此片段。点击画面中的“开始”后才播放；不会自动登记纸面结果。');return{status:'selected-standby-cue',target:target?{...target}:null,mediaStarted:false,gameFactsChanged:false};
 }
 document.addEventListener('click',event=>{if(!state.waiting)return;const cue=event.target.closest('.library .cue-button');if(!cue)return;event.preventDefault();event.stopImmediatePropagation();const id=cue.dataset.sceneId;if(!id){notify('片段源标记尚未就绪，请刷新后再选择。');return;}selectStandbyCue(id);},true);

 function selectedStartTarget(explicit){
  if(explicit){const source=explicit.openingId?scene(explicit.openingId):null;if(source&&(source.campaign!==explicit.campaign||source.chapter!==explicit.chapter))return null;return source||explicit.campaign==='core'&&explicit.chapter==='arkham'?{...explicit}:null;}
  const campaign=S.campaign,chosen=selected(),chosenInCampaign=chosen?.campaign===campaign;
  if(state.waiting&&state.target?.librarySelection&&chosenInCampaign&&chosen.id===state.target.openingId&&chosen.chapter===state.target.chapter)return{...state.target};
  let chapter=S.chapter&&S.chapter!=='all'?S.chapter:chosenInCampaign?chosen.chapter:state.waiting&&state.target?.campaign===campaign?state.target.chapter:null;
  if(!chapter)chapter=allScenes().find(s=>s.campaign===campaign&&s.kind==='story')?.chapter;
  if(!chapter)return null;const opening=openingFor(chapter,campaign);
  return opening?{campaign,chapter,openingId:opening.id}:campaign==='core'&&chapter==='arkham'?{campaign,chapter,openingId:null}:null;
 }
 function sameTarget(a,b){return !!a&&!!b&&a.campaign===b.campaign&&a.chapter===b.chapter&&a.openingId===b.openingId;}
 function syncWaitingSelection(){if(!state.waiting||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return;const target=selectedStartTarget();if(!sameTarget(target,state.target)){serial++;state={waiting:true,target,starting:false};save();paintTitleState();}}
 document.addEventListener('change',event=>{if(['campaign','chapter'].includes(event.target?.id))syncWaitingSelection();});
 let packageFailureMessage='';
 async function packageAllowed(campaign){packageFailureMessage='';if(window.AHLocalPacks){let timer;try{await Promise.race([window.AHLocalPacks.refresh({campaign}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('本机资源仍在核对，请稍后再点开始；已保存内容保留。')),20000)})])}finally{clearTimeout(timer)}const access=window.AHLocalPacks.access?.(campaign);if(access?.allowed!==true){packageFailureMessage=access?.reason==='resource-operation-in-progress'?'资源任务正在处理，完成后再点开始；本局仍保留。':/framework|controller|runtime/.test(access?.reason||'')?'离线播放器尚未就绪，请返回主菜单检查播放器更新。':window.AHLocalPacks.get(campaign)?.detail||'请先补齐当前战役需要的资源。';if(access?.reason!=='resource-operation-in-progress')window.AHLocalPacks.guide?.(campaign);return false;}}else if(window.AHPacks&&window.AHPacks.canPlay(campaign)!==true)return false;return true;}

 async function launch(id,explicitPaperChapter=null){
  if(!state.waiting||state.starting)return {status:'not-waiting'};
  if(S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return {status:'active-session'};
  const target=scene(id),selection=selectedStartTarget();
  if(!target||!selection||target.campaign!==selection.campaign||target.chapter!==selection.chapter||selection.openingId&&selection.openingId!==id){notify('所选章节已改变，请保留待开始状态并重新选择。');return {status:'selected-opening-mismatch'};}
  const own=++serial;state.starting=true;paintTitleState();
  try{
   if(!await packageAllowed(target.campaign)){if(own===serial){state.starting=false;paintTitleState();notify(packageFailureMessage||'当前战役资源暂未就绪，请核对后重试。');}return {status:'package-not-installed'};}
   if(own!==serial||!sameTarget(selection,selectedStartTarget())||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length){if(own===serial){state.starting=false;syncWaitingSelection();paintTitleState();}return {status:'stale-selected-opening'};}
   state.waiting=false;save();paintTitleState();S.campaign=target.campaign;S.chapter=target.chapter;S.selected=id;$('campaign').value=S.campaign;chapters();$('chapter').value=S.chapter;inspector();list();
   if(target.campaign==='dwl'&&target.chapter==='where_doom_awaits'&&id==='web:scenario:where_doom_awaits:step:prologue:text'&&(explicitPaperChapter==='where_doom_awaits'||selection.librarySelection!==true)){const p=window.DoomNativeInitialBridge?.request?.();if(!p)throw Error('complete-Doom-source-entry-required');void Promise.resolve(p).catch(e=>notify('本章纸面开场已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:'where_doom_awaits'}}if(target.campaign==='dwl'&&target.chapter==='undimensioned_and_unseen'&&id==='web:scenario:undimensioned_and_unseen:step:prologue:text'&&(explicitPaperChapter==='undimensioned_and_unseen'||selection.librarySelection!==true)){const p=window.UnseenNativeInitialBridge?.request?.();if(!p)throw Error('complete-Unseen-source-entry-required');void Promise.resolve(p).catch(e=>notify('本章纸面开场已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:'undimensioned_and_unseen'}}if(target.campaign==='dwl'&&target.chapter==='lost_in_time_and_space'&&id==='web:scenario:lost_in_time_and_space:step:prologue:text'&&(explicitPaperChapter==='lost_in_time_and_space'||selection.librarySelection!==true)){const p=window.LostNativeInitialBridge?.request?.();if(!p)throw Error('complete-Lost-source-entry-required');void Promise.resolve(p).catch(e=>notify('本章纸面开场已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:'lost_in_time_and_space'}}if(target.campaign==='dwl'&&target.chapter==='the_house_always_wins'&&id===window.DWLFollowingEntryData?.house?.entry&&typeof window.DWLFollowingEntry?.requestHouseOpening==='function'){const pending=window.DWLFollowingEntry.requestHouseOpening();void Promise.resolve(pending).catch(e=>notify('百赌开场与布置已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:'the_house_always_wins'}}if(target.campaign==='dwl'&&['armitages_fate','dwl_interlude2'].includes(target.chapter)){const entry=target.chapter==='armitages_fate'?window.DWLFollowingEntry:window.DWLSurvivorsNative;if(typeof entry?.requestCurrentChapter!=='function')throw Error('current-interlude-log-setup-required');void Promise.resolve(entry.requestCurrentChapter()).then(result=>{if(['cancelled','stale','stale-pre-entry-ticket','pre-entry-cancelled'].includes(result?.status)&&own===serial&&!S.live&&!['playing','paused'].includes(S.voice)&&!directorDebug.state.ids.length){state.waiting=true;state.starting=false;save();paintTitleState();notify('本章日志尚未确认。可重新开始核对，或从侧栏选择其他章节。')}}).catch(e=>notify('本章实际日志设置已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:target.chapter}}const voiceAtLaunch=S.voiceToken,liveAtLaunch=S.liveStart,queueAtLaunch=directorDebug.state.token;
   const result=await directorDebug.playBranch(id,{intent:selection.librarySelection?'library-selection':'chapterStart'});
   if(own===serial){state.starting=false;
    if(result?.status==='cancelled'&&result.gateResult?.status==='cancelled'&&!state.waiting&&S.selected===id&&sameTarget(selection,selectedStartTarget())&&!S.live&&!['playing','paused'].includes(S.voice)&&S.voiceToken===voiceAtLaunch&&S.liveStart===liveAtLaunch&&directorDebug.state.token===queueAtLaunch&&!directorDebug.state.ids.length&&!directorDebug.state.busy&&!directorDebug.getPreEntryGateStatus?.().active&&!window.SceneDecision?.open){
     state={waiting:true,target:{...selection},starting:false};save();paintTitleState();notify('本幕准备已取消。点击画面中的“开始”可重新核对布置，或选择其他章节。');
    }
   }return result;
  }catch(error){if(own===serial){state.waiting=true;state.starting=false;save();clearDisplay();paintTitleState();notify('本章开场暂未能开始，可稍后重试：'+error.message);}return {status:'start-failed'};}
 }

 function start(){if(!state.waiting||state.starting)return;if(window.SceneDecision?.open)return;syncWaitingSelection();const t=state.target;if(t?.openingId)return launch(t.openingId);if(t?.campaign==='core'&&t.chapter==='arkham')return window.SceneDecision?.show({chapter:'arkham',title:'选择本章开场',message:'按真实战役日志选一条开场；共同段随后继续。',buttons:[{label:'丽塔找到了其他人（开场1）',select:()=>launch('web:scenario:arkham:step:intro_1:text')},{label:'原宅邸一行（开场2）',select:()=>launch('web:scenario:arkham:step:intro_2:text')}]});notify('当前章节没有已核对的开场源，请先从现有章节列表选择。')}
 async function restart(){if(restarting||state.waiting)return {status:'already-at-title'};restarting=true;b.disabled=true;b.setAttribute('aria-busy','true');try{const actualLive=live(),chosen=selected(),current=actualLive?.campaign&&actualLive.campaign!=='*'?actualLive:chosen?.campaign===S.campaign?chosen:null,campaign=current?.campaign&&current.campaign!=='*'?current.campaign:S.campaign;let chapter=current?.campaign&&current.campaign!=='*'?current.chapter:S.chapter;if(!current&&(!chapter||chapter==='all'||!allScenes().some(s=>s.campaign===campaign&&s.chapter===chapter)))chapter=allScenes().find(s=>s.campaign===campaign&&s.kind==='story')?.chapter||chapter;if(campaign==='core'&&!['core_prologue','torch','arkham','tentacles'].includes(chapter))chapter='core_prologue';const opening=openingFor(chapter,campaign);const target={campaign,chapter,openingId:opening?.id||null};try{sessionStorage.setItem('arkham-before-restart',JSON.stringify({at:Date.now(),campaign,chapter,heard:[...directorDebug.heard],cast:window.sessionCastDebug?.state,map:window.sceneMapDebug?.state}))}catch{}
  serial++;stopAll();window.SceneDecision?.close('newgame');state={waiting:true,target,starting:false};clearDisplay();document.dispatchEvent(new CustomEvent('companion:newgame',{detail:{keepTeam:true,campaign,chapter}}));S.campaign=campaign;$('campaign').value=campaign;S.chapter=chapter;chapters();inspector();list();save();paintTitleState();notify('本局记录已重置。点击“开始”进入本章开场。');return {status:'title-ready',target}
 }finally{restarting=false;b.disabled=false;b.removeAttribute('aria-busy')}}
 b.title='清空本局记录并回标题，保留队伍和偏好；点击开始后才进入本章开场';b.onclick=restart;startButton.onclick=start;
 if(state.waiting){clearDisplay();paintTitleState();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(state.waiting){clearDisplay();paintTitleState()}},{once:true})}
 function prepareStart(target){
  if(state.starting||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return {status:'active-session'};
  const chosen=selectedStartTarget(target);if(!chosen)return {status:'missing-opening'};
  const wasWaiting=state.waiting;serial++;state={waiting:true,target:{...chosen},starting:false};if(!wasWaiting)clearDisplay();else if(S.live==null){S.subtitle='';S.fx=null;}save();paintTitleState();return {status:'title-ready',target:state.target};
 }

 // Explicit paper-start button shares the existing title/package/stale-selection launch path.
 function startPaperChapter(target){
  if(!state.waiting||state.starting)return Promise.resolve({status:'not-waiting'});
  const keys={extracurricular_activity:'dwl-extra-initial-table',the_miskatonic_museum:'dwl-museum-initial-table',essex_county_express:'dwl-essex-initial-table',blood_on_the_altar:'dwl-blood-initial-table',undimensioned_and_unseen:'dwl-unseen-initial-table',where_doom_awaits:'dwl-doom-initial-table',lost_in_time_and_space:'dwl-lost-initial-table'},chapter=target?.chapter,id='web:scenario:'+chapter+':step:prologue:text',current=selectedStartTarget(),source=scene(id);
  if(target?.campaign!=='dwl'||!keys[chapter]||target.openingId!==id||current?.campaign!=='dwl'||current.chapter!==chapter||!source||source.campaign!=='dwl'||source.chapter!==chapter||!directorDebug.hasPreEntryGate(keys[chapter])||window.SceneDecision?.open)return Promise.resolve({status:'blocked',reason:'explicit-current-paper-chapter-title-required'});
  const prepared=prepareStart({campaign:'dwl',chapter,openingId:id});if(prepared.status!=='title-ready')return Promise.resolve(prepared);
  return launch(id,['undimensioned_and_unseen','where_doom_awaits','lost_in_time_and_space'].includes(chapter)?chapter:null);
 }

 function leaveStandbyForCampaign(campaign){if(!state.waiting||state.target?.campaign===campaign)return true;if(state.starting||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return false;serial++;state={waiting:false,target:null,starting:false};save();paintTitleState();return true}
 window.restartGameDebug={restart,openingFor,selectStandbyCue,selectedStartTarget,syncWaitingSelection,start,prepareStart,startPaperChapter,leaveStandbyForCampaign,get standby(){return state.waiting},get starting(){return state.starting},get target(){return state.target?{...state.target}:null}};
})();
