'use strict';
(()=>{
 const screen=document.querySelector('.screen'),R=window.DIRECTOR_DATA||{},flow={},revealed=new Set();let lastLive='',lastDock='';
 window.immersiveControlsEnabled=true;
 const oldStorage=safeStorage;safeStorage=function(){oldStorage();try{const p=JSON.parse(localStorage.getItem('arkham-companion-prefs')||'{}');p.rainProfileVersion=3;localStorage.setItem('arkham-companion-prefs',JSON.stringify(p))}catch{}};
 try{const p=JSON.parse(localStorage.getItem('arkham-companion-prefs')||'{}');if(p.rainProfileVersion!==3){S.ambientVolume=Math.min(S.ambientVolume,.10);$('ambientVolume').value=S.ambientVolume;safeStorage();refreshAudio()}}catch{}
 const originalAmbient=startAmbient,originalStopAmbient=stopAmbient;let ambientKind=null;
 startAmbient=async function(){const kind=$('ambience').value;if(S.ambientPlaying&&kind===ambientKind){refreshAudio();return}await originalAmbient();ambientKind=S.ambientPlaying?kind:null};
 stopAmbient=function(invalidate=true){ambientKind=null;return originalStopAmbient(invalidate)};
 const dock=document.createElement('nav');dock.className='immersive-dock';dock.setAttribute('aria-label','继续剧情与切换环境');screen.append(dock);
 const hint=document.createElement('div');hint.className='card-effect-hint';hint.innerHTML='<span class="card-effect-line"></span>';screen.append(hint);
 const transport=document.createElement('div');transport.className='immersive-transport';transport.innerHTML='<button aria-label="暂停或继续" title="暂停／继续">Ⅱ</button><button aria-label="停止所有声音" title="停止">■</button><button aria-label="退出全屏" title="退出全屏">↙</button>';screen.append(transport);
 transport.children[0].onclick=()=>pauseVoice();transport.children[1].onclick=()=>stopAll();transport.children[2].onclick=()=>document.exitFullscreen?.();
 $('fullscreen').onclick=()=>screen.requestFullscreen?.();
 const originalEnter=enter;
 enter=async function(){effectEpoch++;window.stopPhoneEffect?.();for(const n of effectNodes){try{n.stop()}catch{}}effectNodes=[];S.fx=null;return originalEnter()};
 function choose(id){window.directorDebug?.playBranch(id)}
 function button(s,text){const b=document.createElement('button');b.textContent=text||s.title.replace(/ · (聚集于此|午夜假面|地底噬魔)$/,'');b.title=s.title;if(s.kind==='room')b.dataset.fogToggle='true';if(s.id===S.live)b.setAttribute('aria-current','true');window.decorateAdvanceButton?.(b,s,b.textContent);b.onclick=()=>{if(s.campaign==='core'&&s.kind==='room'&&['揭示地点','恢复迷雾'].includes(text)){const parts=s.id.match(/^room:core:([^:]+):(flavor|back_flavor)$/);if(parts&&window.sceneMapDebug?.recordExplicitLocationFace){const result=window.sceneMapDebug.recordExplicitLocationFace(parts[1],parts[2]);if(result.status!=='recorded'){notify(result.message||'当前地点不能更改迷雾。');return}}}return choose(s.id)};return b}
 function row(label,items){if(!items.length)return;const line=document.createElement('div');line.className='dock-row';const small=document.createElement('small');small.textContent=label;line.append(small);for(const item of items)line.append(button(item.scene,item.label));dock.append(line)}
 function nextOnAxis(chapter,axis){const items=allScenes().filter(s=>s.campaign===S.campaign&&s.chapter===chapter&&R.sceneMeta?.[s.id]?.axis===axis);items.sort((a,b)=>(R.sceneMeta[a.id].stage||0)-(R.sceneMeta[b.id].stage||0)||(a.id.endsWith(':back_flavor')?1:0)-(b.id.endsWith(':back_flavor')?1:0));const previous=flow[chapter]?.[axis],i=items.findIndex(s=>s.id===previous);return items[i+1]||null}
 function refreshDock(s){const provider=s&&window.CAMPAIGN_PROGRESSION_PROVIDERS?.[s.campaign+':'+s.chapter];const inSequence=!!window.directorDebug?.state.ids.length;const key=[s?.id,S.voice,R.sceneMeta?.[s?.id]?.axis,inSequence,window.coreProgression?.busy,provider?.revision||''].join('|');if(key===lastDock)return;lastDock=key;dock.replaceChildren();if(!s){dock.hidden=true;return}const presentationBusy=S.voice==='playing'||S.voice==='paused'||inSequence;dock.hidden=false;
  const continuation=[];
  if(provider){
   const line=document.createElement('div');line.className='dock-row';
   for(const action of provider.getFooterActions(s.chapter)){const b=document.createElement('button');b.dataset.progressionAction=action.id;b.dataset.progressionKind=action.kind;b.textContent=action.label;b.disabled=action.disabled===true;provider.decorateAction?.(b,action);b.onclick=()=>provider.execute(action,s.chapter);line.append(b)}
   if(line.children.length)dock.append(line);
  }else if(s.campaign==='core'&&window.coreProgression){
   const line=document.createElement('div');line.className='dock-row';
   for(const action of (window.coreOpeningNavigation?.getFooterActions(s)||coreProgression.getFooterActions(s.chapter))){const b=document.createElement('button');b.dataset.progressionAction=action.id;b.dataset.progressionKind=action.kind;b.textContent=action.label;b.title=action.title||'';b.disabled=action.disabled===true;if(action.scene&&['advance','manual','axis-waiting'].includes(action.kind))window.decorateAdvanceButton?.(b,action.scene,action.label);if(action.axis&&!b.dataset.advanceAxis)b.dataset.advanceAxis=action.axis;b.onclick=()=>{if(window.coreOpeningNavigation?.prepareMechanicalAction(action,s.chapter)===false)return;return coreProgressionUI.execute(action,s.chapter)};line.append(b)}
   if(line.children.length)dock.append(line);
  }else{if(s.kind!=='ending')for(const axis of ['act','agenda']){const next=nextOnAxis(s.chapter,axis);if(next)continuation.push({scene:next,label:(axis==='act'?'行动':'密谋')+' '+(R.sceneMeta[next.id].stage||'')+(next.id.endsWith(':back_flavor')?' · 推进':'')})}row('',continuation)}
  if(s.kind==='room'&&s.cardId){const counterpart=allScenes().find(x=>x.campaign===s.campaign&&x.chapter===s.chapter&&x.kind==='room'&&x.cardId===s.cardId&&x.locationSide!==s.locationSide);if(counterpart&&!(s.campaign==='core'&&window.CoreParlorRevealPolicy?.controls(s.cardId)))row('',[{scene:counterpart,label:s.locationSide==='未揭示'?'揭示地点':'恢复迷雾'}])}
  if(s.campaign==='core'&&window.coreProgression?.busy)for(const b of dock.querySelectorAll('button')){b.disabled=true;b.dataset.busy='true';b.title=(b.title?b.title+' · ':'')+'当前推进正在演出或结算；可停止后继续同一待办，不重复结算';b.setAttribute('aria-disabled','true')}
  dock.hidden=!dock.children.length;

 }
 function plain(text){const icons={action:'行动',reaction:'反应',free:'自由触发',willpower:'意志',intellect:'智力',combat:'战力',agility:'敏捷',per_investigator:'每位调查员',skull:'骷髅',cultist:'教徒',tablet:'石板',elder_thing:'古神',auto_fail:'自动失败',elder_sign:'旧印'};return text.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/\[\[([^\]]+)\]\]/g,'「$1」').replace(/\[([^\]]+)\]/g,(_,key)=>'〔'+(icons[key]||key)+'〕')}
 function updateHint(s){const id=s?.cardId||s?.id.match(/^web:card:([^:]+):/)?.[1],card=(s?.campaign==='core'?window.CORE_CARD_HINTS:window.CAMPAIGN_CARD_HINTS?.[s?.campaign])?.[id];if(!card){hint.hidden=true;return}const back=s.locationSide==='未揭示'||/:(?:back_flavor|back_text)(?::|$)/.test(s.id);const raw=back?card.backText:card.frontText;hint.hidden=false;hint.querySelector('.card-effect-line').textContent=(back?card.backName||card.name:card.name)+(plain(raw)?' · '+plain(raw).replace(/\s+/g,' '):'');hint.title='卡号 '+id+' · '+(card.source||'文字来自本地核心卡牌资料');if(back?card.backMissing:card.frontMissing)hint.querySelector('.card-effect-line').textContent+=' · 此面规则待补译'}
 setInterval(()=>{const s=live()||selected();if(s?.id!==lastLive){lastLive=s?.id||'';const m=R.sceneMeta?.[s?.id];if(m&&['act','agenda'].includes(m.axis)){flow[s.chapter]||={};flow[s.chapter][m.axis]=s.id}if(s?.kind==='room'&&s.locationSide==='已揭示')revealed.add(s.cardId);lastDock='';updateHint(s)}refreshDock(s);screen.classList.toggle('narration-running',S.voice==='playing')},180);
 document.addEventListener('companion:newgame',()=>{for(const key of Object.keys(flow))delete flow[key];revealed.clear();lastDock='';lastLive=''});
 document.addEventListener('companion:progression-change',()=>{lastDock='';refreshDock(live()||selected())});
 window.immersiveDebug={dock,hint,flow,revealed,refreshDock,updateHint};
})();
