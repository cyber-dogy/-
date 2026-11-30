'use strict';
// Explicit act/agenda state is independent of the selected/visible cinematic scene.
(()=>{
 const KEY='arkham-core-progression-v1',clone=x=>JSON.parse(JSON.stringify(x));
 const CFG={torch:{acts:['01108','01109','01110'],agendas:['01105','01106','01107'],opening:['web:scenario:torch:step:prologue:text']},arkham:{acts:['01123'],agendas:['01121a','01122'],opening:['web:scenario:arkham:step:intro_1:text','web:scenario:arkham:step:intro_2:text']},tentacles:{acts:['01146','01147','01148'],agendas:['01143','01144','01145'],opening:['web:scenario:tentacles:step:intro:text']}};
 const fresh=()=>({version:1,runId:'core-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),chapters:{},facts:{campaignLog:{}},events:[]});
 let state=fresh(),epoch=0;const running=new Map();try{const s=JSON.parse(sessionStorage.getItem(KEY)||'null');if(s?.version===1)state=s}catch{}
 for(const c of Object.values(state.chapters))if(c.initialStudy)c.initialStudy.active=false;
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}};
 function change(type,detail={}){state.events.push({type,at:Date.now(),...clone(detail)});if(state.events.length>200)state.events.splice(0,state.events.length-200);save();document.dispatchEvent(new CustomEvent('companion:progression-change',{detail:{type,...clone(detail)}}))}
 function record(chapter){return state.chapters[chapter]||(state.chapters[chapter]={chapterRunId:state.runId+'-'+chapter+'-'+Date.now().toString(36),initialized:false,axes:{act:null,agenda:null},pending:null,terminal:false})}
 const viewRecord=chapter=>state.chapters[chapter]||{chapterRunId:null,initialized:false,axes:{act:null,agenda:null},pending:null,terminal:false};
 const front=id=>'web:card:'+id+':flavor',back=id=>'web:card:'+id+':back_flavor',end=(ch,r)=>'web:scenario:'+ch+':resolution:'+r+':text';
 function hasScene(id){return typeof scene==='function'&&!!scene(id)}
 function initialCards(ch){return ch==='torch'?[front(CFG[ch].acts[0])]:[front(CFG[ch].agendas[0]),front(CFG[ch].acts[0])]}
 const legacyInitial=state.chapters.torch;if(legacyInitial?.initialReadPending?.includes(front(CFG.torch.agendas[0]))){legacyInitial.initialReadPending=legacyInitial.initialReadPending.filter(id=>id!==front(CFG.torch.agendas[0]));save()}
 function currentStage(ch,axis){const id=record(ch).axes[axis]?.cardId;return CFG[ch][axis==='act'?'acts':'agendas'].indexOf(id)+1||null}
 function axisState(ch,axis,id){return {cardId:id,face:'A',version:(record(ch).axes[axis]?.version||0)+1}}
 function initialize(ch,openingId){const c=record(ch);if(c.initialized)return false;c.initialized=true;c.openingId=openingId;c.axes={act:axisState(ch,'act',CFG[ch].acts[0]),agenda:axisState(ch,'agenda',CFG[ch].agendas[0])};c.initialReadPending=initialCards(ch);if(ch==='torch')c.initialStudy={token:c.chapterRunId+':initial-study',handled:false,active:false,disposition:'pending'};change('chapter-initialized',{chapter:ch,openingId,axes:c.axes});return true}
 function initialCardRead(ch,sceneId,reason){const c=record(ch);if(reason==='ended'&&c.initialReadPending?.includes(sceneId)){c.initialReadPending=c.initialReadPending.filter(id=>id!==sceneId);change('initial-card-read',{chapter:ch,sceneId})}}

 // Initial Study is a presentation followup, never a board/entity transaction.
 const STUDY='room:core:01111:flavor';
 const ACT_STUDY='web:card:01108:flavor';
 function studyPending(ch){const c=viewRecord(ch),p=c.initialStudy;return ch==='torch'&&c.initialized&&p&&!p.handled&&c.axes.act?.cardId==='01108'&&c.axes.agenda?.cardId==='01105'}
 function initialSceneRead(ch,sceneId,reason){
  initialCardRead(ch,sceneId,reason);const c=record(ch),p=c.initialStudy;
  if(ch==='torch'&&sceneId===ACT_STUDY&&reason==='ended'&&p){p.coverage={sceneId:ACT_STUDY,sourceUnitIndex:0,reason:'natural-ended',semanticAnchor:'只见书房的门在眼前消失',coveredRoomSceneId:STUDY};change('initial-study-source-covered',{chapter:ch,token:p.token,coverage:p.coverage})}
  if(sceneId===STUDY&&p){p.active=false;if(reason==='environment-only'&&['natural-ended','explicitly-skipped-initial'].includes(p.coverage?.reason)){p.handled=true;p.disposition=p.coverage.reason==='natural-ended'?'covered-by-natural-act01108A':'initial-presentation-explicitly-skipped';change('initial-study-completed',{chapter:ch,token:p.token,sceneId,entityMutation:false,boardMutation:false})}}
 }
 function studyQueue(ch,ids){return studyPending(ch)&&window.coreLinkage.mode==='verified-auto'&&!ids.includes(STUDY)?[...ids,STUDY]:ids}
 async function enterInitialStudy(ch='torch'){
  const c=record(ch);if(!studyPending(ch)||c.initialReadPending?.length)return {status:'not-applicable'};
  c.initialStudy.active=true;change('initial-study-started',{chapter:ch,token:c.initialStudy.token,sceneId:STUDY,entityMutation:false,boardMutation:false});
  const result=await play([STUDY],{intent:'initial-study-followup',environmentOnlyIds:[STUDY],onSceneComplete:({sceneId,reason})=>initialSceneRead(ch,sceneId,reason)});
  c.initialStudy.active=false;save();return result;
 }
 document.addEventListener('companion:sequence-settled',e=>{const c=state.chapters.torch,p=c?.initialStudy;if(!p||p.handled||!e.detail?.ids?.includes(STUDY))return;p.active=false;
  if(e.detail.status==='presentation-skipped'&&e.detail.ids[e.detail.index]===STUDY){p.handled=true;p.disposition='explicitly-skipped';change('initial-study-skipped',{chapter:'torch',token:p.token,sceneId:STUDY,entityMutation:false,boardMutation:false})}else save();
 });
 function resumeInitialCards(ch){const c=record(ch);const ids=studyQueue(ch,c.initialReadPending||[]);if(ids.includes(STUDY))c.initialStudy.active=true;return play(ids,{presentationPlan:initialPlan(ch,c.openingId),environmentOnlyIds:[STUDY],onSceneComplete:({sceneId,reason})=>initialSceneRead(ch,sceneId,reason)})}
 function queueResolver({id,options,defaultIds}){
  if(options.forceNarration||['replay','preview','presentation-navigation'].includes(options.intent))return;
  const ch=Object.keys(CFG).find(ch=>CFG[ch].opening.includes(id));if(!ch||record(ch).initialized)return;
  const openingIds=ch==='arkham'?[id,'web:scenario:arkham:step:intro_3:text']:[id],cards=initialCards(ch);
  const autoStudy=ch==='torch'&&window.coreLinkage.mode==='verified-auto';
  return {ids:[...openingIds,...cards,...(autoStudy?[STUDY]:[])],presentationPlan:initialPlan(ch,id),forceNarration:true,environmentOnlyIds:autoStudy?[STUDY]:[],onSceneComplete:({sceneId,index,reason})=>{if(index===openingIds.length-1&&reason==='ended')initialize(ch,id);if(index>=openingIds.length)initialSceneRead(ch,sceneId,reason);if(sceneId===front(CFG[ch].acts[0])&&autoStudy&&record(ch).initialStudy)record(ch).initialStudy.active=true}};
 }
 function initialPlan(ch,openingId){return {kind:'initial-chapter-presentation',runId:state.runId,chapter:ch,chapterRunId:record(ch).chapterRunId,openingId}}
 async function skipInitialPresentation(plan,detail={}){
  if(plan?.kind!=='initial-chapter-presentation'||plan.runId!==state.runId||!CFG[plan.chapter])return {handled:false};
  const ch=plan.chapter,c=record(ch);if(plan.chapterRunId!==c.chapterRunId||c.terminal||c.pending||c.sharedFinal)return {handled:false};
  if(c.initialized&&(c.axes.act?.cardId!==CFG[ch].acts[0]||c.axes.agenda?.cardId!==CFG[ch].agendas[0]))return {handled:false};
  if(!c.initialized)initialize(ch,plan.openingId);
  if(ch==='torch'&&detail.sceneId!==ACT_STUDY&&(c.initialReadPending||[]).includes(ACT_STUDY)){
   change('opening-explicitly-skipped-continue-act',{chapter:ch,sceneId:detail.sceneId,nextSceneId:ACT_STUDY,naturalEnded:false,entityMutation:false});
   Promise.resolve(resumeInitialCards(ch)).catch(error=>notify('被困于此演出未能继续，可点击继续起始卡演出：'+error.message));
   return {handled:true,chapter:ch,continuingInitialAction:true,nextSceneId:ACT_STUDY,entityMutation:false};
  }
  const skipped=[...(c.initialReadPending||[])];c.initialReadPending=[];
  if(ch==='torch'&&c.initialStudy){c.initialStudy.active=false;c.initialStudy.coverage={reason:'explicitly-skipped-initial',sceneId:detail.sceneId,coveredRoomSceneId:STUDY};c.initialStudy.disposition='explicit-skip-awaiting-environment'}
  change('initial-presentation-explicitly-skipped',{chapter:ch,sceneId:detail.sceneId,skippedPresentationIds:skipped,naturalEnded:false,entityMutation:false,boardMutation:false});
  if(ch==='torch'&&window.coreLinkage.mode==='verified-auto')await enterInitialStudy(ch);
  return {handled:true,chapter:ch,initialAxesReady:true,entityMutation:false};
 }
 function context(ch,p){return {type:'explicitAdvance',runId:state.runId,chapterRunId:record(ch).chapterRunId,chapter:ch,axis:p.axis,cardId:p.cardId,token:p.token,expectedCurrentAxisCardId:p.cardId,expectedCurrentAxisVersion:p.version,currentAct:{cardId:record(ch).axes.act?.cardId,stage:currentStage(ch,'act')},facts:{...clone(state.facts),entityManagementEnabled:entitiesManaged()},conditionConfirmed:true}}
 function valid(ctx){const c=state.chapters[ctx.chapter],a=c?.axes[ctx.axis];return ctx.runId===state.runId&&ctx.chapterRunId===c?.chapterRunId&&ctx.cardId===a?.cardId&&ctx.expectedCurrentAxisVersion===a?.version&&ctx.token===c?.pending?.token}
 function gateFor(ch,p){
  const id=p.cardId,input=p.input||{};
  if(id==='01105'&&!['random-discard','lead-horror'].includes(input.choice))return {kind:'choice',message:'按卡背选择并在桌面结算。',choices:[{id:'random-discard',label:'每位调查员已随机弃1张手牌'},{id:'lead-horror',label:'队长已受到2点恐惧'}]};
  if(id==='01109'&&input.tableConfigurationConfirmed!==true)return {kind:'table-configuration',message:'按01109B：揭示客厅；将放在一边的丽塔·钱德勒放入客厅，将放在一边的食尸鬼祭司生成在走廊。请在实体桌面完成这些配置。',choices:[{id:'configuration-confirmed',label:'已完成配置，继续'}]};
  if(id==='01110'&&!['burn-house','keep-house'].includes(input.choice))return {kind:'house-choice',message:'调查员队长选择房屋的命运。',choices:[{id:'burn-house',label:'烧毁房子'},{id:'keep-house',label:'保住房子'}]};
  if(['01106','01121a','01143','01144','01147'].includes(id)&&input.tableEffectResolved!==true)return {kind:'table-effect',message:({'01106':'按卡背实际混洗、弃至食尸鬼并由队长抽取。','01121a':'按真实线索数/平手选择生成假面猎手；软件不代选猎物。','01143':'按卡背实际抽到怪物，在主道路生成并放1毁灭。','01144':'每位调查员实际完成意志(6)及失败后的随机弱点处理。','01147':'按人数实际弃至1或2个敌人并生成在仪式地。'})[id],choices:[{id:'table-resolved',label:'已按实体卡文结算，继续'}]};
  if(id==='01146'&&state.facts.campaignLog?.cultistsEscapedVerified!==true&&input.tableEffectResolved!==true)return {kind:'campaign-log',message:'请核对真实“未落网的异教徒”日志；未知不能当0人或全部6人。',choices:[{id:'log-settings',label:'填写战役日志'},{id:'table-resolved',label:'已按桌面日志生成，软件不登记敌人'}]};
  if(id==='01107'&&!currentStage(ch,'act'))return {kind:'current-act',message:'需指定当前行动阶段，不能代选结局。',choices:[]};
  if(id==='01107'&&currentStage(ch,'act')===3&&input.tableEffectResolved!==true)return {kind:'table-effect',message:'按卡背处理尚未撤退者被击败及肉体创伤。',choices:[{id:'table-resolved',label:'已按实体卡文结算，继续'}]};
  if(id==='01145'&&![1,2,3].includes(currentStage(ch,'act')))return {kind:'current-act',message:'密谋3推进需先确认当前实际行动阶段。',choices:[]};
  return null;
 }
 async function play(ids,options={}){const list=ids.filter(hasScene);if(!list.length)return {status:'completed',ids:[]};return window.directorDebug.playSequence(list,{forceNarration:true,...options})}
 function nextCard(ch,axis,id){const items=CFG[ch][axis==='act'?'acts':'agendas'];return items[items.indexOf(id)+1]||null}
 function entitiesManaged(){if(window.PLAYER_FEATURES?.castManagement===false)return false;const actual=window.sessionCastDebug?.state?.managed;if(typeof actual==='boolean')return actual;if(typeof state.facts.entityManagementEnabled==='boolean')return state.facts.entityManagementEnabled;return window.coreLinkage.getSnapshot().completeness?.investigators===true}
 async function presentationFollowup(ch,p,ownEpoch){
  if(window.coreLinkage.mode==='off'||p.cardId!=='01108'||p.presentationFollowupHandled)return {status:'completed'};
  if(ownEpoch!==epoch||viewRecord(ch).pending!==p)return {status:'cancelled'};
  const axis=viewRecord(ch).axes?.act;if(p.axis!=='act'||axis?.cardId!=='01109'||axis.version!==p.version+1)return {status:'stale-presentation-axis'};
  const id='room:core:01112:flavor';if(!hasScene(id))return {status:'unavailable-room'};
  if(!p.presentationMapApplied){
   const locations={'01111':{inPlay:false,removed:true},'01112':{inPlay:true,removed:false,revealed:true,clues:0},'01113':{inPlay:true,removed:false,revealed:false},'01114':{inPlay:true,removed:false,revealed:false},'01115':{inPlay:true,removed:false,revealed:false}};
   const board=window.coreLinkage.getSnapshot();window.coreLinkage.setBoardSnapshot({...board,locationStates:{...board.locationStates,...locations}});
   window.sceneMapDebug?.applyCardState(locations,{token:'presentation-map:'+p.token,mode:'verified-auto'});
   p.presentationMapApplied=true;change('presentation-map-updated',{chapter:ch,token:p.token,sourceCardId:'01108',locationStates:locations,entityMutation:false});
  }
  if(p.presentationNarrationRequired==null)p.presentationNarrationRequired=!window.directorDebug.heard.has(id);
  const retryRequired=p.presentationNarrationRequired&&p.presentationAttempted===true;
  p.presentationAttempted=true;change('presentation-followup-started',{chapter:ch,token:p.token,sceneId:id,retryRequired,sourceCardId:'01108',entityMutation:false});
  let readReason=null;
  const result=await window.directorDebug.playSequence([id],{forceNarration:!!retryRequired,environmentOnlyIds:p.skipRemainingPresentation?[id]:[],intent:'fixed-location-followup',onSceneComplete:({reason})=>{readReason=reason}});
  if(ownEpoch!==epoch||viewRecord(ch).pending!==p)return {status:'cancelled'};
  if(result.status==='presentation-skipped'){
   p.presentationFollowupHandled=true;p.presentationNarrationDisposition='explicitly-skipped';
   change('presentation-followup-skipped',{chapter:ch,token:p.token,sceneId:id,entityMutation:false});return {...result,status:'completed',presentationDisposition:'explicitly-skipped'};
  }
  if(result.status!=='completed')return result;
  p.presentationFollowupHandled=true;p.presentationNarrationDisposition=readReason==='ended'?'naturally-completed':'previously-entered-no-repeat';
  change('presentation-followup',{chapter:ch,token:p.token,sceneId:id,sourceCardId:'01108',narrationDisposition:p.presentationNarrationDisposition,entityMutation:false});
  document.dispatchEvent(new CustomEvent('companion:presentation-followup',{detail:{chapter:ch,token:p.token,sceneId:id,sourceCardId:'01108',mode:'verified-auto',reason:'printed-fixed-Hallway-placement-after-01108B',narrationDisposition:p.presentationNarrationDisposition,entityMutation:false}}));
  return result;
 }

 function endingFor(ch,p){if(p.cardId==='01110')return p.input.choice==='burn-house'?'R1':'R2';if(p.cardId==='01123'||p.cardId==='01148')return 'R1';if(p.cardId==='01122')return 'R2';if(p.cardId==='01107')return currentStage(ch,'act')<=2?'R3':'no_resolution';return null}
 async function run(ch){
  const c=record(ch),p=c.pending,ownEpoch=epoch;if(!p)return {status:'no-pending'};
  if(p.phase==='back'){
   if(hasScene(back(p.cardId))){const result=await play([back(p.cardId)]);if(ownEpoch!==epoch||c.pending!==p)return {status:'cancelled'};if(result.status==='presentation-skipped'){p.skipRemainingPresentation=true;change('back-presentation-skipped',{chapter:ch,token:p.token,naturalEnded:false})}if(!['completed','presentation-skipped'].includes(result.status))return {status:result.status,pending:clone(p)}}
   p.phase='mechanics';change('back-finished',{chapter:ch,token:p.token});
  }
  if(p.phase==='mechanics'){
   // Printed reveal precedes the mandatory tabletop setup confirmation. No entity creation.
   if(p.cardId==='01109'&&!p.configurationRevealHandled){
    const prepared=window.coreLocationProjections?.apply({...context(ch,p),sourceSide:'B'});
    if(prepared?.status==='rejected'||prepared?.status==='missing-facts')return {status:'manual-required',projection:prepared};
    p.configurationRevealHandled=true;p.locationProjectionResult=prepared||null;
    change('table-configuration-required',{chapter:ch,token:p.token,cardId:p.cardId,sourceSide:'B',phase:'awaiting-table-configuration',entityMutation:false});
    document.dispatchEvent(new CustomEvent('companion:story-phase',{detail:{chapter:ch,token:p.token,sourceCardId:'01109',sourceSide:'B',sourceAxisVersion:p.version,phase:'awaiting-table-configuration',tabletopEntityStateUnknown:true,entityMutation:false}}));
   }
   const gate=gateFor(ch,p);if(gate){p.gate=gate;change('manual-required',{chapter:ch,token:p.token,gate});return {status:'manual-required',gate:clone(gate)}}
   delete p.gate;
   if(p.cardId==='01109'&&p.input.tableConfigurationConfirmed===true&&!p.configurationConfirmedPublished){
    p.configurationConfirmedPublished=true;change('table-configuration-confirmed',{chapter:ch,token:p.token,cardId:p.cardId,sourceSide:'B',entityMutation:false});
    document.dispatchEvent(new CustomEvent('companion:story-phase',{detail:{chapter:ch,token:p.token,sourceCardId:'01109',sourceSide:'B',sourceAxisVersion:p.version,phase:'ghoul-priest-table-configuration-confirmed',confirmedTableConfiguration:{litaLocationCardId:'01115',ghoulPriestLocationCardId:'01112'},entityMutation:false,actualEnemyLifecycleManaged:false}}));
   }
   const ctx=context(ch,p);p.lastContext=clone(ctx);
   if(!p.linkageHandled){
    const result=window.coreLinkage.applyAdvance(ctx);p.linkageResult={status:result.status,missingFacts:result.missingFacts||[]};
    if(result.status==='missing-facts'&&entitiesManaged()&&p.input?.tableEffectResolved!==true){p.gate={kind:'missing-facts',message:result.missingFacts.join('；')+'。可补全实际状态，或仅在桌面结算后继续。',choices:[{id:'table-resolved',label:'桌面已结算；软件仅提示，不改位置'}]};change('manual-required',{chapter:ch,gate:p.gate});return {status:'manual-required',gate:clone(p.gate)}}
    if(['stale','rejected'].includes(result.status))return {status:result.status};
    const projection=window.coreLocationProjections?.apply({...ctx,sourceSide:p.cardId==='01145'?'A':'B'});if(projection?.status==='missing-facts')return {status:'manual-required',projection};p.locationProjectionResult=projection||null;
    p.linkageHandled=true;change('mechanics-noted',{chapter:ch,token:p.token,result:p.linkageResult});
    if(result.hints?.length&&window.coreLinkage.mode!=='off')notify('卡背效果：'+result.hints.join(' ').replace(/<[^>]+>/g,''));
   }
   if(p.cardId==='01145'){
    const version=Math.max(c.axes.act?.version||0,c.axes.agenda?.version||0)+1;c.axes={act:{cardId:'01145',face:'B',version},agenda:{cardId:'01145',face:'B',version}};c.sharedFinal=true;c.pending=null;change('axes-replaced',{chapter:ch,token:p.token,axes:c.axes});return {status:'shared-final'};
   }
   const resolution=endingFor(ch,p);
   if(resolution){c.terminal=true;c.resolution=resolution;c.pending=null;change('resolution-selected',{chapter:ch,resolution,token:p.token});return play([end(ch,resolution)])}
   const next=nextCard(ch,p.axis,p.cardId);if(!next){c.pending=null;change('axis-ended',{chapter:ch,axis:p.axis});return {status:'axis-ended'}}
   c.axes[p.axis]=axisState(ch,p.axis,next);p.nextCardId=next;p.phase='next-front';change('axis-advanced',{chapter:ch,axis:p.axis,cardId:next,token:p.token});
  }
  if(p.phase==='next-front'){
   const result=await play([front(p.nextCardId)],p.skipRemainingPresentation?{environmentOnlyIds:[front(p.nextCardId)]}:{});if(ownEpoch!==epoch||c.pending!==p)return {status:'cancelled'};
   if(result.status==='presentation-skipped'){p.skipRemainingPresentation=true;change('next-front-presentation-skipped',{chapter:ch,token:p.token,naturalEnded:false})}
   if(!['completed','presentation-skipped'].includes(result.status))return {status:result.status,pending:clone(p)};
   p.phase='presentation';change('next-front-finished',{chapter:ch,token:p.token});
  }
  if(p.phase==='presentation'){
   const result=await presentationFollowup(ch,p,ownEpoch);if(ownEpoch!==epoch||c.pending!==p)return {status:'cancelled'};
   if(result.status!=='completed')return {status:result.status,pending:clone(p)};
   c.pending=null;change('advance-complete',{chapter:ch,axis:p.axis,token:p.token});return {status:'completed'};
  }

 }
 function runOnce(ch){if(running.has(ch))return running.get(ch);const promise=run(ch).finally(()=>{if(running.get(ch)===promise)running.delete(ch);document.dispatchEvent(new CustomEvent('companion:progression-change',{detail:{type:'busy-ended',chapter:ch}}))});running.set(ch,promise);return promise}
 function advance(ch,axis){if(!CFG[ch]||!['act','agenda'].includes(axis))return Promise.resolve({status:'unsupported'});const c=record(ch);if(c.terminal||c.sharedFinal)return Promise.resolve({status:'terminal'});if(c.initialReadPending?.length)return Promise.resolve({status:'initial-cards-pending'});if(studyPending(ch))return Promise.resolve({status:'initial-study-pending'});if(!c.initialized||!c.axes[axis])return Promise.resolve({status:'unknown-progress'});if(c.pending&&c.pending.axis!==axis)return Promise.resolve({status:'other-axis-pending'});if(!c.pending){const a=c.axes[axis];c.pending={axis,cardId:a.cardId,version:a.version,token:[c.chapterRunId,axis,a.cardId,a.version,Date.now().toString(36)].join(':'),phase:'back',input:{}};change('explicit-advance',{chapter:ch,axis,token:c.pending.token})}return runOnce(ch)}
 function resolvePending(ch,input={}){const c=record(ch);if(!c.pending)return Promise.resolve({status:'no-pending'});if(input.cultistsEscapedVerifiedIds){setFacts({campaignLog:{cultistsEscapedVerified:true,cultistsEscapedVerifiedIds:input.cultistsEscapedVerifiedIds}})}c.pending.input={...c.pending.input,...clone(input)};delete c.pending.gate;save();return runOnce(ch)}
 function setFacts(value){state.facts={...state.facts,...clone(value),campaignLog:{...state.facts.campaignLog,...clone(value.campaignLog||{})}};change('facts-updated');return clone(state.facts)}
 function restoreChapter(ch,value){if(!CFG[ch])throw Error('Unknown core chapter');epoch++;window.directorDebug?.cancelQueue('progress-restored');running.clear();const c=record(ch);c.chapterRunId=state.runId+'-'+ch+'-restored-'+Date.now().toString(36);c.initialized=value.initialized!==false;c.pending=null;c.terminal=false;c.sharedFinal=false;c.initialReadPending=[];delete c.initialStudy;
  const axis=(key,allowed)=>{const id=value[key+'CardId'];if(id==null||id==='')return null;if(!allowed.includes(id)&&id!=='01145')throw Error('Invalid '+key+' card');return {cardId:id,face:value[key+'Face']||'A',version:(c.axes[key]?.version||0)+1}};c.axes={act:axis('act',CFG[ch].acts),agenda:axis('agenda',CFG[ch].agendas)};if(value.sharedFinal){c.axes.act={cardId:'01145',face:'B',version:(c.axes.act?.version||0)+1};c.axes.agenda={...c.axes.act};c.sharedFinal=true}change('progress-restored',{chapter:ch,axes:c.axes});return clone(c)}
 function reset(){epoch++;running.clear();state=fresh();save();change('newgame')}
 function startChapter(ch,openingId){if(!CFG[ch])return Promise.resolve({status:'unsupported'});if(record(ch).initialReadPending?.length)return resumeInitialCards(ch);if(studyPending(ch)&&window.coreLinkage.mode==='verified-auto')return enterInitialStudy(ch);const id=openingId||CFG[ch].opening[0];if(!CFG[ch].opening.includes(id))return Promise.resolve({status:'invalid-opening'});if(ch==='arkham'&&!openingId)return Promise.resolve({status:'opening-choice-required',choices:CFG[ch].opening});return window.directorDebug.playBranch(id,{intent:'chapterStart'})}
 async function chooseFinal(ch,choice,confirmation={}){const c=record(ch);if(!c.sharedFinal||c.terminal)return {status:'not-final'};const codes={'enemy-defeated':'R2','sacrifice-lita':'R3','all-out':'no_resolution'};if(!codes[choice])return {status:'invalid-choice'};if(choice==='sacrifice-lita'&&!(confirmation.controlsLita===true&&confirmation.actionPaid===true))return {status:'manual-required',reason:'当前调查员须控制丽塔并花费行动，不能仅因丽塔在场'};if(confirmation.conditionConfirmed!==true)return {status:'manual-required',reason:'请按实际桌面条件选择'};c.terminal=true;c.resolution=codes[choice];change('resolution-selected',{chapter:ch,resolution:c.resolution,manual:true});return play([end(ch,c.resolution)])}
 function getFooterActions(ch){if(!CFG[ch])return [];const c=viewRecord(ch);if(c.terminal)return [];if(!c.initialized)return [{id:'start-'+ch,kind:'start',label:'从本章开场开始',execute:()=>startChapter(ch),choices:ch==='arkham'?CFG[ch].opening:[]}];if(c.initialReadPending?.length)return [{id:'resume-initial-'+ch,kind:'initial-resume',label:'继续起始卡演出',execute:()=>resumeInitialCards(ch)}];if(c.sharedFinal)return [{id:'final-'+ch,kind:'final',label:'终局条件',choices:[{id:'enemy-defeated',label:'乌默尔多斯已被击败'},{id:'sacrifice-lita',label:'控制丽塔并花费行动献祭'},{id:'all-out',label:'所有调查员已撤退或被击败'}]}];return ['act','agenda'].map(axis=>{const a=c.axes[axis],presentation=c.pending?.axis===axis&&c.pending.cardId==='01108'&&c.pending.phase==='presentation';return {id:'advance-'+ch+'-'+axis,axis,kind:presentation?'presentation-resume':c.pending?.axis===axis&&c.pending.gate?'manual':'advance',label:presentation?(c.pending.presentationFollowupHandled?'完成此次推进':'继续走廊转场'):c.pending?.axis===axis?'继续'+(axis==='act'?'行动':'密谋')+'结算':(axis==='act'?'行动推进':'密谋推进'),scene:presentation?null:a&&scene(front(a.cardId)),cardId:a?.cardId,condition:presentation?null:window.ADVANCE_CONDITIONS?.[a?.cardId],disabled:running.size>0||!a||!!c.pending&&c.pending.axis!==axis,gate:c.pending?.axis===axis?clone(c.pending.gate||null):null,execute:()=>advance(ch,axis)}})}
 document.addEventListener('companion:newgame',reset);window.coreLinkage?.registerAxisValidator(valid);window.directorDebug?.registerQueueResolver('core-progression',queueResolver);
 window.coreProgression={config:CFG,getState:()=>clone(state),getChapter:ch=>clone(viewRecord(ch)),getFooterActions,enterInitialStudy,hasPendingInitialStudy:studyPending,skipInitialPresentation,advance,resolvePending,setFacts,restoreChapter,startChapter,chooseFinal,reset,get busy(){return running.size>0},get runningChapters(){return [...running.keys()]}};
})();
