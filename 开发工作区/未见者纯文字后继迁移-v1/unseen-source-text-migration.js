/* Trusted, explicitly approved source-only migration. Pure transform: never saves or creates a game. */
(function(g,f){const api=f(g);if(typeof module==='object'&&module.exports)module.exports=api;else g.UnseenSourceTextMigration=api;})(globalThis,g=>{'use strict';
const AUTH='8a6e9d0cbb9bef2e19b7fef946f93b7c6fa2aa57ab5190c1b6d8bf26015934da',clone=x=>JSON.parse(JSON.stringify(x)),canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}',sha=async x=>Array.from(new Uint8Array(await g.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x)))),b=>b.toString(16).padStart(2,'0')).join('');
const requireTrue=(v,s)=>{if(!v)throw Error(s)},safe=n=>Number.isSafeInteger(n)&&n>=0;
async function migrate({oldContract:B,newContract:C,saved,context,policy,confirmed=false,transportStopped=false}={}){
 if(!confirmed)return{status:'explicit-source-revision-migration-required',writes:0,createsNewGame:false};
 requireTrue(transportStopped===true,'stop-and-release-old-transport-before-migration');
 requireTrue(await sha(policy)===AUTH,'untrusted-source-migration-policy');
 requireTrue(await sha(B)===policy.oldContractCanonicalSHA256&&await sha(C)===policy.newContractCanonicalSHA256,'not-the-exact-approved-source-only-revision');
 requireTrue(B.sourceChainId===policy.oldSourceChainId&&C.sourceChainId===policy.newSourceChainId,'source-chain-policy-mismatch');
 const raw=typeof saved==='string'?saved:JSON.stringify(saved);requireTrue(typeof raw==='string'&&raw.length<=1600000,'save-too-large-for-reviewed-migration');const S=JSON.parse(raw);
 requireTrue(S.version===1&&S.sourceChainId===B.sourceChainId&&context?.runId===S.runId&&context?.teamId===S.teamId&&typeof S.runId==='string'&&S.runId&&typeof S.teamId==='string'&&S.teamId,'current-same-run-team-required');
 requireTrue(safe(S.epoch)&&safe(S.serial)&&safe(S.holdVersion)&&safe(S.epoch+1)&&safe(S.serial+1)&&safe(S.holdVersion+1),'unsafe-save-generation');
 requireTrue(typeof S.initialized==='boolean'&&typeof S.terminal==='boolean'&&Array.isArray(S.receipts)&&Array.isArray(S.history),'unknown-save-shape-retained');
 for(const a of ['act','agenda']){const x=S.axes?.[a];requireTrue(x===null||policy.axes[a].includes(x.cardId)&&['A','B'].includes(x.face)&&safe(x.version),'unknown-axis-state-retained');}
 requireTrue(g.UnseenMapPolicy?.create,'trusted-map-policy-required');const oldMap=g.UnseenMapPolicy.create({contract:B}),newMap=g.UnseenMapPolicy.create({contract:C});oldMap.restore(S.mapFacts,{sourceChainId:B.sourceChainId,runId:S.runId,teamId:S.teamId});
 const N=clone(S);N.sourceChainId=C.sourceChainId;N.mapFacts.sourceChainId=C.sourceChainId;newMap.restore(N.mapFacts,{sourceChainId:C.sourceChainId,runId:S.runId,teamId:S.teamId});
 let replaySceneId=null;if(N.pending){const p=N.pending;requireTrue(Array.isArray(p.steps)&&safe(p.index)&&p.index<=p.steps.length&&p.status!=='presenting'&&!p.currentTicket,'stopped-known-pending-plan-required');
  for(const step of p.steps){requireTrue(policy.pendingStepTypes.includes(step.type),'unknown-pending-step-retained');if(step.type==='narrate'){const old=B.scenes[step.sceneId],next=C.scenes[step.sceneId];requireTrue(old&&next&&old.textSHA256===step.sourceTextSHA256,'old-pending-source-binding-mismatch');step.sourceTextSHA256=next.textSHA256;step.sourcePointer=next.source.pointer;}}
  const current=p.steps[p.index];replaySceneId=current?.type==='narrate'?current.sceneId:null;p.status='interrupted-after-source-text-migration';p.token=null;delete p.currentTicket;
 }
 N.epoch++;N.serial++;N.holdVersion++;const retired=clone(N.receipts);N.receipts=[];
 if(N.hold){const h=newMap.hold(N.mapFacts,N.hold.slotKey||N.hold.nodeKey);requireTrue(h.status==='ready','old-hold-cannot-be-restored-without-changing-facts');N.hold=h;}
 const receipt={type:'approved-source-text-revision-migrated',oldSourceChainId:B.sourceChainId,newSourceChainId:C.sourceChainId,approvalSHA256:policy.approvalSHA256,policySHA256:AUTH,retiredPresentationReceipts:retired.length,retiredReceiptsSHA256:await sha(retired),pendingIndexPreserved:N.pending?.index??null,replaySceneId,gameFactsExecuted:false};N.history.push(receipt);N.history=N.history.slice(-150);
 return{status:'ready-explicit-same-game-migration',saved:N,rollbackRaw:raw,receipt,replaySceneId,writes:0,newGameCreated:false,automaticPlayback:false,physicalFactsChanged:false,requiresAtomicHostPersistenceAndOwnerRebind:true};
}
return{migrate,policySHA256:AUTH,createsNewGame:false,doesNotWriteStorage:true};});