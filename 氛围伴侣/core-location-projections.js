'use strict';
// Location presentation only. No entity commits, random results, or tabletop moves.
(()=>{
 const KEY='arkham-core-location-projections-v1',clone=x=>JSON.parse(JSON.stringify(x));
 const RULES={'01109':{axis:'act',chapter:'torch',side:'B'},'01146':{axis:'act',chapter:'tentacles',side:'B'},'01145':{axis:'agenda',chapter:'tentacles',side:'A'}};
 let ledger={};try{ledger=JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch{}
 function save(){try{sessionStorage.setItem(KEY,JSON.stringify(ledger))}catch{}}
 function known(id){const b=window.coreLinkage?.getSnapshot()?.locationStates?.[id]||{},m=window.sceneMapDebug?.getLocationState?.(id)||{};return {...b,...m};}
 function validate(ctx,r){const p=window.coreProgression,c=p?.getChapter(ctx.chapter),s=p?.getState(),a=c?.axes?.[ctx.axis];return ctx.type==='explicitAdvance'&&ctx.conditionConfirmed===true&&ctx.sourceSide===r.side&&ctx.axis===r.axis&&ctx.chapter===r.chapter&&!!ctx.token&&s?.runId===ctx.runId&&c?.chapterRunId===ctx.chapterRunId&&c?.pending?.token===ctx.token&&c.pending.cardId===ctx.cardId&&c.pending.phase==='mechanics'&&a?.cardId===ctx.cardId&&a?.version===ctx.expectedCurrentAxisVersion&&ctx.expectedCurrentAxisCardId===ctx.cardId;}
 function apply(ctx){
  const rule=RULES[ctx?.cardId];if(!rule)return {status:'unsupported'};
  if(!validate(ctx,rule))return {status:'rejected',reason:'explicit current-axis mechanics token and source face required'};
  const mode=window.coreLinkage?.mode;if(mode!=='verified-auto')return {status:mode==='off'?'off':'hints',entityMutation:false,cameraCut:false};
  const key=[ctx.runId,ctx.chapterRunId,ctx.token,ctx.cardId,rule.side].join('|');if(ledger[key])return {...clone(ledger[key]),status:'duplicate'};
  const changes={},notes=[];
  if(ctx.cardId==='01109')changes['01115']={...known('01115'),inPlay:true,removed:false,revealed:true,revealedBy:{cardId:'01109',side:'B',token:ctx.token,axisVersion:ctx.expectedCurrentAxisVersion}};
  if(ctx.cardId==='01146'){
   const value=known('01156');if(value.inPlay!==true||value.removed===true)changes['01156']={...value,inPlay:true,removed:false,revealed:value.revealed===true};
   notes.push('Only location availability; escaped cultist log and tabletop spawns are not performed here.');
  }
  if(ctx.cardId==='01145'){
   const act=window.coreProgression.getChapter(ctx.chapter).axes.act;
   if(!['01146','01147','01148'].includes(act?.cardId)||ctx.currentAct?.cardId!==act.cardId)return {status:'missing-facts',missingFacts:['actual current act 1/2/3'],entityMutation:false,cameraCut:false};
   if(act.cardId==='01146'){
    const value=known('01156');changes['01156']={...value,inPlay:true,removed:false,revealed:value.revealed===true};
   }else notes.push('Act2/3: preserve Ritual location and face. Printed enemy discard/spawn is tabletop-only; this is not a new location entry or reveal.');
  }
  const changed=Object.fromEntries(Object.entries(changes).filter(([id,value])=>JSON.stringify(known(id))!==JSON.stringify(value)));
  if(Object.keys(changed).length){const board=window.coreLinkage.getSnapshot();window.coreLinkage.setBoardSnapshot({...board,locationStates:{...board.locationStates,...changed}});window.sceneMapDebug?.applyCardState?.(changed,{token:'location-only:'+key,mode:'verified-auto'});}
  const result={phase:ctx.cardId==='01109'?'parlor-revealed-awaiting-table-configuration':ctx.cardId==='01146'?'ritual-site-opened':'ritual-site-by-current-act',chapter:ctx.chapter,status:'applied',token:ctx.token,cardId:ctx.cardId,sourceSide:rule.side,sourceAxisVersion:ctx.expectedCurrentAxisVersion,mode,locationStates:clone(changed),entityMutation:false,cameraCut:false,notes};
  ledger[key]=result;save();document.dispatchEvent(new CustomEvent('companion:location-projection',{detail:clone(result)}));return result;
 }
 function reset(){ledger={};save();}
 document.addEventListener('companion:newgame',reset);
 window.coreLocationProjections={apply,getLedger:()=>clone(ledger),reset,rules:clone(RULES)};
})();
