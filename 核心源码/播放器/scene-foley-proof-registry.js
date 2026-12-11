(function(g){'use strict';
 const F=g.SceneFoley,key='SceneFoleyProofRegistry',schema='scene-foley-proof-registry/1';
 if(g[key]){if(g[key].schema!==schema||F?.literalSourceProof!==g[key].dispatch)throw Error('foreign FX proof registry');return;}
 if(!F||F.literalFoleyPolicy!=='exact-active-source-audio-v1'||!Object.isExtensible(g))throw Error('original literal FX interface required');
 const desc=Object.getOwnPropertyDescriptor(F,'literalSourceProof');if(desc&&(!('value'in desc)||!desc.writable)||!desc&&!Object.isExtensible(F))throw Error('FX proof interface not writable');
 const prior=F.literalSourceProof,owners=new Map(),scenes=new Map();
 function dispatch(q){const r=scenes.get(q?.scene?.id);if(r){try{return r.proof.call(this,q)}catch{return null}}return typeof prior==='function'?prior.call(this,q):null;}
 function owns(ownerId,sceneId,proof){const r=owners.get(ownerId);return F.literalSourceProof===dispatch&&!!r&&r.sceneId===sceneId&&r.proof===proof&&scenes.get(sceneId)===r;}
 function register(ownerId,sceneId,proof){if(F.literalSourceProof!==dispatch||typeof ownerId!=='string'||!ownerId||typeof sceneId!=='string'||!sceneId||typeof proof!=='function')throw Error('exact FX proof owner required');const existing=owners.get(ownerId);if(existing){if(owns(ownerId,sceneId,proof))return existing.ticket;throw Error('FX proof owner collision')}if(scenes.has(sceneId))throw Error('FX proof scene collision');let cancelled=false;const r={ownerId,sceneId,proof,ticket:null};r.ticket=Object.freeze({cancel(){if(cancelled)return false;cancelled=true;if(owners.get(ownerId)!==r||scenes.get(sceneId)!==r)return false;owners.delete(ownerId);scenes.delete(sceneId);return true;}});owners.set(ownerId,r);scenes.set(sceneId,r);return r.ticket;}
 const api=Object.freeze({schema,dispatch,register,owns,get size(){return owners.size},sourceContractWritten:false,createsAudio:false,createsTimer:false});
 try{F.literalSourceProof=dispatch;g[key]=api;}catch(e){if(F.literalSourceProof===dispatch){if(desc)Object.defineProperty(F,'literalSourceProof',desc);else delete F.literalSourceProof;}throw e;}
})(typeof window!=='undefined'?window:globalThis);
