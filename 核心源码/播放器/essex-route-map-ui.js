/* Decorate the existing seven buttons; the original provider owns every click and fact. */
(()=>{'use strict';if(window.EssexRouteMapUI)return;
const debug=window.dwlEssexMapDebug,provider=debug?.provider;
if(!provider?.render||!provider.onContext)throw Error((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[0])));
const parentRender=provider.render,parentContext=provider.onContext;
let lastFocus=null,first=true;
// Media-only decoration. Read the current actual selected pack capability on EVERY render.
const continuousTrainAsset={"path":"扩展内容包/02-敦威治遗产/图片/地图/map_essex_neutral_train_v1.png","sha256":"0a0e4b12b2f69a9430fee4bf48f4d01b9f533bf05fe61391e65ae0afac47f4be","size":3127952},continuousTrainSlots=['car1','car2','car3','car4','car5','car6','engine'];
function continuousTrainReady(){
 const boot=window.AH_NATIVE_BOOT_STATUS;
 if(boot?.active===true&&boot.campaign==='dwl'&&boot.artCapabilities?.dwl_essex_continuous_train===true)return true;
 if(Object.hasOwn(window,'AH_NATIVE_BOOT_STATUS')||window.AHStore||window.AHPacks||window.AHLocalPacks||window.AHNativeDataPolicy)return false;
 const raw=window.AH_RAW_LOCAL_ESSEX_ART_MEDIA;
 return raw?.schema==='verified-local-essex-map/1'&&raw.path===continuousTrainAsset.path&&raw.sha256===continuousTrainAsset.sha256&&raw.size===continuousTrainAsset.size;
}
function decorateContinuousTrain(list,buttons){
 if(!continuousTrainReady()||buttons.length!==7||buttons.some((b,i)=>b.dataset.slotKey!==continuousTrainSlots[i]))return;
 const actual=debug.state?.slots;if(!actual||continuousTrainSlots.some(k=>!['inPlay','removed','victory'].includes(actual[k]?.disposition)))return;
 const img=document.createElement('img');img.className='essex-continuous-train-art';img.alt='六节车厢与右侧车头的连续示意；不显示未知内部';img.draggable=false;img.setAttribute('aria-hidden','true');
 const stops=['#000 0%'];
 for(let i=0;i<7;i++){
  const value=actual[continuousTrainSlots[i]].disposition;buttons[i].dataset.essexDisposition=value;
  if(value==='inPlay')continue;
  let end=i;while(end+1<7&&actual[continuousTrainSlots[end+1]].disposition!=='inPlay')end++;
  const left=i/7*100,right=(end+1)/7*100;
  stops.push('#000 '+left+'%','rgba(0,0,0,.035) '+(left+1)+'%','rgba(0,0,0,.035) '+(right-1)+'%','#000 '+right+'%');
  for(let j=i+1;j<=end;j++)buttons[j].dataset.essexDisposition=actual[continuousTrainSlots[j]].disposition;
  i=end;
 }
 stops.push('#000 100%');const mask='linear-gradient(to right,'+stops.join(',')+')';img.style.maskImage=mask;img.style.webkitMaskImage=mask;
 img.addEventListener('error',()=>{list.classList.remove('essex-has-continuous-art');img.remove();},{once:true});
 list.classList.add('essex-has-continuous-art');list.prepend(img);img.src=continuousTrainAsset.path;
}

provider.onContext=function(...args){const result=parentContext.apply(this,args),focus=debug.runtime?.state?.hold?.slotKey||null,changed=focus!==lastFocus||first;lastFocus=focus;first=false;return result||changed;};
provider.render=function(body,api){
 parentRender.call(this,body,api);
 const list=body.querySelector((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[1])));if(!list)return;
 const buttons=Array.from(list.querySelectorAll('button[data-slot-key]'));
 if(!buttons.length)return;
 list.classList.add('essex-track-list');
 const ns=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[2])),svg=document.createElementNS(ns,'svg');
 svg.classList.add('essex-track-links');svg.setAttribute('viewBox','0 0 700 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const defs=document.createElementNS(ns,'defs'),marker=document.createElementNS(ns,'marker');
 marker.id='essex-route-arrow';marker.setAttribute('viewBox','0 0 10 10');marker.setAttribute('refX','5');marker.setAttribute('refY','5');marker.setAttribute('markerWidth','4.5');marker.setAttribute('markerHeight','4.5');marker.setAttribute('orient','auto-start-reverse');
 const head=document.createElementNS(ns,'path');head.setAttribute('d','M1 1L9 5L1 9');marker.append(head);defs.append(marker);svg.append(defs);
 for(let i=0;i<6;i++){
  const left=buttons[i],right=buttons[i+1];
  if(!left||!right||left.disabled||right.disabled)continue;
  const line=document.createElementNS(ns,'line');line.setAttribute('x1',String(88+i*100));line.setAttribute('x2',String(112+i*100));line.setAttribute('y1','53');line.setAttribute('y2','53');line.setAttribute('marker-start','url(#essex-route-arrow)');line.setAttribute('marker-end','url(#essex-route-arrow)');svg.append(line);
 }
 const focus=debug.runtime?.state?.hold?.slotKey||null;
 for(const button of buttons){
  const key=button.dataset.slotKey,label=button.getAttribute('aria-label')||button.textContent;
  const detail=label.split('·').slice(1).join('·').trim(),number=key==='engine'?(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[3])):key.replace(/^car/,'');
  const index=document.createElement('span'),name=document.createElement('span');index.className='essex-slot-index';name.className='essex-slot-name';index.textContent=number;name.textContent=detail===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[4]))?(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[5])):detail===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[6]))?(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[7])):detail;
  button.replaceChildren(index,name);button.title=label;button.setAttribute('aria-pressed',String(key===focus));button.classList.toggle('is-current',key===focus);button.classList.toggle('is-unrevealed',detail===(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_635316bef1641781[8])));
 }
 list.prepend(svg);
 decorateContinuousTrain(list,buttons);
};
window.EssexRouteMapUI=Object.freeze({version:1,provider,newMapOwner:false,changesFacts:false,createsTimers:false,slotOrder:['car1','car2','car3','car4','car5','car6','engine']});
window.sceneMapDebug?.refresh?.();
})();
