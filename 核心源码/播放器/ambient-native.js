'use strict';
(()=>{
 class NativeAmbientEngine{
  constructor(){this.nodes=new Set();this.current=null;this.generation=0;this.timer=null;this.master=.1;this.duck=1;this.level=.1;this.paused=false;this.onError=null}
  get currentAudio(){return this.current?.audio||null}
  get isPlaying(){return!!(this.current&&!this.current.audio.paused)}
  levels(){return Math.max(0,Math.min(1,this.master*this.duck))}
  setLevels(master,duck=1){this.master=Math.max(0,Math.min(1,Number(master)||0));this.duck=Math.max(0,Math.min(1,Number(duck)||0));if(!this.paused&&Math.abs(this.level-this.levels())>.00001)this.schedule()}
  schedule(){if(!this.timer)this.timer=setInterval(()=>this.tick(),25)}
  transition(node,to,seconds){node.from=node.gain;node.to=to;node.began=performance.now();node.seconds=Math.max(.02,seconds);node.fading=true;node.retiring=to===0;this.schedule()}
  release(node){node.audio.onended=null;node.audio.onerror=null;node.audio.pause();window.AHMediaVolume?.release(node.audio);node.audio.removeAttribute('src');node.audio.load();this.nodes.delete(node);if(this.current===node)this.current=null}
  tick(){if(this.paused)return;const now=performance.now(),target=this.levels();this.level+=(target-this.level)*.24;if(Math.abs(target-this.level)<.00001)this.level=target;let changing=this.level!==target;
   for(const node of [...this.nodes]){if(node.fading){const t=Math.min(1,(now-node.began)/(node.seconds*1000));node.gain=node.from>node.to?node.to+(node.from-node.to)*Math.cos(t*Math.PI/2):node.from+(node.to-node.from)*Math.sin(t*Math.PI/2);changing||=t<1;if(t>=1){node.fading=false;node.gain=node.to;if(node.retiring){this.release(node);continue}}}window.AHMediaVolume.set(node.audio,Math.max(0,Math.min(1,this.level*node.profile.gain*node.gain)))}
   if(!changing){clearInterval(this.timer);this.timer=null}
  }
  async start(id,{volume=this.master,duck=this.duck,fadeSeconds=1.2}={}){
   const profile=window.resolveAmbientPreset?.(id);if(!profile){this.silence(fadeSeconds);return null}
   const generation=++this.generation;this.setLevels(volume,duck);this.paused=false;
   if(this.current&&this.current.profile.src===profile.src){const own=this.current;own.profile=profile;if(own.audio.paused){try{await own.audio.play()}catch(error){if(generation===this.generation)this.onError?.(error,profile);return null}}if(generation!==this.generation){if(this.paused||!this.nodes.has(own))own.audio.pause();return null}this.transition(own,1,.2);return own.audio}
   // Cancel only obsolete pending loads; keep the current sound until the new file actually plays.
   for(const node of [...this.nodes])if(node.pending)this.release(node);
   const audio=window.AHMediaVolume.create(profile.src,0),node={audio,profile,gain:0,from:0,to:0,fading:false,pending:true,retiring:false};
   audio.loop=true;audio.preload='auto';window.AHMediaVolume.set(audio,0);this.nodes.add(node);
   audio.onerror=()=>{const active=this.current===node;this.release(node);if(active&&generation===this.generation)this.onError?.(Error('无法读取 '+profile.label),profile)};
   try{await audio.play()}catch(error){this.release(node);if(generation===this.generation)throw error;return null}
   if(generation!==this.generation){this.release(node);return null}
   node.pending=false;for(const old of [...this.nodes])if(old!==node&&!old.pending)this.transition(old,0,old.retiring?.25:fadeSeconds);
   this.current=node;this.transition(node,1,fadeSeconds);return audio;
  }
  silence(seconds=1.2){if(this.paused){this.stop();return}this.generation++;this.current=null;for(const node of [...this.nodes]){if(node.pending)this.release(node);else this.transition(node,0,seconds)}}
  stop({immediate=true,seconds=.2}={}){if(!immediate){this.silence(seconds);return}this.generation++;this.paused=false;for(const node of [...this.nodes])this.release(node);this.current=null;if(this.timer){clearInterval(this.timer);this.timer=null}}
  pause(){this.generation++;this.paused=true;this.pausedAt=performance.now();for(const node of [...this.nodes]){if(node.pending)this.release(node);else node.audio.pause()}if(this.timer){clearInterval(this.timer);this.timer=null}}
  async resume(){if(!this.paused)return;const generation=++this.generation,elapsed=performance.now()-this.pausedAt;this.paused=false;const current=[...this.nodes];for(const node of current)if(node.fading)node.began+=elapsed;await Promise.all(current.map(async node=>{try{await node.audio.play();if(generation!==this.generation&&(this.paused||!this.nodes.has(node)))node.audio.pause()}catch(error){if(generation===this.generation){this.release(node);this.onError?.(error,node.profile)}}}));if(generation===this.generation)this.schedule()}
  debug(){return{generation:this.generation,paused:this.paused,currentId:this.current?.profile.id||null,level:this.level,nodeCount:this.nodes.size,nodes:[...this.nodes].map(node=>({id:node.profile.id,currentTime:node.audio.currentTime,volume:node.audio.volume,paused:node.audio.paused,gain:node.gain,pending:node.pending,retiring:node.retiring,src:decodeURI(node.audio.currentSrc||node.audio.src)}))}}
 }
 window.ambientNative=new NativeAmbientEngine();
 window.addEventListener('pagehide',()=>window.ambientNative.stop());
})();
