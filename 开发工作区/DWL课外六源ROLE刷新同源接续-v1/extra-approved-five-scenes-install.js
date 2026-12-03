/* Five selected source IDs, one existing ROLE hydration/cursor owner; never a playlist. */
(function(g){'use strict';if(g.DWLExtraApprovedFiveScenes?.installed)return;
 const P=g.DWLExtraApprovedFiveScenesData,R=g.SourceOpeningCursor,D=g.COMPANION_DATA,G=g.GENERATED_NARRATION,V=g.ROLE_NARRATION,B=g.STORYBOARD_DATA;
 if(!P||P.entries?.length!==5||!P.notAPlaylist||!R||R.unknownWindowAttributionVersion!=='per-clip-source-v1'||!D||!V?.scenes||!V.voices||!B?.assets||typeof g.applyGeneratedNarration!=='function')throw Error('five-source-current-registry-and-hydration-owner-required');
 const prepared=P.entries.map(X=>{const C=X.contract,c=C?.clips?.[0],id=X.sceneId,s=D.scenes.find(s=>s.id===id);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),genExact=same(G?.scenes?.[id]??null,X.observed.GENScene),baseExact=s&&same({text:s.text,units:s.units,GENScene:G?.scenes?.[id]??null,ROLEScene:V.scenes[id]??null},X.observed),promotedExact=s&&genExact&&same(V.scenes[id],X.roleScene)&&same(s.units,X.roleScene.units)&&(s.text===X.roleScene.text||s.text===X.observed.text)&&V.voices[c.audioKey]===c.path&&D.voices[c.audioKey]===c.path;
  if(R.has(id)||!s||!baseExact&&!promotedExact)throw Error('approved-five-source-must-be-exact-baseline-or-approved-promotion:'+id);
  if(typeof live==='function'&&live()?.id===id)throw Error('install-approved-sources-before-target-entry');
  if(C.units.length!==1||C.clips.length!==1||C.sourceChainId!==P.sourceChainId||C.sourceFieldSHA256!==X.roleScene.sourceFieldSHA256||X.roleScene.text!==C.units[0]||X.audioAlias.sha256!==c.sha256||X.audioAlias.relativePath!==c.path)throw Error('five-source-body-clock-packet-mismatch:'+id);
  const probe=R.create(C),next={...s,...X.roleScene},tracks=[{src:'http://local/'+c.path,sourceUnitIndex:0}];if(!probe.match(next,tracks))throw Error('five-single-ROLE-metadata-preflight:'+id);
  const qs=X.board.beats?.[0]?.shotCues;if(X.board.beats?.length!==1||X.board.beats[0].text!==C.units[0]||!qs?.length||qs[0].charStart!==0||qs.at(-1).charEnd!==C.units[0].length||qs.some((q,i)=>q.textAnchor!==C.units[0].slice(q.charStart,q.charEnd)||i&&qs[i-1].charEnd!==q.charStart||probe.boundary(0,q.charStart)==null||probe.boundary(0,q.charEnd)==null||P.assets[q.backgroundAssetId]?.path!==q.backgroundPath||P.assets[q.backgroundAssetId]?.sha256!==q.actualAssetSHA256))throw Error('five-rebased-board-boundaries-and-assets-required:'+id);
  if(V.voices[c.audioKey]&&V.voices[c.audioKey]!==c.path||D.voices[c.audioKey]&&D.voices[c.audioKey]!==c.path)throw Error('approved-five-WAV-alias-conflict:'+id);
  return{X,C,c,id};
 });
 for(const[k,a]of Object.entries(P.assets))if(B.assets[k]&&B.assets[k].path!==a.path)throw Error('five-approved-art-path-conflict');
 const overlay={version:1,voices:{},scenes:{}};for(const{X,C,c,id}of prepared){overlay.voices[c.audioKey]=c.path;overlay.scenes[id]=JSON.parse(JSON.stringify(X.roleScene));}
 Object.assign(V.voices,overlay.voices);Object.assign(V.scenes,overlay.scenes);g.applyGeneratedNarration(overlay);
 for(const{X,C,id}of prepared){R.register(C);B.scenes[id]=JSON.parse(JSON.stringify(X.board));}for(const[k,a]of Object.entries(P.assets))if(!B.assets[k])B.assets[k]=JSON.parse(JSON.stringify(a));
 g.DWLExtraApprovedFiveScenes=Object.freeze({installed:true,sceneIds:prepared.map(x=>x.id),sourceChainId:P.sourceChainId,registry:R,newAudioOwner:false,axesOrMapWrites:false,legacySFXExplicitlyRetired:true,artisticApproved:false,published:false});
})(typeof window!=='undefined'?window:globalThis);
