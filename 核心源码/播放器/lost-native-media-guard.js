(function(g){'use strict';const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function create({contract:C,reviewed:N,scene,voices,roleNarration,cursor,voiceTracks,storyboard,emptyBoards={},liveSceneId}){
 if(N?.schema!==(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_a9a51497a0aa90d3[0]))||N.sourceChainId!==C?.sourceChainId)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_a9a51497a0aa90d3[1])));
 function binding(id){const q=N.rows[id],src=C.scenes[id],s=scene(id);if(!q||!src||!s||s.voice||s.audioComplete!==true||s.text!==src.textExact||q.sourceFieldSHA256!==src.textSHA256||!Object.entries(q.roleScene).every(([k,v])=>same(s[k],v))||!same(roleNarration.scenes?.[id],q.roleScene))return null;
  for(const[c,i]of q.clips.map((c,i)=>[c,i])){const u=s.units[i],p=String(voices[c.audioKey]||'').replaceAll('\\','/').split('?')[0];if(u?.audioPath!==c.audioKey||u.audioSHA256!==c.sha256||u.durationSeconds!==c.durationSeconds||!(p===c.path||p.endsWith('/'+c.path)))return null;}
  const r=cursor.forScene(id);return r?.contract.sourceFieldSHA256===src.textSHA256&&r.match(s,voiceTracks(s))?q:null;
 }
 function emptyReady(id){const q=N.emptySourceBaseline[id],s=scene(id),expected=emptyBoards[id];if(!q||!s||!expected||C.scenes[id]?.ambientOnly!==true||s.ambientOnly!==true||s.text!==''||s.units?.length!==0||s.voice||!same(s.source,q.source)||s.sourceFieldSHA256!==q.sourceFieldSHA256||!same(storyboard.scenes?.[id],expected.board))return false;
  const ids=new Set((expected.board.beats||[]).map(b=>b.backgroundAssetId));return ids.size>0&&[...ids].every(k=>expected.assets[k]&&same(storyboard.assets?.[k],expected.assets[k]));
 }
 return{binding,emptyReady,holdReady:id=>C.scenes[id]?.ambientOnly?emptyReady(id):!!binding(id),liveSceneId};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.LostNativeMediaGuard=api;
})(typeof window!=='undefined'?window:globalThis);
