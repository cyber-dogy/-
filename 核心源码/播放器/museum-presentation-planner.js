(function(g){'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),ok=(steps,more={})=>({ok:true,steps,...more}),blocked=(reason,more={})=>({ok:false,reason,...more});
function fact(C,S,F,name,test=()=>true){const f=F?.[name];if(!f||f.status!=='confirmed'||f.origin!=='paper'||f.crossedOut===true||f.runId!==S.runId||f.teamId!==S.teamId||f.sourceChainId!==C.sourceChainId||!test(f.value))throw Error('paper-fact-required:'+name);return f.value;}
const narrate=(C,sid)=>{if(!C.scenes[sid]||C.scenes[sid].doNotPresentCombined)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[0]))+sid);return{type:'narrate',sceneId:sid,sourceTextSHA256:C.scenes[sid].textSHA256}};
const axisSet=(axis,cardId,face='A')=>({type:'axis-set',axis,cardId,face}),hold=()=>((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[1]))),paper=(gateId,text,more={})=>({type:'paper-gate',gateId,text,...more});
function resolutionTail(C,r){const rr=C.rules.resolutions[r];if(!rr)throw Error('unknown-resolution');return[narrate(C,rr.sceneId),paper('resolution-paper-'+r,(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[2])),{resolution:r,markTerminalAfterConfirmation:true,sourceConflictWarnings:(C.knownSourceConflicts||[]).filter(x=>x.id==='ally-tablet-duration').map(x=>({id:x.id,text:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[3])),sourcePointers:[...x.cn.map(s=>s.pointer),x.en.pointer]}))}),{type:'hold-final-source',sceneId:rr.sceneId},{type:'offer-next',chapter:C.rules.nextOffer.chapter,source:C.rules.nextOffer.source,autoPlay:false}];}
function plan({contract:C,state:S,action,facts:F={}}){try{
 if(!S?.runId||!S?.teamId||S.sourceChainId!==C.sourceChainId)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[4])));
 if(S.pending)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[5])));if(S.terminal&&!['replay-resolution'].includes(action))return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[6])));
 if(action==='start'){
  if(S.initialized)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[7])));fact(C,S,F,'setupReady',v=>v===true);const kidnapped=fact(C,S,F,(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[8])),v=>typeof v==='boolean');
  return ok([{type:'initialize-axes',axes:clone(C.rules.initial.axes)},narrate(C,'web:scenario:'+C.chapter+':step:prologue:text'),narrate(C,kidnapped?C.rules.introBranch.trueScene:C.rules.introBranch.falseScene),narrate(C,'web:card:02122:flavor'),{type:'initial-entrance',observation:{nodeKey:'entrance',cardId:'02126',disposition:'inPlay',revealed:true,verified:true,runId:S.runId,teamId:S.teamId},source:C.setupEvidence[0]},narrate(C,'room:dwl:02126:flavor'),hold()],{initializesBothAxes:true,doesNotReadParallelAgenda1A:true});
 }
 if(!S.initialized)return blocked('chapter-not-initialized');
 if(action==='advance-act'||action==='advance-agenda'){
  const axis=action==='advance-act'?'act':'agenda',current=S.axes?.[axis];if(!current||current.face!=='A')return blocked('axis-front-not-current');fact(C,S,F,'advanceApproved',v=>v?.axis===axis&&v.cardId===current.cardId&&v.version===current.version);const id=current.cardId,steps=[axisSet(axis,id,'B')];
  if(axis==='agenda'){
   const rule=C.rules.agendas[id];if(!rule)return blocked('agenda-source-not-found');steps.push(narrate(C,'web:card:'+id+':back_flavor'),paper('agenda-'+id,C.axisCards[id].raw.backText,{requiresAllInvestigatorsFinished:id==='02121'}));if(rule.next)steps.push(axisSet('agenda',rule.next),narrate(C,'web:card:'+rule.next+':flavor'),hold());else steps.push(...resolutionTail(C,'no_resolution'));return ok(steps,{otherAxisUntouched:true});
  }
  if(id==='02122'){
   const method=fact(C,S,F,'actualEntryMethod',v=>['clues-paid','entry-test-succeeded'].includes(v)),r=C.rules.act1B[method==='clues-paid'?'clues':'force'];steps.push(narrate(C,r.sceneId),paper('entry-'+method,method==='clues-paid'?(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[9])):(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[10])),{confirmedEntryMethod:method,noForcedInvestigatorMovement:true}),axisSet('act',r.targetAct),narrate(C,'web:card:'+r.targetAct+':flavor'),hold());return ok(steps,{entryMethod:method,exclusiveSource:true});
  }
  if(id==='02123'||id==='02124'){
   fact(C,S,F,'restrictedEntered',v=>v===true);const r=C.rules.act2[id];steps.push(narrate(C,r.backScene),paper('act2-'+id,C.axisCards[id].raw.backText,{doNotInferMonsterFromAudio:true}),axisSet('act','02125'),narrate(C,'web:card:02125:flavor'),hold());return ok(steps,{selectedAct2Only:id});
  }
  if(id==='02125'){fact(C,S,F,'restrictedNoClues',v=>v===true);steps.push(narrate(C,(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[11]))),(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[12])));return ok(steps);}
  return blocked('act-source-not-found');
 }
 if(action==='no-resolution'){fact(C,S,F,(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[13])),v=>v===true);return ok([paper((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[14])),(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[15])),{requiresAllInvestigatorsFinished:true}),...resolutionTail(C,'no_resolution')]);}
 if(action==='narrate-room'){if(!S.hold?.sceneId)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[16])));return ok(C.scenes[S.hold.sceneId]?.ambientOnly?[hold()]:[narrate(C,S.hold.sceneId),hold()],{explicitRoomReplay:true,axesUntouched:true});}
 if(action==='replay-resolution'){if(!S.terminal||!S.resolution)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_d02d147f7549418a[17])));return ok([narrate(C,C.rules.resolutions[S.resolution].sceneId),{type:'hold-final-source',sceneId:C.rules.resolutions[S.resolution].sceneId}],{replayOnly:true,terminalStateUnchanged:true});}
 return blocked('unknown-action');
}catch(e){return blocked(e.message);}}
function expandChoice(C,choiceId,value){if(choiceId!=='book-decision'||!Object.hasOwn(C.rules.act3.choices,value))return blocked('choice-not-in-source');return ok(resolutionTail(C,C.rules.act3.choices[value]),{selectedResolution:C.rules.act3.choices[value]});}
const api={plan,expandChoice};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.MuseumPresentationPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
