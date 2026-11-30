'use strict';
// Source recordings are kept on disk for provenance, never silently used in
// the formal player while a commissioned take is still being prepared.
window.SELFMADE_ONLY=true;
for(const scene of window.COMPANION_DATA.scenes){
 if(scene.audioSource==='user'||scene.audioSource==='qwen3-tts')continue;
 scene.units=(scene.units||[]).map(u=>({...u,originalAudioPath:u.audioPath,audioPath:null}));
 scene.audioComplete=false;scene.audioSource='pending-selfmade';
}
