/* Exact-source opt-in to the existing SceneFoley. No Audio, timers or new registry. */
(function(g){'use strict';const X=g.DWLExtraSixLiteralFoleyData,R=g.SourceOpeningCursor,F=g.SceneFoley,D=g.SCENE_EFFECTS_DATA,L=g.SCENE_FX_LIBRARY,B=g.STORYBOARD_DATA,DATA=g.COMPANION_DATA;
if(!X||!R||!F||!D||!L||!B||!DATA||typeof voiceTracks!=='function'||F.literalFoleyPolicy!==X.policy||g.storyboardDebug?.literalSceneFoleyPolicy!==X.policy)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_6763951d25afdeb6[0])));
const state=g.DWLExtraSixLiteralFoley??={policy:X.policy,installedSceneIds:[],pending:[],retiredEventIds:[],newTimer:false,newAudioOwner:false,newRegistry:false,artisticApproved:false};const plans=[],pending=[];
for(const s of X.scenes){const scene=DATA.scenes.find(v=>v.id===s.sceneId),cursor=R.forScene(s.sceneId),C=cursor?.contract,c=C?.clips?.[0],beat=B.scenes[s.sceneId]?.beats;
 const ready=scene&&cursor&&C.units.length===1&&C.clips.length===1&&C.sourceChainId===s.sourceChainId&&C.sourceFieldSHA256===s.sourceFieldSHA256&&c.sha256===s.wholeClip.sha256&&c.audioKey===s.wholeClip.audioKey&&c.voiceId===s.wholeClip.voiceId&&c.speakerSeed===s.wholeClip.speakerSeed&&cursor.match(scene,voiceTracks(scene))&&beat?.length===1&&beat[0].unitIndex===0&&beat[0].text===C.units[0]&&(beat[0].effectCues||[]).length===0;
 if(!ready){pending.push({sceneId:s.sceneId,reason:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_6763951d25afdeb6[1]))});continue;}
 if(C.literalFoleyTimingPolicy&&C.literalFoleyTimingPolicy!==X.policy)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_6763951d25afdeb6[2])));
 for(const e of s.events){const asset=X.assets[e.type],p=L[e.type];if(!asset||!p?.ready||p.src!==asset.src||p.sha256!==asset.sha256||C.units[0].slice(e.charStart,e.charEnd)!==e.textAnchor||C.units[0].slice(...e.semanticAnchorSourceRangeUTF16)!==e.semanticAnchor||cursor.boundary(0,e.charStart)!==e.exactTokenStartSeconds||C.unknownRawTokenIntervals.some(w=>w.startSecondsClip<=e.exactTokenStartSeconds&&e.exactTokenStartSeconds<w.endSecondsClip))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_6763951d25afdeb6[3])));}
 plans.push({s,cursor});
}
// All ready plans preflight before changes. Other registered Core/DWL cursors keep object identity.
for(const {s,cursor}of plans){const target=D.scenes[s.sceneId]??={sceneId:s.sceneId,events:[]};target.events??=[];
 const own=new Set(s.events.map(e=>e.eventId));for(const e of [...D.events,...target.events])if(e.sceneId===s.sceneId&&!own.has(e.eventId)){e.enabled=false;if(!state.retiredEventIds.includes(e.eventId))state.retiredEventIds.push(e.eventId);}
 for(const event of s.events){if(D.events.some(e=>e.eventId===event.eventId))continue;const asset=X.assets[event.type],copy={...event,expectedFXSHA256:asset.sha256,expectedFXSrc:asset.src};D.events.push(copy);target.events.push(copy);}
 cursor.contract.literalFoleyTimingPolicy=X.policy;if(!state.installedSceneIds.includes(s.sceneId))state.installedSceneIds.push(s.sceneId);
}
state.pending=pending;
})(typeof window!=='undefined'?window:globalThis);
