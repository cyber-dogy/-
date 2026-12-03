/* Original PTC Curtain Call: physical facts only; playback cannot write this state. */
(function(g){'use strict';
const D=typeof module==='object'&&module.exports?require('./ptc-curtain-data.js'):g.PTCCurtainMapData;
if(!D)throw Error('PTC map data required');
const clone=x=>JSON.parse(JSON.stringify(x)),keys=new Set(D.nodes.map(n=>n.key)),byKey=k=>D.nodes.find(n=>n.key===k);
function blank(runId){if(typeof runId!=='string'||!runId||runId.length>160)throw Error('explicit run context required');return {version:1,campaignId:D.campaignId,chapterId:D.chapterId,runId,confirmed:false,stage:'act1',facts:{act1bResolved:false,lobbyRevealResolved:false,backstageRevealResolved:false},locations:Object.fromEntries(D.nodes.map(n=>[n.key,{inPlay:!!n.fixedCardId,revealed:false,cardId:n.fixedCardId||null,entryReason:null}]))};}
function validate(s){
 const e=[];if(!s||s.version!==1||s.campaignId!==D.campaignId||s.chapterId!==D.chapterId||typeof s.runId!=='string'||!s.runId||s.runId.length>160)return ['context'];
 if(typeof s.confirmed!=='boolean'||!['act1','act2','act3','ended'].includes(s.stage)||!s.locations||!s.facts)return ['schema'];
 for(const f of ['act1bResolved','lobbyRevealResolved','backstageRevealResolved'])if(typeof s.facts[f]!=='boolean')e.push('fact:'+f);
 if(['act2','act3'].includes(s.stage)&&!s.facts.act1bResolved)e.push('act1b-required');
 if(s.stage==='act1'&&s.facts.act1bResolved)e.push('act1b-stage');
 for(const k of Object.keys(s.locations))if(!keys.has(k))e.push('unknown-slot');
 const seen=new Set(),counts={act1b:0,lobby:0,backstage:0};
 for(const n of D.nodes){
  const v=s.locations[n.key];if(!v||typeof v.inPlay!=='boolean'||typeof v.revealed!=='boolean'){e.push('slot:'+n.key);continue;}
  if(!v.inPlay&&v.revealed)e.push('out-of-play-reveal:'+n.key);
  if(n.fixedCardId){if(v.cardId!==n.fixedCardId||v.entryReason!==null)e.push('fixed-card:'+n.key);}
  else {
   if(v.cardId!==null&&!D.pools[n.pool].includes(v.cardId))e.push('wrong-pool:'+n.key);
   if(v.revealed&&!v.cardId)e.push('unknown-front:'+n.key);
   if(v.inPlay){
    if(!s.confirmed)e.push('setup-required');
    if(!['act1b','hub-reveal'].includes(v.entryReason))e.push('entry-reason:'+n.key);
    if(v.entryReason==='act1b'){counts.act1b++;if(!s.facts.act1bResolved)e.push('act1b-required');}
    if(v.entryReason==='hub-reveal'){counts[n.pool]++;if(!s.facts[n.pool+'RevealResolved'])e.push('hub-required:'+n.key);}
   }
  }
  if(v.cardId){if(seen.has(v.cardId))e.push('duplicate-card');seen.add(v.cardId);}
 }
 if(counts.act1b>1)e.push('act1b-max-one');
 for(const p of ['lobby','backstage'])if(counts[p]>2)e.push('hub-max-two:'+p);
 return e;
}
function assert(s){const e=validate(s);if(e.length)throw Error(e.join(', '));return s;}
function commit(current,draft,proof){assert(current);if(proof?.runId!==current.runId||proof?.source!=='explicit-user-table-facts'||draft?.runId!==current.runId)throw Error('physical proof/context required');assert(draft);return clone(draft);}
function view(s,key){
 assert(s);const n=byKey(key),v=s.locations[key];if(!n)return null;
 const cid=v.cardId||(n.pool?n.representativeBackCardId:n.fixedCardId),c=D.cards[cid],face=v.revealed?'front':'back';
 return {key,label:n.pool&&!v.revealed?n.label:c?.name||n.label,inPlay:s.confirmed&&v.inPlay,revealed:v.revealed,cardId:n.pool&&!v.revealed?null:v.cardId,face,rule:c?.[face+'Rule']||'',flavor:c?.[face+'Flavor']||'',x:n.x,y:n.y};
}
function publicState(s){assert(s);return {version:1,campaignId:s.campaignId,chapterId:s.chapterId,runId:s.runId,confirmed:s.confirmed,stage:s.stage,nodes:D.nodes.filter(n=>n.fixedCardId||s.confirmed&&s.locations[n.key].inPlay).map(n=>view(s,n.key)),arcs:graph(s)};}
function graph(s){
 assert(s);if(!s.confirmed)return [];
 const nodes=D.nodes.filter(n=>s.locations[n.key].inPlay),arcs=[];
 for(const a of nodes)for(const b of nodes){
  if(a===b)continue;
  const av=s.locations[a.key],bv=s.locations[b.key],ac=D.cards[av.cardId||a.representativeBackCardId],bc=D.cards[bv.cardId||b.representativeBackCardId];
  if(ac.out[av.revealed?'front':'back'].includes(bc.own))arcs.push({from:a.key,to:b.key,source:'verified-actual-card-symbols-current-face'});
 }
 return arcs;
}
function groupedEdges(s){
 const arcs=graph(s),seen=new Set(),out=[];
 for(const e of arcs){const tag=[e.from,e.to].sort().join('--');if(seen.has(tag))continue;seen.add(tag);out.push({a:e.from,b:e.to,ab:true,ba:arcs.some(x=>x.from===e.to&&x.to===e.from),source:e.source});}
 return out;
}
function intent(s,key){
 assert(s);const n=byKey(key),v=n&&s.locations[key];
 if(!n||!s.confirmed||s.stage==='ended'||!v.inPlay)return null;
 const side=v.revealed?'flavor':'back_flavor',cid=v.cardId||n.representativeBackCardId;
 return {campaignId:s.campaignId,chapterId:s.chapterId,runId:s.runId,nodeKey:key,actualCardId:n.pool&&!v.revealed?null:v.cardId,sceneId:'room:ptc:'+cid+':'+side,side,representativeCommonBack:!!n.pool&&!v.revealed,automatic:false};
}
function facts(s,id){
 assert(s);if(!s.confirmed)return undefined;
 const n=D.nodes.find(n=>s.locations[n.key].cardId===id);if(n){const v=s.locations[n.key];return {inPlay:v.inPlay,revealed:v.revealed,manual:true,runId:s.runId,chapterId:s.chapterId};}
 // An unknown physical card in play could be this id: do not falsely declare it absent.
 const pool=Object.keys(D.pools).find(p=>D.pools[p].includes(id));
 if(pool&&D.nodes.some(n=>n.pool===pool&&s.locations[n.key].inPlay&&!s.locations[n.key].cardId))return undefined;
 return D.cards[id]?{inPlay:false,revealed:false,manual:true,runId:s.runId,chapterId:s.chapterId}:undefined;
}
const api={blank,validate,assert,clone,commit,view,publicState,graph,groupedEdges,intent,facts};
if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.PTCCurtainMapState=api;
})(typeof window!=='undefined'?window:globalThis);

