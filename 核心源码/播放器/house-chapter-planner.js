(function(g){'use strict';
const CH='the_house_always_wins',clone=x=>JSON.parse(JSON.stringify(x));
function plan(x){
 const blocked=reason=>({status:'blocked',reason});
 if(x.paperConfirmed!==true)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[0])));
 if(typeof x.route!=='boolean')return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[1])));
 const axes=clone(x.axes||{}),steps=[],next={},play=(id,extra={})=>steps.push({type:'play',sceneId:id,...extra}),card=(id,face='flavor',extra={})=>play('web:card:'+id+':'+face,extra),manual=(cardId,gateId=null)=>steps.push({type:'manual-paper-settlement',cardId,gateId}),res=r=>play('web:scenario:'+CH+':resolution:'+r+':text');
 const terminal=r=>{res(r);manual('resolution:'+r);next.terminal=true;next.resolution=r;};
 const restaurant=()=>{card('02064','back_flavor',(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[2])));manual('02064','restaurantRemoval');card('02065','flavor',{axisAfter:{agenda:'02065:A'}});};
 if(x.action==='start'){
  if(x.initialized||x.setupConfirmed!==true)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[3])));
  play('web:scenario:'+CH+':step:prologue:text');card('02066');steps.push((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[4])));
  return{status:'planned',physicalEffectsAllowed:false,steps,initialAxes:{act:'02066:A',agenda:'02063:A'},routeBinding:clone(x.routeBinding)};
 }
 if(x.action===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[5]))){
  if(!x.terminal||x.logsSettled!==true)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[6])));
  steps.push({type:'offer-next-chapter',campaign:'dwl',chapter:x.route?'armitages_fate':(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[7])),autostart:false});
 }else if(x.action==='no-resolution'){
  if(x.printedNoResolutionConfirmed!==true)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[8])));res('no_resolution');terminal('R1');
 }else{
  const axis=x.action==='advance-act'?'act':x.action==='advance-agenda'?'agenda':null;if(!axis)return blocked('unknown-action');
  const value=axes[axis],id=value?.split(':')[0];if(!value?.endsWith(':A'))return blocked('current-axis-must-be-A');
  if(axis==='agenda'){
   if(!['02063','02064','02065'].includes(id))return blocked('unknown-agenda');
   if(!(x.trigger==='printed-doom-threshold'||id==='02063'&&x.trigger===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[9]))))return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[10])));
   if(id==='02063') {card(id,'back_flavor',{axisBefore:{agenda:id+':B'}});manual(id);if(x.route)restaurant();else card('02064','flavor',{axisAfter:{agenda:'02064:A'}});}
   else if(id==='02064')restaurant();
   else{card(id,'back_flavor',{axisBefore:{agenda:id+':B'}});terminal('R4');}
  }else if(id==='02066'){
   if(x.trigger!=='printed-clue-objective')return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[11])));
   card(id,'back_flavor',{axisBefore:{act:id+':B'},mapGate:'act1B'});manual(id,'act1B');card('02067','flavor',{axisAfter:{act:'02067:A'}});
  }else if(id==='02067'){
   if(x.trigger!==(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[12])))return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[13])));
   steps.push({type:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[14])),parentId:(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[15])),requiredRoute:x.route,axisBefore:{act:id+':B'},mapGate:'act2B'});manual(id,'act2B');const target=x.route?'02069':'02068';card(target,'flavor',{axisAfter:{act:target+':A'}});
  }else if(['02068','02069'].includes(id)){
   if(x.trigger!==(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[16])))return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[17])));
   if((id==='02069')!==x.route)return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[18])));
   if(typeof x.allyControllerResigned!=='boolean')return blocked((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_0b9b4e131b13d047[19])));
   card(id,'back_flavor',{axisBefore:{act:id+':B'}});terminal(x.allyControllerResigned?(x.route?'R3':'R2'):'R1');
  }else return blocked('unknown-act');
 }
 return{status:'planned',physicalEffectsAllowed:false,steps,next,expectedAxes:axes,routeBinding:clone(x.routeBinding)};
}
const api={plan};if(typeof module==='object'&&module.exports)module.exports=api;g.HouseChapterPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
