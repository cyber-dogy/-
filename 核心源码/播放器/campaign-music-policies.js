window.CAMPAIGN_MUSIC_POLICIES=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_759efa0f0707bcdf[0]));

(()=>{const p=window.CAMPAIGN_MUSIC_POLICIES,d=window.COMPANION_DATA;if(!p||!d)return;
 for(const track of p.tracks){if(!d.music.some(t=>t.id===track.id))d.music.push(track)}
 const applied=[],rejected=[];for(const cue of p.entries){const s=d.scenes.find(s=>s.id===cue.sceneId);if(!s||s.campaign!==cue.campaignId||s.text!==cue.sourceText||!d.music.some(t=>t.id===cue.musicId)){rejected.push(cue.sceneId);continue}s.music=cue.musicId;applied.push(cue.sceneId)}
 window.campaignMusicPolicyDebug={applied,rejected,scope:p.scope};})();
