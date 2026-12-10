'use strict';
// Gaps are a transport state, not detached timeouts: pause/stop/replay cancel
// or resume them without replaying the preceding speaker.
(()=>{
 const priorNext=nextVoice,priorStop=voiceStop,priorPause=pauseVoice;let gap=null,turnGap=.55;
 try{const n=Number(localStorage.getItem('arkham-turn-gap'));if(n>=.2&&n<=1)turnGap=n}catch{}
 const control=document.createElement('label');control.textContent='换人说话的间隔';const slider=document.createElement('input');slider.type='range';slider.min='.2';slider.max='1';slider.step='.05';slider.value=turnGap;control.append(slider);$('settingsAudio').append(control);slider.oninput=()=>{turnGap=Number(slider.value);try{localStorage.setItem('arkham-turn-gap',String(turnGap))}catch{}};
 function cancelGap(){if(gap?.timer)clearTimeout(gap.timer);gap=null}
 function speaker(u){return u?.speaker||u?.voiceSpeaker||'narrator'}
 function delayFor(a,b){if(speaker(a)!==speaker(b))return turnGap;if(a.sourceUnitIndex!==b.sourceUnitIndex)return .38;return /[。！？…][”」’]?\s*$/.test(a.text||'')?.24:.12}
 function schedule(){if(!gap)return;const own=gap;own.startedAt=performance.now();own.timer=setTimeout(()=>{if(gap!==own||own.token!==S.voiceToken)return;gap=null;nextVoice(own.token)},Math.max(0,own.remaining)*1000)}
 nextVoice=async function(token){await priorNext(token);if(token!==S.voiceToken||!voiceAudio)return;const audio=voiceAudio,oldEnded=audio.onended;
  audio.onended=()=>{if(token!==S.voiceToken||audio!==voiceAudio)return;const tracks=voiceTracks(live()),index=S.voiceIndex;if(index+1>=tracks.length){oldEnded?.();return}
   const seconds=delayFor(tracks[index],tracks[index+1]);window.AHMediaVolume.release(audio);voiceAudio=null;S.voiceIndex=index+1;S.voiceOffset=0;S.voice='playing';gap={token,remaining:seconds,startedAt:0,timer:null};refreshAudio();schedule();
  };
 };
 voiceStop=function(clear=true){cancelGap();return priorStop(clear)};
 pauseVoice=function(){if(!gap)return priorPause();if(S.voice==='playing'){clearTimeout(gap.timer);gap.remaining=Math.max(0,gap.remaining-(performance.now()-gap.startedAt)/1000);gap.timer=null;S.voice='paused';window.stopPhoneEffect?.()}else if(S.voice==='paused'){S.voice='playing';schedule()}refreshAudio()};
 $('pauseVoice').onclick=()=>pauseVoice();
 window.voiceTimingDebug={get gap(){return gap},get turnGap(){return turnGap},delayFor,cancelGap};
})();
