(function(){
'use strict';
// Explicit staging adapter. Does not auto-install, open Audio, load models or mutate game progress.
const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function prepare(entry, env, verifiedAssets) {
 const {D,V,G,B,R}=env, id=entry.sceneId, s=D.scenes.find(x=>x.id===id);
 if(!s||s.voice||s.image||env.isPlaying(id)||!same(s.units,entry.expectedRoleScene.units)||
    !same(V.scenes[id],entry.expectedRoleScene)||!same(G.scenes[id],entry.expectedGENScene)||
    !same(B.scenes[id],entry.expectedBoard)||!same(R.forScene(id)?.contract,entry.expectedContract))
  throw Error('parent scene/ROLE/GEN/clock/board drift or active playback');
 if(s.text!==entry.roleScene.text)throw Error('source text drift');
 for(const a of entry.assetTuples)if(!verifiedAssets.some(v=>v.path===a.path&&v.sha256===a.sha256&&v.size===a.size))
  throw Error('committed pack proof required for every raw partition');
 const next={...s,...clone(entry.roleScene)}, voices={...D.voices,...entry.voicePaths};
 const tracks=next.units.map(u=>({...u,src:voices[u.audioPath]}));
 const cursor=R.create(entry.contract);
 if(!cursor.match(next,tracks))throw Error('partition cursor does not match exact source');
 for(const [k,v]of Object.entries(entry.voicePaths))if((D.voices[k]&&D.voices[k]!==v)||(V.voices[k]&&V.voices[k]!==v))
  throw Error('voice alias collision');
 const writes=[[V.scenes,id,clone(entry.roleScene)],[B.scenes,id,clone(entry.board)],
  ...Object.entries(entry.roleScene).map(([k,v])=>[s,k,clone(v)]),
  ...Object.entries(entry.voicePaths).flatMap(([k,v])=>[[D.voices,k,v],[V.voices,k,v]])];
 for(const[o,k]of writes){const d=Object.getOwnPropertyDescriptor(o,k);if(d?(!d.writable||!d.configurable):!Object.isExtensible(o))throw Error('non-writable destination');}
 let committed=false,undo=null;const oldCursor=R.forScene(id);
 return {id,tracks,cursor,commit(){
  if(committed)throw Error('already committed');
  if(D.scenes.find(x=>x.id===id)!==s||s.text!==entry.roleScene.text||env.isPlaying(id)||!same(s.units,entry.expectedRoleScene.units)||!same(V.scenes[id],entry.expectedRoleScene)||
     !same(B.scenes[id],entry.expectedBoard)||!same(G.scenes[id],entry.expectedGENScene)||
     !same(R.forScene(id)?.contract,entry.expectedContract))throw Error('stale prepared transaction');
  for(const [k,v]of Object.entries(entry.voicePaths))if((D.voices[k]&&D.voices[k]!==v)||(V.voices[k]&&V.voices[k]!==v))throw Error('stale voice alias collision');
  for(const[o,k]of writes){const d=Object.getOwnPropertyDescriptor(o,k);if(d?(!d.writable||!d.configurable):!Object.isExtensible(o))throw Error('stale non-writable destination');}
  const prior=[];
  try{
   for(const[o,k,v]of writes){prior.push([o,k,Object.getOwnPropertyDescriptor(o,k)]);Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true});}
   // R.register validates before touching its Map; create already succeeded above.
   R.register(entry.contract); committed=true;undo=()=>{for(const[o,k,d]of [...prior].reverse()){if(d)Object.defineProperty(o,k,d);else delete o[k];}R.register(oldCursor.contract,{project({scene,tracks}){if(!oldCursor.match(scene,tracks))throw Error('restored original projection mismatch');return {scene,tracks};}});committed=false;undo=null;};
  }catch(e){for(const[o,k,d]of prior.reverse()){if(d)Object.defineProperty(o,k,d);else delete o[k];}throw e;}
  return {scene:s,tracks:env.voiceTracks(s),ready:R.forScene(id).match(s,env.voiceTracks(s))};
 },rollback(){if(undo)undo();}};
}
if(typeof module==='object'&&module.exports)module.exports={prepare};
else window.MuseumOriginalPartitionAdapter=Object.freeze({prepare});


})();

