/* Ports into the existing director and following owner. No audio, storage, timer or game effects. */
(function(g){'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),CH='lost_in_time_and_space';
const contextKeys=['runId','epoch','entryToken','chapterId','parentPaperToken'];
const sameContext=(a,b)=>!!a&&!!b&&contextKeys.every(k=>a[k]===b[k]);
function create({contract:C,planner:P,mapPolicy:M,driver:Driver,following:O,director:dir,events,media,askPaper,onChange=()=>{}}){
 if(!C||!P||!M||!Driver||!O?.recordFollowingEntry||!O?.acceptLostResolutionPaper||!dir?.playSequence||!events?.addEventListener||!media?.binding||!media?.emptyReady)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[0])));
 let runner=null,context=null,operation=null,active=null,epoch=0,disposed=false;
 const ctx=()=>O.getContinuationContext(CH),entry=()=>O.getFollowingEntryState(CH),current=()=>!disposed&&sameContext(context,ctx()),initial=C.rules.nativeInitialSequence;
 function prepared(c){const e=entry();return sameContext(c,ctx())&&sameContext(c,e?.initialSetupReceipt)&&e?.initialSetupReceipt?.sourceChainId===C.sourceChainId&&e?.mapFacts?.confirmed===true&&e.mapFacts.sourceChainId===C.sourceChainId;}
 const covered=c=>{const s=runner?.state()||entry()?.nativeSourceState;return prepared(c)&&s?.initialized===true&&s.sourceChainId===C.sourceChainId&&s.runId===c.runId&&s.teamId===c.entryToken+':execution-scope'};
 const readyForPreparedEntry=c=>prepared(c)&&(covered(c)||initial.every(id=>C.scenes[id]?.ambientOnly?media.emptyReady(id):!!media.binding(id)));
 function invalidate(reason){epoch++;active?.resolveSkip(false);if(current())runner?.stop(reason);onChange();}
 function hold(h){if(!current()||!h?.sceneId||!media.holdReady?.(h.sceneId))return;void dir.playBranch(h.sceneId,{intent:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[1])),forceNarration:false,environmentOnlyIds:[h.sceneId]});}
 async function presentAmbient(s){if(!current()||!media.emptyReady(s.sceneId))return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[2]))};const e=epoch,r=await dir.playSequence([s.sceneId],{intent:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[3])),forceNarration:false,environmentOnlyIds:[s.sceneId]});return current()&&e===epoch&&r?.status==='completed'&&media.emptyReady(s.sceneId)&&media.liveSceneId()===s.sceneId?{status:'presented'}:{status:'stale-or-unpresented'};}
 async function present(s,t){
  if(!current())return{status:'stale'};const b=media.binding(t.sceneId);if(!b)return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[4]))};
  const op={ticket:t,epoch,native:false,skipped:false};op.plan={lostSourceOwner:context.runId,sourceChainId:C.sourceChainId,sourceEpoch:epoch,playbackToken:t.playbackToken};op.skipPromise=new Promise(r=>op.resolveSkip=r);active=op;
  try{const done=dir.playSequence([t.sceneId],{intent:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[5])),forceNarration:true,presentationPlan:op.plan,onSceneComplete({sceneId,reason}){if(active===op&&current()&&same(dir.state.presentationPlan,op.plan)&&sceneId===t.sceneId&&reason==='ended')op.native=true;}});op.queueToken=dir.state.token;const r=await done;
   if(r?.status==='presentation-skipped'&&!op.skipped&&current()&&op.epoch===epoch)await op.skipPromise;
   if(!current()||op.epoch!==epoch||media.binding(t.sceneId)!==b)return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[6]))};
   const disposition=r?.status==='completed'&&op.native?'native-ended':r?.status==='presentation-skipped'&&op.skipped?'explicit-shown-skip':null;
   return disposition?{receipt:{...clone(t),preview:false,disposition,actualAudioBindings:b.clips.map(c=>({key:c.audioKey,path:c.path,sha256:c.sha256})),noInternalPCMGapAdded:true}}:{status:r?.status||(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[7]))};
  }finally{if(active===op)active=null;}
 }
 function ensure(){if(runner)return current()?{status:'ready'}:{status:'stale'};if(!readyForPreparedEntry(ctx()))return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[8]));
  context=clone(ctx());const e=entry(),saved=e.nativeSourceState,teamId=context.entryToken+':execution-scope';if(saved&&(saved.sourceChainId!==C.sourceChainId||saved.runId!==context.runId||saved.teamId!==teamId))return(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[9]));
  const base=saved||{version:1,sourceChainId:C.sourceChainId,runId:context.runId,teamId,mode:'campaign',epoch:0,serial:0,initialized:false,axes:{act:null,agenda:null},hold:null,holdVersion:0,pending:null,terminal:false,resolution:null,nextOffer:null,receipts:[],history:[]};
  runner=Driver.create({contract:C,planner:P,mapPolicy:M,runId:context.runId,teamId,saved:{...clone(base),mapFacts:clone(e.mapFacts)},ports:{present,presentAmbient,hold,cancel(){},save(s){if(!current())return;const n=clone(s),mapFacts=n.mapFacts;delete n.mapFacts;const out=O.recordFollowingEntry(context,s.terminal&&!s.pending?'completed':s.pending?'playing':s.initialized?'hold':'prepared',{nativeSourceState:n,mapFacts,axesInitializationPending:!s.initialized,openingMediaPending:false,actualOpeningCovered:s.initialized});if(out.status!=='recorded')throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[10])));}}});return{status:'ready'};
 }
 async function pump(){for(;;){if(!current())return{status:'stale'};const out=await runner.next();if(out.status!=='paper-gate')return out.status==='completed'&&runner.state().terminal?O.acceptLostResolutionPaper(context,runner.state()):out;
   if(!askPaper)return out;const state=runner.state(),gate=out.step,stamp=JSON.stringify([state.pending.token,state.pending.index,state.mapFacts.revision,epoch]);
   // The existing UI renders printed text and captures explicit physical facts. Cancellation retains this exact gate.
   const answer=await askPaper({gate:clone(gate),state,contract:C,knownFacts:O.getLostPreparationKnownFacts?.()||null});if(!answer?.confirmed)return{status:'paper-gate'};
   const now=runner.state();if(!current()||stamp!==JSON.stringify([now.pending?.token,now.pending?.index,now.mapFacts.revision,epoch]))return{status:'stale-paper'};
   const r=runner.confirmPaper({confirmed:true,pendingToken:out.pendingToken,gateId:gate.gateId,...runner.getMapContext(),expectedMapRevision:state.mapFacts.revision,paper:clone(answer.paper||{})});if(r.status!=='confirmed')return r;
  }}
 // Re-enter only this already initialized owner's current physical-map hold; no native action or save.
async function resumeCurrentHold(){const s=runner?.state(),h=s?.hold,key=h?.slotKey||h?.nodeKey,id=h?.sceneId,q=dir.state,voice=typeof S==='undefined'?'':S.voice;
 if(!current()||!s?.initialized||s.pending||s.terminal||s.sourceChainId!==C.sourceChainId||s.runId!==context.runId||s.teamId!==context.entryToken+':execution-scope'||!key||!id||s.mapFacts?.slots?.[key]?.disposition!=='inPlay')return{status:'blocked',reason:'same-current-initialized-hold-required'};
 const projected=M.hold(s.mapFacts,key);if(projected?.status!=='ready'||!['sceneId','slotKey','revealed','publicCardId'].every(k=>projected[k]===h[k])||!(media.holdReady?.(id)===true))return{status:'blocked',reason:'exact-current-inplay-hold-media-required'};
 if(media.liveSceneId()===id)return{status:'ready',sceneId:id,restoredCurrentHold:false,environmentOnly:true};
 if(q?.busy||q?.ids?.length||['loading','starting','buffering','playing','paused','gap'].includes(voice))return{status:'blocked',reason:'current-presentation-still-running'};
 const before=JSON.stringify(s),result=await dir.playBranch(id,{intent:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[1])),forceNarration:false,environmentOnlyIds:[id]});
 if(result?.status&&!['started','completed','already-completed','ready'].includes(result.status))return result;
 if(!current()||JSON.stringify(runner.state())!==before||media.liveSceneId()!==id)return{status:'stale',reason:'current-hold-reentry-not-presented'};
 return{status:'ready',sceneId:id,restoredCurrentHold:true,environmentOnly:true};}
async function work(a={}){const e=ensure();if(e.status!=='ready')return e;const s=runner.state();if(s.pending)return pump();if(s.terminal)return O.acceptLostResolutionPaper(context,s);
  if(!s.initialized){if(a.action&&a.action!=='start')return{status:'blocked',reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[11]))};const r=runner.enqueue('start');return r.ok?pump():{status:'blocked',reason:r.reason};}
  if(!a.action||a.action==='resume')return resumeCurrentHold();const r=runner.enqueue(a.action,a.facts||{});return r.ok?pump():{status:'blocked',reason:r.reason};
 }
 function execute(a){if(disposed)return Promise.resolve({status:'disposed'});if(operation)return operation;operation=Promise.resolve().then(()=>work(a)).catch(e=>({status:'blocked',reason:String(e.message||e)})).finally(()=>{operation=null;onChange();});onChange();return operation;}
 function skipped(e){const d=e.detail||{},op=active;if(!op||!current()||op.epoch!==epoch||d.scope!=='presentation-only'||d.gameEffectsApplied!==false||!same(d.presentationPlan,op.plan)||!same(d.queue,[op.ticket.sceneId])||dir.state.token!==op.queueToken+1)return;op.skipped=true;op.resolveSkip(true);}
 function settled(e){if(e.detail?.status==='stopped')invalidate('native-stopped');}
 function fresh(){invalidate('new-game');runner=null;context=null;}
 const listeners=[[(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[12])),skipped],[(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_2e58fd39102c742f[13])),settled],['companion:newgame',fresh]];for(const[n,f]of listeners)events.addEventListener(n,f);
 function snapshot(){if(runner)return runner.state();const e=entry(),n=e?.nativeSourceState,m=e?.mapFacts;if(!n)return null;if(!m||m.sourceChainId!==n.sourceChainId||m.runId!==n.runId||m.teamId!==n.teamId)return null;return{...clone(n),mapFacts:clone(m)};}
 const idle=()=>ensure().status==='ready'&&current()&&runner.state().initialized&&!runner.state().terminal&&!runner.state().pending&&!operation;
 const runtime={execute,get state(){return snapshot();},get busy(){return!!operation;},get revision(){return JSON.stringify([ctx(),entry(),!!operation]);},ready:id=>!!media.binding(id),getMapSnapshot:()=>runner?.getMapSnapshot()||(entry()?.mapFacts?M.publicMap(entry().mapFacts):null),getMapGraph:()=>runner?.getMapGraph()||(entry()?.mapFacts?M.graph(entry().mapFacts):null),getMapContext:()=>ensure().status==='ready'?runner.getMapContext():null,getLocationState:id=>ensure().status==='ready'?runner.getLocationState(id):null,focusNode:key=>idle()?runner.focusNode(key):{status:'blocked'},applyMapPaperFacts:r=>idle()?runner.applyMapPaperFacts(r):{status:'blocked'},applySourceMapEffect:r=>idle()?runner.applySourceMapEffect(r):{status:'blocked'},async interruptForPhysicalEnd(r){const restored=ensure();if(restored.status!=='ready'||!current())return{status:'blocked',reason:restored.reason||'same-current-Lost-source-owner-required'};const out=runner.interruptForPhysicalEnd(r);return out.ok?execute():out;}};
 return{runtime,execute,readyForPreparedEntry,initialCovered:covered,ensure,get status(){return{context:ctx(),prepared:prepared(ctx()),initialized:covered(ctx()),missingInitialFields:initial.filter(id=>C.scenes[id]?.ambientOnly?!media.emptyReady(id):!media.binding(id)),noNewAudioTimerStore:true,fullPaperDOMInstalled:false};},dispose(){invalidate('disposed');disposed=true;for(const[n,f]of listeners)events.removeEventListener(n,f);}};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.LostNativeTransport=api;
})(typeof window!=='undefined'?window:globalThis);
