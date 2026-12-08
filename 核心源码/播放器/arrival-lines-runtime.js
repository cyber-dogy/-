'use strict';
(()=>{
 const key='arkham-arrival-heard-v1';let heard=new Set();try{heard=new Set(JSON.parse(sessionStorage.getItem(key)||'[]'))}catch{}
 const visual=window.castVisuals={mode:window.sessionCastDebug?.state?.mode||'drawer',previewUntil:0,appearanceAt:{}};
 let enabled=localStorage.getItem('arkham-arrival-voices')!=='off',queue=[],current=null,epoch=0,sceneId='',lastPresent='',lastHotload=0;
 const save=()=>{try{sessionStorage.setItem(key,JSON.stringify([...heard]))}catch{}};
 const state=()=>window.sessionCastDebug?.getRenderCast(live());
 function levels(){if(current)window.AHMediaVolume.set(current.audio,Math.max(0,Math.min(1,S.voiceVolume)));}
 function cancel(){epoch++;queue=[];if(current){current.audio.pause();window.AHMediaVolume.release(current.audio);current.audio.onended=null;current.audio.onerror=null;current=null}S.arrivalSpeaking=false;refreshAudio()}
 function add(id,force=false){const line=window.ARRIVAL_LINES?.[id];if(!line||!force&&heard.has(id)||queue.some(x=>x.id===id)||current?.id===id)return;queue.push({id,line,force});visual.appearanceAt[id]=Date.now();}
 function sync(){const s=live();if(s?.id!==sceneId){cancel();sceneId=s?.id||'';lastPresent=''}const present=state();const presentIds=present?.characterAssetIds||[];queue=queue.filter(item=>item.force||presentIds.includes(item.id));if(!present?.locationKey){if(!current&&queue.some(x=>x.force)&&S.voice==='idle'&&!directorDebug.state.ids.length)start();return;}
  const signature=present.characterAssetIds.join('|');if(signature!==lastPresent){lastPresent=signature;if(enabled)for(const id of present.characterAssetIds)add(id)}
  if(current&&!current.force&&!present.characterAssetIds.includes(current.id)){current.audio.pause();window.AHMediaVolume.release(current.audio);current=null;S.arrivalSpeaking=false;refreshAudio()}
  if(!current&&queue.length&&S.voice==='idle'&&!directorDebug.state.ids.length)start();
 }
 async function start(){if(current||S.voice!=='idle'||directorDebug.state.ids.length)return;const item=queue.shift();if(!item||!enabled&&!item.force)return;if(!item.force&&!(state()?.characterAssetIds||[]).includes(item.id))return sync();const token=epoch,audio=window.AHMediaVolume.create(item.line.src,0);current={...item,audio,token};window.AHMediaVolume.set(audio,S.voiceVolume);
  audio.onended=()=>{if(current?.audio!==audio)return;window.AHMediaVolume.release(audio);current=null;S.arrivalSpeaking=false;refreshAudio();sync()};
  audio.onerror=()=>{if(current?.audio!==audio)return;window.AHMediaVolume.release(audio);current=null;S.arrivalSpeaking=false;refreshAudio();notify('登场短句暂未能读取，可在人物抽屉重试。')};
  try{await audio.play();if(token!==epoch||current?.audio!==audio){audio.pause();window.AHMediaVolume.release(audio);return}if(!item.force){heard.add(item.id);save();}visual.appearanceAt[item.id]=Date.now();S.arrivalSpeaking=true;refreshAudio()}catch{window.AHMediaVolume.release(audio);if(current?.audio===audio){current=null;S.arrivalSpeaking=false;refreshAudio()}}
 }
 const originalStop=voiceStop;voiceStop=function(clear=true){cancel();return originalStop(clear)};
 const originalPause=pauseVoice;pauseVoice=function(){if(current&&S.voice==='idle'){if(current.audio.paused){const own=current;own.audio.play().then(()=>{if(current===own){S.arrivalSpeaking=true;refreshAudio()}}).catch(()=>{if(current===own){S.arrivalSpeaking=false;refreshAudio()}})}else{current.audio.pause();S.arrivalSpeaking=false}refreshAudio();return}return originalPause()};$('pauseVoice').onclick=()=>pauseVoice();
 const panel=document.createElement('div');panel.className='arrival-settings';
 const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=enabled;check.onchange=()=>{enabled=check.checked;localStorage.setItem('arkham-arrival-voices',enabled?'on':'off');if(!enabled)cancel()};label.append(check,document.createTextNode(' 首次入场播放角色短句'));panel.append(label);
 const modeLabel=document.createElement('label');modeLabel.textContent='场景中的角色展示';const select=document.createElement('select');for(const [value,text]of[['drawer','随抽屉展开临时显示'],['persistent','常驻立绘'],['icons','仅抽屉与地图图标']])select.append(new Option(text,value));select.value=visual.mode;select.onchange=()=>{visual.mode=select.value;window.sessionCastDebug?.setMode?.(select.value);visual.previewUntil=Date.now()+8000;localStorage.setItem('arkham-cast-visual-mode',visual.mode)};modeLabel.append(select);panel.append(modeLabel);$('settingsDisplay').append(panel);
 function controls(){if(window.sessionCastDebug?.state?.version===2)return;const heading=document.querySelector('.session-cast-heading');if(heading&&!heading.querySelector('[data-cast-preview]')){const b=document.createElement('button');b.textContent='展示';b.dataset.castPreview='true';b.title='短暂展示此地人物';b.onclick=()=>visual.previewUntil=Date.now()+8000;heading.insertBefore(b,heading.lastChild)}
  for(const row of document.querySelectorAll('.session-cast-investigator,.session-cast-occupant')){if(row.querySelector('[data-arrival-replay]'))continue;const id=row.dataset.investigator||row.dataset.assetId;if(!window.ARRIVAL_LINES?.[id])continue;const b=document.createElement('button');b.className='session-cast-button';b.textContent='短句';b.dataset.arrivalReplay=id;b.title='重播自编登场短句';b.onclick=()=>{cancel();add(id,true);visual.previewUntil=Date.now()+8000;start()};row.append(b)}
 }
 document.addEventListener('companion:arrival-replay-requested',e=>{const id=e.detail?.assetId;if(id){cancel();add(id,true);start()}});
 document.addEventListener('companion:castchange',event=>{controls();if(!['focus'].includes(event.detail?.reason))sync()});
 document.addEventListener('companion:newgame',()=>{cancel();heard.clear();save();visual.appearanceAt={};lastPresent=''});
 setInterval(()=>{sync();levels();controls();if(Date.now()-lastHotload>45000){lastHotload=Date.now();const s=document.createElement('script');s.src='arrival-lines.js?refresh='+lastHotload;s.onload=s.onerror=()=>s.remove();document.head.append(s)}},250);
 window.arrivalLineDebug={get current(){return current},get caption(){return current&&!current.audio.paused?current.line.text:''},get heard(){return new Set(heard)},get queue(){return[...queue]},cancel,replay(id){cancel();add(id,true);start()},sync,visual};
})();
