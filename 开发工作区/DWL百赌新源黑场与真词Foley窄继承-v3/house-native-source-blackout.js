/* Approved trap source succeeds the old burial source. Retire only that unsupported visual layer; do not invent darkness or token times. */
(function(g){'use strict';if(g.HouseNativeSourceBlackout)return;
const api=g.DirectorBlackout,R=g.SourceOpeningCursor,id='web:card:02065:back_flavor',v=R?.forScene(id),C=v?.contract;
const text='怪异的生物们仍在俱乐部里横冲直撞，建筑的地基不停地震颤摇晃。你奔向出口，却被俱乐部坍塌的瓦砾困住。',sha='0f0ffee941ea12690b2ba19e7dd8fac4c529415803d55e5d1144a907ea3ad7b4',pcm='92cebaa182e15f176f667330faacaa5e8e3010c5bc8f596d4216e644c219d393';
const c=C?.clips?.[0],s=g.COMPANION_DATA?.scenes?.find(s=>s.id===id);
if(!api||!C||C.sourceFieldSHA256!==sha||C.units.length!==1||C.units[0]!==text||!c||c.sha256!==pcm||c.audioKey!=='role-fixed-house:'+pcm||c.sourceTextExact!==text||c.sourceCharStartUTF16!==0||c.sourceCharEndUTF16!==49||c.identityEvidence?.ROOTPermission?.sha256!=='ee31fc95eed38eb3a7b16c44ecf5dbd715eebf031c166395ebc54117caeda259'||!s||!v.match(s,voiceTracks(s)))throw Error('House-blackout-existing-canvas-and-exact-source-required');
g.HouseNativeSourceBlackout=Object.freeze({get state(){return{alpha:0,sceneKey:null,releasing:false,sourceFieldSHA256:sha,basis:'approved-trapped-not-buried-source-retirement-no-time-inference',audioMutation:false}},sourceSceneId:id,retiredPriorBurialLayer:true,reason:'approved source says trapped in rubble, not buried or unconscious; old char52..56 do not exist',newCanvas:false,newAudio:false});
})(typeof window!=='undefined'?window:globalThis);
