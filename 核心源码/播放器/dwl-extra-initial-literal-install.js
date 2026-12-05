/* Exact ROOT1a86 fixed-narrator successor. Existing cursor/ROLE/renderer only. */
(function(g){'use strict';if(g.DWLExtraInitialLiteral?.installed)return;
 const R=g.SourceOpeningCursor,D=g.COMPANION_DATA,V=g.ROLE_NARRATION,G=g.GENERATED_NARRATION,B=g.STORYBOARD_DATA,X=g.DWLExtraInitialVoiceData.entries.map(e=>({...e,sceneId:e.contract.sceneId,board:g.DWLExtraInitialLiteralBoardsData.boards[e.contract.sceneId]})),assets=g.DWLExtraInitialLiteralBoardsData.assets,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),PINS=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[0]));
 if(!R||R.unknownWindowAttributionVersion!=='per-clip-source-v1'||!D?.scenes||!V?.scenes||!V.voices||!B?.scenes||!B.assets||typeof g.applyGeneratedNarration!=='function'||typeof voiceTracks!=='function'||X.length!==4)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[1])));
 const prepared=X.map((E,n)=>{
  const id=E.sceneId??E.contract.sceneId,C=E.contract,s=D.scenes.find(s=>s.id===id),pin=PINS[n];
  if(!same({sceneId:id,contract:C,roleScene:E.roleScene,voicePaths:E.voicePaths,parentCurrentSourceAndUnits:E.parentCurrentSourceAndUnits,board:E.board},pin)||!E.approvedFixedNarratorSuccessor||R.has(id)||!s)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[2]))+id);
  if(typeof live==='function'&&live()?.id===id)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[3]))+id);
  const p=E.parentCurrentSourceAndUnits,currentRole=V.scenes[id]??null;
  if(!same(G?.scenes?.[id]??null,p.GENScene)||!same(currentRole,E.roleScene)&&!same(currentRole,p.ROLEScene??null)||s.text!==p.text&&s.text!==E.roleScene.text||!same(s.units,p.units)&&!same(s.units,E.roleScene.units))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[4]))+id);
  if(C.sourceFieldSHA256!==C.sourceFile.fieldTextSHA256||C.sourceFieldSHA256!==E.roleScene.sourceFieldSHA256||C.units.length!==E.board.beats.length||C.clips.length!==E.roleScene.units.length)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[5]))+id);
  if(id===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[6]))&&(C.clips.length!==7||C.units.length!==2||C.clips[0].sourceCharEndUTF16!==53||E.roleScene.measuredDurationSeconds!==null||E.roleScene.wholeSceneTimingAvailable!==false))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[7])));
  const candidate={...s,...E.roleScene},tracks=C.clips.map(c=>({src:'http://local/'+c.path,sourceUnitIndex:c.sourceUnitIndex})),probe=R.create(C);
  if(!probe.match(candidate,tracks))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[8]))+id);
  for(const[ui,b]of E.board.beats.entries()){
   const qs=b.shotCues;if(b.text!==C.units[ui]||!qs?.length||qs[0].charStart!==0||qs.at(-1).charEnd!==C.units[ui].length)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[9]))+id);
   for(const[qj,q]of qs.entries()){
    const t=q.sourceTrigger,c=C.clips[t?.roleUnitIndex];
    if(q.textAnchor!==C.units[ui].slice(q.charStart,q.charEnd)||qj&&qs[qj-1].charEnd!==q.charStart||!c||c.sourceUnitIndex!==ui||t.sourceUnitIndex!==ui||t.sourceCharUTF16!==q.charStart||t.exactNewBodySHA256!==c.sha256||probe.boundary(t.roleUnitIndex,t.sourceCharUTF16)!==t.secondsClip||assets[q.backgroundAssetId]?.path!==q.backgroundPath||assets[q.backgroundAssetId]?.sha256!==q.actualAssetSHA256)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[10]))+id+':'+qj);
    if(t.secondsClip!==null){const result=probe.resolve({scene:candidate,tracks,roleUnitIndex:t.roleUnitIndex,audio:{src:tracks[t.roleUnitIndex].src,currentTime:t.secondsClip,duration:c.durationSeconds}});if(result.status!==(t.initialUnknownSourceClock?'unknown':'bound'))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[11]))+id+':'+qj);}
   }
  }
  for(const c of C.clips)if(V.voices[c.audioKey]&&V.voices[c.audioKey]!==E.voicePaths[c.audioKey]||D.voices[c.audioKey]&&D.voices[c.audioKey]!==E.voicePaths[c.audioKey])throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[12]))+id);
  const options={project({scene,tracks}){
   if(scene?.id!==id||scene.text!==E.roleScene.text||!same(g.ROLE_NARRATION?.scenes?.[id],E.roleScene)||!same(scene.units,E.roleScene.units)||!C.clips.every(c=>g.ROLE_NARRATION.voices[c.audioKey]===E.voicePaths[c.audioKey]&&D.voices[c.audioKey]===E.voicePaths[c.audioKey]))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[13]))+id);
   return{scene,tracks:tracks?.map((t,i)=>({...t,sourceUnitIndex:t.sourceUnitIndex??scene.units[i]?.sourceUnitIndex??i}))};
  }};return{E,C,id,options};
 });
 for(const[k,a]of Object.entries(assets))if(B.assets[k]&&B.assets[k].path!==a.path)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[14])));
 const overlay={version:1,scenes:{},voices:{}};for(const{E,id}of prepared){overlay.scenes[id]=JSON.parse(JSON.stringify(E.roleScene));Object.assign(overlay.voices,E.voicePaths);}
 Object.assign(V.scenes,overlay.scenes);Object.assign(V.voices,overlay.voices);g.applyGeneratedNarration(overlay);
 for(const p of prepared){const actual=D.scenes.find(s=>s.id===p.id);if(!R.create(p.C,p.options).match(actual,voiceTracks(actual)))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[15]))+p.id);}
 for(const p of prepared){R.register(p.C,p.options);B.scenes[p.id]=JSON.parse(JSON.stringify(p.E.board));}for(const[k,a]of Object.entries(assets))if(!B.assets[k])B.assets[k]=JSON.parse(JSON.stringify(a));
 function validateInstalled35(){const evidence=[];for(const e of []){const s=D.scenes.find(s=>s.id===e.sceneId),v=R.forScene(e.sceneId);if(!s||!v||v.contract.sourceFieldSHA256!==e.sourceFieldSHA256||!v.match(s,voiceTracks(s)))return{status:'pending',sceneId:e.sceneId,reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[16]))};evidence.push({sceneId:e.sceneId,sourceFieldSHA256:e.sourceFieldSHA256,actualBodySHA256:v.contract.clips.map(c=>c.sha256)});}return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[17])),evidence,nativeQA:0,chapterArtisticApproved:false};}
 g.DWLExtraInitialLiteral=Object.freeze({installed:true,registry:R,sceneIds:prepared.map(p=>p.id),sourceChainId:prepared[0].C.sourceChainId,validateInstalled35,applyDefaults(){return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[18])),writes:0}},get defaultsStatus(){return{status:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_26dd7054ea3a426b[19])),writes:0}},GENScenesNotPromoted:0,studentRoleClips:0,newAudioOwner:false,axesOrMapWrites:false,sourceFixedActorApproved:true,productionReady:false,artisticApproved:false,published:false});
})(typeof window!=='undefined'?window:globalThis);
