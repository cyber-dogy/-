'use strict';
// Native Audio remains compatible with file://. Crossfade only the music tail;
// dedicated room recordings already have a prepared seam in their audio file.
(()=>{
 const priorStart=startMusic,priorStop=stopMusic;let partner=null,owner=null,request=0;
 const clear=()=>{partner?.pause();window.AHMediaVolume.release(partner);partner=null;owner=null};
 startMusic=async function(){const desired=currentMusic();if(musicAudio&&desired&&musicAudio.src===new URL(desired.src,location.href).href){await priorStart();owner=musicAudio;musicAudio.loop=false;return}const token=++request;clear();await priorStart();if(token===request&&musicAudio){musicAudio.loop=false;owner=musicAudio}};
 stopMusic=function(){request++;clear();priorStop()};
 setInterval(()=>{
  if(window.sceneMusicTransport?.ownsMusic)return;
  if(!S.musicPlaying||!musicAudio){if(partner)clear();return}const current=musicAudio;
  if(owner!==current){clear();owner=current;current.loop=false}
  const duration=current.duration;if(!Number.isFinite(duration)||duration<8){current.loop=true;return}
  const remaining=duration-current.currentTime,windowSeconds=2.6,base=S.musicVolume*S.duck;
  if(remaining<=windowSeconds&&!partner){const token=request,original=current,next=window.AHMediaVolume.create(current.src,0);next.loop=false;window.AHMediaVolume.set(next,0);partner=next;
   next.onerror=()=>{if(partner===next){next.pause();window.AHMediaVolume.release(next);partner=null;original.loop=true}};
   next.play().then(()=>{if(token!==request||partner!==next){next.pause();window.AHMediaVolume.release(next)}}).catch(()=>{if(partner===next){window.AHMediaVolume.release(next);partner=null;original.loop=true}})
  }
  if(partner){const amount=Math.max(0,Math.min(1,1-remaining/windowSeconds)),smooth=amount*amount*(3-2*amount);window.AHMediaVolume.set(current,base*(1-smooth));window.AHMediaVolume.set(partner,base*smooth);
   if(remaining<=.045||current.ended){current.pause();window.AHMediaVolume.release(current);musicAudio=partner;partner=null;owner=musicAudio;window.AHMediaVolume.set(musicAudio,base)}
  }else window.AHMediaVolume.set(current,base);
 },70);
 window.seamlessAudioDebug={supportsExternalOwner:true,get partner(){return partner},get owner(){return owner}};
})();
