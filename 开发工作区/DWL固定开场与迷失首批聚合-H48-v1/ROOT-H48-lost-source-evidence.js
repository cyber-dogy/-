/* Candidate-only, explicit-button read-only diagnostic; no playback, route or save writes. */
(()=>{'use strict';
const box=document.createElement('details'),summary=document.createElement('summary'),button=document.createElement('button'),pre=document.createElement('pre');
box.id='rootLostEvidence';summary.textContent='Lost 源核 · 只读';button.type='button';button.id='rootLostRead';button.textContent='读取实际源状态';pre.id='rootLostStatus';box.append(summary,button,pre);document.body.append(box);
button.onclick=()=>{try{
 const owner=window.LostApprovedSourceRegistration,id='room:dwl:02320:flavor',data=typeof D!=='undefined'?D:window.COMPANION_DATA;
 const current=data.scenes.find(s=>s.id===id),base=owner?.baseline?.find(s=>s.id===id),keys=[...new Set([...Object.keys(current||{}),...Object.keys(base||{})])];
 const short=x=>typeof x==='string'&&x.length>300?x.slice(0,300)+'…':x;
 const result={candidateOnly:true,readOnly:true,sourceStatus:owner?.status||null,currentExists:!!current,baselineExists:!!base,
   differingFields:keys.filter(k=>JSON.stringify(current?.[k])!==JSON.stringify(base?.[k])).map(k=>({key:k,current:short(current?.[k]),baseline:short(base?.[k])})),
   emptyCurrent:{id:current?.id,text:current?.text,units:current?.units,source:current?.source,sourceFieldSHA256:current?.sourceFieldSHA256},
   emptyClockRegistered:window.SourceOpeningCursor?.has?.(id),
   materials:{first:!!window.LostFirstNativeMaterial,act2:!!window.LostAct2NativeMaterial,act3:!!window.LostAct3NativeMaterial,
     act3Schema:window.LostAct3MaterialData?.schema||null,act3Entries:window.LostAct3MaterialData?.entries?.length??null,
     act4:!!window.LostAct4NativeMaterial,r1:!!window.LostR1EndingNativeMaterial,r3:!!window.LostR3EndingNativeMaterial},
   lostUI:{bridge:!!window.LostNativeInitialBridge,status:window.LostNativeInitialBridge?.status||null},
   currentFollowing:window.dwlExtraProgression?.getFollowingEntryState?.('lost_in_time_and_space')||null,
   epilogueFollowing:window.dwlExtraProgression?.getFollowingEntryState?.('dwl_epilogue')||null};
 pre.textContent=JSON.stringify(result,null,2);
}catch(error){pre.textContent=JSON.stringify({error:String(error?.message||error)})}};
})();
