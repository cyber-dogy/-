(function(g){'use strict';
const CH='the_house_always_wins',clone=x=>JSON.parse(JSON.stringify(x));
function plan(x){
 const blocked=reason=>({status:'blocked',reason});
 if(x.paperConfirmed!==true)return blocked('actual-paper-confirmation-required');
 if(typeof x.route!=='boolean')return blocked('bound-campaign-order-required');
 const axes=clone(x.axes||{}),steps=[],next={},play=(id,extra={})=>steps.push({type:'play',sceneId:id,...extra}),card=(id,face='flavor',extra={})=>play('web:card:'+id+':'+face,extra),manual=(cardId,gateId=null)=>steps.push({type:'manual-paper-settlement',cardId,gateId}),res=r=>play('web:scenario:'+CH+':resolution:'+r+':text');
 const terminal=r=>{res(r);manual('resolution:'+r);next.terminal=true;next.resolution=r;};
 const restaurant=()=>{card('02064','back_flavor',{axisBefore:{agenda:'02064:B'},mapGate:'restaurantRemoval'});manual('02064','restaurantRemoval');card('02065','flavor',{axisAfter:{agenda:'02065:A'}});};
 if(x.action==='start'){
  if(x.initialized||x.setupConfirmed!==true)return blocked('new-chapter-setup-required');
  play('web:scenario:'+CH+':step:prologue:text');card('02066');steps.push({type:'initial-location',cardId:'02070',linkageMode:'verified-auto',sceneFaces:{unrevealed:'room:dwl:02070:back_flavor',revealed:'room:dwl:02070:flavor'}});
  return{status:'planned',physicalEffectsAllowed:false,steps,initialAxes:{act:'02066:A',agenda:'02063:A'},routeBinding:clone(x.routeBinding)};
 }
 if(x.action==='continue-after-resolution'){
  if(!x.terminal||x.logsSettled!==true)return blocked('resolution-and-paper-logs-required');
  steps.push({type:'offer-next-chapter',campaign:'dwl',chapter:x.route?'armitages_fate':'extracurricular_activity',autostart:false});
 }else if(x.action==='no-resolution'){
  if(x.printedNoResolutionConfirmed!==true)return blocked('printed-no-resolution-required');res('no_resolution');terminal('R1');
 }else{
  const axis=x.action==='advance-act'?'act':x.action==='advance-agenda'?'agenda':null;if(!axis)return blocked('unknown-action');
  const value=axes[axis],id=value?.split(':')[0];if(!value?.endsWith(':A'))return blocked('current-axis-must-be-A');
  if(axis==='agenda'){
   if(!['02063','02064','02065'].includes(id))return blocked('unknown-agenda');
   if(!(x.trigger==='printed-doom-threshold'||id==='02063'&&x.trigger==='investigator-damaged-criminal'))return blocked('printed-agenda-trigger-required');
   if(id==='02063') {card(id,'back_flavor',{axisBefore:{agenda:id+':B'}});manual(id);if(x.route)restaurant();else card('02064','flavor',{axisAfter:{agenda:'02064:A'}});}
   else if(id==='02064')restaurant();
   else{card(id,'back_flavor',{axisBefore:{agenda:id+':B'}});terminal('R4');}
  }else if(id==='02066'){
   if(x.trigger!=='printed-clue-objective')return blocked('printed-clue-objective-required');
   card(id,'back_flavor',{axisBefore:{act:id+':B'},mapGate:'act1B'});manual(id,'act1B');card('02067','flavor',{axisAfter:{act:'02067:A'}});
  }else if(id==='02067'){
   if(x.trigger!=='vip-investigators-paid-clues')return blocked('VIP-actual-paying-investigators-required');
   steps.push({type:'existing-source-branch-provider',parentId:'web:card:02067:back_text',requiredRoute:x.route,axisBefore:{act:id+':B'},mapGate:'act2B'});manual(id,'act2B');const target=x.route?'02069':'02068';card(target,'flavor',{axisAfter:{act:target+':A'}});
  }else if(['02068','02069'].includes(id)){
   if(x.trigger!=='all-undefeated-investigators-resigned')return blocked('actual-resignation-required');
   if((id==='02069')!==x.route)return blocked('act3-source-route-conflict');
   if(typeof x.allyControllerResigned!=='boolean')return blocked('ally-controller-resignation-required');
   card(id,'back_flavor',{axisBefore:{act:id+':B'}});terminal(x.allyControllerResigned?(x.route?'R3':'R2'):'R1');
  }else return blocked('unknown-act');
 }
 return{status:'planned',physicalEffectsAllowed:false,steps,next,expectedAxes:axes,routeBinding:clone(x.routeBinding)};
}
const api={plan};if(typeof module==='object'&&module.exports)module.exports=api;g.HouseChapterPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
