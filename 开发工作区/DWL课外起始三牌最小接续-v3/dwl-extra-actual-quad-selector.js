/* Read-only adapter for existing source/map ports. Missing same-run proof stays pending. */
(function(g){'use strict';
 const pending=reason=>({status:'pending',reason,sceneId:null,physicalFactsWritten:false});
 function resolve({sourceOwner,mapOwner,expectedContext,purpose='location-selection'}={}){
  if(sourceOwner!==g.dwlExtraProgression||mapOwner!==g.dwlCampusMapDebug||typeof sourceOwner?.getInitialBridgeContext!=='function'||typeof mapOwner?.getSourceContext!=='function')return pending('actual-same-source-map-binding-required');
  const s=sourceOwner.getInitialBridgeContext(),m=mapOwner.getSourceContext(),e=expectedContext;
  if(!s||!m||!e||!s.runId||!s.entryToken||!Number.isInteger(s.epoch)||!Number.isInteger(m.mapRevision)||['runId','epoch','entryToken'].some(k=>s[k]!==m[k]||s[k]!==e[k])||m.mapRevision!==e.mapRevision)return pending('stale-or-missing-source-run-map-revision');
  if(purpose!=='location-selection'&&purpose!=='initial-location')return pending('unknown-purpose');
  if(purpose==='initial-location')return pending('current-public-preparation-and-after-draw-bridge-not-bound');
  const state=mapOwner.state,n=mapOwner.getLocationState?.('02048');
  if(state?.confirmed!==true||n?.inPlay!==true||typeof n.revealed!=='boolean')return pending('actual-committed-Quad-face-required');
  const id=n.revealed?'room:dwl:02048:flavor':'room:dwl:02048:back_flavor',board=g.DWLExtraInitialLiteralBoardsData?.boards[id],q=board?.beats?.[0]?.shotCues?.at(-1),a=g.DWLExtraInitialLiteralBoardsData?.assets[q?.backgroundAssetId];
  if(!q||!a)return pending('actual-Quad-art-not-bound');
  return{status:'resolved-source-only',sceneId:id,cardId:'02048',face:n.revealed?'front':'back',assetId:q.backgroundAssetId,path:a.path,sha256:a.sha256,context:{...e},physicalFactsWritten:false,backgroundPresented:false};
 }
 g.DWLExtraActualQuadSelector=Object.freeze({resolve,newOwner:false,mediaCreated:false});
})(typeof window!=='undefined'?window:globalThis);
