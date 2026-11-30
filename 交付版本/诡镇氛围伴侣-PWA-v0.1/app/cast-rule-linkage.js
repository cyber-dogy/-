'use strict';
// Optional staged adapter. React only to a successfully committed, verified rule transaction.
(()=>{
 const KEY='arkham-cast-linkage-v1',cardToAsset={};
 for(const[id,entry]of Object.entries(window.CORE_ROLE_ICONS||{}))if(entry.cardId&&!window.STORYBOARD_DATA?.assets?.[id]?.selectionExcluded)cardToAsset[entry.cardId]=id;
 let aliases={},tokens=new Set(),lastGame=null,lastResult=null;
 try{const old=JSON.parse(sessionStorage.getItem(KEY)||'null');if(old){aliases=old.aliases||{};tokens=new Set(old.tokens||[]);lastGame=old.gameId||null;}}catch{}
 const cast=()=>window.sessionCastDebug;
 function save(){try{sessionStorage.setItem(KEY,JSON.stringify({gameId:cast()?.state.gameId,aliases,tokens:[...tokens].slice(-128)}))}catch{}}
 function reset(){aliases={};tokens.clear();lastGame=cast()?.state.gameId||null;save();}
 function key(card){const result='core:'+String(card||'').replace(/^core:/,'');if(!cast().locations.some(l=>l.key===result))throw Error('未登记的目标地点 '+card);return result;}
 function asset(card){const id=cardToAsset[card];if(!id)throw Error('卡号没有明确角色素材映射 '+card);return id;}
 function entityFor(event){const state=cast().state;const id=event.entityId||aliases[event.ruleInstanceId]||aliases[event.enemyInstanceId]||(state.instances[event.enemyInstanceId]?event.enemyInstanceId:null);const e=id&&state.instances[id];if(!e)throw Error('缺少准确敌人实例 '+(event.enemyInstanceId||event.cardId));if(event.cardId&&e.assetId!==asset(event.cardId))throw Error('敌人实例与卡号不一致');return e;}
 function preflight(detail){const actions=[];for(const e of detail.entityEvents||[]){
  if(e.type==='investigatorsPlaced'){const ids=e.investigatorAssetIds?.length?e.investigatorAssetIds:e.cardIds?.length?e.cardIds.map(asset):e.investigatorIds;const dest=key(e.locationCardId);if(!Array.isArray(ids)||!ids.length||ids.some(id=>!cast().state.team.includes(id)))throw Error('调查员身份未与本局已选队伍核对');actions.push({type:e.type,ids,dest,event:e});}
  else if(['enemiesDiscarded','enemiesMoved'].includes(e.type)){if(e.type==='enemiesDiscarded'&&e.countsAsDefeat!==false)throw Error('弃置必须明确countsAsDefeat=false');const entity=entityFor(e);actions.push({type:e.type,entityId:entity.entityId,dest:e.type==='enemiesMoved'?key(e.locationCardId):null,event:e});}
  else if(['enemiesSpawned','allyPlaced'].includes(e.type)){const id=asset(e.cardId),dest=key(e.locationCardId),ref=e.ruleInstanceId||e.enemyInstanceId;if(!ref)throw Error('生成/盟友入场缺少稳定ruleInstanceId');actions.push({type:e.type,assetId:id,dest,ref,event:e});}
  else throw Error('未支持的实体事件 '+e.type);
 }return actions;}
 function applyCommit(detail){if(!detail?.token||detail.mode!=='verified-auto'||!cast())return{status:'ignored'};const game=cast().state.gameId;if(lastGame!==game)reset();const token=game+'|'+detail.token;if(tokens.has(token))return{status:'duplicate'};
  let actions;try{actions=preflight(detail);}catch(error){lastResult={status:'manual-required',token:detail.token,applied:0,reason:error.message};document.dispatchEvent(new CustomEvent('companion:castlinkage-review',{detail:lastResult}));return lastResult;}
  const applied=[];for(let index=0;index<actions.length;index++){const a=actions[index],options={commandId:'rule:'+detail.token+':'+index+':'+a.type};
   if(a.type==='investigatorsPlaced')for(const id of a.ids)cast().moveInvestigator(id,a.dest,{commandId:options.commandId+':'+id});
   else if(a.type==='enemiesDiscarded')cast().removeEntity(a.entityId,'discard',options);
   else if(a.type==='enemiesMoved')cast().moveEntity(a.entityId,a.dest,options);
   else{let id=aliases[a.ref];if(id&&cast().state.instances[id]){if(cast().state.instances[id].status==='active')cast().moveEntity(id,a.dest,options);else cast().restoreEntity(id,a.dest,options);}else{const made=cast().createInstances(a.assetId,1,a.dest,options);id=made?.[0]?.entityId;if(!id)throw Error('规则角色实例缺少可追踪返回值');aliases[a.ref]=id;}if(a.event.enemyInstanceId)aliases[a.event.enemyInstanceId]=id;save();}
   applied.push(a.type);
  }tokens.add(token);lastGame=game;save();lastResult={status:'committed-to-cast',token:detail.token,applied:applied.length,actions:applied};return lastResult;
 }
 function getFactPatch(base={}){const s=cast()?.state;if(!s)return{};if(lastGame!==s.gameId)reset();const investigators={},enemyInstances={},allies={};
  for(const id of s.team){const prior=Object.entries(base.investigators||{}).find(([,i])=>i.assetId===id),index=prior?.[0]||id;const p=s.positions[id];investigators[index]={...(prior?.[1]||{}),assetId:id,cardId:Object.entries(cardToAsset).find(([,v])=>v===id)?.[0],locationCardId:p?.locationKey?.replace(/^core:/,'')||null};}
  for(const e of Object.values(s.instances)){const loc=e.locationKey?.replace(/^core:/,'')||null,cardId=Object.entries(cardToAsset).find(([,v])=>v===e.assetId)?.[0];if(!cardId)continue;
   if(e.kind==='npc'){allies[cardId]={...(base.allies?.[cardId]||{}),cardId,entityId:e.entityId,locationCardId:loc,zone:e.status==='active'?'play':e.status};continue;}
   const ruleRef=Object.entries(aliases).find(([,id])=>id===e.entityId)?.[0],prior=Object.entries(base.enemyInstances||{}).find(([,i])=>i.entityId===e.entityId),id=ruleRef||prior?.[0]||e.entityId;
   enemyInstances[id]={...(prior?.[1]||{}),instanceId:id,entityId:e.entityId,cardId,locationCardId:loc,zone:e.status==='active'?'play':e.status==='discarded'?'discard':e.status};
  }
  // This patch intentionally does not certify completeness, active-player status, set-aside cards or game-log facts.
  return{investigators,enemyInstances,allies};
 }
 const handler=e=>applyCommit(e.detail);document.addEventListener('companion:linkage-committed',handler);document.addEventListener('companion:newgame',reset);
 window.castRuleLinkage={applyCommit,getFactPatch,get aliases(){return{...aliases}},get lastResult(){return lastResult},reset,destroy(){document.removeEventListener('companion:linkage-committed',handler);document.removeEventListener('companion:newgame',reset)}};
})();
