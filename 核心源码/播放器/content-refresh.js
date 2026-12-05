'use strict';
// Publish completed background narration only between complete playback queues.
(()=>{
 let loading=false,pending=null,appliedKey=null,lastError=null;
 const status=document.createElement('p');status.className='background-content-status';$('settingsAssets')?.append(status);
 const key=g=>[g.updatedAt||'',g.completedClips||0,Object.keys(g.scenes||{}).length].join('|');
 const idle=()=>S.voice==='idle'&&!S.arrivalSpeaking&&!window.arrivalLineDebug?.current&&!window.arrivalLineDebug?.queue?.length&&!window.directorDebug?.state?.ids?.length&&!window.coreProgression?.busy&&!window.SceneDecision?.open&&!window.CoreNextChapter?.busy&&!document.querySelector('dialog[open]');
 function paint(){const g=window.GENERATED_NARRATION;status.textContent='后台补全配音：'+Object.keys(g?.scenes||{}).length+' 场可用'+(pending?' · 新录音将在本段结束后接入':'')+'。';}
 function apply(){if(!pending||!idle())return false;const own=pending;pending=null;applyGeneratedNarration(own);applyGeneratedNarration(window.ROLE_NARRATION);appliedKey=key(own);list();inspector();paint();return true;}
 function refresh(){if(window.AH_NATIVE_BOOT_STATUS?.active===true)return Promise.resolve(false);if(loading)return Promise.resolve(false);loading=true;return new Promise(resolve=>{const script=document.createElement('script');script.src='generated-narration.js?refresh='+Date.now();script.onload=()=>{loading=false;script.remove();const g=window.GENERATED_NARRATION;if(g?.version===1&&g.scenes&&g.voices&&key(g)!==appliedKey)pending=g;paint();apply();resolve(true)};script.onerror=()=>{loading=false;script.remove();lastError='background narration index not readable';resolve(false)};document.head.append(script)})}
 setInterval(refresh,45000);setInterval(()=>{if(pending)apply()},500);paint();
 window.contentRefreshDebug={refresh,apply,idle,get pending(){return pending?{updatedAt:pending.updatedAt,sceneCount:Object.keys(pending.scenes).length}:null},get appliedKey(){return appliedKey},get lastError(){return lastError}};
})();
