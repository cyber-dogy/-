(function(g){'use strict';
const fail=(reason,details={})=>({status:'blocked',reason,...details}),clone=x=>JSON.parse(JSON.stringify(x));
function resolve({contract:C,context,observation:o,reason='explicit-paper-location-focus'}){
 if(!context?.runId||!context?.teamId||!o?.verified||o.runId!==context.runId||o.teamId!==context.teamId||o.crossedOut===true)return fail('current-paper-location-scope-required');
 const node=C.map.nodes.find(n=>n.key===o.nodeKey);if(!node||o.disposition!=='inPlay'||typeof o.revealed!=='boolean')return fail('confirmed-in-play-and-face-required');
 let cid=o.cardId||null,sid,label,hidden=false;
 if(node.anonymousSlot&&!o.revealed){sid=C.commonSceneIds['exhibit-back'];label='未揭示展厅';cid=null;hidden=true;}
 else if(node.variant&&!cid&&!o.revealed){const kind=node.key==='security'?'security':'admin';sid=C.commonSceneIds[kind+'-back'];label=kind==='security'?'保安室':'管理办公室';}
 else{cid=cid||node.cardId;if(!cid||node.candidateCards&&!node.candidateCards.includes(cid)||node.cardId&&node.cardId!==cid)return fail('actual-card-identity-unknown-or-conflicting');let card=C.roomCards[cid];if(!card)return fail('card-not-in-current-source');sid=o.revealed?card.frontSceneId:card.backSceneId;label=card.kind==='exhibit'?'展厅 · '+card.theme:card.kind==='entrance'?'博物馆大门':card.kind==='halls'?'博物馆大厅':card.kind==='security'?'保安室':'管理办公室';}
 const source=C.scenes[sid];if(!source||source.doNotPresentCombined)return fail('hold-source-not-ready');let art=null;if(o.nodeKey==='halls')art=clone(C.visualCandidates.hall);else if(o.nodeKey==='security'&&!o.revealed)art=clone(C.visualCandidates.securityBack);
 return{status:'ready',sourceChainId:C.sourceChainId,runId:context.runId,teamId:context.teamId,nodeKey:o.nodeKey,publicCardId:hidden?null:cid,publicLabel:label,face:o.revealed?'flavor':'back_flavor',sceneId:sid,sourceTextSHA256:source.textSHA256,sourceTextExact:source.textExact,ambientOnly:source.ambientOnly===true,themeWithheld:hidden,image:art?.path||null,imageSHA256:art?.sha256||null,imageCandidateOnly:!!art,artPending:!art,signagePending:art?.signageComplete===false,noNarrationOnRestore:reason==='restore-after-card',noPhysicalMovementApplied:true,noAutomaticReveal:true,musicPhase:'retain-same-current-quiet-loop; no automatic threat/monster layer',reason};
}
const api={resolve};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.MuseumHoldPolicy=api;
})(typeof window!=='undefined'?window:globalThis);
