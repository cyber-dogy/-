/* Isolated QA UI only. Reads the current source/ROLE/track projection; never repairs it. */
(()=>{'use strict';
 if(location.origin!=='http://127.0.0.1:18834')return;
 const host=document.createElement('details');host.id='nativeBindingEvidence';
 const summary=document.createElement('summary');summary.textContent='源与分镜绑定 · 只读';
 const button=document.createElement('button');button.id='readNativeBinding';button.textContent='读取当前绑定';
 const output=document.createElement('pre');output.id='nativeBindingStatus';
 host.append(summary,button,output);document.body.append(host);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),short=x=>typeof x==='string'&&x.length>180?x.slice(0,180)+'…':x;
 const diff=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>!same(a?.[k],b?.[k])).map(k=>({key:k,actual:short(a?.[k]),expected:short(b?.[k])}));
 button.onclick=()=>{try{
  const scene=typeof live==='function'?live():null,id=scene?.id,registry=window.SourceOpeningCursor,registered=id&&registry?.forScene(id),C=registered?.contract;
  const E=window.MuseumNativeRemainingData?.entries?.find(e=>e.sceneId===id)||window.MuseumNativeOpeningData?.entries?.find(e=>e.sceneId===id);
  const tracks=scene&&typeof voiceTracks==='function'?voiceTracks(scene):[],V=window.ROLE_NARRATION,G=window.GENERATED_NARRATION;
  output.textContent=JSON.stringify({readOnly:true,trackFunctionPrefix:typeof voiceTracks==='function'?String(voiceTracks).slice(0,200):null,storyboardDebugExists:!!window.storyboardDebug,sceneId:id,match:!!registered?.match(scene,tracks),
   sceneTextMatchesRole:E?same(scene?.text,E.roleScene.text):null,
   roleDiff:E?diff(V?.scenes?.[id],E.roleScene):null,
   sceneUnitsDiff:E?diff(scene?.units,E.roleScene.units):null,
   GENDiff:E?diff(G?.scenes?.[id]??null,E.observed.GENScene):null,
   tracks:(C?.clips||[]).map((c,i)=>{const u=scene?.units?.[i],t=tracks[i];return{index:i,
    unit:Object.fromEntries(['text','audioSHA256','audioPath','sourceUnitIndex','sourceCharStart','sourceCharEnd','voiceId','speakerSeed'].map(k=>[k,short(u?.[k])])),
    expected:{text:short(c.sourceTextExact),audioSHA256:c.sha256,audioPath:c.audioKey,sourceUnitIndex:c.sourceUnitIndex,sourceCharStart:c.sourceCharStartUTF16,sourceCharEnd:c.sourceCharEndUTF16,voiceId:c.voiceId,speakerSeed:c.speakerSeed},
    trackSrc:t?.src,trackSourceUnitIndex:t?.sourceUnitIndex,expectedPath:c.path,
    currentVoicePath:V?.voices?.[c.audioKey],currentDVoicePath:window.COMPANION_DATA?.voices?.[c.audioKey],expectedVoicePath:E?.voicePaths?.[c.audioKey]};}),
   noAudioOrStateOrStoreWrite:true},null,2);
 }catch(e){output.textContent=JSON.stringify({readOnly:true,error:e.message});}};
})();
