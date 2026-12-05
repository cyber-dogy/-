/* First revealed instance narration on the original Lost transport, no new audio/store/timer. */
(function(g){'use strict';function install({contract:C,runtime:R,director:dir,events,liveSceneId,voiceState=()=>'',emptyReady,narrativeReady=id=>R.ready(id)}){
 if(!C||!R?.readCurrentRoom||!dir?.playBranch||!events)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[0])));let pending=null,disposed=false;
 const consumed=(s,key,n,id)=>s.receipts.some(r=>r.preview!==true&&r.sceneId===id&&r.locationInstanceKey===key&&r.locationGeneration===n.generation&&(r.heard===true||r.disposition==='explicit-shown-skip'));
 const eligible=(s,key)=>{const n=s?.mapFacts?.slots?.[key],h=s?.hold,id=h?.sceneId;if(!s?.initialized||s.terminal||s.pending||R.busy||!n||n.disposition!=='inPlay'||!n.revealed||h?.slotKey!==key||!h.revealed||h.publicCardId!==n.cardId||!id)return null;return{n,h,id};};
 function cancel(){pending?.finish?.(null);pending=null;}
 async function request(key){if(disposed)return{status:'not-started',reason:'disposed'};let s=R.state,z=eligible(s,key);if(!z)return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[1]));
  if(C.scenes[z.id]?.ambientOnly||!C.scenes[z.id]?.textExact)return{status:'not-started',reason:'true-empty-no-narration'};
  if(consumed(s,key,z.n,z.id))return{status:'not-started',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[2]))};if(!narrativeReady(z.id))return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[3]));
  const q=dir.state;if(q.ids.length&&(q.ids.length!==1||q.ids[0]!==z.id||q.intent!==(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[4]))))return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[5]));
  const stamp=JSON.stringify([s.runId,s.teamId,s.sourceChainId,s.epoch,key,z.n.generation,s.holdVersion,s.mapFacts.revision,q.token]);if(pending?.stamp===stamp)return pending.promise;cancel();
  const captured={runId:s.runId,teamId:s.teamId,sourceChainId:s.sourceChainId,epoch:s.epoch,holdVersion:s.holdVersion,mapRevision:s.mapFacts.revision,generation:z.n.generation,id:z.id,token:q.token},waiting=!!q.ids.length,op={stamp,finish:null,promise:null};pending=op;
  const valid=()=>{const t=R.state,a=eligible(t,key);return pending===op&&!!a&&['runId','teamId','sourceChainId','epoch','holdVersion'].every(k=>t[k]===captured[k])&&t.mapFacts.revision===captured.mapRevision&&a.n.generation===captured.generation&&a.id===captured.id&&!consumed(t,key,a.n,a.id)&&narrativeReady(a.id)&&liveSceneId()===a.id&&!dir.state.ids.length&&!['playing','paused'].includes(voiceState());};
  op.promise=(async()=>{if(waiting){const detail=await new Promise(resolve=>{function finish(value){events.removeEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[6])),settled);events.removeEventListener('companion:newgame',fresh);op.finish=null;resolve(value);}const settled=e=>finish(e.detail),fresh=()=>finish(null);op.finish=finish;events.addEventListener((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[7])),settled);events.addEventListener('companion:newgame',fresh);});if(detail?.status!=='completed'||detail.ids?.length!==1||detail.ids[0]!==captured.id||dir.state.token!==captured.token+1)return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[8]));}else if(dir.state.token!==captured.token)return{status:'not-started',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[9]))};
   return valid()?R.readCurrentRoom():{status:'not-started',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[10]))};
  })().finally(()=>{op.finish?.(null);if(pending===op)pending=null;});return op.promise;
 }
 const originalFocus=R.focusNode,originalObserve=R.observeSlot;
 async function focus(key){const s=R.state,n=s?.mapFacts?.slots?.[key];if(!n||n.disposition!=='inPlay')return{status:'blocked',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[11]))};const map=R.getMapSnapshot?.(),id=map?.slots?.[key]?.sceneId;if(!id||!(C.scenes[id]?.ambientOnly?emptyReady?.(id):narrativeReady(id)))return{status:'blocked',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_20698f00782fbde0[12]))};
  const out=originalFocus(key);if(out?.status!=='ready')return out;return{...out,narration:await request(key)};
 }
 R.focusNode=focus;
 if(originalObserve)R.observeSlot=async key=>{const out=await originalObserve(key);return out?.status==='applied'||out?.status==='ready'?{...out,narration:await request(key)}:out;};
 const fresh=()=>cancel();events.addEventListener('companion:newgame',fresh);
 return{request,dispose(){cancel();disposed=true;events.removeEventListener('companion:newgame',fresh);R.focusNode=originalFocus;if(originalObserve)R.observeSlot=originalObserve;},createsAudio:false,createsTimer:false,createsStore:false};
}
const api={install};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.LostRoomArrivalFactory=api;
})(typeof window!=='undefined'?window:globalThis);
