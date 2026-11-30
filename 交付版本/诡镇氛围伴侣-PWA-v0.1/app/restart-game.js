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
 function paintTitleState(){screen.classList.toggle('restart-title-standby',state.waiting);startButton.hidden=!state.waiting;startButton.disabled=state.starting;startButton.title=state.target?.openingId?'开始本章正式开场，不改变已选声音和联动偏好':'开始本章；未知开场路线由你按战役日志核对'}
 function clearDisplay(){S.live=null;S.selected=null;S.subtitle='';S.fx=null;S.liveStart=performance.now();const T=window.storyboardDebug?.state;if(T){T.visual=null;T.previous=null;T.scenePrevious=null;T.sceneKey='';T.shotKey='';T.manual=null;T.presentationHold=null;T.pendingFx=[]}if($('liveName'))$('liveName').textContent='待开始';inspector();list()}
 function blockWaiting(){if(!state.waiting)return false;notify('本局已回到标题，点击画面中的“开始”进入剧情。');return true}
 const baseBranch=directorDebug.playBranch,baseSequence=directorDebug.playSequence,baseNarrate=narrate,baseEnter=enter;
 directorDebug.playBranch=function(id,options){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseBranch.call(this,id,options)};
 directorDebug.playSequence=function(ids,options){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseSequence.call(this,ids,options)};
 narrate=function(){if(blockWaiting())return Promise.resolve({status:'awaiting-title-start'});return baseNarrate()};$('narrate').onclick=()=>narrate();
 enter=async function(){if(blockWaiting())return false;return baseEnter()};if($('enter'))$('enter').onclick=()=>enter();
 // Native tree cues use a lexical director function; stop them before that call while waiting.
 document.addEventListener('click',event=>{if(!state.waiting||!event.target.closest('.library .cue-button'))return;event.preventDefault();event.stopImmediatePropagation();blockWaiting()},true);
 async function launch(id){if(!state.waiting||state.starting)return {status:'not-waiting'};const target=scene(id);if(!target){notify('本章开场源尚未就绪，请保留待开始状态。');return {status:'missing-opening'}}const own=++serial;state.starting=true;state.waiting=false;save();paintTitleState();S.selected=id;inspector();list();try{const result=await directorDebug.playBranch(id,{intent:'chapterStart'});if(own===serial)state.starting=false;return result}catch(error){if(own===serial){state.waiting=true;state.starting=false;save();clearDisplay();paintTitleState();notify('本章开场暂未能开始，可稍后重试：'+error.message)}return {status:'start-failed'}}}
 function start(){if(!state.waiting||state.starting)return;if(window.SceneDecision?.open)return;const t=state.target;if(t?.openingId)return launch(t.openingId);if(t?.campaign==='core'&&t.chapter==='arkham')return window.SceneDecision?.show({chapter:'arkham',title:'选择本章开场',message:'按真实战役日志选一条开场；共同段随后继续。',buttons:[{label:'丽塔找到了其他人（开场1）',select:()=>launch('web:scenario:arkham:step:intro_1:text')},{label:'原宅邸一行（开场2）',select:()=>launch('web:scenario:arkham:step:intro_2:text')}]});notify('当前章节没有已核对的开场源，请先从现有章节列表选择。')}
 async function restart(){if(restarting||state.waiting)return {status:'already-at-title'};restarting=true;b.disabled=true;b.setAttribute('aria-busy','true');try{const current=live()||selected(),campaign=current?.campaign&&current.campaign!=='*'?current.campaign:S.campaign;let chapter=current?.campaign&&current.campaign!=='*'?current.chapter:S.chapter;if(campaign==='core'&&!['core_prologue','torch','arkham','tentacles'].includes(chapter))chapter='core_prologue';const opening=openingFor(chapter,campaign);const target={campaign,chapter,openingId:opening?.id||null};try{sessionStorage.setItem('arkham-before-restart',JSON.stringify({at:Date.now(),campaign,chapter,heard:[...directorDebug.heard],cast:window.sessionCastDebug?.state,map:window.sceneMapDebug?.state}))}catch{}
  serial++;stopAll();window.SceneDecision?.close('newgame');state={waiting:true,target,starting:false};clearDisplay();document.dispatchEvent(new CustomEvent('companion:newgame',{detail:{keepTeam:true,campaign,chapter}}));S.campaign=campaign;$('campaign').value=campaign;S.chapter=chapter;chapters();inspector();list();save();paintTitleState();notify('本局记录已重置。点击“开始”进入本章开场。');return {status:'title-ready',target}
 }finally{restarting=false;b.disabled=false;b.removeAttribute('aria-busy')}}
 b.title='清空本局记录并回标题，保留队伍和偏好；点击开始后才进入本章开场';b.onclick=restart;startButton.onclick=start;
 if(state.waiting){clearDisplay();paintTitleState();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(state.waiting){clearDisplay();paintTitleState()}},{once:true})}
 function prepareStart(target){
  if(state.waiting){paintTitleState();return {status:'title-ready',target:state.target}}
  if(state.starting||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return {status:'active-session'};
  const chosen=target||{campaign:'core',chapter:'core_prologue',openingId:'web:scenario:core_prologue:step:prologue:text'};
  if(!scene(chosen.openingId))return {status:'missing-opening'};
  serial++;state={waiting:true,target:{...chosen},starting:false};clearDisplay();save();paintTitleState();return {status:'title-ready',target:state.target};
 }
 function leaveStandbyForCampaign(campaign){if(!state.waiting||state.target?.campaign===campaign)return true;if(state.starting||S.live||['playing','paused'].includes(S.voice)||directorDebug.state.ids.length)return false;serial++;state={waiting:false,target:null,starting:false};save();paintTitleState();return true}
 window.restartGameDebug={restart,openingFor,start,prepareStart,leaveStandbyForCampaign,get standby(){return state.waiting},get starting(){return state.starting},get target(){return state.target?{...state.target}:null}};
})();
