'use strict';
// Explicit act/agenda state is independent of the selected/visible cinematic scene.
(()=>{
 if(window.coreProgression){if(window.coreProgression.preparationPortVersion==='core-preparation-port-v1')return;throw Error('replace-original-core-progression-not-double-load')}
 const KEY='arkham-core-progression-v1',clone=x=>JSON.parse(JSON.stringify(x));
 const CFG={torch:{acts:['01108','01109','01110'],agendas:['01105','01106','01107'],opening:['web:scenario:torch:step:prologue:text']},arkham:{acts:['01123'],agendas:['01121a','01122'],opening:['web:scenario:arkham:step:intro_1:text','web:scenario:arkham:step:intro_2:text']},tentacles:{acts:['01146','01147','01148'],agendas:['01143','01144','01145'],opening:['web:scenario:tentacles:step:intro:text']}};
 const fresh=()=>({version:1,runId:'core-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),chapters:{},facts:{campaignLog:{},playerCount:null},events:[],preparationMigration:{version:1,legacyChapterRunIds:[]}});
 let state=fresh(),epoch=0;const running=new Map();try{const s=JSON.parse(sessionStorage.getItem(KEY)||'null');if(s?.version===1)state=s}catch{}
 for(const c of Object.values(state.chapters))if(c.initialStudy)c.initialStudy.active=false;
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}};
 if(!state.preparationMigration){state.preparationMigration={version:1,legacyChapterRunIds:Object.values(state.chapters||{}).filter(c=>c.initialized===true&&c.chapterRunId).map(c=>c.chapterRunId)};save()}
 function change(type,detail={}){state.events.push({type,at:Date.now(),...clone(detail)});if(state.events.length>200)state.events.splice(0,state.events.length-200);save();document.dispatchEvent(new CustomEvent('companion:progression-change',{detail:{type,...clone(detail)}}))}
 function record(chapter){return state.chapters[chapter]||(state.chapters[chapter]={chapterRunId:state.runId+'-'+chapter+'-'+Date.now().toString(36),initialized:false,axes:{act:null,agenda:null},pending:null,terminal:false})}
 const viewRecord=chapter=>state.chapters[chapter]||{chapterRunId:null,initialized:false,axes:{act:null,agenda:null},pending:null,terminal:false};
 const front=id=>'web:card:'+id+':flavor',back=id=>'web:card:'+id+':back_flavor',end=(ch,r)=>'web:scenario:'+ch+':resolution:'+r+':text';
 function hasScene(id){return typeof scene==='function'&&!!scene(id)}
 function initialCards(ch){return ch==='torch'?[front(CFG[ch].acts[0])]:[front(CFG[ch].agendas[0]),front(CFG[ch].acts[0])]}
 const legacyInitial=state.chapters.torch;if(legacyInitial?.initialReadPending?.includes(front(CFG.torch.agendas[0]))){legacyInitial.initialReadPending=legacyInitial.initialReadPending.filter(id=>id!==front(CFG.torch.agendas[0]));save()}
 // Source: core.json /scenarios/torch/resolutions; actual source selection only.
 function applyResolutionCampaignLog(ch,resolution){if(ch!=='torch')return;const outcomes={no_resolution:{house_standing:true,house_burned:false,lita_finds_others:false,ghoul_priest_alive:true},R1:{house_standing:false,house_burned:true,lita_finds_others:false},R2:{house_standing:true,house_burned:false,lita_finds_others:false},R3:{house_standing:true,house_burned:false,lita_finds_others:true,ghoul_priest_alive:true}},index={no_resolution:0,R1:1,R2:2,R3:3},delta=outcomes[resolution];if(!delta)return;const c=record(ch);if(!c.terminal||c.resolution!==resolution)return;state.facts.campaignLog={...state.facts.campaignLog,...delta};c.resolutionCampaignLog={runId:state.runId,chapterRunId:c.chapterRunId,resolution,sourceFileSHA256:'b33cf16580a2addd8a9c0b72a4f7214b9890a9786d6e773c3185335a81a6a143',sourcePointer:'/scenarios/torch/resolutions/'+index[resolution],basis:'actual-source-resolution-selected',values:clone(delta)};}
 // R2 explicitly includes past_midnight; only this actual source transition may project it.
 function applyMidnightResolutionLog(ch,resolution,selectionToken){
  if(ch!=='arkham'||resolution!=='R2')return;
  const c=record(ch);if(!c.terminal||c.resolution!==resolution||typeof selectionToken!=='string'||!selectionToken.startsWith(c.chapterRunId+':'))return;
  const previous=state.facts.campaignLog?.past_midnight;
  state.facts.campaignLog={...state.facts.campaignLog,past_midnight:true};
  c.resolutionCampaignLog={runId:state.runId,chapterRunId:c.chapterRunId,resolution,selectionToken,sourceFileSHA256:'b33cf16580a2addd8a9c0b72a4f7214b9890a9786d6e773c3185335a81a6a143',sourcePointer:'/scenarios/arkham/steps/28/effects/0',sourceResolutionStepsPointer:'/scenarios/arkham/resolutions/2/steps',basis:'actual-source-resolution-selected',priorPastMidnight:typeof previous==='boolean'?previous:null,values:{past_midnight:true}};
 }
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
 // A completed manual opening is presentation evidence only. It does not initialize axes until its explicit footer action.
 const manualOpenings=new Map(),ARKHAM_INTRO3='web:scenario:arkham:step:intro_3:text';
 function openingMediaKey(id){const s=scene(id);return s?JSON.stringify([s.text,voiceTracks(s).map(t=>[t.src,t.speaker,t.voiceId,t.speakerSeed,t.sha256,t.audioSHA256,t.immutableIdentitySHA256,t.referenceSHA256,t.fixedICLSHA256,t.durationSeconds])]):null}
 function manualOpeningPlan(ch,id,ids=[id]){const c=record(ch),finalId=ids[ids.length-1]||id,remainingOpenings=ch==='arkham'&&finalId!==ARKHAM_INTRO3?[ARKHAM_INTRO3]:[];return{kind:'manual-core-opening',runId:state.runId,chapter:ch,chapterRunId:c.chapterRunId,epoch,finalId,remainingOpenings,mediaKey:openingMediaKey(finalId)}}
 function manualChapterFor(id){return Object.keys(CFG).find(ch=>CFG[ch].opening.includes(id))||(id===ARKHAM_INTRO3?'arkham':null)}
 function manualOpeningOptions(ch,id,ids,options){const plan=manualOpeningPlan(ch,id,ids);return{presentationPlan:plan,onSceneComplete:async detail=>{await options.onSceneComplete?.(detail);if(detail.sceneId===plan.finalId&&detail.reason==='ended')rememberManualOpening(plan,'ended',window.directorDebug.state.token+1)}}}
 function planManualOpeningSequence(ids,options={}){const ch=ids?.length===1&&manualChapterFor(ids[0]);if(!ch||record(ch).initialized||options.presentationPlan||!options.forceNarration&&!['replay','preview','presentation-navigation','narration-insert'].includes(options.intent))return;return manualOpeningOptions(ch,ids[0],ids,options)}
 function rememberManualOpening(plan,reason,queueToken){const ch=plan?.chapter,c=viewRecord(ch),r=getPreparationReceipt(ch),q=window.directorDebug?.state;if(plan?.kind!=='manual-core-opening'||!CFG[ch]||plan.runId!==state.runId||plan.epoch!==epoch||plan.chapterRunId!==c.chapterRunId||c.initialized||c.axes.act||c.axes.agenda||c.pending||c.terminal||c.sharedFinal||!r||S.live!==plan.finalId||plan.mediaKey!==openingMediaKey(plan.finalId)||q?.presentationPlan!==plan||!['ended','explicitly-skipped'].includes(reason))return false;manualOpenings.set(ch,{...plan,receiptId:r.receiptId,liveStart:S.liveStart,voiceToken:S.voiceToken,queueToken,reason});return true}
 function manualOpeningOffer(ch){const p=manualOpenings.get(ch),c=viewRecord(ch),r=getPreparationReceipt(ch),q=window.directorDebug?.state;if(!p||p.runId!==state.runId||p.epoch!==epoch||p.chapterRunId!==c.chapterRunId||c.initialized||c.axes.act||c.axes.agenda||c.pending||c.terminal||c.sharedFinal||!r||r.receiptId!==p.receiptId||S.live!==p.finalId||S.liveStart!==p.liveStart||S.voiceToken!==p.voiceToken||p.mediaKey!==openingMediaKey(p.finalId)||['playing','paused'].includes(S.voice)||q?.token!==p.queueToken||q.ids.length||q.busy||running.size||window.SceneDecision?.open||!window.directorDebug.hasPreEntryGate?.('core-chapter-preparation')||window.directorDebug.getPreEntryGateStatus?.().active)return null;const flag=state.facts.campaignLog?.lita_finds_others;if(ch==='arkham'&&typeof flag!=='boolean')return null;return{proof:p,openingId:CFG[ch].opening[ch==='arkham'&&flag===false?1:0]}}
 function continueManualOpening(ch,proof){const offer=manualOpeningOffer(ch);if(!offer||offer.proof!==proof)return Promise.resolve({status:'stale-manual-opening'});manualOpenings.delete(ch);if(proof.remainingOpenings.length){const run=state.runId,chapterRun=record(ch).chapterRunId,operationEpoch=epoch;return play([...proof.remainingOpenings,...initialCards(ch)],{presentationPlan:initialPlan(ch,offer.openingId),onSceneComplete:({sceneId,reason})=>{if(state.runId!==run||epoch!==operationEpoch||record(ch).chapterRunId!==chapterRun)return;if(sceneId===proof.remainingOpenings[proof.remainingOpenings.length-1]&&reason==='ended')initialize(ch,offer.openingId);if(initialCards(ch).includes(sceneId))initialSceneRead(ch,sceneId,reason)}})}initialize(ch,offer.openingId);return resumeInitialCards(ch)}
 document.addEventListener('companion:presentation-skipped',e=>{const p=window.directorDebug?.state.presentationPlan;if(e.detail?.sceneId!==p?.finalId)return;if(rememberManualOpening(p,'explicitly-skipped',window.directorDebug.state.token))document.dispatchEvent(new CustomEvent('companion:progression-change',{detail:{type:'manual-opening-completed',chapter:p.chapter,entityMutation:false,axesMutation:false}}))});
 document.addEventListener('companion:newgame',()=>manualOpenings.clear());
 function queueResolver({id,options,defaultIds}){
  const openingChapter=Object.keys(CFG).find(ch=>CFG[ch].opening.includes(id)),manualChapter=openingChapter||(id===ARKHAM_INTRO3?'arkham':null);
  if(manualChapter&&defaultIds.every(q=>manualChapterFor(q)===manualChapter)&&(!openingChapter||options.forceNarration||['replay','preview','presentation-navigation'].includes(options.intent))&&!record(manualChapter).initialized)return manualOpeningOptions(manualChapter,id,defaultIds,options);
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
  if(!CFG[ch].opening.includes(plan.openingId)||detail.isCurrent?.()===false)return {handled:false};
  if(ch!=='torch'){
   const intro3='web:scenario:arkham:step:intro_3:text',current=detail.sceneId;
   const openingIds=ch==='arkham'?[plan.openingId,intro3]:[plan.openingId];
   const expected=[...openingIds,...initialCards(ch)];
   if(!Array.isArray(detail.queue)||!detail.queue.includes(current)||!expected.includes(current)||detail.queue.some(id=>!expected.includes(id)))return {handled:false};
   const run=state.runId,chapterRun=c.chapterRunId,operationEpoch=epoch;
   const owns=()=>state.runId===run&&epoch===operationEpoch&&state.chapters[ch]?.chapterRunId===chapterRun;
   const openingIndex=openingIds.indexOf(current);
   let remainingOpenings=[];
   if(!c.initialized){
    if(openingIndex<0)return {handled:false};
    remainingOpenings=openingIds.slice(openingIndex+1);
    if(!remainingOpenings.length)initialize(ch,plan.openingId);
   }
   if(c.initialized&&c.initialReadPending?.includes(current)){
    c.initialReadPending=c.initialReadPending.filter(id=>id!==current);
    change('initial-card-explicitly-skipped',{chapter:ch,sceneId:current,naturalEnded:false});
   }
   const ids=[...remainingOpenings,...(c.initialized?(c.initialReadPending||[]):initialCards(ch))];
   change('initial-presentation-skip-continue-unread',{chapter:ch,sceneId:current,nextSceneId:ids[0]||null,naturalEnded:false,entityMutation:false});
   if(ids.length)Promise.resolve(play(ids,{presentationPlan:plan,onSceneComplete:({sceneId,reason})=>{
    if(!owns())return;
    if(remainingOpenings.includes(sceneId)&&sceneId===remainingOpenings[remainingOpenings.length-1]&&reason==='ended')initialize(ch,plan.openingId);
    if(initialCards(ch).includes(sceneId))initialSceneRead(ch,sceneId,reason);
   }})).catch(error=>notify('起始演出未能继续，请重试：'+error.message));
   return {handled:true,chapter:ch,continuingInitialPresentation:ids.length>0,nextSceneId:ids[0]||null,initialAxesReady:c.initialized,entityMutation:false};
  }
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
   if(resolution){c.terminal=true;c.resolution=resolution;c.pending=null;applyResolutionCampaignLog(ch,resolution);applyMidnightResolutionLog(ch,resolution,p.token);change('resolution-selected',{chapter:ch,resolution,token:p.token});return play([end(ch,resolution)],{intent:'source-ending-resolution'})}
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
 function startChapter(ch,openingId){if(!CFG[ch])return Promise.resolve({status:'unsupported'});if(record(ch).initialReadPending?.length)return resumeInitialCards(ch);if(studyPending(ch)&&window.coreLinkage.mode==='verified-auto')return enterInitialStudy(ch);let id=openingId||CFG[ch].opening[0];if(!CFG[ch].opening.includes(id))return Promise.resolve({status:'invalid-opening'});const fromPreparation=ch==='arkham'&&!openingId;if(fromPreparation){const flag=state.facts.campaignLog?.lita_finds_others;if(typeof flag==='boolean')id=CFG[ch].opening[flag?0:1];else if(!window.directorDebug.hasPreEntryGate?.('core-chapter-preparation'))return Promise.resolve({status:'opening-choice-required',choices:CFG[ch].opening})}return window.directorDebug.playBranch(id,{intent:'chapterStart',...(fromPreparation?{openingSelection:'from-preparation'}:{})})}
 async function chooseFinal(ch,choice,confirmation={}){const c=record(ch);if(!c.sharedFinal||c.terminal)return {status:'not-final'};const codes={'enemy-defeated':'R2','sacrifice-lita':'R3','all-out':'no_resolution'};if(!codes[choice])return {status:'invalid-choice'};if(choice==='sacrifice-lita'&&!(confirmation.controlsLita===true&&confirmation.actionPaid===true))return {status:'manual-required',reason:'当前调查员须控制丽塔并花费行动，不能仅因丽塔在场'};if(confirmation.conditionConfirmed!==true)return {status:'manual-required',reason:'请按实际桌面条件选择'};c.terminal=true;c.resolution=codes[choice];change('resolution-selected',{chapter:ch,resolution:c.resolution,manual:true});return play([end(ch,c.resolution)],{intent:'source-ending-resolution'})}
 function getFooterActions(ch){if(!CFG[ch])return [];const c=viewRecord(ch);if(c.terminal)return [];if(!c.initialized){const offer=manualOpeningOffer(ch);if(offer)return[{id:'start-'+ch+'-after-manual-opening',kind:'start',label:offer.proof.remainingOpenings.length?'继续后续开场与起始卡':'继续起始卡演出',execute:()=>continueManualOpening(ch,offer.proof)}];return [{id:'start-'+ch,kind:'start',label:'从本章开场开始',execute:()=>startChapter(ch),choices:ch==='arkham'&&!window.directorDebug.hasPreEntryGate?.('core-chapter-preparation')?CFG[ch].opening:[]}];}if(c.initialReadPending?.length)return [{id:'resume-initial-'+ch,kind:'initial-resume',label:'继续起始卡演出',execute:()=>resumeInitialCards(ch)}];if(c.sharedFinal)return [{id:'final-'+ch,kind:'final',label:'终局条件',choices:[{id:'enemy-defeated',label:'乌默尔多斯已被击败'},{id:'sacrifice-lita',label:'控制丽塔并花费行动献祭'},{id:'all-out',label:'所有调查员已撤退或被击败'}]}];return ['act','agenda'].map(axis=>{const a=c.axes[axis],presentation=c.pending?.axis===axis&&c.pending.cardId==='01108'&&c.pending.phase==='presentation';return {id:'advance-'+ch+'-'+axis,axis,kind:presentation?'presentation-resume':c.pending?.axis===axis&&c.pending.gate?'manual':'advance',label:presentation?(c.pending.presentationFollowupHandled?'完成此次推进':'继续走廊转场'):c.pending?.axis===axis?'继续'+(axis==='act'?'行动':'密谋')+'结算':(axis==='act'?'行动推进':'密谋推进'),scene:presentation?null:a&&scene(front(a.cardId)),cardId:a?.cardId,condition:presentation?null:window.ADVANCE_CONDITIONS?.[a?.cardId],disabled:running.size>0||!a||!!c.pending&&c.pending.axis!==axis,gate:c.pending?.axis===axis?clone(c.pending.gate||null):null,execute:()=>advance(ch,axis)}})}

 // Preparation receipts live inside this existing chapter/run owner, never in the generic view.
 function preparationTicket(ch){const c=state.chapters[ch],p=c?.preparation;if(!CFG[ch]||!p)return null;return{owner:'coreProgression',campaignId:'core',chapterId:ch,runId:state.runId,chapterRunId:c.chapterRunId,epoch,sourceRevision:p.sourceRevision,revision:p.revision,requestToken:p.requestToken,axesKey:JSON.stringify(c.axes),progressKey:JSON.stringify({initialized:c.initialized,pending:c.pending?.token||null,terminal:c.terminal,sharedFinal:!!c.sharedFinal}),campaignLogKey:JSON.stringify(state.facts.campaignLog||{})}}
 function currentPreparation(t){const actual=t&&preparationTicket(t.chapterId);return!!actual&&JSON.stringify(actual)===JSON.stringify(t)}
 function requestPreparation(ch,{sourceRevision}={}){if(!CFG[ch]||!/^[a-f0-9]{64}$/.test(sourceRevision||''))throw Error('reviewed-setup-spec-SHA256-and-core-chapter-required');const c=record(ch);if(c.preparation&&c.preparation.sourceRevision!==sourceRevision&&c.initialized)throw Error('active-core-setup-source-drift-review-required');if(!c.preparation||c.preparation.sourceRevision!==sourceRevision||c.preparation.scopeChapterRunId!==c.chapterRunId){const revision=(c.preparation?.revision||0)+1;c.preparation={sourceRevision,revision,scopeChapterRunId:c.chapterRunId,requestToken:c.chapterRunId+':prepare:'+revision,receipt:null};change('chapter-preparation-requested',{chapter:ch,sourceRevision,revision})}return preparationTicket(ch)}
 function getPreparationReceipt(ch){const c=state.chapters[ch],r=c?.preparation?.receipt;return r&&r.runId===state.runId&&r.chapterRunId===c.chapterRunId&&r.sourceRevision===c.preparation.sourceRevision?clone(r):null}
 function commitPreparation(t,summary={},ports={}){if(!currentPreparation(t))return{status:'stale-owner-ticket'};if(summary.sourceRevision!==t.sourceRevision||summary.kind!=='initial-tabletop-setup-confirmed'||summary.actualPaperSetupConfirmed!==true||summary.directorSourceApproved!==true||(summary.tableRegistration?.kind!=='standard-setup-explicitly-confirmed'||summary.tableRegistration.runId!==t.runId||summary.tableRegistration.chapterRunId!==t.chapterRunId||summary.tableRegistration.sourceRevision!==t.sourceRevision||summary.tableRegistration.requestToken!==t.requestToken))return{status:'blocked',message:'请确认本幕实际卡牌与地图布置'};const delta=summary.campaignLog||{},allowed=new Set(['house_standing','house_burned','lita_finds_others','ghoul_priest_alive','past_midnight','cultistsEscapedVerified','cultistsEscapedVerifiedIds','cultistsEscapedCount','cultistsEscapedCountVerified']);for(const[k,v]of Object.entries(delta)){if(!allowed.has(k)||(k==='cultistsEscapedCount'?(!Number.isSafeInteger(v)||v<0||v>6):k==='cultistsEscapedVerifiedIds'?(!Array.isArray(v)||new Set(v).size!==v.length||v.some(id=>!['01121b','01137','01138','01139','01140','01141'].includes(id))):typeof v!=='boolean'))return{status:'blocked',message:'需要明确且可识别的实体战役日志'}}const logs={...state.facts.campaignLog,...delta};if(logs.house_standing===true&&logs.house_burned===true)return{status:'blocked',message:'房屋日志互相冲突，需核实实牌日志'};for(const[k,v]of Object.entries(delta))if(typeof state.facts.campaignLog?.[k]==='boolean'&&state.facts.campaignLog[k]!==v)return{status:'blocked',message:'已确定日志须在日志设置中明确复核，准备界面不覆盖'};let committedTable=null;if(ports.preflightOnly===true)return{status:'validated'};if(typeof ports.commitEffects==='function'){committedTable=ports.commitEffects();if(committedTable?.status!=='committed')return{status:committedTable?.status||'blocked',message:committedTable?.message||'实牌登记未提交'};if(!currentPreparation(t)){committedTable.rollback?.();return{status:'stale-owner-ticket'}}}const c=state.chapters[t.chapterId],p=c.preparation,receipt={receiptId:p.requestToken+':confirmed:'+Date.now().toString(36),runId:state.runId,chapterRunId:c.chapterRunId,chapterId:t.chapterId,sourceRevision:t.sourceRevision,requestToken:t.requestToken,revision:p.revision,playerCount:Number.isSafeInteger(state.facts.playerCount)&&state.facts.playerCount>0?state.facts.playerCount:null,headcountConfirmedByThisConfiguration:false,tableRegistration:clone(committedTable?.registration||summary.tableRegistration),physicalLayout:clone(summary.physicalLayout||{}),anonymousSlots:clone(summary.anonymousSlots||{}),paperAcknowledgements:clone(summary.paperAcknowledgements||{}),source:'explicit-user-table-facts',entityEffectsExecuted:false,at:Date.now()};state.facts={...state.facts,entityManagementEnabled:false,campaignLog:{...state.facts.campaignLog,...clone(delta)}};p.receipt=receipt;change('chapter-preparation-confirmed',{chapter:t.chapterId,receiptId:receipt.receiptId,entityEffectsExecuted:false});return{status:'confirmed',receipt:clone(receipt)}}
 function requestConfigurationDraft(ch){if(!CFG[ch])throw Error('unknown-Core-chapter');const c=record(ch);return{mode:'pending-configuration',runId:state.runId,chapterId:ch,chapterRunId:c.chapterRunId,revision:c.configurationDraftRevision||0}}
 function isCurrentConfigurationDraftTicket(t){const c=t&&state.chapters[t.chapterId];return!!c&&t.mode==='pending-configuration'&&t.runId===state.runId&&t.chapterRunId===c.chapterRunId&&t.revision===(c.configurationDraftRevision||0)}
 function getPendingConfiguration(ch){const c=state.chapters[ch],d=c?.pendingConfiguration;return d?.schemaVersion==='core-pending-configuration/1'&&d.runId===state.runId&&d.chapterRunId===c.chapterRunId?clone(d):null}
 function saveConfigurationDraft(t,patch){if(!isCurrentConfigurationDraftTicket(t))return{status:'stale'};const c=state.chapters[t.chapterId];c.configurationDraftRevision=(c.configurationDraftRevision||0)+1;c.pendingConfiguration={schemaVersion:'core-pending-configuration/1',draftId:c.chapterRunId+':pending-config:'+c.configurationDraftRevision,runId:state.runId,chapterId:t.chapterId,chapterRunId:c.chapterRunId,revision:c.configurationDraftRevision,patch:clone(patch),applied:false};change('configuration-draft-saved',{chapter:t.chapterId,revision:c.configurationDraftRevision,liveFactsChanged:false});return{status:'saved',draft:clone(c.pendingConfiguration)}}
 function isSavedConfigurationDraft(ch,d){const a=getPendingConfiguration(ch);return!!a&&a.draftId===d?.draftId&&a.runId===d.runId&&a.chapterRunId===d.chapterRunId}
 function consumeConfigurationDraft(ch,draftId,receipt){const c=state.chapters[ch],d=getPendingConfiguration(ch);if(!d||d.draftId!==draftId)return false;if(receipt&&!isCurrentConfigurationReceipt(ch,receipt))return false;c.pendingConfiguration=null;change('configuration-draft-applied',{chapter:ch,draftId,configurationReceiptId:receipt?.receiptId||null});return true}
 function getReconfigurationTicket(ch){const c=state.chapters[ch];if(!CFG[ch]||!c||!c.initialized&&!c.preparation?.receipt)return null;return{mode:'current-reconfigure',campaignId:'core',chapterId:ch,runId:state.runId,chapterRunId:c.chapterRunId,epoch,revision:c.configurationRevision||0,requestToken:c.chapterRunId+':current-config:'+(c.configurationRevision||0),stateVersion:JSON.stringify({axes:c.axes,pending:c.pending,terminal:c.terminal,sharedFinal:c.sharedFinal,initialReadPending:c.initialReadPending}),factsKey:JSON.stringify(state.facts)}}
 function isCurrentReconfigurationTicket(t){return!!t&&JSON.stringify(getReconfigurationTicket(t.chapterId))===JSON.stringify(t)}
 function getCurrentConfigurationReceipt(ch){const c=state.chapters[ch],r=c?.currentConfiguration;return r&&r.runId===state.runId&&r.chapterRunId===c.chapterRunId&&r.revision===c.configurationRevision?clone(r):null}
 function isCurrentConfigurationReceipt(ch,r){const a=getCurrentConfigurationReceipt(ch);return!!a&&a.receiptId===r?.receiptId&&a.runId===r.runId&&a.chapterRunId===r.chapterRunId&&a.revision===r.revision}
 function commitReconfiguration(t,summary={},ports={}){if(!isCurrentReconfigurationTicket(t))return{status:'stale-owner-ticket'};const reg=summary.tableRegistration;if(summary.kind!=='current-tabletop-configuration-confirmed'||summary.actualPaperConfigurationConfirmed!==true||reg?.kind!=='current-table-explicitly-confirmed'||reg.runId!==t.runId||reg.chapterRunId!==t.chapterRunId||reg.requestToken!==t.requestToken)return{status:'blocked',message:'请确认当前实际卡牌与地图配置'};if(ports.preflightOnly===true)return{status:'validated'};const applied=ports.commitEffects?.();if(applied?.status!=='committed')return{status:applied?.status||'blocked'};if(!isCurrentReconfigurationTicket(t)){applied.rollback?.();return{status:'stale-owner-ticket'}}const c=state.chapters[t.chapterId];c.configurationRevision=(c.configurationRevision||0)+1;const receipt={receiptId:c.chapterRunId+':current-config-confirmed:'+c.configurationRevision,runId:state.runId,chapterRunId:c.chapterRunId,chapterId:t.chapterId,revision:c.configurationRevision,sourceRevision:summary.sourceRevision,playerCount:Number.isSafeInteger(state.facts.playerCount)&&state.facts.playerCount>0?state.facts.playerCount:null,headcountConfirmedByThisConfiguration:false,physicalLayout:clone(summary.physicalLayout),tableRegistration:clone(applied.registration),source:'explicit-current-table-facts',initialPrepared:false,entityEffectsExecuted:false};c.currentConfiguration=receipt;state.facts={...state.facts,entityManagementEnabled:false};change('current-table-configuration-confirmed',{chapter:t.chapterId,revision:c.configurationRevision,initialSetupExecuted:false});return{status:'confirmed',receipt:clone(receipt)}}
 function getCurrentGameTicket(ch){const c=state.chapters[ch];return CFG[ch]&&c?.initialized&&state.preparationMigration.legacyChapterRunIds.includes(c.chapterRunId)?{mode:'legacy-current-game',initialPrepared:false,campaignId:'core',chapterId:ch,runId:state.runId,chapterRunId:c.chapterRunId,epoch,stateVersion:JSON.stringify({axes:c.axes,pending:c.pending,terminal:c.terminal,sharedFinal:c.sharedFinal,resolution:c.resolution,initialReadPending:c.initialReadPending}),campaignLogKey:JSON.stringify(state.facts.campaignLog||{})}:null}
 function isCurrentGameTicket(t){return!!t&&JSON.stringify(getCurrentGameTicket(t.chapterId))===JSON.stringify(t)}
 function isPreparationReceiptCurrent(ch,receipt){const actual=getPreparationReceipt(ch);return!!actual&&actual.receiptId===receipt?.receiptId&&actual.runId===receipt.runId&&actual.chapterRunId===receipt.chapterRunId&&actual.sourceRevision===receipt.sourceRevision}

 document.addEventListener('companion:newgame',reset);window.coreLinkage?.registerAxisValidator(valid);window.directorDebug?.registerQueueResolver('core-progression',queueResolver);
 const selectedTorch=state.chapters.torch;if(selectedTorch?.terminal&&!selectedTorch.resolutionCampaignLog&&state.events.some(e=>e.type==='resolution-selected'&&e.chapter==='torch'&&e.resolution===selectedTorch.resolution)){applyResolutionCampaignLog('torch',selectedTorch.resolution);save();}
 window.coreProgression={preparationPortVersion:'core-preparation-port-v1',requestPreparation,requestConfigurationDraft,isCurrentConfigurationDraftTicket,getPendingConfiguration,saveConfigurationDraft,isSavedConfigurationDraft,consumeConfigurationDraft,getReconfigurationTicket,isCurrentReconfigurationTicket,getCurrentConfigurationReceipt,isCurrentConfigurationReceipt,commitReconfiguration,getCurrentGameTicket,isCurrentGameTicket,getPreparationTicket:preparationTicket,isCurrentPreparationTicket:currentPreparation,getPreparationReceipt,commitPreparation,isPreparationReceiptCurrent,planManualOpeningSequence,config:CFG,getState:()=>clone(state),getChapter:ch=>clone(viewRecord(ch)),getFooterActions,enterInitialStudy,hasPendingInitialStudy:studyPending,skipInitialPresentation,advance,resolvePending,setFacts,restoreChapter,startChapter,chooseFinal,reset,get busy(){return running.size>0},get runningChapters(){return [...running.keys()]}};
})();
