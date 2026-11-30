'use strict';
(()=>{
 const initial=window.PLAYER_BUILD?.id;let loading=false,reloading=false,pending=null,resumeSourceClamp=null;
 const updatePanel=document.createElement('section'),updateStatus=document.createElement('p'),updateButton=document.createElement('button');
 updatePanel.hidden=true;updateButton.textContent='载入已准备的新版本';updateButton.onclick=()=>apply(true);updatePanel.append(updateStatus,updateButton);$('settingsAssets')?.append(updatePanel);
 function canReload(){return S.voice==='idle'&&!S.arrivalSpeaking&&!window.arrivalLineDebug?.current&&!window.arrivalLineDebug?.queue?.length&&!window.directorDebug?.state?.ids?.length&&!S.musicPlaying&&!S.ambientPlaying&&(!musicAudio||musicAudio.paused)&&!window.SceneDecision?.open&&!window.coreProgression?.busy&&!window.CoreNextChapter?.busy&&!document.fullscreenElement&&!document.querySelector('dialog[open]')&&![...phoneEffects].some(n=>n.audio&&!n.audio.paused)}
 function check(){if(loading||reloading)return;loading=true;const tag=document.createElement('script');tag.src='player-version.js?t='+Date.now();tag.onload=()=>{loading=false;pending=window.PLAYER_AVAILABLE_BUILD;tag.remove();apply()};tag.onerror=()=>{loading=false;tag.remove()};document.head.append(tag)}
 function apply(manual=false){if(!pending||pending.id===initial||reloading)return;
  updatePanel.hidden=false;updateStatus.textContent='新版本已准备。播放与全屏期间保持当前版本，停止播放后自动载入；也可在这里立即载入。';
  if(!manual&&!canReload())return;
  reloading=true;try{sessionStorage.setItem('arkham-update-resume',JSON.stringify({campaign:S.campaign,selected:S.selected,live:S.live,overrides:S.overrides,customScenes:S.customScenes,musicTime:musicAudio?.currentTime||0,musicPlaying:S.musicPlaying,ambientPlaying:S.ambientPlaying}))}catch{}
  notify('播放器已更新，正在载入新版本…');stopAll();setTimeout(()=>location.reload(),180);
 }
 setInterval(()=>{apply();check()},12000);
 try{const raw=sessionStorage.getItem('arkham-update-resume');if(raw){sessionStorage.removeItem('arkham-update-resume');const saved=JSON.parse(raw);if(window.restartGameDebug?.standby===true){const originalLive=saved.live;saved.live=null;saved.selected=null;resumeSourceClamp={originalLive,live:null,selected:null,reason:'title-standby-before-live-assignment',newNarration:false,gameStateMutation:false}}const policy=window.CoreParlorRevealPolicy;if(policy?.blocks(saved.live)){const originalLive=saved.live;saved.live=policy.backSceneId;if(policy.blocks(saved.selected)||saved.selected===originalLive)saved.selected=policy.backSceneId;resumeSourceClamp={originalLive,live:saved.live,selected:saved.selected,reason:'unauthorized-parlor-before-live-assignment',newNarration:false,gameStateMutation:false}}S.campaign=saved.campaign||S.campaign;S.overrides=saved.overrides||{};S.customScenes=saved.customScenes||[];S.selected=saved.selected;S.live=saved.live;S.liveStart=performance.now();$('campaign').value=S.campaign;chapters();list();inspector();if(live()){$('liveName').textContent='当前画面 · '+live().title;notify('已载入新版本，场景与配置已保留。点击播放即可继续。')}}}catch{}
 window.playerUpdateDebug={check,apply,canReload,get pending(){return pending},get resumeSourceClamp(){return resumeSourceClamp},build:window.PLAYER_BUILD};
})();
