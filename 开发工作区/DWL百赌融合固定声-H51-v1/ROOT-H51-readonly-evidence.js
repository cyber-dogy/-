/* Candidate-only read button: never changes playback, game state, or an audio node. */
(()=>{'use strict';
const screen=document.querySelector('.screen'),details=document.createElement('details'),summary=document.createElement('summary'),button=document.createElement('button'),pre=document.createElement('pre');
details.id='rootH50Evidence';summary.textContent='H50 声效核验 · 只读';button.type='button';button.id='rootH50Read';button.textContent='读取当前播放证据';pre.id='rootH50Status';pre.style.cssText='max-height:40vh;max-width:70vw;overflow:auto;white-space:pre-wrap';
details.style.cssText='position:absolute;right:8px;left:auto;top:40%;z-index:100;background:#081318da;color:#ddd;font:12px monospace;max-width:70vw';
button.onclick=()=>{const state=typeof S==='undefined'?null:S,audio=typeof voiceAudio==='undefined'?null:voiceAudio,fx=state?.fx;
 const nodes=typeof phoneEffects==='undefined'?[]:[...phoneEffects].map(n=>({type:n.type,src:n.audio?.currentSrc||n.audio?.src||null,currentTime:n.audio?.currentTime,paused:n.audio?.paused,ended:n.audio?.ended,error:n.audio?.error?.code||null,fadeGain:n.fadeGain,level:n.level,absoluteLevel:n.absoluteLevel}));
 const resource=performance.getEntriesByType('resource').filter(r=>r.name.includes('museum-window-knock-physical-CC0-v1.wav')).map(r=>({name:r.name,startTime:r.startTime,responseEnd:r.responseEnd,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize}));
 const map=document.getElementById('sceneMap');
 pre.textContent=JSON.stringify({readOnly:true,observedAt:new Date().toISOString(),sceneId:typeof live==='function'?live()?.id:null,voiceStatus:state?.voice,voice:audio?{src:audio.currentSrc||audio.src,currentTime:audio.currentTime,duration:audio.duration,paused:audio.paused,error:audio.error?.code||null}:null,lastEffect:fx?{...fx,ageMilliseconds:performance.now()-fx.time}:null,activeEffectNodes:nodes,foleyHistory:window.SceneFoley?.history||[],knockResourceRequests:resource,map:map?{hidden:map.hidden,inert:map.inert,ariaHidden:map.getAttribute('aria-hidden'),display:getComputedStyle(map).display}:null,museumFoleyCount:window.MuseumNativeLiteralFoley?.events},null,2);
};details.append(summary,button,pre);screen.append(details);
})();
