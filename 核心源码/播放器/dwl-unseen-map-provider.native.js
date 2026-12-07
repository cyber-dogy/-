/* Visual successor only: one existing Unseen mapFacts owner and unchanged physical-paper handlers. */
(()=>{'use strict';
const CH=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[0])),C=window.UnseenNativeSourceContract,owner=window.dwlExtraProgression,dir=window.directorDebug,R=()=>window.UnseenNativeInitialBridge?.runtime;
if(!C||!owner||!dir||window.mapDirectionHints?.version!==(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[1])))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[2])));
const actual=()=>R()?.state,visible=()=>!!actual()?.initialized&&!dir.state.ids.length&&!['playing','paused'].includes(typeof S==='undefined'?'':S.voice)&&!actual().pending;
let signature='';
function decorate(board){const layer=board?.querySelector((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[3])));if(!layer)return;layer.setAttribute('viewBox','0 0 1000 700');layer.style.opacity='.92';layer.style.filter=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[4]));for(const line of layer.querySelectorAll((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[5])))){line.setAttribute('stroke','#e5d3a5');line.style.setProperty('stroke-width','1.8px','important');}for(const h of layer.querySelectorAll((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[6])))){h.setAttribute('points','4,0 -4,-3.5 -4,3.5');h.setAttribute('fill','#eee0b9');h.setAttribute('stroke','#514536');h.setAttribute('stroke-width','.7');}}
function measureMap(screen){const board=(screen||document).querySelector('.unseen-source-map');if(!board?.isConnected)return;window.mapDirectionHints.measure(board);decorate(board);}
function focusLocation(key){const r=R(),s=r?.state;if(!s?.initialized||s.pending||r.busy)return{status:'blocked'};if(s.terminal){const revision=r.getMapSnapshot()?.revision;return r.canPreviewCompletedBackground?.(key,revision)===true?r.previewCompletedBackground(key,revision):{status:'blocked'}}const out=r.focusNode(key);if(out?.status!=='ready')return out;const request=window.UnseenRoomArrivalNarration?.request;return typeof request==='function'?request(key):out;}
const p={id:'dwl-unseen',title:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[7])),manualCardState:true,
 matches:c=>c.campaign==='dwl'&&c.chapter===CH,
 ownsCard:id=>!!actual()?.initialized&&C.slots.some(n=>n.candidateCardIds.includes(id)),
 getLocationState:id=>{if(!actual()?.initialized)return;const d=C.slots.find(n=>n.candidateCardIds.includes(id)),n=d&&R()?.getMapSnapshot()?.slots[d.key];return n?{inPlay:n.disposition==='inPlay'&&(!n.cardId||n.cardId===id),revealed:n.revealed===true&&n.cardId===id,manual:true,variantKnown:!!n.cardId,actualCardId:n.revealed?n.cardId:null}:undefined},
 isVisible:c=>!(['playing','paused'].includes(c?.voice)&&c.current?.kind!=='room'),onContext(){const x=JSON.stringify([visible(),actual(),R()?.busy]);if(x===signature)return false;signature=x;return true},
 measure:measureMap,
 render(body,api){
  if(!visible())return;
  const m=R().getMapSnapshot(),graph=R().getMapGraph(),board=api.make('div','unseen-source-map'),ns=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[8]));
  const image=api.make('img','unseen-map-underlay');image.src=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[9]));image.alt='';image.draggable=false;image.setAttribute('aria-hidden','true');board.append(image);
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1000 700');svg.setAttribute('aria-hidden','true');svg.classList.add('scene-map-links');
  const groups=new Map();
  for(const e of graph.edges||[]){const keys=[e.from,e.to].sort(),key=keys.join('|');if(!groups.has(key))groups.set(key,{a:keys[0],b:keys[1],arcs:[]});groups.get(key).arcs.push(e);}
  for(const e of groups.values()){
   const a=C.slots.find(n=>n.key===e.a),b=C.slots.find(n=>n.key===e.b),line=document.createElementNS(ns,'path');
   line.setAttribute('d',`M${a.x*1000} ${a.y*700} L${b.x*1000} ${b.y*700}`);
   Object.assign(line.dataset,{fromNodeKey:e.a,toNodeKey:e.b,direction:e.arcs.length===2?'both':e.arcs[0].from+'->'+e.arcs[0].to,source:graph.evidenceId+'|'+e.arcs.map(a=>a.from+'->'+a.to).join('|')});svg.append(line);
  }
  board.append(svg);
  for(const n of C.slots){
   const v=m.slots[n.key],held=(actual().terminal?R().getCompletedBackgroundKey?.()||actual().hold?.slotKey||actual().hold?.nodeKey:actual().hold?.slotKey||actual().hold?.nodeKey)===n.key;
   const button=api.make('button',(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[10]))+(v.revealed?' is-revealed':' is-unrevealed')+(held?' is-current':''));
   button.type='button';button.dataset.slotKey=n.key;button.dataset.nodeKey=n.key;button.style.left=(n.x*100)+'%';button.style.top=(n.y*100)+'%';
   button.setAttribute('aria-label',n.name+(v.revealed?'':(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[11]))));button.setAttribute('aria-pressed',String(held));button.title=n.name+(v.revealed?(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[12])):(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[13])));
   button.append(api.make('span','scene-map-label',n.name));
   button.onclick=()=>focusLocation(n.key);
   board.append(button);
  }
  body.append(board);body.dataset.unseenGraphEvidence=graph.evidenceId;
  window.mapDirectionHints.install(board,{units:1000,scope:'unseen-printed'});decorate(board);
  queueMicrotask(()=>measureMap(board.closest('.screen')));
 }
};
window.sceneMapProviders||=[];if(window.sceneMapProviders.some(x=>x.matches?.({campaign:'dwl',chapter:CH})))throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[14])));window.sceneMapProviders.push(p);
window.dwlUnseenMapDebug=Object.freeze({provider:p,get visible(){return visible()},getMapSnapshot:()=>R()?.getMapSnapshot()||null,openSetup:()=>R()?.openSetup()||{status:'blocked'},sourceOwner:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[15])),visualVersion:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_ded993d36082f6c4[16])),createsAudio:false,createsTimer:false,createsStore:false});
})();




