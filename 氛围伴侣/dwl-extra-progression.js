'use strict';
// Explicit narration progress only. Never modifies physical cast, clues, doom or core rules.
(()=>{
 if(window.dwlExtraProgression)return;if(!window.DWL_ADVANCE_CONDITIONS||!window.directorDebug){window.dwlExtraProgressionLoadStatus='pending-condition-data-or-director';return}
 const KEY='arkham-dwl-extra-progress-v1',CAMPAIGN='dwl',CHAPTER='extracurricular_activity',OPEN='web:scenario:extracurricular_activity:step:prologue:text';
 const ACTS=['02045','02046','02047'],AGENDAS=['02042','02043','02044'];
 // Classification metadata only: 6 deck cards / 12 faces, never location/enemy goals.
 const meta=window.DIRECTOR_DATA.sceneMeta||(window.DIRECTOR_DATA.sceneMeta={});
 for(const [axisName,ids]of[['act',ACTS],['agenda',AGENDAS]])for(const [index,cardId]of ids.entries())for(const side of['flavor','back_flavor']){
  const id='web:card:'+cardId+':'+side;meta[id]={...(meta[id]||{}),campaign:CAMPAIGN,chapter:CHAPTER,cardId,axis:axisName,stage:index+1,face:side==='flavor'?'A':'B'};
 }
 const clone=x=>JSON.parse(JSON.stringify(x)),fresh=()=>({version:1,runId:'dwl-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),revision:0,order:'unknown',initialized:false,axes:{act:null,agenda:null},initialReadPending:[],pending:null,terminal:false,resolution:null,serial:0,ledger:[],history:[]});
 let state=fresh(),epoch=0,running=null,prompt=null;
 try{const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');if(saved?.version===1&&saved.axes&&['unknown','first','house-completed'].includes(saved.order))state={...state,...saved}}catch{}
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}};
 function changed(type,detail={}){state.revision++;state.history.push({type,at:Date.now(),...clone(detail)});if(state.history.length>100)state.history.splice(0,state.history.length-100);save();document.dispatchEvent(new CustomEvent('companion:campaign-progress-change',{detail:{campaign:CAMPAIGN,chapter:CHAPTER,type}}));updateStatus()}
 const front=id=>'web:card:'+id+':flavor',back=id=>'web:card:'+id+':back_flavor',resolution=r=>'web:scenario:'+CHAPTER+':resolution:'+r+':text';
 const alive=(own,p)=>own===epoch&&(!p||state.pending===p);
 const plain=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/\[per_investigator\]/g,'×调查员人数').replace(/\[action\]/g,'【行动】').replace(/(\d+)／人/g,'$1 × 调查员人数');
 const condition=id=>window.DWL_ADVANCE_CONDITIONS?.[id];
 function axis(axis,id,face='A'){state.axes[axis]={cardId:id,face,version:(state.axes[axis]?.version||0)+1}}
 function noteStep(p,key,detail={}){const token=p.token+'|'+key;if(!state.ledger.some(x=>x.token===token)){state.ledger.push({token,kind:'explicit-playback-progress-only',at:Date.now(),...detail});if(state.ledger.length>100)state.ledger.splice(0,state.ledger.length-100)}}
 const dialog=document.createElement('dialog');dialog.id='dwlProgressionChoiceDialog';document.body.append(dialog);
 function finish(value){const own=prompt;if(!own)return;prompt=null;if(dialog.open)dialog.close();own.resolve(value)}
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});
 function ask({title,lines=[],choices=[],checks=[],fields=[]}){
  finish(null);const identity={};(document.fullscreenElement||document.body).append(dialog);dialog.replaceChildren();const h=document.createElement('h2');h.textContent=title;dialog.append(h);
  for(const line of lines){const p=document.createElement('p');p.textContent=plain(line);dialog.append(p)}
  for(const field of fields){const label=document.createElement('label');label.textContent=field.label;const select=document.createElement('select');select.id=field.id;select.dataset.dwlFact=field.id;for(const [id,text]of field.options)select.add(new Option(text,id));label.append(select);dialog.append(label)}
  checks.forEach((text,i)=>{const label=document.createElement('label');label.className='inline';const input=document.createElement('input');input.type='checkbox';input.dataset.dwlCheck=String(i);label.append(input,document.createTextNode(text));dialog.append(label)});
  const buttons=document.createElement('div');buttons.className='progression-choice-buttons';for(const choice of choices){const b=document.createElement('button');b.type='button';b.dataset.dwlChoice=choice.id;b.className='dwl-choice-button';b.textContent=plain(choice.label);b.disabled=!!choice.disabled;b.onclick=()=>{if(prompt?.identity!==identity)return;if(choice.requiresChecks!==false){if([...dialog.querySelectorAll('[data-dwl-check]')].some(x=>!x.checked)||[...dialog.querySelectorAll('[data-dwl-fact]')].some(x=>x.value==='unknown')){const s=dialog.querySelector('[role=status]');s.textContent='请先核对并明确确认上述实体条件。';return}}finish({id:choice.id,facts:Object.fromEntries([...dialog.querySelectorAll('[data-dwl-fact]')].map(x=>[x.dataset.dwlFact,x.value]))})};buttons.append(b)}dialog.append(buttons);
  const status=document.createElement('p');status.setAttribute('role','status');dialog.append(status);const later=document.createElement('button');later.type='button';later.id='dwlChoiceLater';later.textContent='稍后继续';later.onclick=()=>{if(prompt?.identity===identity)finish(null)};dialog.append(later);
  return new Promise(resolve=>{prompt={resolve,identity};dialog.showModal()});
 }
 async function orderKnown(own){if(state.order!=='unknown')return true;const choice=await ask({title:'核对本次战役顺序',lines:['请按真实战役记录选择。未知时可稍后核对；程序不会从已播片段推断。'],choices:[{id:'first',label:'课外活动是本次战役第一场'},{id:'house-completed',label:'已经完成百赌百胜'}]});if(!choice||!['first','house-completed'].includes(choice.id)||!alive(own))return false;state.order=choice.id;changed('order-explicitly-confirmed',{order:state.order});renderSettings();return true}
 async function confirm(title,lines,checks=['我已按实体卡文核对并完成上述条件。'],fields=[]){return ask({title,lines,checks,fields,choices:[{id:'confirmed',label:'已按实体桌面确认，继续'}]})}
 async function play(id,own,p){if(!scene(id)){notify('对应片段尚未收录，播放进度已保留。');return false}const result=await directorDebug.playSequence([id],{forceNarration:true,intent:'dwl-explicit-progress'});if(!alive(own,p))return false;if(result.status!=='completed'){notify('播放进度已保留，可稍后继续；不会重复结算已经确认的步骤。');return false}return true}
 function makePending(axisName,cardId,phase='back',extra={}){state.serial++;const p={token:state.runId+':'+state.serial,axis:axisName,sourceCardId:state.axes[axisName]?.cardId||cardId,currentCardId:cardId,phase,input:{},...extra};state.pending=p;changed('explicit-progress-started',{axis:axisName,cardId,phase});return p}
 async function runPending(own){const p=state.pending;if(!p)return;
  while(alive(own,p)){
   if(p.phase==='doom-replacement'){
    const yes=await confirm('毁灭2：本次不翻密谋',[condition('02044').raw.text,'请只在实体桌面移除全场毁灭，按规则将实验体朝宿舍移动1个地点。若它实际进入宿舍，请另选该目标；这里不会代判位置。']);if(!yes||!alive(own,p))return;noteStep(p,'doom-replacement',{cardId:'02044',flipped:false});state.pending=null;changed('doom-replacement-confirmed-no-flip');return;
   }
   if(p.phase==='back'){if(!await play(back(p.currentCardId),own,p))return;p.phase='resolve';changed('back-naturally-finished',{cardId:p.currentCardId})}
   if(p.phase==='resolve'){
    const id=p.currentCardId;
    if(id==='02042'){
     if(!await orderKnown(own)||!alive(own,p))return;const yes=await confirm('按密谋1b结算',[condition(id).raw.back_text,state.order==='first'?'本次第一场：下一张读密谋2a。':'已完成百赌：直接读密谋2b，不经过2a。']);if(!yes||!alive(own,p))return;noteStep(p,'42B',{cardId:id,order:state.order});axis('agenda','02043',state.order==='first'?'A':'B');p.currentCardId='02043';p.phase=state.order==='first'?'front':'back';changed('agenda2-route-selected',{face:state.axes.agenda.face});continue;
    }
    if(id==='02043'){
     const yes=await confirm('按密谋2b核对实际桌面',[condition(id).raw.back_text,'仅记录你已完成实体结算；不会创建、移动或判断实际敌人。'],['我已核对宿舍是否在场，并完成与实际实验体状态对应的卡背效果。'],[{id:'dwlExperimentPresence',label:'结算这张卡背前，实验体是否实际在场？',options:[['unknown','未知／先核对'],['present','实际已在场：朝宿舍移动1地点'],['absent','实际不在场：生成在科学大楼']]}]);if(!yes||!alive(own,p))return;noteStep(p,'43B',{cardId:id,reportedPresence:yes.facts.dwlExperimentPresence});axis('agenda','02044');p.currentCardId='02044';p.phase='front';changed('agenda3-selected');continue;
    }
    if(id==='02044'){
     const yes=await confirm('结局4前核对',[condition(id).raw.back_text],['我已按实体卡文结算，并确认应进入结局4。']);if(!yes||!alive(own,p))return;noteStep(p,'44B',{cardId:id,resolution:'R4'});p.resolution='R4';p.phase='resolution';changed('resolution4-selected');continue;
    }
    if(id==='02045'){
     const yes=await confirm('按行动1b结算',[condition(id).raw.back_text],['我已在实体桌面完成混洗。']);if(!yes||!alive(own,p))return;noteStep(p,'45B',{cardId:id});axis('act','02046');p.currentCardId='02046';p.phase='front';changed('act2-selected');continue;
    }
    if(id==='02046'){
     if(!await orderKnown(own)||!alive(own,p))return;const yes=await confirm('按行动2b结算',[condition(id).raw.back_text,'请按实际密谋阶段和桌面状态核对实验室/实验体。',state.order==='first'?'本次第一场：移除放在一边的炼金试剂。':'已完成百赌：将放在一边的炼金试剂放在炼金实验室下。']);if(!yes||!alive(own,p))return;noteStep(p,'46B',{cardId:id,order:state.order});axis('act','02047');p.currentCardId='02047';p.phase='front';changed('act3-selected');continue;
    }
    if(id==='02047'){
     // This back is reached only through the explicit defeated-Experiment target.
     p.resolution='R3';p.phase='resolution';noteStep(p,'47B',{cardId:id,resolution:'R3'});changed('resolution3-selected');continue;
    }
    return;
   }
   if(p.phase==='front'){if(!await play(front(p.currentCardId),own,p))return;state.pending=null;changed('progress-complete',{axis:p.axis,cardId:p.currentCardId});return}
   if(p.phase==='resolution'){if(!await play(resolution(p.resolution),own,p))return;noteStep(p,'resolution',{resolution:p.resolution});state.resolution=p.resolution;state.terminal=true;state.pending=null;changed('terminal-resolution-read',{resolution:state.resolution});return}
  }
 }
 async function goal(which,own){if(!['R1','R2','R3'].includes(which))return;
  if(which==='R1'){if(!await orderKnown(own)||!alive(own))return;if(state.order==='house-completed'){await ask({title:'本局办公室为02055',lines:['已完成百赌时使用夜色已深的02055，它没有救出莱斯的目标。请核对本局设定或实际选择另一目标。'],choices:[{id:'back',label:'返回核对',requiresChecks:false}]});return}}
  const cid=which==='R1'?'02054':which==='R2'?'02052':'02058',entry=condition(cid);
  const yes=await confirm('按实际达成的目标继续',[entry.shortLabel,entry.note],which==='R1'||which==='R2'?['我已确认正确地点卡已揭示，只有实际在该地点的调查员合付了按本局人数计算的线索。']:['实验体已实际被击败；不是弃置、退场或仅移走。']);if(!yes||!alive(own))return;
  if(which==='R3'){const p=makePending('act','02047','back',{goal:'R3'});axis('act','02047','B');noteStep(p,'goal-confirmed',{objectiveCardId:cid,resolution:which});changed('experiment-defeated-direct3B');return runPending(own)}
  const p=makePending('act',state.axes.act?.cardId||'02047','resolution',{resolution:which,goal:which});noteStep(p,'goal-confirmed',{objectiveCardId:cid,resolution:which,playAct3B:false});return runPending(own);
 }
 async function advanceAct(own){const id=state.axes.act?.cardId;if(!id)return;
  const choices=[];if(id!=='02047')choices.push({id:'normal',label:id==='02045'?'正常推进：已共同花费3／人线索':'正常推进：已取得爵士控制权'});
  choices.push({id:'R2',label:'宿舍目标：地点内合付3／人 → 结局2'},{id:'R1',label:'02054办公室目标：地点内合付2／人 → 结局1',disabled:state.order==='house-completed'},{id:'R3',label:'实验体实际被击败 → 直接行动3b／结局3'});
  const selected=await ask({title:id==='02047'?'选择实际达成的遭遇目标':'按当前行动或另一遭遇卡目标继续',lines:[id==='02047'?'三种目标分别进入对应结果；宿舍/办公室不翻行动3b。':'若按实验体等卡的目标提前达成结果，不需要再付当前行动的普通推进成本。'],choices});if(!selected||!['normal','R1','R2','R3'].includes(selected.id)||!alive(own))return;if(selected.id!=='normal')return goal(selected.id,own);
  const yes=await confirm('核对行动推进条件',[condition(id).shortLabel,condition(id).note],[id==='02045'?'调查员已按实体规则共同花费3×本局人数线索。':'已实际取得爵士控制权；不是仅抽出、弃掉或在场。']);if(!yes||!alive(own))return;makePending('act',id);return runPending(own);
 }
 async function advanceAgenda(own){const id=state.axes.agenda?.cardId;if(!id)return;
  if(id==='02044'){
   const choice=await ask({title:'密谋3：选择真实触发',lines:['毁灭2只替代结算，不直接翻背；实验体实际进入宿舍才推进。'],choices:[{id:'doom',label:'已达到毁灭2：只结算清标记/移动，不翻面'},{id:'objective',label:'实验体已实际进入宿舍：推进至卡背/结局4'}]});if(!choice||!['doom','objective'].includes(choice.id)||!alive(own))return;
   if(choice.id==='doom'){makePending('agenda',id,'doom-replacement');return runPending(own)}
   const yes=await confirm('确认实验体进入宿舍',[condition(id).shortLabel],['我已按实体规则确认实验体实际进入宿舍，应触发本密谋目标。']);if(!yes||!alive(own))return;makePending('agenda',id);return runPending(own);
  }
  const yes=await confirm('核对密谋推进',[condition(id).shortLabel,condition(id).timing],['已按实体规则在正确时机确认达到本密谋毁灭阈值。']);if(!yes||!alive(own))return;makePending('agenda',id);return runPending(own);
 }
 function task(work){if(running)return running.promise;const ticket={epoch};running=ticket;changed('operation-started');ticket.promise=(async()=>{try{return await work(ticket.epoch)}catch(error){notify('课外活动进度已保留：'+error.message);return{status:'error',error:error.message}}finally{if(running===ticket){running=null;changed('operation-settled')}}})();return ticket.promise}
 function start(){const own=epoch;if(state.initialReadPending.length)return directorDebug.playSequence([...state.initialReadPending],{forceNarration:true,onSceneComplete:({sceneId,reason})=>{if(alive(own)&&reason==='ended'){state.initialReadPending=state.initialReadPending.filter(id=>id!==sceneId);changed('initial-card-read',{sceneId})}}});if(state.initialized)return;return directorDebug.playBranch(OPEN,{intent:'chapterStart'})}
 function queueResolver({id,options}){if(id!==OPEN||state.initialized||options.forceNarration||options.intent==='replay'||options.intent==='preview')return;const own=epoch;return{ids:[OPEN,front('02042'),front('02045')],forceNarration:true,onSceneComplete:({sceneId,index,reason})=>{if(!alive(own)||reason!=='ended')return;if(index===0&&!state.initialized){state.initialized=true;state.openingId=OPEN;axis('agenda','02042');axis('act','02045');state.initialReadPending=[front('02042'),front('02045')];changed('chapter-initialized')}
  if(index>0){state.initialReadPending=state.initialReadPending.filter(id=>id!==sceneId);changed('initial-card-read',{sceneId})}}}}
 directorDebug.registerQueueResolver('dwl-extra-progress',queueResolver);
 function execute(action){return task(async own=>{if(action.kind==='start'||action.kind==='initial-resume'||action.kind==='resume-initial')return start();if(action.kind==='final'||action.kind==='replay-resolution'){if(state.terminal)return directorDebug.playBranch(resolution(state.resolution),{forceNarration:true,intent:'replay'});return}if(state.terminal)return;if(state.pending)return runPending(own);return action.axis==='act'?advanceAct(own):advanceAgenda(own)})}
 function getFooterActions(){if(state.terminal)return[{id:'dwl-replay-resolution',kind:'final',label:'重播已选结局 '+state.resolution,disabled:!!running}];if(!state.initialized)return[{id:'dwl-start-extra',kind:'start',label:'从课外活动开场开始',disabled:!!running}];if(state.initialReadPending.length)return[{id:'dwl-resume-initial',kind:'initial-resume',label:'继续起始卡演出',disabled:!!running}];return['act','agenda'].map(name=>{const c=state.axes[name],pending=state.pending?.axis===name;return{id:'dwl-progress-'+name,kind:pending?'manual':'advance',axis:name,label:pending?'继续'+(name==='act'?'行动':'密谋')+'结算':(name==='act'?'行动':'密谋')+(c?String((name==='act'?ACTS:AGENDAS).indexOf(c.cardId)+1):'')+' · 推进／目标',disabled:!!running||!c||!!state.pending&&!pending,scene:!pending&&c?scene(front(c.cardId)):null,condition:!pending&&c?condition(c.cardId):null}})}
 function decorateAction(button,action){if(action.scene&&action.condition)window.decorateAdvanceButton?.(button,action.scene,action.label);if(action.axis)button.dataset.advanceAxis=action.axis;if(action.axis==='act'&&!state.pending&&state.axes.act?.cardId!=='02047')button.title+='\n也可按遭遇卡目标，提前选择已实际达成的结果（如击败实验体直接3b）。'}
 const menu=document.querySelector('#settingsMenu'),panel=document.createElement('div'),item=document.createElement('button');item.dataset.settings='dwlProgression';item.textContent='敦威治·课外活动本局设定 →';menu.append(item);panel.id='settingsDwlProgression';panel.className='settings-panel';panel.hidden=true;
 panel.innerHTML='<label>真实战役顺序<select id="dwlScenarioOrder"><option value="unknown">未知／尚未核对</option><option value="first">课外活动是本次战役第一场</option><option value="house-completed">已经完成百赌百胜</option></select></label><p>只记录明确选择，不从已播片段推断。未知时不会擅自选择密谋2a/2b或办公室变体。</p><div id="dwlProgressStatus" role="status"></div><details><summary>从实体当前进度继续</summary><label>当前行动（A面）<select id="dwlCurrentAct"></select></label><label>当前密谋（A面）<select id="dwlCurrentAgenda"></select></label><label class="inline"><input id="dwlRestoreVerified" type="checkbox"> 我已核对当前实体行动／密谋卡</label><button id="dwlRestoreProgress">按此进度继续</button><p>只登记播放进度，不重播、不恢复人物或推断桌面事实。</p></details>';
 document.querySelector('#settingsDialog').append(panel);const el=id=>document.getElementById(id);
 for(const [id,list]of[['dwlCurrentAct',ACTS],['dwlCurrentAgenda',AGENDAS]]){el(id).add(new Option('未知／尚未登记',''));for(const card of list)el(id).add(new Option(condition(card).displayName+' ['+card+']',card))}
 function updateStatus(){const node=el('dwlProgressStatus');if(node)node.textContent=(state.terminal?'已选结局 '+state.resolution:state.initialized?'行动 '+(state.axes.act?.cardId||'未知')+'／密谋 '+(state.axes.agenda?.cardId||'未知'):'尚未开始本章')+(state.pending?' · 有待继续的已选结算':'')+'。这里只管理播放进度，实体结果由你核对。'}
 function renderSettings(){el('dwlScenarioOrder').value=state.order;el('dwlCurrentAct').value=state.axes.act?.face==='A'?state.axes.act.cardId:'';el('dwlCurrentAgenda').value=state.axes.agenda?.face==='A'?state.axes.agenda.cardId:'';el('dwlRestoreVerified').checked=false;updateStatus()}
 el('dwlScenarioOrder').onchange=e=>{state.order=e.target.value;changed('order-explicitly-set',{order:state.order})};
 el('dwlRestoreProgress').onclick=()=>{const a=el('dwlCurrentAct').value,g=el('dwlCurrentAgenda').value;if(!a||!g||!el('dwlRestoreVerified').checked){el('dwlProgressStatus').textContent='请先选择并核对实际行动、密谋两张卡。';return}epoch++;finish(null);if(running&&live()?.campaign===CAMPAIGN&&live()?.chapter===CHAPTER)stopAll();running=null;state.initialized=true;state.pending=null;state.initialReadPending=[];state.terminal=false;state.resolution=null;axis('act',a);axis('agenda',g);changed('explicit-current-cards-registered');renderSettings()};
 document.querySelector('#settingsDialog').addEventListener('click',e=>{if(e.target.dataset.settings==='dwlProgression'){el('settingsTitle').textContent='敦威治·课外活动本局设定';renderSettings()}});
 document.addEventListener('companion:newgame',()=>{epoch++;finish(null);running=null;state=fresh();changed('newgame-reset');renderSettings()});
 const api={getFooterActions,execute,decorateAction,get revision(){return state.revision+'|'+!!running},get state(){return clone(state)},get busy(){return !!running},get pendingDialog(){return dialog.open},chapter:CHAPTER,campaign:CAMPAIGN};
 window.CAMPAIGN_PROGRESSION_PROVIDERS=window.CAMPAIGN_PROGRESSION_PROVIDERS||{};window.CAMPAIGN_PROGRESSION_PROVIDERS[CAMPAIGN+':'+CHAPTER]=api;window.dwlExtraProgression=api;renderSettings();if(S.campaign===CAMPAIGN)list();
})();
