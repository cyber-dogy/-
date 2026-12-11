/* Offline scene index. Scenic streets are not card movement connections. */
'use strict';
(() => {
  if (window.sceneMapDebug?.destroy) window.sceneMapDebug.destroy();
  const BASE = '扩展内容包/01-狂热之夜/图片/地图/';
  const CORE = {
    torch: {
      title: '旧宅', image: BASE + 'map_core_torch.png',
      hint: '卡图连接参考 · 入场与移动依实体牌',
      nodes: [
        {key:'attic',label:'阁楼',x:.50,y:.25,cards:['01113']},
        {key:'study',label:'书房',x:.27,y:.53,cards:['01111']},
        {key:'hall',label:'走廊',x:.50,y:.54,cards:['01112']},
        {key:'parlor',label:'客厅',x:.77,y:.54,cards:['01115']},
        {key:'cellar',label:'地窖',x:.50,y:.80,cards:['01114']}
      ]
    },
    arkham: {
      title:'城区', image:BASE + 'map_core_arkham.png',
      hint:'卡图连接参考 · 随机变体按实牌选用',
      nodes:[
        {key:'north',label:'北区',x:.18,y:.18,cards:['01134']},
        {key:'downtown',label:'商业区',x:.50,y:.18,cards:['01130','01131'],variants:['阿卡姆第一银行','阿卡姆疯人院']},
        {key:'east',label:'东城区',x:.82,y:.18,cards:['01132']},
        {key:'university',label:'米大',fullLabel:'米斯卡塔尼克大学',x:.18,y:.49,cards:['01129']},
        {key:'river',label:'河岸城',x:.50,y:.50,cards:['01125']},
        {key:'graveyard',label:'墓地',x:.82,y:.49,cards:['01133']},
        {key:'hospital',label:'医院',fullLabel:'圣玛丽医院',x:.18,y:.80,cards:['01128']},
        {key:'south',label:'南区',x:.50,y:.80,cards:['01126','01127'],variants:['历史协会','老马旅社']},
        {key:'home',label:'你的房子',x:.82,y:.80,cards:['01124']}
      ]
    },
    tentacles:{
      title:'密林', image:BASE + 'map_core_tentacles.png',
      hint:'本局四个密林槽位 · 连线仅作卡图参考',
      nodes:[
        {key:'path',label:'主道路',x:.50,y:.12,cards:['01149']},
        {key:'woods1',label:'密林 1',x:.25,y:.36,cards:[],slot:0},
        {key:'woods2',label:'密林 2',x:.75,y:.36,cards:[],slot:1},
        {key:'woods3',label:'密林 3',x:.25,y:.66,cards:[],slot:2},
        {key:'woods4',label:'密林 4',x:.75,y:.66,cards:[],slot:3},
        {key:'ritual',label:'仪式地',x:.50,y:.91,cards:['01156']}
      ]
    }
  };

  // External chapter maps are isolated providers; CORE data and handlers stay unchanged.
  const providerFor=c=>(window.sceneMapProviders||[]).find(p=>p.matches?.(c))||null;
  const WOODS=['01150','01151','01152','01153','01154','01155'];
  const TERRAIN={'01150':'邪恶之地','01151':'扭曲的道路','01152':'老屋','01153':'悬崖边','01154':'一团乱麻','01155':'静谧空地'};
  // Transcribed from the downloaded front/back location-card symbol strips.
  const ICONS={
    '01111':['circle',[]],'01112':['square',['triangle','plus','diamond']],
    '01113':['triangle',['square']],'01114':['plus',['square']],'01115':['diamond',['square']],
    '01124':['leaf',['circle']],'01125':['circle',['crescent','diamond','square','leaf','chalice']],
    '01126':['square',['diamond','plus','circle']],'01127':['square',['diamond','plus','circle']],
    '01128':['plus',['diamond','square']],'01129':['diamond',['tee','plus','circle','square']],
    '01130':['triangle',['crescent','tee']],'01131':['triangle',['crescent','tee']],
    '01132':['crescent',['circle','triangle']],'01133':['chalice',['circle']],'01134':['tee',['diamond','triangle']],
    '01149':['leaf',['square','plus']],'01156':['plus',['leaf']],
    '01150':['triangle',['leaf','chalice','diamond']],'01151':['tee',['leaf','diamond','slash']],
    '01152':['diamond',['leaf','triangle','tee']],'01153':['chalice',['leaf','crescent','triangle']],
    '01154':['slash',['leaf','tee','crescent']],'01155':['crescent',['leaf','slash','chalice']]
  };
  const freshLayout=()=>({downtown:null,south:null,forest:[null,null,null,null],forestRevealed:[false,false,false,false],houseInPlay:null,ritualInPlay:false});
  const ui={expanded:true,face:'back_flavor',forcedFace:null,request:0,ruleMode:'hints',ruleStates:{},ruleTokens:new Set(),layout:freshLayout(),displayedSides:{},explicitFaces:{},host:null,body:null,art:null,popup:null,context:null,signature:'',lastRoom:null,lastActivation:null,pending:false,timer:null,choice:null,destroyed:false};
  let userExpanded=null; // Same-page display preference only; never a tabletop fact.
  const MAP_SESSION='arkham-scene-map-v2';
  function saveMapSession(){try{sessionStorage.setItem(MAP_SESSION,JSON.stringify({version:2,layout:ui.layout,displayedSides:ui.displayedSides,explicitFaces:ui.explicitFaces}))}catch{}}
  function restoreMapSession(){try{const saved=JSON.parse(sessionStorage.getItem(MAP_SESSION)||'null');if(saved?.version!==2)return;ui.displayedSides=Object.fromEntries(Object.entries(saved.displayedSides||{}).filter(([id,side])=>/^\d+[ab]?$/.test(id)&&['flavor','back_flavor'].includes(side)));ui.explicitFaces=Object.fromEntries(Object.entries(saved.explicitFaces||{}).filter(([id,row])=>/^\d+[ab]?$/.test(id)&&row&&typeof row.runId==='string'&&typeof row.chapterRunId==='string'&&typeof row.chapter==='string'&&typeof row.revealed==='boolean'));setLayout(saved.layout)}catch{}}
  function hydrateRuleMap(preserveDisplayedSides=true){
    const snapshot=window.coreLinkage?.getSnapshot?.();if(!snapshot?.locationStates||!Object.keys(snapshot.locationStates).length)return;
    const savedSides={...ui.displayedSides};applyCardState(snapshot.locationStates,{token:'hydrate:'+snapshot.version,mode:'verified-auto'});
    if(preserveDisplayedSides)ui.displayedSides={...ui.displayedSides,...savedSides};saveMapSession();
  }
  function hasConfirmedTableProjection(){const c=context(),P=window.coreProgression,r=P?.getCurrentConfigurationReceipt?.(c.chapter)||P?.getPreparationReceipt?.(c.chapter),board=window.coreLinkage?.getSnapshot?.();return c.campaign==='core'&&!!r&&r.runId===P.getState().runId&&r.chapterRunId===P.getChapter(c.chapter).chapterRunId&&board?.registration?.chapter===c.chapter;}
  function syncRuleMode(event){const mode=event?.detail?.mode||window.coreLinkage?.mode||'hints';if(['off','hints','verified-auto'].includes(mode))ui.ruleMode=hasConfirmedTableProjection()?'verified-auto':mode;if(ui.ruleMode==='verified-auto')hydrateRuleMap(event?.type!=='companion:table-facts-updated');refresh(true);}
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  function appState(){try{return typeof S!=='undefined'?S:window.companionDebug?.state||{};}catch{return window.companionDebug?.state||{};}}
  function scenes(){try{return typeof allScenes==='function'?allScenes():window.COMPANION_DATA?.scenes||[];}catch{return window.COMPANION_DATA?.scenes||[];}}
  function sceneById(id){if(!id)return null;try{return window.companionDebug?.scene?.(id)||scenes().find(s=>s.id===id)||null;}catch{return null;}}
  const roomParts=id=>typeof id==='string'?id.match(/^room:([^:]+):([^:]+):(flavor|back_flavor)$/):null;
  function context(){
    const s=appState(),live=sceneById(s.live),selected=sceneById(s.selected);
    const actual=live?.campaign&&live.campaign!=='*'&&live.chapter?live:null;
    const campaign=actual?.campaign||s.campaign||'core';
    const current=actual||(selected?.campaign===campaign?selected:live?.campaign===campaign?live:null);
    const chapter=actual?.chapter||(s.chapter&&s.chapter!=='all'?s.chapter:current?.chapter||selected?.chapter||'');
    return {campaign,chapter,currentId:s.live||s.selected||'',selectedId:s.selected||'',voice:s.voice||'idle',current};
  }
  function targetId(cardId){if(hasConfirmedTableProjection()){const actual=getLocationState(cardId);if(typeof actual?.revealed==='boolean')return 'room:'+context().campaign+':'+cardId+':'+(actual.revealed?'flavor':'back_flavor')}const sourceRevealed=ui.ruleMode==='verified-auto'&&ui.ruleStates[cardId]?.revealed===true;const sourceFace=ui.context.campaign==='core'?window.CoreParlorRevealPolicy?.face(cardId):null;const side=sourceFace||(sourceRevealed?'flavor':ui.forcedFace||ui.displayedSides[cardId]||'back_flavor');return 'room:'+ui.context.campaign+':'+cardId+':'+side;}
  function available(id){return !!sceneById(id);}
  function isCurrent(cardId){const s=appState();return [s.live,s.selected].some(id=>roomParts(id)?.[2]===cardId);}
  function setMessage(text){const e=ui.host?.querySelector('.scene-map-message');if(e)e.textContent=text;}
  function closeChoice(){ui.choice=null;if(ui.popup){ui.popup.remove();ui.popup=null;}}
  function emitLayout(){document.dispatchEvent(new CustomEvent('scene-map:layoutchange',{detail:JSON.parse(JSON.stringify(ui.layout))}));}
  function resolvedNodes(map){
    return map.nodes.map(raw=>{
      const n={...raw,cards:[...raw.cards]};
      if(n.key==='downtown'||n.key==='south'){const chosen=ui.layout[n.key];if(chosen)n.cards=[chosen];else if(ui.ruleMode==='verified-auto'){const known=n.cards.filter(id=>ui.ruleStates[id]?.inPlay===true&&ui.ruleStates[id]?.removed!==true);if(known.length===1)n.cards=known;}}
      if(n.key==='home')n.pendingPlacement=ui.layout.houseInPlay===null;
      if(n.slot!==undefined){const card=ui.layout.forest[n.slot];n.cards=card?[card]:[];if(card&&ui.displayedSides[card]==='flavor')n.label=TERRAIN[card]||n.label;}
      return n;
    }).filter(n=>!(n.key==='ritual'&&!ui.layout.ritualInPlay)&&!(n.key==='home'&&ui.layout.houseInPlay===false))
      .filter(n=>!(ui.ruleMode==='verified-auto'&&n.cards.length&&n.cards.every(id=>ui.ruleStates[id]?.removed===true||ui.ruleStates[id]?.inPlay===false)));
  }
  function cardSymbols(node){
    const card=node.cards[0];
    if(node.cards.length!==1){return node.slot!==undefined?{card:null,own:'square',out:['leaf'],woods:true}:null;}
    const face=roomParts(targetId(card))?.[3]||'back_flavor';
    if(WOODS.includes(card)&&face==='back_flavor')return {card,own:'square',out:['leaf'],woods:true};
    const spec=ICONS[card];return spec?{card,own:spec[0],out:spec[1],woods:WOODS.includes(card),mainRule:card==='01149'&&(ui.displayedSides[card]||'flavor')==='flavor'}:null;
  }
  function referenceEdges(nodes){
    const edges=[];
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j];if(a.pendingPlacement||b.pendingPlacement)continue;
      const x=cardSymbols(a),y=cardSymbols(b);if(!x||!y)continue;
      const ab=x.out.includes(y.own)||(x.mainRule&&y.woods),ba=y.out.includes(x.own)||(y.mainRule&&x.woods);
      if(ab&&ba)edges.push({a,b,source:x.mainRule||y.mainRule?'card-symbols-and-01149-text':'card-symbols'});
    }return edges;
  }
  function connectionSVG(nodes){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.classList.add('scene-map-links');svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('aria-hidden','true');svg.style.visibility='hidden';svg.dataset.originalGeometry='retained-hidden';
    const arrows=document.createElementNS(ns,'svg');arrows.classList.add('scene-map-direction-layer');arrows.setAttribute('viewBox','0 0 1000 1000');arrows.setAttribute('aria-hidden','true');arrows.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.65;z-index:1;visibility:hidden;filter:drop-shadow(0 0 .7px rgba(237,215,164,.28))';
    for(const {a,b,source}of referenceEdges(nodes)){
      const line=document.createElementNS(ns,'path');const ax=a.x*1000,ay=a.y*1000,bx=b.x*1000,by=b.y*1000,cx=(ax+bx)/2+18,cy=(ay+by)/2-12;
      line.setAttribute('d',`M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`);line.dataset.from=a.cards[0]||a.key;line.dataset.to=b.cards[0]||b.key;line.dataset.source=source;svg.append(line);
      const x=cardSymbols(a),y=cardSymbols(b);if(!x||!y)continue;const ab=x.out.includes(y.own)||(x.mainRule&&y.woods),ba=y.out.includes(x.own)||(y.mainRule&&x.woods);if(!ab&&!ba)continue;
      const g=document.createElementNS(ns,'g');g.classList.add('scene-map-direction-arrows');g.setAttribute('fill','#211508');g.setAttribute('stroke','none');g.setAttribute('pointer-events','none');Object.assign(g.dataset,{ax,ay,bx,by,cx,cy,fromNodeKey:a.key,toNodeKey:b.key,edgeFrom:line.dataset.from,edgeTo:line.dataset.to});
      const connector=document.createElementNS(ns,'path');connector.classList.add('scene-map-visible-connector');connector.setAttribute('fill','none');connector.setAttribute('stroke','#4c3924');connector.setAttribute('stroke-width','1.8');connector.setAttribute('vector-effect','non-scaling-stroke');connector.setAttribute('stroke-linecap','round');g.append(connector);
      for(const [enabled,reverse,from,to]of [[ab,false,line.dataset.from,line.dataset.to],[ba,true,line.dataset.to,line.dataset.from]])if(enabled){const head=document.createElementNS(ns,'g');head.classList.add('scene-map-direction-head');head.dataset.reverse=String(reverse);head.dataset.targetNodeKey=reverse?a.key:b.key;const p=document.createElementNS(ns,'polygon');p.setAttribute('points','4,0 -4,-3.5 -4,3.5');p.setAttribute('stroke','#eadfc4');p.setAttribute('stroke-width','1');p.setAttribute('stroke-linejoin','round');p.setAttribute('paint-order','stroke fill');p.dataset.directionFrom=from;p.dataset.directionTo=to;p.dataset.source=source;p.dataset.screenLength='8';head.append(p);g.append(head)}arrows.append(g);
    }const fragment=document.createDocumentFragment();fragment.append(svg,arrows);queueMicrotask(sizeDirectionArrows);return fragment;
  }
  function sizeDirectionArrows(){
    const art=ui.art,box=art?.getBoundingClientRect(),picture=art?.closest('.screen'),geometryScale=picture?.classList.contains('map-proportional')?(parseFloat(getComputedStyle(picture).getPropertyValue('--scene-picture-width'))||1280)/1280:1,width=(box?.width||0)/geometryScale;if(!width)return;const unit=1000/width,gap=4,portSpacing=10,headSpacing=3;
    const labels=[...art.querySelectorAll('.scene-map-hotspot')].map(e=>{const l=e.querySelector('.scene-map-label');if(!l)return null;const r=l.getBoundingClientRect();return{key:e.dataset.nodeKey,left:(r.left-box.left)/geometryScale,right:(r.right-box.left)/geometryScale,top:(r.top-box.top)/geometryScale,bottom:(r.bottom-box.top)/geometryScale}}).filter(Boolean),byKey=new Map(labels.map(r=>[r.key,r]));
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rectDist=(p,r)=>Math.hypot(Math.max(r.left-p.x,0,p.x-r.right),Math.max(r.top-p.y,0,p.y-r.bottom));
    function ports(r){const a=[];for(const f of [0,.25,.5,.75,1]){const x=r.left+(r.right-r.left)*f,y=r.top+(r.bottom-r.top)*f;a.push({x:r.left-gap,y,nx:-1,ny:0},{x:r.right+gap,y,nx:1,ny:0},{x,y:r.top-gap,nx:0,ny:-1},{x,y:r.bottom+gap,nx:0,ny:1})}for(const x of [-1,1])for(const y of [-1,1])a.push({x:x<0?r.left-gap:r.right+gap,y:y<0?r.top-gap:r.bottom+gap,nx:x/Math.SQRT2,ny:y/Math.SQRT2});return a}
    function intersectsRect(s,e,r,margin=3){let lo=0,hi=1;for(const [v,d,min,max]of [[s.x,e.x-s.x,r.left-margin,r.right+margin],[s.y,e.y-s.y,r.top-margin,r.bottom+margin]]){if(Math.abs(d)<1e-7){if(v<min||v>max)return false;continue}const a=(min-v)/d,b=(max-v)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return false}return true}
    function pointSegment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
    function segmentCross(a,b,c,d){const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x),u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);return u*v<0&&w*z<0}
    function triangleDistance(a,b){let separated=false;for(const p of [a,b])for(let i=0;i<3;i++){const e=p[i],f=p[(i+1)%3],nx=f.y-e.y,ny=e.x-f.x,pa=a.map(q=>q.x*nx+q.y*ny),pb=b.map(q=>q.x*nx+q.y*ny);if(Math.max(...pa)<Math.min(...pb)||Math.max(...pb)<Math.min(...pa))separated=true}if(!separated)return 0;let min=Infinity;for(const [p,q]of [[a,b],[b,a]])for(const v of p)for(let i=0;i<3;i++)min=Math.min(min,pointSegment(v,q[i],q[(i+1)%3]));return min}
    function lineTriangle(s,e,p){for(let i=0;i<3;i++)if(segmentCross(s,e,p[i],p[(i+1)%3]))return 0;let min=Infinity;for(let i=0;i<3;i++)min=Math.min(min,pointSegment(p[i],s,e),pointSegment(s,p[i],p[(i+1)%3]),pointSegment(e,p[i],p[(i+1)%3]));return min}
    function head(tip,dx,dy,key){const p=[tip,{x:tip.x-8*dx-3.5*dy,y:tip.y-8*dy+3.5*dx},{x:tip.x-8*dx+3.5*dy,y:tip.y-8*dy-3.5*dx}],bounds={left:Math.min(...p.map(q=>q.x))-.5,right:Math.max(...p.map(q=>q.x))+.5,top:Math.min(...p.map(q=>q.y))-.5,bottom:Math.max(...p.map(q=>q.y))+.5};if(labels.some(r=>Math.min(bounds.right,r.right)>Math.max(bounds.left,r.left)&&Math.min(bounds.bottom,r.bottom)>Math.max(bounds.top,r.top)))return null;const r=byKey.get(key),tail={x:tip.x-8*dx,y:tip.y-8*dy};if(rectDist(tail,r)<=rectDist(tip,r)+.1)return null;return{tip,dx,dy,key,p}}
    const groups=[...art.querySelectorAll('.scene-map-direction-arrows')],degree=new Map();for(const g of groups)for(const k of [g.dataset.fromNodeKey,g.dataset.toNodeKey])degree.set(k,(degree.get(k)||0)+1);
    const edges=groups.map((g,index)=>{const ak=g.dataset.fromNodeKey,bk=g.dataset.toNodeKey,a=byKey.get(ak),b=byKey.get(bk),heads=[...g.querySelectorAll('.scene-map-direction-head')],both=heads.length===2,candidates=[];if(!a||!b)return{g,index,candidates};const ac={x:(a.left+a.right)/2,y:(a.top+a.bottom)/2},bc={x:(b.left+b.right)/2,y:(b.top+b.bottom)/2};
      for(const s of ports(a))for(const e of ports(b)){const len=dist(s,e);if(len<(both?20:12))continue;const dx=(e.x-s.x)/len,dy=(e.y-s.y)/len;if(dx*s.nx+dy*s.ny<.05||-dx*e.nx-dy*e.ny<.05)continue;if(labels.some(r=>intersectsRect(s,e,r)))continue;const hs=heads.map(h=>h.dataset.reverse==='true'?head(s,-dx,-dy,ak):head(e,dx,dy,bk));if(hs.some(h=>!h)||both&&triangleDistance(hs[0].p,hs[1].p)<headSpacing)continue;const near=(p,r,t)=>{const vx=t.x-(r.left+r.right)/2,vy=t.y-(r.top+r.bottom)/2,n=Math.hypot(vx,vy)||1,px=p.x-(r.left+r.right)/2,py=p.y-(r.top+r.bottom)/2;return Math.abs(px*vy/n-py*vx/n)};candidates.push({s,e,hs,ak,bk,score:near(s,a,bc)+near(e,b,ac)+len*.025});}
      candidates.sort((x,y)=>x.score-y.score);return{g,index,ak,bk,candidates:candidates.slice(0,180),weight:(degree.get(ak)||0)+(degree.get(bk)||0)};
    }).sort((a,b)=>a.candidates.length-b.candidates.length||b.weight-a.weight||a.index-b.index);
    function compatible(c,assigned){for(const o of assigned){for(const [key,p]of [[c.ak,c.s],[c.bk,c.e]])for(const [k,q]of [[o.ak,o.s],[o.bk,o.e]])if(key===k&&dist(p,q)<portSpacing-.001)return false;for(const a of c.hs){for(const b of o.hs)if(triangleDistance(a.p,b.p)<headSpacing-.001)return false;if(lineTriangle(o.s,o.e,a.p)<2.5)return false}for(const b of o.hs)if(lineTriangle(c.s,c.e,b.p)<2.5)return false}return true}
    let attempts=0;const assigned=[],picked=new Map();function solve(i){if(i===edges.length)return true;if(attempts>24000)return false;const edge=edges[i];for(const c of edge.candidates){attempts++;if(!compatible(c,assigned))continue;assigned.push(c);picked.set(edge.g,c);if(solve(i+1))return true;assigned.pop();picked.delete(edge.g)}return false}
    const layer=art.querySelector('.scene-map-direction-layer'),ok=solve(0);if(layer){layer.dataset.layout=ok?'straight-separated':'insufficient';layer.dataset.layoutAttempts=String(attempts);layer.style.visibility=ok?'visible':'hidden'}if(!ok)return;
    for(const {g}of edges){const c=picked.get(g),path=g.querySelector('.scene-map-visible-connector');path.setAttribute('d',`M${c.s.x*unit} ${c.s.y*unit} L${c.e.x*unit} ${c.e.y*unit}`);g.dataset.geometry='straight';g.dataset.fromPortX=c.s.x;g.dataset.fromPortY=c.s.y;g.dataset.toPortX=c.e.x;g.dataset.toPortY=c.e.y;
      for(const [i,h]of [...g.querySelectorAll('.scene-map-direction-head')].entries()){const q=c.hs[i],angle=Math.atan2(q.dy,q.dx),cx=q.tip.x-4*q.dx,cy=q.tip.y-4*q.dy;h.setAttribute('transform',`translate(${cx*unit} ${cy*unit}) rotate(${angle*180/Math.PI}) scale(${unit})`);Object.assign(h.dataset,{angle:angle*180/Math.PI,endpointGap:rectDist(q.tip,byKey.get(q.key)),straight:true});}
    }
  }
  function faceScope(id){const s=sceneById('room:core:'+id+':flavor')||sceneById('room:core:'+id+':back_flavor'),P=window.coreProgression;if(!s||s.campaign!=='core'||!s.chapter||!P)return null;const runId=P.getState().runId,chapterRunId=P.getChapter(s.chapter)?.chapterRunId;return typeof runId==='string'&&typeof chapterRunId==='string'?{runId,chapterRunId,chapter:s.chapter}:null;}
  function explicitFace(id){const row=ui.explicitFaces[id],scope=faceScope(id);return row&&scope&&row.runId===scope.runId&&row.chapterRunId===scope.chapterRunId&&row.chapter===scope.chapter?row:null;}
  function recordExplicitLocationFace(id,face){if(!['flavor','back_flavor'].includes(face))return{status:'blocked',reason:'invalid-face'};const c=context(),room=roomParts(c.currentId),scope=faceScope(id);if(c.campaign!=='core'||!room||room[1]!=='core'||room[2]!==id||!scope||scope.chapter!==c.chapter)return{status:'blocked',reason:'current-source-location-required'};if(window.CoreParlorRevealPolicy?.controls(id))return{status:'blocked',reason:'source-controlled-parlor',message:'客厅由屏障剧情揭示。'};const actual=getLocationState(id);if(actual?.removed===true||actual?.inPlay===false)return{status:'blocked',reason:'location-not-in-play',message:'此地点当前不在场。'};const revealed=face==='flavor';ui.explicitFaces[id]={...scope,revealed};ui.displayedSides[id]=face;ui.ruleStates[id]={...ui.ruleStates[id],revealed};ui.forcedFace=null;ui.face=face;saveMapSession();refresh(true);document.dispatchEvent(new CustomEvent('scene-map:explicit-location-face',{detail:{...scope,cardId:id,revealed,source:'explicit-user-control'}}));return{status:'recorded',...scope,cardId:id,revealed,gameEntitiesChanged:false};}
  function getLocationState(id){const provider=(window.sceneMapProviders||[]).find(p=>p.ownsCard?.(id));if(provider)return provider.getLocationState?.(id);const manual=hasConfirmedTableProjection(),rules=manual?(ui.ruleStates[id]||window.coreLinkage.getSnapshot().locationStates[id]||{}):ui.ruleMode==='verified-auto'?ui.ruleStates[id]||{}:{};const result={...rules},remembered=explicitFace(id);if(remembered)result.revealed=remembered.revealed;if(!remembered&&!manual&&ui.displayedSides[id]&&rules.revealed!==true)result.revealed=ui.displayedSides[id]==='flavor';return window.CoreParlorRevealPolicy?.controls(id)?CoreParlorRevealPolicy.getLocationState(id,result):Object.keys(result).length?result:undefined;}
  function applyCardState(states,options={}){if(options.mode!=='verified-auto'||!options.token||ui.ruleTokens.has(options.token))return false;ui.ruleTokens.add(options.token);ui.ruleMode=options.mode;for(const[id,value]of Object.entries(states||{})){const remembered=explicitFace(id),hydrating=String(options.token).startsWith('hydrate:');if(remembered&&!hydrating&&(value.removed===true||value.inPlay===false||typeof value.revealed==='boolean'&&value.revealed!==remembered.revealed))delete ui.explicitFaces[id];ui.ruleStates[id]={...ui.ruleStates[id],...value};if(typeof value.revealed==='boolean'){const face=hydrating&&remembered?remembered.revealed:value.revealed;ui.ruleStates[id].revealed=face;ui.displayedSides[id]=face?'flavor':'back_flavor';if(face===true)ui.forcedFace=null;}if(id==='01156'&&typeof value.inPlay==='boolean')ui.layout.ritualInPlay=value.inPlay;if(id==='01124'&&typeof value.inPlay==='boolean')ui.layout.houseInPlay=value.inPlay;}saveMapSession();refresh(true);return true;}
  function setLayout(value){
    const next=freshLayout(),used=new Set();
    if(['01130','01131'].includes(value?.downtown))next.downtown=value.downtown;
    if(['01126','01127'].includes(value?.south))next.south=value.south;
    for(let i=0;i<4;i++){const id=value?.forest?.[i];if(WOODS.includes(id)&&!used.has(id)){next.forest[i]=id;used.add(id);}}
    for(let i=0;i<4;i++)next.forestRevealed[i]=value?.forestRevealed?.[i]===true;
    if(typeof value?.houseInPlay==='boolean')next.houseInPlay=value.houseInPlay;
    next.ritualInPlay=value?.ritualInPlay===true;ui.layout=next;saveMapSession();emitLayout();refresh(true);
  }
  function openSetup(){
    if(window.CoreChapterPreparation?.gateInstalled)return window.CoreChapterPreparation.openCurrent(ui.context?.chapter||appState().chapter);
    closeChoice();const pop=make('div','scene-map-choice scene-map-setup');ui.popup=pop;pop.setAttribute('role','group');pop.setAttribute('aria-label','本局布置');pop.append(make('p','scene-map-choice-title','本局布置 · 不会自动播放'));
    const fields={};
    function selectField(key,label,options,value){const l=make('label','scene-map-setup-label',label),s=make('select','scene-map-setup-select');s.dataset.layoutKey=key;for(const [id,text]of options){const o=make('option','',text);o.value=id;s.append(o);}s.value=value||'';l.append(s);pop.append(l);fields[key]=s;}
    if(ui.context.chapter==='arkham'){
      selectField('downtown','商业区',[['','未指定'],['01130','01130'],['01131','01131']],ui.layout.downtown);
      selectField('south','南区',[['','未指定'],['01126','01126'],['01127','01127']],ui.layout.south);
      selectField('house','你的房子',[['','依战役记录待定'],['yes','本局仍在场'],['no','本局不在场']],ui.layout.houseInPlay===null?'':ui.layout.houseInPlay?'yes':'no');
    }else if(ui.context.chapter==='tentacles'){
      for(let i=0;i<4;i++)selectField('forest'+i,'密林槽位 '+(i+1),[['','卡号暂未知'],...WOODS.map(id=>[id,id])],ui.layout.forest[i]);
      selectField('ritual','仪式地',[['no','尚未入场'],['yes','已经入场']],ui.layout.ritualInPlay?'yes':'no');
      pop.append(make('p','scene-map-setup-note','按桌面实际抽出的四张填写；未知可留空。'));
    }else{pop.append(make('p','scene-map-setup-note','此章为地点选播索引，入场与移动按实体卡牌。'));}
    const error=make('p','scene-map-setup-note','');error.setAttribute('role','status');pop.append(error);
    const apply=make('button','scene-map-choice-option','应用布置');apply.type='button';apply.addEventListener('click',()=>{
      const v=JSON.parse(JSON.stringify(ui.layout));
      if(fields.downtown){v.downtown=fields.downtown.value||null;v.south=fields.south.value||null;v.houseInPlay=fields.house.value===''?null:fields.house.value==='yes';}
      if(fields.forest0){v.forest=[0,1,2,3].map(i=>fields['forest'+i].value||null);const assigned=v.forest.filter(Boolean);if(new Set(assigned).size!==assigned.length){error.textContent='四个槽位请选择不同卡号。';return;}v.ritualInPlay=fields.ritual.value==='yes';}
      setLayout(v);
    });
    const cancel=make('button','scene-map-choice-cancel','返回地图');cancel.type='button';cancel.addEventListener('click',closeChoice);
    const reset=make('button','scene-map-choice-cancel','新局清空');reset.type='button';reset.addEventListener('click',()=>{if(window.restartGameDebug?.restart){window.restartGameDebug.restart();return}ui.displayedSides={};ui.face='back_flavor';setLayout(freshLayout());document.dispatchEvent(new CustomEvent('companion:newgame'));});
    pop.append(apply,cancel,reset);ui.body.append(pop);
  }

  async function playId(id){
    if(!available(id))return false;const room=roomParts(id);if(room&&room[1]==='core'&&hasConfirmedTableProjection()){const actual=getLocationState(room[2]);if(actual?.inPlay!==true||actual.removed===true||room[3]!==(actual.revealed===true?'flavor':'back_flavor')){setMessage('请先按当前实牌布置与卡面登记，再选播此地。');return false}}
    if(window.coreOpeningNavigation?.canEnterLocation(id,{intent:'map-entry'})===false){setMessage('行动1尚未推进：被困于书房，请先按条件推进行动。');return false;}
    const now=Date.now();
    if(ui.lastActivation?.id===id&&now-ui.lastActivation.at<800)return false;
    const s=appState();
    if(s.live===id&&s.voice==='playing'){setMessage('当前地点');closeChoice();return false;}
    const director=window.directorDebug;
    if(typeof director?.playBranch!=='function'){setMessage('场景入口尚未就绪');return false;}
    const serial=++ui.request;ui.lastActivation={id,at:now};ui.pending=true;closeChoice();
    const target=sceneById(id);
    // Stage selection only. The director owns every sound, transition and branch.
    if(target){s.selected=id;s.chapter=target.chapter;const select=document.getElementById('chapter');if(select)select.value=target.chapter;}
    try{
      const result=director.playBranch(id);
      document.dispatchEvent(new CustomEvent('scene-map:selection',{detail:{sceneId:id,cardId:roomParts(id)?.[2]||null,side:roomParts(id)?.[3]||null,campaign:target?.campaign,chapter:target?.chapter}}));
      await result;return serial===ui.request;
    }catch{if(serial===ui.request)setMessage('此段暂未能播放');return false;}
    finally{if(serial===ui.request){ui.pending=false;refresh(true)}}
  }
  function chooseNode(node,anchor){
    if(node.sceneId)return playId(node.sceneId);if(window.CoreChapterPreparation?.gateInstalled&&(node.slot!==undefined||node.cards.length!==1))return window.CoreChapterPreparation.openCurrent(ui.context.chapter,{focusNode:node.key});
    if(node.pendingPlacement){openSetup();return;}
    if(node.cards.length===1)return playId(targetId(node.cards[0]));
    closeChoice();ui.choice={node,anchor};
    const popup=make('div','scene-map-choice');popup.setAttribute('role','group');popup.setAttribute('aria-label',node.label+'卡号选择');
    popup.append(make('p','scene-map-choice-title',node.label+' · 按桌面卡号选用'));
    const options=node.slot!==undefined?WOODS.filter(id=>!ui.layout.forest.includes(id)||ui.layout.forest[node.slot]===id):node.cards;
    options.forEach((card,i)=>{
      const label=ui.face==='flavor'&&node.variants?.[i]?card+' · '+node.variants[i]:card+' · '+node.label;
      const b=make('button','scene-map-choice-option',label);b.type='button';b.disabled=!available(targetId(card));b.dataset.cardId=card;
      b.addEventListener('click',e=>{e.stopPropagation();if(node.slot!==undefined)ui.layout.forest[node.slot]=card;else if(node.key==='downtown'||node.key==='south')ui.layout[node.key]=card;emitLayout();void playId(targetId(card));});popup.append(b);
    });
    const cancel=make('button','scene-map-choice-cancel','返回地图');cancel.type='button';cancel.addEventListener('click',()=>{closeChoice();anchor?.focus();});popup.append(cancel);
    ui.body.append(popup);ui.popup=popup;popup.querySelector('button:not(:disabled)')?.focus();
  }
  function nodeButton(node,asList=false){
    const b=make('button',asList?'scene-map-list-item':'scene-map-hotspot');b.type='button';b.dataset.nodeKey=node.key;
    const label=node.fullLabel||node.label;
    const ids=node.cards?.map(targetId)||[node.sceneId];
    b.disabled=node.slot!==undefined&&!node.cards.length?false:!ids.some(available);
    b.setAttribute('aria-label',label+' · '+(roomParts(targetId(node.cards?.[0]))?.[3]==='back_flavor'?'未揭示面':'已揭示面')+(node.cards?.length===1?' · 卡'+node.cards[0]:''));
    b.title=label+(node.cards?.length===1?' · '+node.cards[0]:' · 点击选卡号');if(b.disabled)b.title+=' · 此面素材准备中';
    if(node.cards?.length===1&&roomParts(targetId(node.cards[0]))?.[3]==='back_flavor')b.classList.add('is-unrevealed');
    if(!asList){b.style.left=(node.x*100)+'%';b.style.top=(node.y*100)+'%';}
    const text=make('span','scene-map-label',node.label);b.append(text);
    if(node.cards?.some(isCurrent)){b.classList.add('is-current');b.setAttribute('aria-current','location');}
    b.addEventListener('click',e=>{e.stopPropagation();void chooseNode(node,b);});return b;
  }
  function fallbackNodes(c){
    const grouped=new Map();
    for(const s of scenes()){
      if(s.campaign!==c.campaign||s.chapter!==c.chapter||s.kind!=='room')continue;
      const m=roomParts(s.id),key=m?m[2]:s.id;
      if(!grouped.has(key))grouped.set(key,{key,cardId:m?.[2]||null,bySide:{}});
      grouped.get(key).bySide[m?.[3]||'single']=s;
    }
    return [...grouped.values()].map(g=>{
      const s=g.bySide[ui.face]||g.bySide.single||Object.values(g.bySide)[0];
      if(!s)return null;
      const label=s.displayName||s.title?.replace(/ · [^·]+$/,'')||'地点';
      return g.cardId?{key:g.key,label,cards:[g.cardId]}:{key:g.key,label,sceneId:s.id};
    }).filter(Boolean);
  }
  function renderBody(){
    closeChoice();ui.body.replaceChildren();const c=ui.context,provider=providerFor(c);
    if(c.campaign==='dwl'&&c.chapter==='dwl_prologue'){ui.art=null;return;}
    if(provider){ui.art=null;provider.render(ui.body,{context:c,make,playId,available,sceneById,closeChoice,setMessage,refresh:()=>refresh(true)});return;}
    const map=c.campaign==='core'?CORE[c.chapter]:null;
    const toolbar=make('div','scene-map-toolbar');toolbar.append(make('span','scene-map-index-title',map?'场景索引':'章节地点'));
    if(map){const setup=make('button','scene-map-setup-toggle','布置');setup.type='button';setup.setAttribute('aria-label','本局布置');setup.addEventListener('click',openSetup);toolbar.append(setup);}
    const sides=make('div','scene-map-faces');sides.setAttribute('role','group');sides.setAttribute('aria-label','地点卡面');
    for(const [face,label,title] of [['flavor','正','正面 · 已揭示'],['back_flavor','背','背面 · 未揭示']]){
      const b=make('button','scene-map-face',label);b.type='button';b.title=title;b.dataset.face=face;b.setAttribute('aria-label',title);b.setAttribute('aria-pressed',String(ui.face===face));
      b.addEventListener('click',e=>{e.stopPropagation();setFace(face,{explicitUser:true});});sides.append(b);
    }toolbar.append(sides);ui.body.append(toolbar);
    if(map){
      const art=make('div','scene-map-art'),image=make('img','scene-map-paper');image.alt='';image.setAttribute('aria-hidden','true');image.draggable=false;image.src=map.image;
      const list=make('div','scene-map-location-list');list.hidden=true;
      image.addEventListener('error',()=>{art.hidden=true;list.hidden=false;},{once:true});
      const nodes=resolvedNodes(map);art.append(image,connectionSVG(nodes));for(const node of nodes){art.append(nodeButton(node));list.append(nodeButton(node,true));}
      ui.art=art;ui.body.append(art,list,make('p','scene-map-hint',map.hint));
    }else{
      const nodes=fallbackNodes(c),list=make('div','scene-map-location-list');
      for(const node of nodes)list.append(nodeButton(node,true));
      if(!nodes.length)list.append(make('p','scene-map-empty',c.chapter==='core_prologue'?'进入章节后显示对应地图':'本章暂无地点索引'));
      ui.art=null;ui.body.append(list,make('p','scene-map-hint','按实体桌游进度选播'));
    }
    const message=make('p','scene-map-message','');message.setAttribute('role','status');message.setAttribute('aria-live','polite');ui.body.append(message);
  }
  function setFace(face,options={}){
    if(!['flavor','back_flavor'].includes(face))return;
    const room=roomParts(context().currentId);if(options.explicitUser&&room&&room[1]==='core'){const r=recordExplicitLocationFace(room[2],face);if(r.status!=='recorded'){setMessage(r.message||'请先进入当前地点再核对卡面。');return r;}return r;}
    ui.forcedFace=face;ui.face=face;renderBody();document.dispatchEvent(new CustomEvent('scene-map:facechange',{detail:{side:face}}));
  }
  // Presentation-only state lives in this existing map owner, never in tabletop facts.
  let presentationFold=null,narrationEntry=null;
  function mapReadyForHeader(c,provider){
    if(c.campaign==='core')return !!CORE[c.chapter];
    if(c.campaign!=='dwl'||!provider)return false;
    const legacy=c.chapter==='extracurricular_activity'?window.dwlCampusMapDebug:c.chapter==='the_house_always_wins'?window.dwlHouseMapDebug:c.chapter==='the_miskatonic_museum'?window.dwlMuseumMapDebug:null;
    if(c.chapter==='extracurricular_activity')return legacy?.state?.confirmed===true;
    const owner=window.dwlExtraProgression,ctx=owner?.getContinuationContext?.(c.chapter),entry=owner?.getFollowingEntryState?.(c.chapter);
    return !!ctx&&!!entry&&['runId','epoch','entryToken','chapterId','parentPaperToken'].every(k=>ctx[k]===entry[k]&&ctx[k]===entry.initialSetupReceipt?.[k])&&(entry.mapFacts?.confirmed===true||legacy?.state?.confirmed===true);
  }
  function mapPresentationActive(c){
    const q=window.directorDebug?.state||{},ids=q.ids||[],isEnvironment=id=>{const s=sceneById(id);return q.environmentOnlyIds?.has?.(id)===true||s?.kind==='room'&&(s.ambientOnly===true||s.text===''&&!s.voice&&!s.units?.length);},environmentOnly=ids.length>0&&ids.every(isEnvironment),source=window.CAMPAIGN_PROGRESSION_PROVIDERS?.[c.campaign+':'+c.chapter],s=appState();
    return ids.length>0&&!environmentOnly||q.busy===true&&!environmentOnly||['loading','starting','buffering','playing','paused','gap'].includes(c.voice)||source?.busy===true||source?.runtime?.busy===true||s.arrivalSpeaking===true||!!window.voiceTimingDebug?.gap||!!window.arrivalLineDebug?.current||!!narrationEntry&&narrationEntry.sceneId===c.currentId&&narrationEntry.voiceToken===s.voiceToken;
  }
  function syncPresentationFold(c,ready){
    const busy=mapPresentationActive(c),key=c.campaign+'|'+c.chapter,queueToken=window.directorDebug?.state?.token??null,voiceToken=appState().voiceToken??null,liveStart=appState().liveStart??null;let changed=false,previousExpanded=ui.expanded;
    if(presentationFold&&(!busy||presentationFold.key!==key||presentationFold.sceneId!==c.currentId||presentationFold.queueToken!==queueToken||presentationFold.voiceToken!==voiceToken||presentationFold.liveStart!==liveStart)){const prior=presentationFold;presentationFold=null;previousExpanded=prior.userTouched?ui.expanded:prior.previousExpanded;if(!busy&&!prior.userTouched)setExpanded(prior.previousExpanded,{presentationAuto:true});changed=true;}
    if(!presentationFold&&busy){presentationFold={key,sceneId:c.currentId,queueToken,voiceToken,liveStart,previousExpanded,userTouched:false};setExpanded(false,{presentationAuto:true});changed=true;}
    return {busy,changed};
  }
  function onSceneEntered(e){if(e.detail?.sceneId===context().currentId)refresh(true);}
  function onNarrationEntry(e){const d=e.detail,c=context();if(d?.sceneId!==c.currentId||d.voiceToken!==appState().voiceToken)return;narrationEntry={sceneId:d.sceneId,requestToken:d.requestToken,voiceToken:d.voiceToken};refresh(true);}
  function onNarrationEntrySettled(e){const d=e.detail;if(!narrationEntry||d?.sceneId!==narrationEntry.sceneId||d.requestToken!==narrationEntry.requestToken||d.voiceToken!==narrationEntry.voiceToken)return;narrationEntry=null;refresh(true);}
  function setExpanded(value,options={}){
    if(options.explicitUser===true){userExpanded=!!value;if(presentationFold)presentationFold.userTouched=true;}else{if(presentationFold&&options.presentationAuto!==true)value=presentationFold.userTouched?ui.expanded:false;if(value&&userExpanded===false)value=false;}
    ui.expanded=!!value;if(!ui.host)return;
    ui.host.dataset.expanded=String(ui.expanded);ui.body.hidden=!ui.expanded;ui.body.inert=!ui.expanded;
    ui.host.querySelector('.scene-map-toggle').setAttribute('aria-expanded',String(ui.expanded));
    if(!ui.expanded)closeChoice();else sizeDirectionArrows();
  }
  function refresh(force=false){
    if(ui.destroyed||!ui.host?.isConnected)return;
    const c=context(),room=roomParts(c.currentId);
    const key=c.campaign+'|'+c.chapter;
    const structural=key!==ui.signature,provider=providerFor(c);
    ui.host.closest('.screen')?.classList.toggle('dwl-campus-map-active',(provider?.id==='dwl-campus'||provider?.layoutClass==='dwl-campus'));
    if(structural&&ui.context?.campaign!==c.campaign){ui.face='back_flavor';ui.lastRoom=null;}
    let faceChanged=provider?.onContext?.(c)===true;
    if(!provider?.manualCardState&&room&&room[1]===c.campaign&&c.currentId!==ui.lastRoom){faceChanged=ui.face!==room[3]||ui.displayedSides[room[2]]!==room[3];ui.face=room[3];ui.forcedFace=null;ui.displayedSides[room[2]]=room[3];ui.lastRoom=c.currentId;}
    if(c.campaign==='core'&&c.chapter==='torch'&&window.CoreParlorRevealPolicy){const sourceFace=CoreParlorRevealPolicy.face('01115');if(ui.displayedSides['01115']!==sourceFace){ui.displayedSides['01115']=sourceFace;faceChanged=true}}
    ui.context=c;ui.signature=key;ui.host.dataset.speaking=String(c.voice==='playing');
    const headerReady=mapReadyForHeader(c,provider),presentation=syncPresentationFold(c,headerReady),providerHidden=provider?.isVisible?.(c)===false,narrativeOnly=c.campaign==='dwl'&&(['dwl_prologue','dwl_interlude2'].includes(c.chapter)||!!provider&&!headerReady)||providerHidden&&!(presentation.busy&&headerReady);ui.host.hidden=narrativeOnly;ui.host.inert=narrativeOnly;ui.host.setAttribute('aria-hidden',String(narrativeOnly));if(narrativeOnly)closeChoice();
    ui.host.querySelector('.scene-map-chapter').textContent=c.campaign==='core'?(CORE[c.chapter]?.title||'序章'):(provider?.title||'');
    if(faceChanged)saveMapSession();
    if(structural||faceChanged||force||presentation.changed){const retained=presentation.busy&&headerReady&&!structural?Array.from(ui.body.childNodes):null;renderBody();if(presentation.busy&&headerReady&&!ui.body.childNodes.length){if(retained?.length)ui.body.append(...retained);else ui.body.append(make('p','scene-map-presentation-note','本幕布置已保存，过场结束后显示地图。'));}setExpanded(ui.expanded);measurePicture();}
    else ui.host.querySelectorAll('.scene-map-hotspot,.scene-map-list-item').forEach(b=>{
      const map=c.campaign==='core'?CORE[c.chapter]:null,node=map?.nodes.find(n=>n.key===b.dataset.nodeKey);
      if(!node)return;const active=node.cards.some(isCurrent);b.classList.toggle('is-current',active);if(active)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');
    });
  }
  function outside(e){if(ui.popup&&!ui.host.contains(e.target))closeChoice();}
  function visibility(){if(!document.hidden)refresh(true);}
  function destroy(){
    ui.destroyed=true;clearInterval(ui.timer);document.removeEventListener('pointerdown',outside);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('companion:scene-entered',onSceneEntered);document.removeEventListener('companion:narration-entry',onNarrationEntry);document.removeEventListener('companion:narration-entry-settled',onNarrationEntrySettled);ui.host?.remove();
  }
  function measurePicture(){
    const screen=document.querySelector('.screen'),canvas=screen?.querySelector('canvas');if(!canvas)return;
    const box=canvas.getBoundingClientRect(),host=screen.getBoundingClientRect();
    const scale=Math.min(box.width/canvas.width,box.height/canvas.height),w=canvas.width*scale,h=canvas.height*scale;
    screen.style.setProperty('--scene-picture-width',w+'px');
    screen.style.setProperty('--scene-picture-height',h+'px');
    screen.style.setProperty('--scene-picture-top',(box.top-host.top+(box.height-h)/2)+'px');
    screen.style.setProperty('--scene-picture-right',(host.right-box.right+(box.width-w)/2)+'px');
    screen.style.setProperty('--scene-picture-bottom',(host.bottom-box.bottom+(box.height-h)/2)+'px');
    screen.style.setProperty('--immersive-label-size',Math.max(14,Math.round(canvas.width*.022)*scale-2)+'px');
    const provider=providerFor(context());screen.classList.toggle('dwl-campus-map-flow',(provider?.id==='dwl-campus'||provider?.layoutClass==='dwl-campus')&&w*.24<200);provider?.measure?.(screen,w,h);sizeDirectionArrows();
  }
  function mount(){
    const screen=document.querySelector('.screen');if(!screen)return;
    screen.classList.add('scene-map-host');
    const host=make('aside','scene-map');host.id='sceneMap';host.setAttribute('aria-label','地点场景索引');host.dataset.expanded='true';host.dataset.speaking='false';
    const header=make('div','scene-map-header'),toggle=make('button','scene-map-toggle');toggle.type='button';toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-controls','sceneMapBody');
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 18 18');icon.setAttribute('aria-hidden','true');
    const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M2 4 6 2.5 12 4 16 2.5V14l-4 1.5-6-1.5-4 1.5Zm4-1.5V14m6-10v11.5');icon.append(path);toggle.append(icon,make('span','','地图'),make('span','scene-map-chapter',''));
    toggle.addEventListener('click',e=>{e.stopPropagation();setExpanded(!ui.expanded,{explicitUser:true});});header.append(toggle);
    const body=make('div','scene-map-body');body.id='sceneMapBody';host.append(header,body);screen.append(host);ui.host=host;ui.body=body;
    host.addEventListener('dblclick',e=>e.stopPropagation());
    host.addEventListener('keydown',e=>{
      if(e.code==='Space'||e.key==='Enter')e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(ui.popup)closeChoice();else setExpanded(false,{explicitUser:true});toggle.focus();}
    });
    document.addEventListener('pointerdown',outside);document.addEventListener('visibilitychange',visibility);document.addEventListener('companion:scene-entered',onSceneEntered);document.addEventListener('companion:narration-entry',onNarrationEntry);document.addEventListener('companion:narration-entry-settled',onNarrationEntrySettled);
    document.addEventListener('companion:linkage-committed',e=>applyCardState(e.detail.locationStates,{token:e.detail.token,mode:e.detail.mode}));document.addEventListener('companion:linkage-modechange',syncRuleMode);document.addEventListener('companion:linkage-mode',syncRuleMode);document.addEventListener('companion:table-facts-updated',syncRuleMode);
    document.addEventListener('companion:newgame',()=>{narrationEntry=null;ui.displayedSides={};ui.explicitFaces={};ui.lastRoom=null;ui.face='back_flavor';ui.forcedFace=null;ui.ruleStates={};ui.ruleTokens.clear();ui.layout=freshLayout();try{sessionStorage.removeItem(MAP_SESSION)}catch{}closeChoice();queueMicrotask(()=>refresh(true))});
    restoreMapSession();syncRuleMode();
    measurePicture();new ResizeObserver(measurePicture).observe(screen);document.addEventListener('fullscreenchange',measurePicture);
    refresh(true);ui.timer=setInterval(()=>{if(!document.hidden)refresh();},350);
  }
  // Temporary projection transaction inside this existing map owner. Never restores over a newer source/run.
  function beginPreparationProjection(isCurrent){if(typeof isCurrent!=='function'||!isCurrent())throw Error('current-source-preparation-required');const before={layout:JSON.parse(JSON.stringify(ui.layout)),displayedSides:{...ui.displayedSides},explicitFaces:JSON.parse(JSON.stringify(ui.explicitFaces)),ruleStates:JSON.parse(JSON.stringify(ui.ruleStates)),ruleMode:ui.ruleMode,face:ui.face,forcedFace:ui.forcedFace,ruleTokens:new Set(ui.ruleTokens)};let after=null,applied=false;
   const signature=()=>JSON.stringify({layout:ui.layout,displayedSides:ui.displayedSides,explicitFaces:ui.explicitFaces,ruleStates:ui.ruleStates,ruleMode:ui.ruleMode,face:ui.face,forcedFace:ui.forcedFace,tokens:[...ui.ruleTokens]});
   function rollback(){if(!applied||!isCurrent()||signature()!==after)return false;ui.layout=before.layout;ui.displayedSides=before.displayedSides;ui.explicitFaces=before.explicitFaces;ui.ruleStates=before.ruleStates;ui.ruleMode=before.ruleMode;ui.face=before.face;ui.forcedFace=before.forcedFace;ui.ruleTokens=before.ruleTokens;applied=false;saveMapSession();refresh(true);return true}
   return{apply(layout,states,token){if(applied||!isCurrent())throw Error('stale-map-preparation-transaction');try{setLayout(layout);if(!isCurrent())throw Error('source-changed-during-map-preparation');applyCardState(states,{mode:'verified-auto',token});applied=true;after=signature();if(!isCurrent())throw Error('source-changed-during-map-preparation');return true}catch(e){applied=true;after=signature();rollback();throw e}},rollback};}
  window.sceneMapDebug={preparationPortVersion:'core-map-preparation-v1',beginPreparationProjection,applyCardState,getLocationState,recordExplicitLocationFace,explicitFogMemoryVersion:'core-explicit-fog-v1',refresh:()=>refresh(true),setExpanded,setFace,setLayout,destroy,maps:CORE,icons:ICONS,referenceEdges,get state(){return {expanded:ui.expanded,presentationFold:presentationFold?{...presentationFold}:null,face:ui.face,ruleMode:ui.ruleMode,ruleStates:JSON.parse(JSON.stringify(ui.ruleStates)),context:ui.context,pending:ui.pending,lastActivation:ui.lastActivation,layout:JSON.parse(JSON.stringify(ui.layout)),displayedSides:{...ui.displayedSides},explicitFaces:JSON.parse(JSON.stringify(ui.explicitFaces))};}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
