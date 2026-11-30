'use strict';
// Keep the accepted map geometry; use its existing fold control for these people-led shots.
(()=>{if(window.cinematicMapFocusDebug)return;const ids=new Set(['web:scenario:torch:step:prologue:text','web:card:01105:flavor','web:card:01108:flavor']);let active=null;
 function leave(){if(!active)return;const prior=active;active=null;if(!prior.userTouched)window.sceneMapDebug?.setExpanded(prior.previousExpanded)}
 function tick(){const map=window.sceneMapDebug;if(!map)return;const key=S.live+'|'+S.liveStart;
  if(active&&active.key!==key)leave();
  if(!active&&(ids.has(S.live)||window.STORYBOARD_DATA?.scenes?.[S.live]?.mapFocusPolicy==='collapse-during-narration-user-can-open')&&['playing','paused'].includes(S.voice)){active={key,sceneId:S.live,previousExpanded:map.state.expanded,userTouched:false};map.setExpanded(false)}
 }
 const click=e=>{if(e.isTrusted&&active&&e.target.closest?.('#sceneMap .scene-map-toggle'))active.userTouched=true};document.addEventListener('click',click,true);
 const reset=()=>leave();document.addEventListener('companion:newgame',reset);const timer=setInterval(tick,100);
 window.cinematicMapFocusDebug={get state(){return active?{...active}:null},tick,destroy(){clearInterval(timer);leave();document.removeEventListener('click',click,true);document.removeEventListener('companion:newgame',reset);delete window.cinematicMapFocusDebug}};
})();
