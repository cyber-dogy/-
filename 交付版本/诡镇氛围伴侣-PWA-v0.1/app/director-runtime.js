'use strict';
(()=>{
 const R=window.DIRECTOR_DATA||{sceneMeta:{},chapters:{},coreHints:{}};
 const oldList=list,oldInspector=inspector,coreNarrate=narrate,coreStop=stopAll;
 const Q={token:0,ids:[],index:0,started:false,busy:false,forceNarration:false,completion:null,onSceneComplete:null,environmentOnlyIds:new Set()};const queueResolvers=new Map();
 const heardKey='arkham-played-this-game-v1';let heard=new Set();try{heard=new Set(JSON.parse(sessionStorage.getItem(heardKey)||'[]'))}catch{}
 function saveHeard(){try{sessionStorage.setItem(heardKey,JSON.stringify([...heard]))}catch{}}
 function resetPlayed(){stopAll();heard.clear();saveHeard();updateSummary();notify('新局已开始：场景旁白会在首次入场时播放。')}
 document.addEventListener('companion:newgame',resetPlayed);

 const groups=[['story','开场与幕间'],['room','地点与房间'],['arrival','人物与怪物登场'],['act','行动线'],['agenda','密谋线'],['event','其它事件'],['ending','结局与分支']];
 function label(s){return s.title.replace(/ · (聚集于此|午夜假面|地底噬魔)$/,'')}
 function stageAndPlay(s){S.selected=s.id;S.chapter=s.chapter;$('chapter').value=s.chapter;S.kind='all';S.search='';$('search').value='';inspector();list();return playBranch(s.id)}
 function treeAxis(s){const mapped=R.sceneMeta[s.id]?.axis;if(mapped)return mapped;const cardId=s.cardId||s.id.match(/^web:card:([^:]+):/)?.[1],type=window.CAMPAIGN_CARD_HINTS?.[s.campaign]?.[cardId]?.type;return ['act','agenda'].includes(type)?type:s.kind}
 function renderTree(){const host=$('directorTree');if(!host)return;
  const open=new Set([...host.querySelectorAll('details[open]')].map(e=>e.dataset.chapter));
  const items=allScenes().filter(s=>s.campaign===S.campaign);host.replaceChildren();
  const chapters=R.chapters[S.campaign]||[];
  for(const chapter of chapters){const scenes=items.filter(s=>s.chapter===chapter.id);if(!scenes.length)continue;
   const node=document.createElement('details');node.className='chapter-node';node.dataset.chapter=chapter.id;
   node.open=open.has(chapter.id)||!open.size&&(selected()?.chapter===chapter.id||chapter===chapters[0]);
   const heading=document.createElement('summary');heading.textContent=chapter.title;node.append(heading);
   if(S.campaign==='core'&&R.coreHints[chapter.id]){const hint=document.createElement('p');hint.className='chapter-hint';hint.textContent=R.coreHints[chapter.id];node.append(hint)}
   for(const [axis,title] of groups){const matches=scenes.filter(s=>treeAxis(s)===axis);if(!matches.length)continue;
    const section=document.createElement('details');section.className='scene-group';section.open=axis==='story'||matches.some(s=>s.id===S.selected);const h=document.createElement('summary');h.textContent=title;section.append(h);
    for(const s of matches){const b=document.createElement('button');b.className='cue-button'+(s.id===S.selected?' active':'');b.textContent=label(s);const meta=document.createElement('small');meta.textContent=s.playMode==='arrival'?'沿用房间 · 角色与登场音效':s.kind==='room'?'环境停留 · 点击入场':s.audioComplete?'点击播放 · 结束后保留背景':'素材准备中 · 可先播放环境';b.append(meta);b.onclick=()=>stageAndPlay(s);section.append(b)}
    node.append(section);
   }host.append(node);
  }
  const custom=items.filter(s=>s.chapter==='custom');if(custom.length){const h=document.createElement('p');h.textContent='我的场景';host.append(h);for(const s of custom){const b=document.createElement('button');b.className='cue-button';b.textContent=s.title;b.onclick=()=>stageAndPlay(s);host.append(b)}}
 }
 function updateSummary(){const s=selected();if(!s)return;$('narrate').textContent=heard.has(s.id)?'↻ 重播所选旁白':'▶ 播放所选片段';const hint=s.routeNote&&!/含互斥|不同分支与结局/.test(s.routeNote)?s.routeNote:null;$('branchHint').textContent=hint||R.coreHints[s.chapter]||'按实体桌游进度选择场景与分支。';$('sceneMeta').textContent=s.kind==='room'?'环境停留 · 背景持续循环':'分镜随朗读运行 · 结束后保留背景';if(s.campaign==='core')$('sceneBadge').textContent=s.audioSource==='qwen3-tts'?'自制角色配音':s.audioComplete?'配音重制中 · 暂用原录音预览':'配音准备中';const results=$('searchResults');results.replaceChildren();if(S.search){const found=allScenes().filter(x=>(x.campaign===S.campaign||x.campaign==='*')&&(x.title+' '+x.text).toLowerCase().includes(S.search.toLowerCase())).slice(0,30);for(const item of found){const b=document.createElement('button');b.className='cue-button';b.textContent=item.title;b.onclick=()=>stageAndPlay(item);results.append(b)}}}
 list=function(){oldList();renderTree();updateSummary()};inspector=function(){oldInspector();updateSummary()};
 const campaignChange=$('campaign').onchange;$('campaign').onchange=()=>{campaignChange();const first=allScenes().find(s=>s.campaign===S.campaign&&s.kind==='story')||allScenes().find(s=>s.campaign===S.campaign);if(first){S.selected=first.id;inspector();list()}};
 function branchIds(id){if(/^web:scenario:arkham:step:intro_[12]:text$/.test(id))return[id,'web:scenario:arkham:step:intro_3:text'];return[id]}
 function cancelQueue(reason='cancelled'){const resolve=Q.completion,ids=[...Q.ids],index=Q.index;Q.token++;Q.ids=[];Q.started=false;Q.busy=false;Q.completion=null;Q.onSceneComplete=null;$('sequenceStatus').textContent='';const result={status:reason,ids,index};resolve?.(result);document.dispatchEvent(new CustomEvent('companion:sequence-settled',{detail:result}));return result}
 async function advanceQueue(token,reason='ended'){if(token!==Q.token)return;Q.busy=true;const callback=Q.onSceneComplete;try{await callback?.({sceneId:Q.ids[Q.index],index:Q.index,reason})}catch(error){cancelQueue('callback-error');notify(error.message);return}if(token!==Q.token)return;Q.busy=false;if(Q.index+1<Q.ids.length){Q.index++;return launch(token)}cancelQueue('completed');notify('本段已结束，背景持续播放。')}
 function beginSequence(ids,options={}){cancelQueue('superseded');const token=Q.token;Q.intent=options.intent||'';Q.presentationPlan=options.presentationPlan||null;Q.forceNarration=options.forceNarration===true;Q.environmentOnlyIds=new Set(options.environmentOnlyIds||[]);Q.ids=ids.filter(id=>!!scene(id));Q.index=0;Q.onSceneComplete=options.onSceneComplete||null;const completed=new Promise(resolve=>Q.completion=resolve);const started=Q.ids.length?launch(token).catch(error=>{cancelQueue('error');notify(error.message)}):Promise.resolve(cancelQueue('empty'));return {started,completed,token}}
 function playSequence(ids,options={}){if(ids.some(id=>window.coreOpeningNavigation?.canEnterLocation(id,options)===false))return Promise.resolve({status:'location-restricted',ids});return beginSequence(ids,options).completed}
 async function launch(token){if(token!==Q.token)return;const s=scene(Q.ids[Q.index]);if(!s){cancelQueue();return}if(window.coreOpeningNavigation?.skipEnvironmentQueue(s.id,Q))return advanceQueue(token,'policy-skipped');Q.started=false;Q.busy=true;S.selected=s.id;inspector();list();$('sequenceStatus').textContent=Q.ids.length>1?`本分支 ${Q.index+1}/${Q.ids.length}`:'';
  if(Q.environmentOnlyIds.has(s.id)){const entered=await enter();if(token!==Q.token)return;if(entered===false){cancelQueue('entry-cancelled');return}heard.add(s.id);saveHeard();Q.busy=false;return advanceQueue(token,'environment-only')}
  if(heard.has(s.id)&&!Q.forceNarration){await enter();if(token!==Q.token)return;Q.busy=false;return advanceQueue(token,'skipped-heard')}
  if(s.kind==='room'&&!s.audioComplete||!s.audioComplete&&!$('useSpeech').checked){await enter();Q.busy=false;if(token===Q.token){cancelQueue('unavailable');notify(s.kind==='room'?'环境已入场，将持续停留。':'画面与背景已入场，此段自制配音正在准备。')}return}
  await coreNarrate();if(token!==Q.token)return;Q.busy=false;Q.started=S.voice==='playing'||S.voice==='paused';if(Q.started){heard.add(s.id);saveHeard();updateSummary()}else{cancelQueue('start-failed');notify('此段配音未能启动，队列已停止；可重试当前待办。');return}
 }
 async function playBranch(id,options={}){if(window.coreOpeningNavigation?.canEnterLocation(id,options)===false)return {status:'location-restricted'};if(!options.forceNarration&&window.coreOpeningNavigation?.coveredRoom(id))options={...options,environmentOnlyIds:[id]};const target=scene(id);if(target?.playMode==='arrival'){const previous=live(),visual=window.storyboardDebug?.state.visual;S.overrides[id]={...S.overrides[id],ambient:$('ambience').value,music:$('music').value,arrivalBackgroundAssetId:visual?.backgroundAssetId||(previous?'existing_'+previous.art:null)}}let plan={ids:branchIds(id),...options};for(const resolver of queueResolvers.values()){const resolved=resolver({id,options,defaultIds:plan.ids});if(resolved)plan={...plan,...resolved}}return beginSequence(plan.ids,plan).started}
 narrate=function(){return playBranch(S.selected,{forceNarration:true})};$('narrate').onclick=()=>narrate();
 stopAll=function(){cancelQueue('stopped');coreStop()};$('stopAll').onclick=stopAll;
 $('stopVoice').onclick=()=>{cancelQueue();voiceStop();notify('配音已停止，背景保留。')};
 setInterval(()=>{if(!Q.ids.length||Q.busy)return;if(S.voice==='playing'||S.voice==='paused'){Q.started=true;return}if(!Q.started)return;const s=live();if(S.voiceIndex<voiceTracks(s).length){cancelQueue();return}
  advanceQueue(Q.token,'ended')
 },180);
 const dialog=$('settingsDialog'),titles={audio:'声音与音效',display:'画面与玩家屏幕',assets:'素材与保存'};
 function menu(){for(const p of dialog.querySelectorAll('.settings-panel'))p.hidden=true;$('settingsMenu').hidden=false;$('settingsBack').hidden=true;$('settingsTitle').textContent='设置'}
 $('settingsButton').onclick=()=>{menu();dialog.showModal()};$('settingsClose').onclick=()=>dialog.close();$('settingsBack').onclick=menu;
 dialog.addEventListener('click',e=>{const key=e.target.dataset.settings;if(!key)return;$('settingsMenu').hidden=true;$('settingsBack').hidden=false;$('settingsTitle').textContent=titles[key];$('settings'+key[0].toUpperCase()+key.slice(1)).hidden=false});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 let loading=false,pending=null;
 function refreshContent(){if(loading)return;loading=true;const script=document.createElement('script');script.src='role-narration.js?refresh='+Date.now();script.onload=()=>{pending=window.ROLE_NARRATION;loading=false;script.remove();applyPending()};script.onerror=()=>{loading=false;script.remove()};document.head.append(script)}
 function applyPending(){if(!pending||S.voice!=='idle'||Q.ids.length||window.SceneDecision?.open||document.querySelector('dialog[open]'))return;applyGeneratedNarration(pending);pending=null;list();inspector()}
 setInterval(()=>{applyPending();refreshContent()},45000);
 document.addEventListener('DOMContentLoaded',()=>renderTree(),{once:true});
 window.directorDebug={state:Q,playBranch,playSequence,registerQueueResolver:(key,fn)=>{queueResolvers.set(key,fn);return()=>queueResolvers.delete(key)},cancelQueue,renderTree,refreshContent,resetPlayed,get heard(){return new Set(heard)}};list();inspector();
})();
