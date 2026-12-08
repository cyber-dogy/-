'use strict';
(()=>{
 const broad=new Set(['cicada','crowd','forest_birds','ritual_bed']);
 window.effectNodeOutput=n=>{const speaking=S.voice==='playing'||S.arrivalSpeaking;return Math.max(0,Math.min(1,n.absoluteLevel!=null?n.absoluteLevel*(S.fxVolume/.55)*(speaking?.75:1)*(n.fadeGain??1):S.fxVolume*(speaking?.45:.7)*(n.level??1)*(n.fadeGain??1)))};
 setInterval(()=>{for(const n of [...phoneEffects]){
  const a=n.audio,time=a.currentTime,duration=Math.min(Number.isFinite(a.duration)?a.duration:Infinity,n.durationLimitSeconds||Infinity),attack=Math.max(.008,n.attackSeconds??(broad.has(n.type)?.65:n.type==='phone'?.09:.18)),release=Math.max(.05,n.releaseSeconds??(broad.has(n.type)?.9:.4));
  let gain=Math.min(1,time/attack);if(Number.isFinite(duration))gain=Math.min(gain,Math.max(0,(duration-time)/release));
  if(n.releaseAt!=null){const remaining=1-(performance.now()-n.releaseAt)/(n.releaseSeconds*1000);gain=Math.min(gain,Math.max(0,remaining));if(remaining<=0){n.stop();continue}}
  if(Number.isFinite(duration)&&time>=duration){n.stop();continue}n.fadeGain=gain;window.AHMediaVolume.set(a,window.effectNodeOutput(n));
 }},35);
})();
