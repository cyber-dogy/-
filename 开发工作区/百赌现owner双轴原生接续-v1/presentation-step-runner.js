'use strict';
(function(){
// Pure durable presentation queue. No DOM, audio, campaign-log, payment or entity API.
const clone=x=>JSON.parse(JSON.stringify(x));
const TYPES=new Set(['play','manual-paper-settlement','existing-source-branch-provider','offer-next-chapter','initial-location']);
const ACK=new Set(['native-ended','explicit-skip']);
function validatePlan(plan){
 if(!plan||plan.status!=='planned'||plan.physicalEffectsAllowed!==false||!Array.isArray(plan.steps)||plan.steps.length>128)throw Error('unsupported or unsafe presentation plan');
 for(const step of plan.steps){if(!TYPES.has(step.type))throw Error('unsupported presentation step');if(step.type==='play'&&typeof step.sceneId!=='string')throw Error('scene identity required');if(step.type==='existing-source-branch-provider'&&(typeof step.parentId!=='string'||typeof step.requiredRoute!=='boolean'))throw Error('source branch identity required');if(step.type==='offer-next-chapter'&&(step.autostart!==false||typeof step.chapter!=='string'||typeof step.campaign!=='string'))throw Error('chapter offer must not autostart');if(step.mechanicalMutation===true)throw Error('physical mutation forbidden');}
 for(const step of plan.steps)for(const axes of [step.axisBefore,step.axisAfter])if(axes)for(const [key,value]of Object.entries(axes))if(!['act','agenda'].includes(key)||!/^\d{5}[a-z]?:[AB]$/i.test(value))throw Error('invalid step axis');
 for(const axes of [plan.initialAxes,plan.next])if(axes)for(const key of ['act','agenda'])if(axes[key]!==undefined&&!/^\d{5}[a-z]?:[AB]$/i.test(axes[key]))throw Error('invalid axis identity');
 return true;
}
function create({contractRevision,storage,drive,now=()=>Date.now(),makeId=()=>String(Date.now())+'-'+Math.random().toString(36).slice(2)}={}){
 if(!/^[a-f0-9]{64}$/i.test(contractRevision||'')||typeof storage?.save!=='function'||typeof drive!=='function')throw Error('explicit contract, durable storage and driver required');
 let epoch=0,running=null;
 const fresh=()=>({version:1,contractRevision,runId:makeId(),serial:0,axisVersions:{act:0,agenda:0},axes:{act:null,agenda:null},initialized:false,terminal:false,resolution:null,pending:null,lastResult:null});
 function validateState(s){if(!s||s.version!==1||s.contractRevision!==contractRevision||typeof s.runId!=='string'||!Number.isSafeInteger(s.serial)||s.serial<0||!s.axes)throw Error('saved state needs review; original save retained');for(const k of ['act','agenda']){if(!s.axisVersions||!Number.isSafeInteger(s.axisVersions[k])||s.axisVersions[k]<0||!(s.axes[k]===null||/^\d{5}:[AB]$/.test(s.axes[k])))throw Error('invalid saved parallel axes; original save retained');}if(s.pending){const p=s.pending;validatePlan(p.plan);if(typeof p.id!=='string'||p.planJSON!==JSON.stringify(p.plan)||!Number.isInteger(p.cursor)||p.cursor<0||p.cursor>p.plan.steps.length||!Array.isArray(p.receipts)||p.receipts.length!==p.cursor)throw Error('invalid pending presentation; original save retained');for(let i=0;i<p.receipts.length;i++){const r=p.receipts[i],step=p.plan.steps[i];if(r.index!==i||r.stepType!==step.type||r.token!==p.id+':'+i)throw Error('invalid receipt chain');if(step.type==='manual-paper-settlement'||step.type==='offer-next-chapter'){if(r.disposition!=='explicit-paper-confirmation')throw Error('invalid confirmation receipt')}else if(!checkProof(step,r.proof).ok)throw Error('invalid playback receipt');}if(p.gate&&p.gate.token!==p.id+':'+p.cursor)throw Error('invalid gate identity');}return s;}
 const loaded=storage.load?.();let state=loaded?validateState(clone(loaded)):fresh();
 function setAxes(s,values){s.axisVersions=s.axisVersions||{act:0,agenda:0};for(const key of ['act','agenda'])if(values?.[key]&&s.axes[key]!==values[key]){s.axes[key]=values[key];s.axisVersions[key]=(s.axisVersions[key]||0)+1;}}
 function commit(change){const next=clone(state);change(next);validateState(next);storage.save(clone(next));state=next;return clone(state);}
 const receipt=(p,step,proof)=>({index:p.cursor,stepType:step.type,token:p.id+':'+p.cursor,at:now(),...proof});
 function stop(reason='stopped'){epoch++;const op=running;running=null;op?.controller.abort();return{status:reason,pending:clone(state.pending),physicalEffectsApplied:false};}
 function begin(plan){if(running||state.pending)return{status:'pending-exists'};validatePlan(plan);if(plan.expectedAxes&&Object.entries(plan.expectedAxes).some(([axis,id])=>state.axes[axis]!==id))return{status:'axis-mismatch'};if(state.terminal&&!plan.steps.every(s=>s.type==='offer-next-chapter'))return{status:'terminal'};commit(s=>{s.serial++;s.pending={id:s.runId+':'+s.serial,plan:clone(plan),planJSON:JSON.stringify(plan),cursor:0,receipts:[],gate:null};if(plan.initialAxes){setAxes(s,plan.initialAxes);s.initialized=true;}s.lastResult=null;});return{status:'pending-created',pending:clone(state.pending)};}
 function checkProof(step,proof){
  if(proof?.status!=='completed')return{ok:false,reason:proof?.status||'unresolved-driver'};
  if(step.type==='play')return{ok:proof.sceneId===step.sceneId&&ACK.has(proof.disposition),reason:'missing-explicit-playback-proof'};
  if(step.type==='existing-source-branch-provider')return{ok:proof.sourceParentId===step.parentId&&proof.route===step.requiredRoute&&ACK.has(proof.disposition),reason:'branch-route-or-proof-mismatch'};
  if(step.type==='initial-location')return{ok:proof.cardId===step.cardId&&(proof.disposition==='linkage-disabled'&&step.linkageMode==='off'||proof.disposition==='location-presented'&&proof.actualSetupConfirmed===true&&Object.values(step.sceneFaces||{}).includes(proof.sceneId)),reason:'initial-location-proof-mismatch'};
  return{ok:false,reason:'unsupported-driver-proof'};
 }
 function resume(){
  if(running)return running.promise;if(!state.pending)return Promise.resolve({status:'no-pending'});
  const op={epoch,controller:new AbortController()};running=op;
  op.promise=(async()=>{try{
   while(op.epoch===epoch&&state.pending){
    const pending=state.pending,step=pending.plan.steps[pending.cursor];
    if(!step){const final=clone(pending.plan.next||{});commit(s=>{setAxes(s,final);if(final.terminal){s.terminal=true;s.resolution=final.resolution||null;}s.lastResult={status:'completed',transactionId:pending.id,receipts:clone(pending.receipts),next:final};s.pending=null;});return{status:'completed',result:clone(state.lastResult)};}
    if(step.type==='manual-paper-settlement'||step.type==='offer-next-chapter'){
     if(!pending.gate)commit(s=>{s.pending.gate={token:pending.id+':'+pending.cursor,kind:step.type,step:clone(step),requiresExplicitConfirmation:true};});
     return{status:step.type==='offer-next-chapter'?'chapter-offer':'manual-required',gate:clone(state.pending.gate)};
    }
    if(step.axisBefore&&Object.entries(step.axisBefore).some(([key,value])=>state.axes[key]!==value))commit(s=>setAxes(s,step.axisBefore));
    const result=await drive(clone(step),{signal:op.controller.signal,runId:state.runId,transactionId:pending.id,stepIndex:pending.cursor,contractRevision});
    if(op.epoch!==epoch||state.pending?.id!==pending.id||state.pending.cursor!==pending.cursor)return{status:'cancelled-stale-callback'};
    const checked=checkProof(step,result);if(!checked.ok)return{status:'pending-driver',reason:checked.reason,pending:clone(state.pending)};
    commit(s=>{s.pending.receipts.push(receipt(s.pending,step,{disposition:result.disposition,sceneId:result.sceneId||null,sourceParentId:result.sourceParentId||null,route:result.route??null,proof:clone(result)}));setAxes(s,step.axisAfter);s.pending.cursor++;s.pending.gate=null;});
   }
   return{status:'cancelled'};
  }catch(error){return{status:'error-pending-retained',error:error.message,pending:clone(state.pending)}}finally{if(running===op)running=null;}})();
  return op.promise;
 }
 function confirm(token,{confirmed=false,sourceProof=null}={}){if(running)return{status:'busy'};const p=state.pending;if(!p?.gate||p.gate.token!==token)return{status:'stale-confirmation'};if(confirmed!==true)return{status:'not-confirmed'};const step=p.plan.steps[p.cursor];commit(s=>{s.pending.receipts.push(receipt(s.pending,step,{disposition:'explicit-paper-confirmation',sourceProof:clone(sourceProof),chapterOffer:step.type==='offer-next-chapter'?{campaign:step.campaign,chapter:step.chapter,autostart:false}:null}));s.pending.cursor++;s.pending.gate=null;});return{status:'confirmed',autostart:false};}
 function reset(){stop('newgame');const next=fresh();storage.save(clone(next));state=next;return clone(state);}
 function restoreAxes(values,{confirmed=false}={}){if(!confirmed||running||state.pending)return{status:'restore-blocked'};for(const key of ['act','agenda'])if(!/^\d{5}:[AB]$/.test(values?.[key]||''))return{status:'invalid-axis'};commit(s=>{setAxes(s,values);s.initialized=true;s.terminal=false;s.resolution=null;});return{status:'restored-without-presentation'};}
 return{begin,resume,confirm,stop,reset,restoreAxes,get epoch(){return epoch},get state(){return clone(state)},get busy(){return !!running},physicalEffectsAllowed:false};
}
const exported={create,validatePlan};if(typeof module==='object'&&module.exports)module.exports=exported;if(typeof window!=='undefined')window.PresentationStepRunner=exported;

})();
