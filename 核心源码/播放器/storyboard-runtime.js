'use strict';
// Offline shot player. Audio time is the authority; painting never advances audio.
(()=>{
 const B=window.STORYBOARD_DATA;if(!B)return;Object.assign(B.scenes,window.DIRECTOR_DATA?.roomStoryboards||{});
 const oldPaint=paintTo,oldTracks=voiceTracks,oldPause=pauseVoice,oldStop=voiceStop;
 const T={sceneKey:'',unitIndex:0,shotIndex:0,shotKey:'',visual:null,previous:null,changedAt:0,cameraTime:0,manual:null,fired:new Set(),pendingFx:[],cast:'',castChangedAt:0,enabled:true,characters:true,autoFx:true};
 const bar=document.createElement('section');bar.className='box storyboard-controls';
 bar.innerHTML='<div class="row"><strong>电影分镜</strong><span id="shotStatus">待入场</span></div><div class="row"><button id="previousShot">← 上一镜</button><button id="nextShot">下一镜 →</button><label class="inline"><input id="shotMotion" type="checkbox" checked> 运镜</label><label class="inline"><input id="shotCharacters" type="checkbox" checked> 人物</label><label class="inline"><input id="shotFx" type="checkbox" checked> 重点音效</label></div><label>叠加人物／怪物<select id="shotCast"><option value="">跟随剧情，不额外叠加</option></select></label><small id="shotNote">片段跟随配音切换；同一场内可手动预览镜头。</small>';
 document.querySelector('.mixgrid').before(bar);
 for(const a of Object.values(B.assets).filter(a=>a.type==='character'))option($('shotCast'),a.assetId,a.displayName||a.assetId);
 $('shotMotion').onchange=()=>T.enabled=$('shotMotion').checked;
 $('shotCharacters').onchange=()=>T.characters=$('shotCharacters').checked;
 $('shotFx').onchange=()=>{T.autoFx=$('shotFx').checked;if(!T.autoFx){T.pendingFx=[];window.stopPhoneEffect?.()}};
 $('shotCast').onchange=()=>{T.cast=$('shotCast').value;T.castChangedAt=performance.now()};
 voiceTracks=function(s){return oldTracks(s).map((t,i)=>({...s.units?.[i],...t,sourceUnitIndex:s.units?.[i]?.sourceUnitIndex??i}))};
 pauseVoice=function(){oldPause();if(S.voice!=='playing')window.stopPhoneEffect?.()};$('pauseVoice').onclick=pauseVoice;
 voiceStop=function(clear=true){window.stopPhoneEffect?.();oldStop(clear);T.fired.clear();T.pendingFx=[]};
 function board(s){return s&&!s.image&&!s.voice&&(s.units?.length||s.kind==='room'||s.playMode==='arrival')?B.scenes[s.id]:null}
 function allShots(b){return b.beats.flatMap((beat,unitIndex)=>(beat.shotCues?.length?beat.shotCues:[beat]).map((shot,shotIndex)=>({beat,unitIndex,shot,shotIndex})))}
 function sourceIndex(){const s=live();return voiceTracks(s||{}).at(Math.min(S.voiceIndex,Math.max(0,(s?.units?.length||1)-1)))?.sourceUnitIndex??0}
 function gotoShot(delta){const s=live(),b=board(s);if(!b)return;const shots=allShots(b),current=shots.findIndex(x=>x.unitIndex===T.unitIndex&&x.shotIndex===T.shotIndex),target=shots[Math.max(0,Math.min(shots.length-1,current+delta))];if(!target)return;
  if(S.voice==='playing'||S.voice==='paused'){notify('配音播放期间镜头跟随录音。暂停后停止配音，可单独预览镜头。');return}
  T.manual={unitIndex:target.unitIndex,shotIndex:target.shotIndex};window.DirectorBlackout?.manualSelection();T.cameraTime=0;notify('已切换预览镜头；播放配音后恢复跟随。');
 }
 async function holdLastFrame(id){
  const s=live(),b=board(s);if(!s||s.id!==id||!b||voiceAudio||S.voice==='playing'||S.voice==='paused')return {status:'not-current-idle-storyboard'};
  const last=allShots(b).at(-1);if(!last)return {status:'no-shots'};
  const token=S.voiceToken,start=S.liveStart,request=cueRequest,raw={...last.beat,...last.shot},resolved=window.CinematicLocationFog?.resolve(s,raw)||raw,im=imageFor(resolved.backgroundAssetId)||imageFor(raw.backgroundAssetId);let timer;
  if(im&&!im.complete){try{await Promise.race([im.decode().catch(()=>false),new Promise(resolve=>{timer=setTimeout(resolve,1500)})])}finally{clearTimeout(timer)}}
  if(S.live!==id||S.liveStart!==start||S.voiceToken!==token||cueRequest!==request||voiceAudio)return {status:'superseded-by-followup'};
  const enabled=T.autoFx;T.autoFx=false;try{update(s);T.pendingFx=[];T.manual={unitIndex:last.beat.unitIndex??last.unitIndex,shotIndex:last.shotIndex,reason:'explicit-skip-final-frame'};window.DirectorBlackout?.manualSelection();update(s);const text=last.beat.text,from=last.shot.charStart,to=last.shot.charEnd,explicit=typeof last.shot.subtitleText==='string'&&last.shot.subtitleText.length>0,boundary=i=>i===0||i===text.length||!(text.charCodeAt(i)>=0xdc00&&text.charCodeAt(i)<=0xdfff&&text.charCodeAt(i-1)>=0xd800&&text.charCodeAt(i-1)<=0xdbff),sourceSpan=typeof text==='string'&&Number.isInteger(from)&&Number.isInteger(to)&&from>=0&&to>=from&&to<=text.length&&boundary(from)&&boundary(to),caption=explicit?last.shot.subtitleText:sourceSpan?text.slice(from,to):last.shot.subtitleText||text||s.text||'';S.subtitle=caption;if((explicit||sourceSpan)&&T.visual&&T.sceneKey===id+'|'+start&&T.unitIndex===(last.beat.unitIndex??last.unitIndex)&&T.shotIndex===last.shotIndex)T.visual.subtitleText=caption;T.presentationHold={sceneId:id,sceneKey:T.sceneKey,unitIndex:T.unitIndex,shotIndex:T.shotIndex,shotId:last.shot.shotId,naturalEnded:false};return {status:'held-final-shot',...T.presentationHold}}finally{T.autoFx=enabled;T.pendingFx=[]}
 }
 $('previousShot').onclick=()=>gotoShot(-1);$('nextShot').onclick=()=>gotoShot(1);
 function imageFor(id){const a=B.assets[id];if(!a)return null;return getImage({image:a.path})}
 function getOffset(item,beat,duration){return item.charStart!=null&&item.charStart>0&&beat.text?.length?item.charStart/beat.text.length*duration:Math.max(0,item.offsetSeconds||0)*(duration/(beat.audioDurationSeconds||duration||1))}
 function update(s){const b=board(s);if(!b){$('shotStatus').textContent='环境运镜';return null}
  const sceneKey=s.id+'|'+S.liveStart;if(sceneKey!==T.sceneKey){T.scenePrevious=T.visual;T.scenePreviousTime=T.cameraTime;T.sceneKey=sceneKey;T.manual=null;T.fired.clear();T.pendingFx=[];T.shotKey='';T.visual=null;T.previous=null;T.unitIndex=0;T.shotIndex=0;T.cameraTime=0;T.roomTime=0;T.roomTick=performance.now();for(const beat of b.beats)imageFor(beat.backgroundAssetId)}
  const active=!!voiceAudio&&(S.voice==='playing'||S.voice==='paused');if(active)T.manual=null;
  const registeredOpening=window.SourceOpeningCursor?.forScene(s.id),opening=registeredOpening?.contract?.activeRoleUnits&&!registeredOpening.contract.activeRoleUnits.includes(S.voiceIndex)?null:registeredOpening,head=active&&opening?opening.resolve({scene:s,tracks:voiceTracks(s),roleUnitIndex:S.voiceIndex,audio:voiceAudio}):null;
  window.DWLPrologueOpening?.publishCurrentFrame?.();
  window.sourceOpeningRenderStatus=head;
  const index=head?.sourceUnitIndex??(active?sourceIndex():(T.manual?.unitIndex??T.unitIndex)),beat=b.beats.find(x=>x.unitIndex===index)||b.beats[0];
  const tracks=voiceTracks(s),track=active?tracks[S.voiceIndex]:null;
  const duration=active&&Number.isFinite(voiceAudio.duration)?voiceAudio.duration:beat.audioDurationSeconds||20;
  // A replacement role clip covers only part of the original unit. Locate the
  // shot using its actual source character span, never the old recording time.
  const roleClip=track?.sourceCharStart!=null&&track?.sourceCharEnd!=null;
  const related=tracks.map((item,i)=>({...item,trackIndex:i})).filter(item=>item.sourceUnitIndex===index);
  const clipDuration=item=>item.trackIndex===S.voiceIndex&&active?duration:(item.durationSeconds||0);
  const timelineDuration=roleClip?related.reduce((sum,item)=>sum+clipDuration(item),0):duration;
  const prefix=roleClip?related.filter(item=>item.trackIndex<S.voiceIndex).reduce((sum,item)=>sum+clipDuration(item),0):0;
  const offset=active?(head?voiceAudio.currentTime:prefix+voiceAudio.currentTime):0;
  const legacyOffset=active?prefix+voiceAudio.currentTime:0,legacyFoley=opening?.contract?.legacyFoleyTimingPolicy==='preserve-existing-role-unit-clock';
  let explicitFxProof=null;try{explicitFxProof=window.SceneFoley?.literalSourceProof?.({scene:s,opening,tracks,roleUnitIndex:S.voiceIndex,audio:voiceAudio,head});}catch{}const explicitFoley=explicitFxProof?.schema==='scene-foley-source-proof/1'&&opening&&head?.status==='bound'&&explicitFxProof.sceneId===s.id&&explicitFxProof.sourceFieldSHA256===opening.contract.sourceFieldSHA256&&explicitFxProof.roleUnitIndex===S.voiceIndex&&explicitFxProof.actualWAVSHA256===head.actualWAVSHA256&&explicitFxProof.sourceUnitTextSHA256===head.sourceUnitTextSHA256&&explicitFxProof.sourceCharUTF16===head.sourceCharUTF16&&explicitFxProof.secondsClip===head.secondsClip&&explicitFxProof.insideTokenInterpolation===false&&head.insideTokenInterpolation===false;const literalFoley=opening?.contract?.literalFoleyTimingPolicy==='exact-active-source-audio-v1'||explicitFoley,literalContext=literalFoley?{sceneKey:sceneKey+'|voice|'+S.voiceToken,literalFoleyTimingPolicy:'exact-active-source-audio-v1',literalSourceStatus:head?.status,literalActualWAVSHA256:head?.actualWAVSHA256,literalSourceTextSHA256:head?.sourceUnitTextSHA256,literalSourceCharUTF16:head?.sourceCharUTF16}:{};
  const legacyAtFor=item=>{if(item.timeSecondsOverride!=null&&related.some(part=>part.audioPath===item.timeAudioKey))return item.timeSecondsOverride;if(!roleClip)return getOffset(item,beat,timelineDuration);let char=item.charStart;
   if(char==null&&item.anchorText)char=beat.text.indexOf(item.anchorText);
   if(char==null||char<0)return getOffset(item,beat,timelineDuration);let elapsed=0;
   for(const part of related){const length=clipDuration(part);if(char<=part.sourceCharEnd)return elapsed+Math.max(0,Math.min(1,(char-part.sourceCharStart)/Math.max(1,part.sourceCharEnd-part.sourceCharStart)))*length;elapsed+=length}return elapsed;
  };
  const atFor=item=>{
   if(!head)return legacyAtFor(item);
   const boundary=opening.boundary(S.voiceIndex,item.charStart)??window.CoreLitaFixedA?.cueBoundary({scene:s,tracks,roleUnitIndex:S.voiceIndex,audio:voiceAudio,item,opening})??null;
   if(Number.isFinite(boundary)||!literalFoley||item.literalFoleyTimingPolicy!=='exact-active-source-audio-v1')return boundary;
   const C=opening.contract,c=C.clips[S.voiceIndex],permission=c?.identityEvidence?.ROOTPermission?.sha256;
   if(!['ee31fc95eed38eb3a7b16c44ecf5dbd715eebf031c166395ebc54117caeda259','1f4705417dbd7bf4181fcb121699ecdf2e64b58f977fc05219bc415f82f0fa18'].includes(permission)||item.roleUnitIndex!==S.voiceIndex||item.actualAudioKey!==c.audioKey||item.actualWAVSHA256!==c.sha256||item.sourceTextSHA256!==C.sourceFieldSHA256||C.units[item.sourceUnitIndex]?.slice(item.charStart,item.charEnd)!==item.textAnchor)return boundary;
   const t=C.literalTokens.find(t=>t.roleUnitIndex===S.voiceIndex&&t.sourceUnitIndex===item.sourceUnitIndex&&t.sourceCharStartUTF16===item.charStart&&t.sourceCharEndUTF16===item.charEnd&&t.sourceTextExact===item.textAnchor&&t.sourceMatch===true&&t.actualWAVSHA256===c.sha256&&t.audioKey===c.audioKey&&t.sourceUnitTextSHA256===item.sourceTextSHA256&&t.startSecondsClip===item.exactTokenStartSeconds);
   return t&&!C.unknownRawTokenIntervals.some(w=>w.roleUnitIndex===S.voiceIndex&&w.startSecondsClip<=t.startSecondsClip&&t.startSecondsClip<w.endSecondsClip)?t.startSecondsClip:boundary;
  };
  if(head&&head.status!=='bound'){
   // Exact first VIP physical prefix may show its approved still while the source-word clock remains unknown.
   if(head.status==='unknown'&&!T.visual&&S.voiceIndex===0&&index===0&&s.id==='web:card:02067:back_text:branch:1'){
    const C=opening.contract,c=C.clips?.[0],unit=C.units?.[0],q=beat.shotCues?.[0],a=q&&B.assets[q.backgroundAssetId],role=window.ROLE_NARRATION?.scenes?.[s.id],trigger=q?.sourceTrigger,first=C.literalTokens?.find(t=>t.roleUnitIndex===0),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    const exact=C.sceneId===s.id&&s.campaign==='dwl'&&C.campaignId==='dwl'&&b.campaignId==='dwl'&&s.chapter==='the_house_always_wins'&&C.chapterId===s.chapter&&b.chapter===s.chapter&&b.sceneId===s.id&&C.sourceChainId==='ROOT-approved-fixed-house-ee31fc95'&&s.sourceChainId===C.sourceChainId&&b.sourceChainId===C.sourceChainId&&C.sourceFieldSHA256==='bf4e60f245cce9cd48b36d0d3578bbb66f02785309f8bee9c99e484d9fdb83b1'&&s.sourceFieldSHA256===C.sourceFieldSHA256&&b.sourceFieldSHA256===C.sourceFieldSHA256&&same(s.source,C.sourceFile)&&role?.text===unit&&same(role.source,s.source)&&same(role.units,s.units)&&C.clips.length===1&&C.units.length===1&&typeof unit==='string'&&s.text===unit&&beat.unitIndex===0&&beat.text===unit&&c?.roleUnitIndex===0&&c.sourceUnitIndex===0&&c.sourceCharStartUTF16===0&&c.sourceCharEndUTF16===unit.length&&c.sourceTextExact===unit&&c.sha256==='e69f6303902561db450314a142911873a6734f98e04b6fbf4a9f15e953ad122d'&&head.actualWAVSHA256===c.sha256&&head.sourceUnitTextSHA256===c.sourceUnitTextSHA256&&head.roleUnitIndex===0&&head.sourceUnitIndex===0&&head.sourceCharUTF16===null&&q?.charStart===0&&q.charEnd===21&&q.text===unit.slice(0,21)&&q.textAnchor===q.text&&q.backgroundAssetId==='house-native-art:e32ca09a5803067ddf9a'&&q.backgroundPath==='house-art-e32ca09a5803067ddf9a.png'&&q.actualAssetSHA256==='e32ca09a5803067ddf9a8462db85d65c88df8d8dde97b8d7bf30b33115237901'&&a?.path===q.backgroundPath&&a.sha256===q.actualAssetSHA256&&trigger?.roleUnitIndex===0&&trigger.sourceUnitIndex===0&&trigger.sourceCharUTF16===0&&trigger.secondsClip===0&&trigger.exactNewBodySHA256===c.sha256&&trigger.initialUnknownSourceClock===true&&first?.startSecondsClip===0.82&&first.sourceCharStartUTF16===3&&first.actualWAVSHA256===c.sha256;
    if(exact){let end=0;for(const w of (C.unknownRawTokenIntervals||[]).filter(w=>w.roleUnitIndex===0).slice().sort((x,y)=>x.startSecondsClip-y.startSecondsClip)){if(w.startSecondsClip>end||w.endSecondsClip>0.82)break;if(w.actualWAVSHA256!==c.sha256||w.sourceUnitIndex!==0||w.sourceUnitTextSHA256!==c.sourceUnitTextSHA256)break;end=Math.max(end,w.endSecondsClip);}const caption=q.subtitleText,captionOK=typeof caption==='string'&&(caption===''||q.text.includes(caption));if(end===0.82&&head.secondsClip>=0&&head.secondsClip<end&&captionOK){T.previous=T.scenePrevious;T.scenePrevious=null;T.changedAt=performance.now();T.unitIndex=0;T.shotIndex=0;T.shotKey=sceneKey+'|0|0';T.cameraTime=Math.max(0,voiceAudio.currentTime);T.visual={...beat,...q,cast:[],castTimes:{},roomFog:s.locationSide==='未揭示'?1:0,subtitleText:caption};imageFor(q.backgroundAssetId);}}
   }
   // Unknown words hold the picture, while an explicit visual-only contract preserves its existing sound owner/clock.
   if(literalFoley)window.SceneFoley?.update(s,{sceneKey,index,offset,atFor,active,...literalContext});else if(head.status==='unknown'&&legacyFoley)window.SceneFoley?.update(s,{sceneKey,index,offset:legacyOffset,atFor:legacyAtFor,active});
   return T.visual?{b,visual:T.visual,duration:0}:null;
  }
  const shots=beat.shotCues?.length?beat.shotCues:[beat];let shotIndex=active?0:(T.manual?.shotIndex??T.shotIndex);
  if(active)for(let i=0;i<shots.length;i++)if(head?head.sourceCharUTF16>=shots[i].charStart:offset>=atFor(shots[i]))shotIndex=i;
  const shot=shots[shotIndex]||shots[0],key=sceneKey+'|'+index+'|'+shotIndex;
  if(key!==T.shotKey){T.previousTime=T.visual?T.cameraTime:T.scenePreviousTime||0;T.previous=T.visual||T.scenePrevious;T.scenePrevious=null;T.changedAt=performance.now();T.shotKey=key;T.cameraTime=0;T.unitIndex=index;T.shotIndex=shotIndex;
   T.visual={...beat,...shot,roomFog:b.inheritLiveBackground?T.previous?.roomFog||0:s.locationSide==='未揭示'?1:0,audioDurationSeconds:Math.max(1,(shotIndex+1<shots.length?atFor(shots[shotIndex+1]):timelineDuration)-atFor(shot)),backgroundAssetId:(b.inheritLiveBackground&&s.arrivalBackgroundAssetId)||shot.backgroundAssetId||beat.backgroundAssetId||b.backgroundAssetId};
   const ids=[...(shot.characterAssetIds||[]),...(shot.optionalCharacterAssetIds||[])];
   T.visual.cast=ids.filter(id=>B.assets[id]?.role!=='investigator'&&B.assets[id]?.type==='character');
   T.visual.castTimes=Object.fromEntries(T.visual.cast.map(id=>[id,T.previous?.castTimes?.[id]??performance.now()+220]));
   if(T.autoFx)for(const id of T.visual.cast){if(T.previous?.cast?.includes(id))continue;const type=/rats/.test(id)?'monster_rats':/byakhee|nightgaunt|horror/.test(id)?'monster_wings':/umordhoth|dark_young/.test(id)?'monster_ritual':/ghoul|monster_/.test(id)?'monster_growl':null;
    if(type&&!window.SceneFoley?.suppressed(s,index,type)&&!(beat.effectCues||[]).some(c=>c.type===type))T.pendingFx.push({key:key+'|arrival|'+id,type,at:performance.now()+420,epoch:effectEpoch});
   }
   imageFor(T.visual.backgroundAssetId);for(const id of T.visual.cast)imageFor(id);
  }
  if(head){
   const lo=Math.max(shot.charStart??head.clipStart,head.clipStart),hi=Math.min(shot.charEnd??head.clipEnd,head.clipEnd),C=opening?.contract,unit=C?.units?.[head.sourceUnitIndex],clip=C?.clips?.[S.voiceIndex];
   const edge=i=>typeof unit==='string'&&Number.isInteger(i)&&i>=0&&i<=unit.length&&(i===0||i===unit.length||!(unit.charCodeAt(i)>=0xdc00&&unit.charCodeAt(i)<=0xdfff&&unit.charCodeAt(i-1)>=0xd800&&unit.charCodeAt(i-1)<=0xdbff));
   const sameSource=head.status==='bound'&&C?.sceneId===s.id&&b.sceneId===s.id&&C.campaignId===s.campaign&&b.campaignId===C.campaignId&&typeof C.sourceChainId==='string'&&C.sourceChainId.length>0&&b.sourceChainId===C.sourceChainId&&b.sourceFieldSHA256===C.sourceFieldSHA256&&typeof unit==='string'&&beat.text===unit&&beat.unitIndex===head.sourceUnitIndex&&clip?.roleUnitIndex===S.voiceIndex&&head.roleUnitIndex===S.voiceIndex&&clip.sourceUnitIndex===head.sourceUnitIndex&&clip.sha256===head.actualWAVSHA256&&clip.sourceUnitTextSHA256===head.sourceUnitTextSHA256&&clip.sourceCharStartUTF16===head.clipStart&&clip.sourceCharEndUTF16===head.clipEnd&&edge(head.clipStart)&&edge(head.clipEnd)&&head.clipEnd>=head.clipStart&&clip.sourceTextExact===unit.slice(head.clipStart,head.clipEnd)&&edge(shot.charStart)&&edge(shot.charEnd)&&shot.charEnd>shot.charStart&&shot.text===unit.slice(shot.charStart,shot.charEnd)&&shot.textAnchor===shot.text;
   let explicit=false;
   if(sameSource&&Object.prototype.hasOwnProperty.call(shot,'subtitleText')&&typeof shot.subtitleText==='string'){
    const caption=shot.subtitleText;
    if(caption==='')explicit=true;
    else for(let at=unit.indexOf(caption);at>=0;at=unit.indexOf(caption,at+1)){
     const end=at+caption.length;
     if(edge(at)&&edge(end)&&at<shot.charEnd&&end>shot.charStart){explicit=true;break;}
    }
   }
   T.visual.subtitleText=explicit?shot.subtitleText:beat.text.slice(lo,hi);
  }
  if(active){T.cameraTime=Math.max(0,offset-(atFor(shot)??offset));if(S.voice==='playing'&&T.autoFx&&(!opening||legacyFoley)){
   for(const cue of beat.effectCues||[]){const kind=cue.type==='telephone_ring'?'phone':cue.type;if((!RECORDED_EFFECTS[kind]&&!window.SCENE_FX_LIBRARY?.[kind])||window.SceneFoley?.suppressed(s,index,kind))continue;const at=legacyFoley?legacyAtFor(cue):atFor(cue),foleyOffset=legacyFoley?legacyOffset:offset,cueKey=sceneKey+'|'+index+'|'+at+'|'+kind;
    if(at!=null&&foleyOffset>=at&&!T.fired.has(cueKey)){T.fired.add(cueKey);if(foleyOffset-at<1)effect(kind,{level:cue.level??1})}
   }
  }}else if(S.voice!=='paused'&&!window.voiceTimingDebug?.gap)T.cameraTime=(performance.now()-T.changedAt)/1000;
  if(!opening||legacyFoley||literalFoley)window.SceneFoley?.update(s,{sceneKey,index,offset:legacyFoley?legacyOffset:offset,atFor:legacyFoley?legacyAtFor:atFor,active,...literalContext});
  if(s.kind==='room'||s.playMode==='arrival'){const tick=performance.now();if(S.voice!=='paused')T.roomTime+=(tick-T.roomTick)/1000;T.roomTick=tick;T.cameraTime=T.roomTime}
  if(S.voice!=='paused')for(const cue of T.pendingFx){if(cue.epoch!==effectEpoch||T.fired.has(cue.key))continue;if(performance.now()>=cue.at){T.fired.add(cue.key);if(T.autoFx)effect(cue.type)}}
  T.pendingFx=T.pendingFx.filter(c=>c.epoch===effectEpoch&&!T.fired.has(c.key));
  const sequence=allShots(b),position=sequence.findIndex(x=>x.unitIndex===index&&x.shotIndex===shotIndex)+1;
  $('shotStatus').textContent=`第 ${position}/${sequence.length} 镜 · ${T.visual.camera?.type?.includes('pan')?'缓慢横移':T.visual.camera?.type==='slow_pull'?'缓慢拉远':'缓慢推近'}`;
  $('shotNote').textContent=(shot.needsTimingReview?'段内重点切点为近似时间，可用前后镜预览。':'按实际录音段落切镜。')+' 配音结束后画面停留，下一场由你选择。';
  window.DirectorBlackout?.update(s,{sceneKey,index,beat,shot,shotIndex,active,track,audio:voiceAudio,manual:!!T.manual,voiceState:S.voice,voiceToken:S.voiceToken});
  return {b,beat,shot,visual:T.visual,duration};
 }
 function drawCast(c,s,v,p){
  const w=c.canvas.width,h=c.canvas.height,session=window.sessionCastDebug?.getRenderCast(s),items=new Map();
  for(const id of [...(v.cast||[]),...(T.cast?[T.cast]:[])])items.set(id,{assetId:id,enteredPerf:id===T.cast?T.castChangedAt:v.castTimes?.[id]||0,order:v.castTimes?.[id]||0,...v.characterPlacements?.[id]});
  const now=performance.now(),elapsed=Math.min(.1,Math.max(0,(now-(T.sessionCastTick||now-16))/1000)),target=session?.renderEnabled??session?.enabled?1:0;T.sessionCastTick=now;T.sessionCastAlpha=(T.sessionCastAlpha||0)+(target-(T.sessionCastAlpha||0))*Math.min(1,elapsed/.20);
  if(session?.placements?.length)T.lastSessionPlacements=session.placements;const present=session?.placements?.length?session.placements:T.lastSessionPlacements||[];
  if(T.sessionCastAlpha>.005)for(const entry of present){items.delete(entry.assetId);items.set(entry.entityId||entry.assetId,{...entry,fromSession:true,presenceAlpha:T.sessionCastAlpha,enteredPerf:performance.now()-Math.max(0,Date.now()-entry.enteredAt)})}

  const groups={left:[],right:[]};
  for(const item of items.values()){const a=B.assets[item.assetId];if(!a)continue;const side=item.side||(a.role==='investigator'||a.role==='npc'&&item.assetId!=='char_cultist'||item.assetId.includes('lita')?'left':'right');groups[side].push({...item,side})}
  const bounds=[];
  for(const [side,group]of Object.entries(groups)){
   group.sort((a,b)=>(a.order||0)-(b.order||0));
   const sprites=group.flatMap(item=>Array.from({length:Math.min(3,item.count||1)},(_,copy)=>({...item,copy})));
   sprites.forEach((item,index)=>{
    const id=item.assetId,renderId=session?.enabled&&id==='char_lita_chandler'&&B.assets.char_lita_chandler_conversation?'char_lita_chandler_conversation':id,a=B.assets[renderId],im=imageFor(renderId);if(!im?.complete||!im.naturalWidth)return;
    const sessionActor=!!item.fromSession,worldPlacement=!sessionActor&&item.anchor,depth=sprites.length>1?index/(sprites.length-1):1,base=item.heightFraction||a.suggestedPlacement?.heightFraction||(/rats/.test(id)?.22:/umordhoth/.test(id)?.72:.65);
    let height=h*(worldPlacement?base:Math.min(.72,base)*(.80+.20*depth)),crop=item.cropNormalized,sw=im.naturalWidth*(crop?.width??1),sh=im.naturalHeight*(crop?.height??1),width=height*sw/sh;
    const widthCap=w*(worldPlacement?.7:side==='left'?.26:.29);if(width>widthCap){height*=widthCap/width;width=widthCap}
    const x=w*(worldPlacement?item.anchor.x:side==='left'?.30-.12*depth:.62+.10*depth),floor=h*(worldPlacement?item.anchor.y:.74+.055*depth),age=(performance.now()-(item.enteredPerf||0))/1050,fade=Math.max(0,Math.min(1,age)),ease=fade*fade*(3-2*fade),shift=(1-ease)*w*(side==='left'?-.012:.012)+(T.enabled?(p-.5)*w*.006:0);
    const dx=Math.max(2,Math.min(w-width-2,x-width/2+shift)),dy=Math.max(h*.025,floor-height+(1-ease)*h*.006);
    let presence=item.fromSession?(item.presenceAlpha??1):1;if(presence<=0)return;c.save();c.globalAlpha*=ease*(item.opacity??1)*presence;if(item.isFocus){c.shadowColor='#c7b17a55';c.shadowBlur=w*.006}
    if(crop)c.drawImage(im,im.naturalWidth*crop.x,im.naturalHeight*crop.y,sw,sh,dx,dy,width,height);else c.drawImage(im,dx,dy,width,height);
    c.restore();bounds.push({entityId:item.entityId||id,assetId:id,side,x:dx,y:dy,width,height,order:item.order||0,isFocus:!!item.isFocus,count:item.count||1});
    if((item.count||1)>1&&item.copy===Math.min(3,item.count)-1){c.save();c.font=`${Math.round(w*.017)}px Microsoft YaHei`;c.fillStyle='#d7d1bd';c.shadowColor='#000';c.shadowBlur=5;c.textAlign='center';c.fillText('×'+item.count,x,Math.min(h*.80,floor+h*.008));c.restore()}
   });
  }
  T.renderedCastBounds=bounds;
 }

 function drawVisual(c,s,v,time,opacity=1){if(!v)return;const w=c.canvas.width,h=c.canvas.height,im=imageFor(v.backgroundAssetId)||imageFor(v.fallbackBackgroundAssetId)||getImage(s);if(!im?.complete||!im.naturalWidth)return;
  const motion=window.CinematicMotion?.sample(v);time=window.CinematicMotion?.elapsed(v)??time;
  const camera=v.camera||{},duration=Math.max(camera.minimumMotionSeconds||5,Math.min(camera.motionCapSeconds||20,v.audioDurationSeconds||22)),raw=Math.min(1,time/duration),p=motion?.p??(T.enabled?(camera.loopForRoom?.5-.5*Math.cos(time/42):raw*raw*(3-2*raw)):0);
  const type=camera.type||'slow_push',low=camera.loopForRoom?1.055:Math.max(1.045,camera.startScale||1.025),high=camera.loopForRoom?1.13:Math.min(Math.max(camera.maxScale||1.14,1.14),Math.max(1.14,camera.endScale||1.14));
  const start=type==='slow_pull'?high:low,end=type==='slow_pull'?low:high,zoom=motion?.zoom??(start+(end-start)*p);
  const direction=type.includes('right')?1:-1,pan=motion?motion.panX*w:T.enabled&&camera.loopForRoom?Math.sin(time/37)*w*.016:T.enabled&&type.includes('pan')?direction*(p-.5)*w*Math.min(.045,(camera.travelPercent||3)/100):0;
  const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)*zoom,iw=im.naturalWidth*scale,ih=im.naturalHeight*scale;
  const focal=motion?{x:motion.focusX,y:motion.focusY}:camera.focusPoint||{x:.5,y:.5},drawX=Math.max(w-iw,Math.min(0,w*.5-iw*focal.x+pan)),drawY=Math.max(h-ih,Math.min(0,h*.5-ih*focal.y+(motion?.panY||0)*h));
  c.save();c.globalAlpha=opacity;if(v.roomFog)c.filter=`blur(${w*.004}px)`;if(!window.CinematicControlLayout?.drawBackground(c,im,drawX,drawY,iw,ih))c.drawImage(im,drawX,drawY,iw,ih);c.filter='none';
  if(v.roomFog){c.fillStyle='rgba(22,35,39,.34)';c.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=w*((i*.27)%1)+Math.sin(time/43+i)*w*.06,y=h*(.15+(i%3)*.29)+Math.cos(time/51+i)*h*.035,g=c.createRadialGradient(x,y,0,x,y,w*.32);g.addColorStop(0,'rgba(137,157,157,.32)');g.addColorStop(1,'rgba(75,101,105,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}}
  if(T.characters)drawCast(c,s,v,p);
  c.restore();
 }
 paintTo=function(c){const s=live(),u=update(s);if(!u){window.DirectorBlackout?.clear('no-storyboard');oldPaint(c);return}const now=performance.now(),w=c.canvas.width,h=c.canvas.height;
  if(T.visual)Object.assign(T.visual,window.CinematicLocationFog?.resolve(s,T.visual)||{});
  window.CinematicMotion?.beginFrame({now,sceneKey:T.sceneKey,visual:T.visual,voiceState:S.voice,enabled:T.enabled});
  c.fillStyle='#050809';c.fillRect(0,0,w,h);const fade=window.CinematicMotion?.fade(T.visual.camera?.transitionSeconds||.65)??Math.min(1,(now-T.changedAt)/Math.max(180,(T.visual.camera?.transitionSeconds||.65)*1000));
  if(T.previous&&fade<1)drawVisual(c,s,T.previous,T.previousTime||0,1);drawVisual(c,s,T.visual,T.cameraTime,T.previous?fade:1);
  const vignette=c.createRadialGradient(w*.5,h*.42,h*.15,w*.5,h*.45,w*.68);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#0009');c.fillStyle=vignette;c.fillRect(0,0,w,h);
  if(S.fx?.type==='thunder'){const age=(now-S.fx.time)/1000;if(age<1){c.fillStyle=`rgba(205,224,233,${.23*Math.exp(-age*8)})`;c.fillRect(0,0,w,h)}}
  const g=c.createLinearGradient(0,h*.65,0,h);g.addColorStop(0,'#0000');g.addColorStop(1,'#000b');c.fillStyle=g;c.fillRect(0,h*.65,w,h*.35);
  window.DirectorBlackout?.paint(c);
  if(S.subtitles&&(S.subtitle||window.arrivalLineDebug?.caption)){const caption=window.arrivalLineDebug?.caption||(typeof T.visual?.subtitleText==='string'?T.visual.subtitleText:S.subtitle);c.save();c.textAlign='center';c.font=`${window.CinematicControlLayout?.captionFont(c,w,Math.round(w*.022))??Math.round(w*.022)}px Microsoft YaHei`;c.shadowColor='#000';c.shadowBlur=10;const normalLines=wrap(c,caption,w*.82),region=window.CinematicControlLayout?.captionRegion(c,w,h,normalLines,w*.82,wrap,caption),lines=region?wrap(c,caption,region.width):normalLines;lines.forEach((line,i)=>{c.fillStyle='#f4f0e5';c.fillText(line,region?.center??w/2,(window.CinematicControlLayout?.captionBaseline(c,h,h*.86)??h*(window.immersiveControlsEnabled?.86:.91))-(lines.length-1-i)*(window.CinematicControlLayout?.captionLine(c,h,h*.05)??h*.05))});c.restore()}
  const entryFade=T.previous?0:Math.max(0,1-(window.CinematicMotion?window.CinematicMotion.entryAge()/.85:(now-S.liveStart)/850));if(entryFade){c.fillStyle=`rgba(0,0,0,${entryFade})`;c.fillRect(0,0,w,h)}
 };
 window.storyboardDebug={literalSceneFoleyPolicy:"exact-active-source-audio-v1",state:T,data:B,update,allShots,getOffset,holdLastFrame};
})();
