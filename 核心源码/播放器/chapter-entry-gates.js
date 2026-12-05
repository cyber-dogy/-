/* Trusted pre-entry arbitration only. No Audio, axes, setup facts or storage. */
(function(g){'use strict';const promise=x=>x&&typeof x.then==='function';
function create({describeScene,getQueueToken,events,onWait,onRelease}={}){
 if(typeof describeScene!=='function'||typeof getQueueToken!=='function')throw Error('actual director read ports required');const gates=new Map();let serial=0,revision=0,active=null;
 const signature=ids=>JSON.stringify(ids.map(id=>{const s=describeScene(id);return s?{id:s.id,campaign:s.campaign,chapter:s.chapter,kind:s.kind,text:s.text}:null}));
 function invalidate(reason='entry-cancelled'){const a=active;active=null;if(a){a.controller.abort(reason);a.detach?.();if(a.waitHandle){onRelease?.(a.waitHandle,reason);a.waitHandle=null;}}}
 function register(key,value){const fn=typeof value==='function'?value:value?.check,match=typeof value==='function'?()=>true:value?.matches;if(!key||typeof fn!=='function'||typeof match!=='function')throw Error('trusted gate check/matches required');const item={fn,match};gates.set(key,item);revision++;invalidate('entry-gates-changed');return()=>{if(gates.get(key)!==item)return;gates.delete(key);revision++;invalidate('entry-gate-released');};}
 function before(kind,ids,options={}){
  invalidate('new-source-entry');const a={id:++serial,kind,ids:[...ids],options:Object.freeze({...options}),revision,queueToken:getQueueToken(),controller:new AbortController(),proofs:[],redirects:new Set(),signature:null,detach:null};active=a;a.signature=signature(a.ids);
  const current=()=>active===a&&!a.controller.signal.aborted&&revision===a.revision&&getQueueToken()===a.queueToken&&signature(a.ids)===a.signature;
  const close=result=>{if(active===a){active=null;a.detach?.();if(result.status!=='allowed')a.controller.abort(result.status);if(a.waitHandle){onRelease?.(a.waitHandle,result.status);a.waitHandle=null;}}return result;};
  const reject=(status,extra={})=>close({status,ids:[...a.ids],entryRequestId:a.id,...extra});
  if(!a.ids.length||a.ids.some(id=>!describeScene(id)))return reject('missing-source-entry');
  const settle=()=>{if(!current())return reject('stale-pre-entry-ticket');return{status:'allowed',ids:[...a.ids],entryRequestId:a.id,commit(composed){if(!current()||a.proofs.some(fn=>{try{return fn(composed)!==true}catch{return true}})){reject('stale-pre-entry-proof');return false;}close({status:'allowed'});return true;},abort:()=>reject('pre-entry-cancelled')};};
  const changed=()=>{if(active===a&&!current())invalidate('source-queue-changed');};const fresh=()=>{if(active===a)invalidate('new-game');};events?.addEventListener('companion:sequence-settled',changed);events?.addEventListener('companion:newgame',fresh);a.detach=()=>{events?.removeEventListener('companion:sequence-settled',changed);events?.removeEventListener('companion:newgame',fresh);};
  const entries=[...gates.entries()];
  function request(){const first=describeScene(a.ids[0]);return Object.freeze({kind:a.kind,ids:Object.freeze([...a.ids]),id:a.ids[0],scene:first?Object.freeze({id:first.id,campaign:first.campaign,chapter:first.chapter,kind:first.kind}):null,options:a.options,entryRequestId:a.id,signal:a.controller.signal,isCurrent:current});}
  function consume(result,index){if(!current())return reject('stale-pre-entry-ticket');if(result==null||result.status==='not-applicable')return run(index+1);if(result.status!=='allowed')return reject(result.status||'preparation-required',{gateResult:result});const validate=result.validate||result.isCurrent;if(typeof validate!=='function')return reject('pre-entry-proof-required');try{if(validate()!==true)return reject('stale-owner-preparation-proof')}catch{return reject('stale-owner-preparation-proof')};a.proofs.push(validate);
   if(result.redirectSceneId&&result.redirectSceneId!==a.ids[0]){const target=describeScene(result.redirectSceneId),from=describeScene(a.ids[0]);if(a.kind!=='branch'||a.ids.length!==1||!target||target.campaign!==from?.campaign||target.chapter!==from?.chapter||target.kind!=='story')return reject('invalid-source-entry-redirect');const key=target.id;if(a.redirects.has(key)||a.redirects.size>=2)return reject('source-entry-redirect-loop');a.redirects.add(a.ids[0]);a.ids=[target.id];a.signature=signature(a.ids);return run(0);}
   return run(index+1);
  }
  function run(index){if(!current())return reject('stale-pre-entry-ticket');if(index>=entries.length)return settle();const[key,item]=entries[index],r=request();let matched,value;try{matched=item.match(r);if(promise(matched))return reject('async-entry-match-not-supported');if(!matched)return run(index+1);value=item.fn(r);}catch(e){return reject('pre-entry-gate-error',{gate:key,reason:String(e.message||e)});}if(promise(value)&&!a.waitHandle){try{a.waitHandle=onWait?.(r)||null;}catch(e){return reject('transport-hold-failed',{reason:String(e.message||e)});}}return promise(value)?Promise.resolve(value).then(x=>consume(x,index),e=>reject(a.controller.signal.aborted?'stale-pre-entry-ticket':'pre-entry-gate-error',{gate:key,reason:String(e.message||e)})):consume(value,index);}
  return run(0);
 }
 return Object.freeze({register,before,cancel:invalidate,has:key=>key?gates.has(key):gates.size>0,status:()=>({gates:[...gates.keys()],revision,active:active?{entryRequestId:active.id,kind:active.kind,ids:[...active.ids]}:null}),createsMedia:false,ownsSetupFacts:false});
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.ChapterEntryGates=api;
})(typeof window!=='undefined'?window:globalThis);
