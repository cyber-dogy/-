/* Mobile viewport mode; presentation geometry only. No playback/session writes. */
(()=>{'use strict';if(window.MobileFullscreen)return;const frame=document.querySelector('.screen'),button=document.getElementById('fullscreen');if(!frame||!button)return;
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;const test=new URLSearchParams(location.search).get('mobile-fullscreen-test')==='1';let soft=false,transitioning=false,returnX=0,returnY=0,ownOrientation=false,layoutRAF=0;
 const native=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const active=()=>soft||native()===frame;
 const standbyExit=document.createElement('button');standbyExit.className='ah-viewport-exit';standbyExit.type='button';standbyExit.textContent='↙ 退出全屏';standbyExit.setAttribute('aria-label','退出沉浸全屏');frame.append(standbyExit);
 function measure(){layoutRAF=0;window.coreOpeningNavigation?.refresh?.();window.CinematicControlLayout?.measure?.();window.CinematicMapProportions?.measure?.();button.textContent=active()?'退出全屏':'全屏';standbyExit.hidden=!active();}
 function schedule(){if(!layoutRAF)layoutRAF=requestAnimationFrame(measure)}
 function leaveOrientation(){if(ownOrientation){try{window.screen.orientation.unlock?.()}catch{}ownOrientation=false}}
 function softEnter(){returnX=window.scrollX;returnY=window.scrollY;soft=true;frame.classList.add('ah-soft-fullscreen');document.documentElement.classList.add('ah-soft-mode');document.body.classList.add('ah-soft-mode');schedule();}
 async function enter(){if(transitioning||active())return;transitioning=true;try{const request=frame.requestFullscreen||frame.webkitRequestFullscreen;if(apple||test||typeof request!=='function'||document.fullscreenEnabled===false){softEnter();return}
  try{await request.call(frame);if(native()!==frame)softEnter()}catch{softEnter()}
 }finally{transitioning=false;schedule()}}
 async function exit(){if(transitioning)return;transitioning=true;try{if(soft){soft=false;frame.classList.remove('ah-soft-fullscreen');document.documentElement.classList.remove('ah-soft-mode');document.body.classList.remove('ah-soft-mode');leaveOrientation();window.scrollTo(returnX,returnY)}else if(native()){const close=document.exitFullscreen||document.webkitExitFullscreen;if(typeof close==='function')await close.call(document)}
 }catch{}finally{transitioning=false;schedule()}}
 const toggle=()=>active()?exit():enter();button.onclick=toggle;standbyExit.onclick=exit;const exitControl=frame.querySelector('.immersive-transport button[aria-label="退出全屏"]');if(exitControl)exitControl.onclick=exit;
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,schedule);for(const name of ['resize','orientationchange'])window.addEventListener(name,schedule);window.visualViewport?.addEventListener('resize',schedule);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&soft){e.preventDefault();exit()}});
 window.MobileFullscreen={enter,exit,toggle,get active(){return active()},get soft(){return soft},get appleMobile(){return apple}};measure();
})();