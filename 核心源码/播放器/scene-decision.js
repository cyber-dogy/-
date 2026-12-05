'use strict';
// Transparent cinematic choices; each selection is bound to the actual run/token/axis phase.
(()=>{
 const screen=document.querySelector('.screen');if(!screen||!window.coreProgression)return;
 const host=document.createElement('section');host.className='scene-decision';host.hidden=true;host.setAttribute('role','group');host.setAttribute('aria-label','剧情结算选项');
 const title=document.createElement('h2'),message=document.createElement('p'),actions=document.createElement('div'),later=document.createElement('button');title.id='sceneDecisionTitle';host.setAttribute('aria-labelledby',title.id);actions.className='scene-decision-actions';later.type='button';later.className='scene-decision-later';later.textContent='稍后结算';host.append(title,message,actions,later);screen.append(host);
 const P=window.coreProgression;let current=null,epoch=0,mapPrevious=null;
 function binding(ch){const c=P.getChapter(ch),s=P.getState(),p=c.pending;return {runId:s.runId,chapter:ch,chapterRunId:c.chapterRunId,token:p?.token||null,phase:p?.phase||null,cardId:p?.cardId||null,axis:p?.axis||null,axisVersion:p?c.axes[p.axis]?.version:null,sharedFinal:!!c.sharedFinal,terminal:!!c.terminal,axes:JSON.stringify(c.axes)}}
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function close(reason='closed'){host.hidden=true;current=null;host.dataset.closeReason=reason;if(mapPrevious===true&&window.sceneMapDebug?.state.expanded===false)window.sceneMapDebug.setExpanded(true);mapPrevious=null}
 function show(spec){const stamp=binding(spec.chapter),key=JSON.stringify(stamp);if(current?.key===key&&current.title===spec.title&&!host.hidden)return;
  close('replaced');current={key,stamp,title:spec.title,busy:false};host.hidden=false;title.textContent=spec.title;message.textContent=spec.message;host.dataset.chapter=spec.chapter;host.dataset.token=stamp.token||'';host.dataset.phase=stamp.phase||'';actions.replaceChildren();
  mapPrevious=window.sceneMapDebug?.state.expanded;if(mapPrevious)window.sceneMapDebug.setExpanded(false);
  for(const item of spec.buttons){const button=document.createElement('button');button.type='button';button.textContent=item.label;button.dataset.decisionChoice=item.label;
   button.onclick=async()=>{const own=current;if(!own||own.busy)return;if(!same(own.stamp,binding(spec.chapter))){close('stale');notify('桌面进度已变化；请选择当前推进条件。');return}own.busy=true;for(const b of actions.querySelectorAll('button'))b.disabled=true;close('selected');try{await item.select()}catch(e){notify('本次选择未完成，待办保留：'+e.message)}};
   actions.append(button);
  }
  requestAnimationFrame(()=>actions.querySelector('button')?.focus({preventScroll:true}));return {status:'presented',binding:stamp};
 }
 later.onclick=()=>close('deferred');host.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close('deferred')}});
 document.addEventListener('companion:sequence-settled',e=>{if(['stopped','cancelled','presentation-skipped','presentation-navigation','progress-restored','explicit-progression-input'].includes(e.detail?.status)){epoch++;close(e.detail.status)}else if(e.detail?.status==='superseded')close('new-presentation')});
 document.addEventListener('companion:newgame',()=>{epoch++;close('newgame')});document.addEventListener('companion:progression-change',()=>{if(current&&!same(current.stamp,binding(current.stamp.chapter)))close('state-changed')});
 const oldPaint=paintTo;paintTo=function(c){const enabled=S.subtitles;if(!host.hidden)S.subtitles=false;try{return oldPaint(c)}finally{S.subtitles=enabled}};
 window.SceneDecision={show,close,get open(){return !host.hidden},get epoch(){return epoch},get state(){return current?{...current,stamp:{...current.stamp}}:null},element:host};
})();
