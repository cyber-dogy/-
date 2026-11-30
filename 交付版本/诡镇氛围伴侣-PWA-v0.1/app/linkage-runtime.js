'use strict';
// Deterministic, explicit-advance board effects. This module never listens to scene playback.
(()=>{
 const DATA=window.CORE_LINKAGE_RULES||{rules:[],advanceRuleIdsByCard:{}},KEY='arkham-core-linkage-v1';
 const clone=x=>JSON.parse(JSON.stringify(x)),fresh=()=>({version:0,locationStates:{},investigators:{},activeInvestigatorIds:null,enemyInstances:{},allies:{},setAsideCardIds:null,completeness:{}});
 let mode='hints',board=fresh(),validator=null,provider=null,providerOwner=null;const ledger=new Map(),adapters=new Map();
 try{const saved=JSON.parse(sessionStorage.getItem(KEY)||'null');if(saved){mode=['off','hints','verified-auto'].includes(saved.mode)?saved.mode:'hints';board={...fresh(),...saved.board};for(const row of saved.ledger||[])ledger.set(...row)}}catch{}
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({mode,board,ledger:[...ledger]}))}catch{}};
 function emit(name,detail){document.dispatchEvent(new CustomEvent(name,{detail:clone(detail)}))}
 function setMode(next){if(!['off','hints','verified-auto'].includes(next))throw Error('Unknown rule mode');mode=next;save();emit('companion:linkage-mode',{mode});emit('companion:linkage-modechange',{mode});return mode}
 function snapshot(){return clone(board)}
 function adoptSnapshot(value){board={...fresh(),...clone(value),version:board.version+1};save();return snapshot()}
 function sourceSnapshot(context){const value=provider?.(context);if(value&&typeof value.then==='function')throw Error('Board provider must be synchronous');return value?{...fresh(),...clone(value),version:board.version}:snapshot()}
 function fail(field){const error=Error('尚需确认：'+field);error.fact=field;throw error}
 function need(condition,field){if(!condition)fail(field)}
 const LOC=id=>String(id).replace(/^core:/,'');
 function location(s,id){return s.locationStates[LOC(id)]}
 function inPlay(s,id){return location(s,id)?.inPlay===true&&location(s,id)?.removed!==true}
 function assertAside(s,ids){need(Array.isArray(s.setAsideCardIds),'放在一边卡牌清单');for(const id of ids)need(s.setAsideCardIds.includes(id),'放在一边卡牌 '+id)}
 function consumeAside(s,ids){s.setAsideCardIds=s.setAsideCardIds.filter(id=>!ids.includes(id))}
 function effectiveEnemyLocation(s,e){if(e.engagedWith){const i=s.investigators[e.engagedWith];need(i?.locationCardId,'交战敌人控制者实际地点');return LOC(i.locationCardId)}return e.locationCardId?LOC(e.locationCardId):null}
 function activeIds(s){need(s.completeness?.investigators===true&&Array.isArray(s.activeInvestigatorIds),'本局仍在场调查员名单');for(const id of s.activeInvestigatorIds)need(s.investigators[id],'调查员 '+id);return s.activeInvestigatorIds}
 function flatten(actions,ctx){const out=[];for(const a of actions){if(!a.autoAllowed)continue;if(a.type==='conditional_actions'){const stage=ctx.currentAct?.stage;need([1,2,3].includes(stage),'当前实际行动阶段');const branch=a.branches.find(b=>b.when.currentActStageIn.includes(stage));need(branch,'适用行动阶段');out.push(...flatten(branch.actions,ctx))}else out.push(a)}return out}
 function executeAction(s,a,ctx,events,done){
  const ids=a.cardIds||[],dest=a.destination?.locationCardId;
  if(a.type==='put_locations_into_play'){
   for(const id of ids){if(a.onlyIfNotInPlay&&inPlay(s,id))continue;assertAside(s,[id]);s.locationStates[id]={...(s.locationStates[id]||{}),inPlay:true,removed:false,revealed:false};consumeAside(s,[id])}
  }else if(a.type==='discard_enemies_at_location'){
   need(s.completeness?.enemies===true,'全部在场敌人实例与位置');
   for(const [instanceId,e] of Object.entries(s.enemyInstances)){if(e.zone&&e.zone!=='play')continue;const loc=effectiveEnemyLocation(s,e);need(loc,'敌人 '+instanceId+' 的实际位置');if(loc!==a.locationCardId)continue;e.zone='discard';e.engagedWith=null;events.push({type:'enemiesDiscarded',cardId:e.cardId,locationCardId:loc,enemyInstanceId:instanceId,entityId:e.entityId||null,countsAsDefeat:false,awardVictory:false})}
  }else if(a.type==='place_investigators_at_location'){
   need(inPlay(s,dest),'移动目标地点已在场');const ids=activeIds(s);need(s.completeness?.enemies===true,'交战敌人实例清单');
   for(const id of ids){const i=s.investigators[id];i.locationCardId=dest;for(const [eid,e] of Object.entries(s.enemyInstances)){if(e.zone!=='discard'&&e.zone!=='removed'&&e.engagedWith===id){e.locationCardId=dest;events.push({type:'enemiesMoved',cardId:e.cardId,enemyInstanceId:eid,entityId:e.entityId||null,locationCardId:dest,reason:'engaged-with-placed-investigator'})}}}
   events.push({type:'investigatorsPlaced',investigatorIds:ids,investigatorAssetIds:ids.map(id=>s.investigators[id].assetId||id),cardIds:ids.map(id=>s.investigators[id].cardId).filter(Boolean),locationCardId:dest});
  }else if(a.type==='remove_locations_from_game'){
   for(const id of ids){need(!Object.values(s.investigators).some(i=>i.active!==false&&LOC(i.locationCardId)===id),'移除前调查员已离开 '+id);s.locationStates[id]={...(s.locationStates[id]||{}),inPlay:false,removed:true}}
  }else if(a.type==='reveal_locations'){
   for(const id of ids){need(inPlay(s,id),'揭示目标已在场 '+id);if(a.when){need(activeIds(s).some(i=>LOC(s.investigators[i].locationCardId)===id),'真实调查员进入 '+id)}const l=s.locationStates[id];if(l.revealed!==true){l.revealed=true;if(a.printedCluesPerInvestigator===0)l.clues=0}}
  }else if(a.type==='put_story_ally_into_play'){
   need(inPlay(s,dest),'盟友目标地点已在场');assertAside(s,ids);for(const id of ids){need(!s.allies[id]||s.allies[id].zone!=='play','盟友尚未在场 '+id);s.allies[id]={cardId:id,locationCardId:dest,controller:null,zone:'play'};events.push({type:'allyPlaced',cardId:id,locationCardId:dest,controller:null,ruleInstanceId:ctx.token+'|ally|'+id})}consumeAside(s,ids);
  }else if(a.type==='spawn_enemies'||a.type==='spawn_enemies_from_campaign_log'){
   let chosen=ids;
   if(a.type==='spawn_enemies_from_campaign_log'){const log=ctx.facts?.campaignLog;need(log?.cultistsEscapedVerified===true&&Array.isArray(log.cultistsEscapedVerifiedIds),'实际核对的未落网异教徒日志');chosen=log.cultistsEscapedVerifiedIds;need(new Set(chosen).size===chosen.length,'未落网日志无重复');need(chosen.every(id=>a.acceptedCardIds.includes(id)),'未落网日志卡号可识别')}
   need(inPlay(s,dest),'敌人生成目标地点已在场');need(s.completeness?.enemies===true,'现存敌人实例清单');
   if(a.fromZone==='set_aside')assertAside(s,chosen);
   for(const id of chosen){need(!Object.values(s.enemyInstances).some(e=>e.cardId===id&&(!e.zone||e.zone==='play')),'唯一敌人不重复生成 '+id);const instanceId='rule:'+ctx.token+'|'+done.length+'|'+id;s.enemyInstances[instanceId]={instanceId,ruleInstanceId:instanceId,cardId:id,locationCardId:dest,zone:'play',engagedWith:null};events.push({type:'enemiesSpawned',cardId:id,enemyInstanceId:instanceId,ruleInstanceId:instanceId,locationCardId:dest,controller:null})}
   if(a.fromZone==='set_aside')consumeAside(s,chosen);
  }else if(a.type==='replace_current_axes'){
   s.axes={act:{cardId:ids[0],face:'B'},agenda:{cardId:ids[0],face:'B'},shared:true};
  }else fail('尚未实现的确定动作 '+a.type);
  done.push(clone(a));
 }
 function contextRules(ctx){return DATA.rules.filter(r=>DATA.advanceRuleIdsByCard?.[ctx.cardId]?.includes(r.id)).sort((a,b)=>(a.trigger.event==='advanceBeforeFlip'?0:1)-(b.trigger.event==='advanceBeforeFlip'?0:1))}
 function prepareAdvance(ctx){
  const rs=contextRules(ctx),hints=rs.map(r=>r.source.rawText).filter(Boolean);if(mode==='off')return {status:'off',mode,actions:[],hints:[],missingFacts:[]};
  if(mode==='hints')return {status:'hints',mode,actions:[],hints,missingFacts:[]};
  if(ctx.facts?.entityManagementEnabled===false)return {status:'unmanaged',mode,actions:[],hints,missingFacts:[]};
  let before,next,actions=[],events=[];
  try{before=sourceSnapshot(ctx);next=clone(before);for(const r of rs){if(!r.autoAllowed)continue;for(const a of flatten(r.actions,ctx))executeAction(next,a,ctx,events,actions)}return {status:'prepared',mode,before,next,actions,events,hints,missingFacts:[]}}
  catch(error){return {status:'missing-facts',mode,actions:[],events:[],hints,missingFacts:[error.fact||error.message]}}
 }
 function applyAdvance(ctx){
  if(ctx?.type!=='explicitAdvance'||!ctx.token)return {status:'rejected',reason:'explicitAdvance token required'};
  const key=[ctx.runId,ctx.chapterRunId,ctx.token].join('|');if(ledger.has(key))return {...clone(ledger.get(key)),status:'duplicate'};
  if(!validator||!validator(ctx))return {status:'stale',reason:'logical axis/version mismatch'};
  const p=prepareAdvance(ctx);if(p.status!=='prepared')return p;
  if(!p.actions.length)return {...p,status:'manual-only'};
  p.next.version=(board.version||0)+1;board=p.next;const result={status:'committed',token:ctx.token,chapter:ctx.chapter,mode,actions:p.actions,entityEvents:p.events,locationStates:clone(board.locationStates),stateBefore:p.before,stateAfter:snapshot(),hints:p.hints,missingFacts:[]};
  ledger.set(key,{status:'committed',token:ctx.token,version:board.version});save();emit('companion:linkage-committed',result);for(const adapter of adapters.values())try{adapter(clone(result))}catch(error){emit('companion:linkage-adapter-error',{message:error.message,token:ctx.token})}return result;
 }
 function reset(){board=fresh();ledger.clear();save();emit('companion:linkage-reset',{mode});}
 document.addEventListener('companion:newgame',reset);
 window.coreLinkage={data:DATA,get mode(){return mode},setMode,getSnapshot:snapshot,getLocationState:id=>{const value=board.locationStates[LOC(id)];return value?clone(value):undefined},setBoardSnapshot:adoptSnapshot,registerFactProvider:(fn,options={})=>{provider=fn;providerOwner=options.owner||'external'},getFactProviderInfo:()=>({registered:!!provider,owner:providerOwner}),registerAxisValidator:fn=>validator=fn,registerAdapter:(key,fn)=>{adapters.set(key,fn);return()=>adapters.delete(key)},prepareAdvance,applyAdvance,reset,getLedger:()=>clone([...ledger])};
})();
