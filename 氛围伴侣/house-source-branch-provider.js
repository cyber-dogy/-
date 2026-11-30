'use strict';
// Exact source branches. No game-rule transaction or inference from playback.
(()=>{
 const F=window.HOUSE_BRANCH_SOURCE_DATA,D=window.COMPANION_DATA,api=window.directorDebug;
 if(!F||F.version!==1||!api||!D)return;
 const clone=x=>JSON.parse(JSON.stringify(x)),KEY='arkham-house-source-route-v1',ids=new Set([F.parentId,...F.branches.map(b=>b.id)]),definitions=new Map(F.branches.map(b=>[b.id,b]));
 const parent=D.scenes.find(s=>s.id===F.parentId);
 if(!parent||parent.text!==F.originalParentText||F.branches.length!==2){notify('百赌分支源文不匹配，保留原卡拦截。');return}
 const fresh=()=>({version:1,scopeId:window.crypto?.randomUUID?.()||Date.now()+'-'+Math.random(),route:null,confirmedAt:null});
 let state=fresh(),epoch=0,prompt=null,operation=null,pendingSync=false,disposed=false;
 try{const old=JSON.parse(sessionStorage.getItem(KEY)||'null');if(old?.version===1&&old.scopeId&&[null,true,false].includes(old.route))state=old}catch{}
 let appliedGenerated=window.GENERATED_NARRATION,appliedRole=window.ROLE_NARRATION;
 const readiness=new Map(),audioStatus=new Map(),nativeLoads=new Set(),baseApply=window.applyGeneratedNarration,baseSequence=api.playSequence;
 function save(){try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}}
 const busy=()=>S.voice!=='idle'||!!api.state.ids.length||!!S.arrivalSpeaking;
 function cancelPrompt(value=null){const own=prompt;if(!own)return;prompt=null;if(dialog.open)dialog.close();own.resolve(value)}
 function invalidate(reason){epoch++;operation=null;cancelPrompt();for(const load of [...nativeLoads])load.cancel();return reason}
 function alive(op){return !disposed&&op.epoch===epoch&&op.scopeId===state.scopeId}
 function expected(){return F.branches[state.route===true?1:0]}
 for(const def of F.branches){const existing=D.scenes.find(s=>s.id===def.id);if(existing&&existing.text!==def.text){notify('百赌虚拟分支文字冲突，保留原卡拦截。');return}if(!existing)D.scenes.push(clone(def))}
 const style=document.createElement('style');style.textContent='#houseSourceBranchDialog{box-sizing:border-box;width:min(36rem,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto}#houseSourceBranchDialog label{display:block;margin:12px 0}#houseSourceBranchDialog select{box-sizing:border-box;width:100%;min-height:44px}#houseSourceBranchDialog button{min-height:44px;margin:6px 6px 0 0}#houseSourceBranchDialog .inline{display:flex;gap:8px;align-items:center}';document.head.append(style);const dialog=document.createElement('dialog');dialog.id='houseSourceBranchDialog';document.body.append(dialog);
 dialog.addEventListener('cancel',e=>{e.preventDefault();cancelPrompt()});dialog.addEventListener('close',()=>{if(!dialog.open)cancelPrompt()});
 function askRoute({purpose='play',mismatch=false}={}){
  cancelPrompt();dialog.replaceChildren();(document.fullscreenElement||document.body).append(dialog);
  const h=document.createElement('h2');h.textContent=mismatch?'所选片段与已登记路线不符':'核对《百赌百胜》的真实路线';dialog.append(h);
  const p=document.createElement('p');p.textContent='本次《百赌百胜》开始之前，你们是否已经实际完成《课外活动》？请按实体游戏与战役记录核对。预览、已听过或正在选择的章节都不算完成记录。';dialog.append(p);
  if(mismatch){const note=document.createElement('p');note.textContent='核对后只播放与登记结果匹配的片段；不会直接播放刚才点到的相反分支。';dialog.append(note)}
  const label=document.createElement('label');label.textContent='课外活动的实际完成情况';const select=document.createElement('select');select.id='houseEACompleted';for(const [value,text]of [['unknown','未知／先核对'],['false','尚未完成课外活动'],['true','已经完成课外活动']])select.add(new Option(text,value));select.value=state.route===null?'unknown':String(state.route);label.append(select);dialog.append(label);
  const checkLabel=document.createElement('label');checkLabel.className='inline';const check=document.createElement('input');check.type='checkbox';check.id='houseRouteVerified';checkLabel.append(check,document.createTextNode('我已核对上述实际战役顺序'));dialog.append(checkLabel);
  const status=document.createElement('p');status.id='houseRouteDialogStatus';status.setAttribute('role','status');dialog.append(status);
  const confirm=document.createElement('button');confirm.id='houseRouteConfirm';confirm.textContent=purpose==='settings'?'保存路线登记':'确认并播放匹配片段';confirm.onclick=()=>{if(!prompt)return;if(select.value==='unknown'||!check.checked){status.textContent='请明确选择实际情况，并勾选已核对。';return}cancelPrompt(select.value==='true')};
  const later=document.createElement('button');later.id='houseRouteCancel';later.textContent='取消／稍后核对';later.onclick=()=>cancelPrompt();dialog.append(confirm,later);
  return new Promise(resolve=>{prompt={resolve};dialog.showModal();select.focus()});
 }
 function safeOwnPath(path,key){const p=String(path||'').replaceAll('\\','/');return /^(owned|role):/.test(key||'')&&p&&!/^(?:https?:|data:|blob:|\/|[a-z]:)/i.test(p)&&!p.split('/').includes('..')&&!/原始音频|assets\/audio\//.test(p)&&/\.(?:mp3|wav|ogg)$/i.test(p)}
 function candidate(overlay,def){
  if(!overlay?.scenes||!overlay.voices)return{present:false};
  const direct=overlay.scenes[def.id],row=direct||overlay.scenes[F.parentId];if(!row||!Array.isArray(row.units))return{present:false};
  const sourceIndex=direct?0:def.originalSourceUnitIndex,parts=row.units.filter(u=>u.sourceUnitIndex===sourceIndex);
  if(!parts.length)return{present:false};
  const sorted=[...parts].sort((a,b)=>a.sourceCharStart-b.sourceCharStart),mapped=[],seenAudio=new Set();let cursor=0,localSeconds=0;
  for(const part of sorted){const a=part.sourceCharStart,z=part.sourceCharEnd,path=overlay.voices[part.audioPath];if(seenAudio.has(path))return{present:true,valid:false,reason:'同一分支的录音文件重复登记，已阻止重复播放'};seenAudio.add(path);if(!Number.isInteger(a)||!Number.isInteger(z)||a!==cursor||z<=a||z>def.text.length||part.text!==def.text.slice(a,z)||!safeOwnPath(path,part.audioPath)||!(part.durationSeconds>0))return{present:true,valid:false,reason:'自制分支录音的原文字位或来源不完整'};
   mapped.push({...clone(part),sourceUnitIndex:0,originalSourceUnitIndex:def.originalSourceUnitIndex,originalSourceSceneId:F.parentId,sourceCharStart:a,sourceCharEnd:z,sourceTextSha256:def.canonicalTextSha256,sourceTextSha256Scope:'entire-canonical-branch',sourceAudioPath:part.audioPath,originalParentTiming:{startSeconds:part.startSeconds??null,endSeconds:part.endSeconds??null,sourceUnitOffsetSeconds:part.sourceUnitOffsetSeconds??null},startSeconds:localSeconds,endSeconds:localSeconds+part.durationSeconds,sourceUnitOffsetSeconds:localSeconds});localSeconds+=part.durationSeconds;cursor=z;
  }
  if(cursor!==def.text.length)return{present:true,valid:false,reason:'自制分支录音尚未覆盖完整原文'};
  return{present:true,valid:true,units:mapped,voices:Object.fromEntries(mapped.map(u=>[u.audioPath,overlay.voices[u.audioPath]])),fingerprint:JSON.stringify(mapped.map(u=>[u.audioPath,overlay.voices[u.audioPath],u.sourceCharStart,u.sourceCharEnd,u.durationSeconds]))};
 }
 function mapping(def){const role=candidate(appliedRole,def);if(role.present)return{...role,priority:'ROLE'};return{...candidate(appliedGenerated,def),priority:'GENERATED'}}
 function installMapping(def,map){const s=D.scenes.find(s=>s.id===def.id);s.text=def.text;s.canonicalTextSha256=def.canonicalTextSha256;s.originalSourceSceneId=F.parentId;s.originalSourceUnitIndex=def.originalSourceUnitIndex;
  if(map.valid){Object.assign(D.voices,map.voices);Object.assign(s,{units:clone(map.units),audioComplete:true,audioSource:'qwen3-tts',audioStyle:'自制分支配音',allNarrationSelfProduced:true,sourceUnitCount:1,sourceBranchAudioPriority:map.priority})}
  else Object.assign(s,{units:clone(def.units),audioComplete:false,audioSource:'pending-selfmade',allNarrationSelfProduced:false,sourceBranchAudioPriority:null});
  audioStatus.set(def.id,{ready:!!map.valid,reason:map.reason||'该分支自制录音尚未生成',priority:map.priority,fingerprint:map.fingerprint||null});
 }
 function syncAudio(force=false){if(!force&&busy()){pendingSync=true;return false}for(const def of F.branches)installMapping(def,mapping(def));pendingSync=false;paint();return true}
 window.applyGeneratedNarration=function(g){const protect=busy()?F.branches.map(def=>{const s=D.scenes.find(s=>s.id===def.id);return[s,clone(s)]}):[];const heldVoices=Object.fromEntries(protect.flatMap(([,old])=>(old.units||[]).filter(u=>u.audioPath).map(u=>[u.audioPath,D.voices[u.audioPath]])));const result=baseApply(g);Object.assign(D.voices,heldVoices);if(g===window.ROLE_NARRATION)appliedRole=g;else if(g===window.GENERATED_NARRATION)appliedGenerated=g;for(const [s,old]of protect){for(const k of Object.keys(s))delete s[k];Object.assign(s,old)}syncAudio();return result};
 function preload(src,op){if(readiness.get(src))return Promise.resolve(true);return new Promise(resolve=>{const audio=new Audio();audio.preload='metadata';let done=false,timer;const item={cancel:()=>finish(false)};nativeLoads.add(item);function finish(ok){if(done)return;done=true;clearTimeout(timer);audio.onloadedmetadata=null;audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load();nativeLoads.delete(item);if(ok)readiness.set(src,true);resolve(ok)}audio.onloadedmetadata=()=>finish(alive(op)&&Number.isFinite(audio.duration)&&audio.duration>0);audio.onerror=()=>finish(false);timer=setTimeout(()=>finish(false),12000);audio.src=src;audio.load()})}
 function overrideConflict(id){const o=S.overrides[id];return !!o&&(o.voice||o.units||o.text!=null&&o.text!==definitions.get(id).text)}
 async function requestSequence(requested,options={}){
  invalidate('new-request');api.cancelQueue('source-branch-request');voiceStop();const op={epoch,scopeId:state.scopeId,phase:'route'};operation=op;
  const marked=requested.filter(id=>ids.has(id));if(marked.length!==1){notify('一次队列只能包含一个互斥分支入口，已阻止重复或混合播放。');operation=null;return{status:'blocked-conflicting-branches'}}
  let confirmedThisRequest=false;const wanted=marked[0],clicked=definitions.get(wanted),mismatch=state.route!==null&&clicked&&clicked.originalSourceUnitIndex!==(state.route?1:0);
  if(state.route===null||mismatch){const choice=await askRoute({mismatch});if(choice===null||!alive(op)){if(alive(op))notify('未确认真实路线，未播放分支。');if(operation===op)operation=null;return{status:'cancelled'}}state.route=choice;state.confirmedAt=Date.now();confirmedThisRequest=true;save();paint()}
  if(!alive(op))return{status:'cancelled'};const def=expected();if(overrideConflict(def.id)){operation=null;notify('此分支已编辑文字或导入其它配音；请恢复该场景默认素材后再按原卡播放。');return{status:'blocked-source-override'}}
  syncAudio(true);let map=mapping(def);op.phase='preflight';
  if(map.valid){for(let retry=0;retry<3;retry++){const fingerprint=map.fingerprint;let ok=true;for(const u of map.units){if(!alive(op)){ok=false;break}if(!await preload(map.voices[u.audioPath],op)){ok=false;break}}if(!alive(op))return{status:'cancelled'};if(!ok){operation=null;notify('此分支自制录音文件缺失或无法读取，未播放，也未回退原录音。');return{status:'unavailable-media'}}const latest=mapping(def);if(latest.valid&&latest.fingerprint===fingerprint)break;map=latest;if(!map.valid||retry===2){operation=null;notify('配音索引正在更新，请稍后重新播放该分支。');return{status:'deferred-audio-update'}}}}
  else{if(alive(op)){S.selected=def.id;inspector();list();await enter();if(alive(op))notify('已确认对应画面；此分支自制录音尚未齐备，未使用原录音或系统朗读。')}if(operation===op)operation=null;return{status:'unavailable-narration'}}
  if(!alive(op))return{status:'cancelled'};installMapping(def,map);op.phase='playing';const resolved=requested.map(id=>ids.has(id)?def.id:id);const result=await baseSequence.call(api,resolved,{...options,...(confirmedThisRequest?{forceNarration:true}:{})});if(operation===op)operation=null;if(pendingSync&&!busy())syncAudio();return result;
 }
 // Replace only the unresolved House guard; the parent is always intercepted.
 const priorGuard=window.sourceBranchGuardDebug;if(priorGuard?.releaseParent)priorGuard.releaseParent(F.parentId);else if(priorGuard?.unresolved?.every(x=>x.id===F.parentId))priorGuard.destroy?.();
 const unregister=api.registerQueueResolver('house-explicit-source-branches',({id,options})=>{
  if(!ids.has(id)){if(operation&&operation.phase!=='playing')invalidate('other-scene');return}
  voiceStop();queueMicrotask(()=>requestSequence([id],options).catch(e=>{invalidate('error');notify('分支选播失败：'+e.message)}));return{ids:[]};
 });
 api.playSequence=function(sequence,options={}){if(sequence.some(id=>ids.has(id)))return requestSequence(sequence,options);if(operation&&operation.phase!=='playing')invalidate('other-sequence');return baseSequence.call(api,sequence,options)};
 const panel=document.createElement('section');panel.className='box';panel.id='houseSourceBranchSettings';const title=document.createElement('h3');title.textContent='百赌百胜 · 互斥路线';const status=document.createElement('p');status.id='houseSourceRouteStatus';status.setAttribute('role','status');const edit=document.createElement('button');edit.id='houseSourceRouteEdit';edit.textContent='核对实际路线';edit.onclick=async()=>{invalidate('settings-route');api.cancelQueue('source-route-settings');voiceStop();const own=epoch,scope=state.scopeId,choice=await askRoute({purpose:'settings'});if(choice!==null&&own===epoch&&scope===state.scopeId){state.route=choice;state.confirmedAt=Date.now();save();paint();notify('已登记真实路线，没有自动播放或改变桌面状态。')}};panel.append(title,status,edit);$('settingsAssets')?.append(panel);
 function paint(){status.textContent=state.route===null?'尚未登记：两条互斥片段均需先核对。':'已登记：本次百赌开始前'+(state.route?'已经完成':'尚未完成')+'课外活动。';}
 function onNewGame(){invalidate('newgame');state=fresh();save();pendingSync=false;syncAudio(true);paint()}
 function onSettled(e){if(['stopped','cancelled','start-failed','error'].includes(e.detail?.status)&&operation)invalidate(e.detail.status)}
 document.addEventListener('companion:newgame',onNewGame);document.addEventListener('companion:sequence-settled',onSettled);
 const timer=setInterval(()=>{if(pendingSync&&!busy())syncAudio()},300);syncAudio(true);save();list();
 window.houseSourceBranchDebug={get state(){return clone(state)},get audio(){return Object.fromEntries(audioStatus)},get pending(){return operation?{phase:operation.phase,epoch:operation.epoch}:null},get pendingDialog(){return dialog.open},get deferredAudioRefresh(){return pendingSync},request:(id,options)=>requestSequence([id],options),syncAudio,get parentGuarded(){return true},destroy(){disposed=true;invalidate('destroy');clearInterval(timer);unregister();window.applyGeneratedNarration=baseApply;api.playSequence=baseSequence;document.removeEventListener('companion:newgame',onNewGame);document.removeEventListener('companion:sequence-settled',onSettled);dialog.remove();panel.remove();style.remove()}};
})();






