/* Decorate the existing seven buttons; the original provider owns every click and fact. */
(()=>{'use strict';if(window.EssexRouteMapUI)return;
const debug=window.dwlEssexMapDebug,provider=debug?.provider;
if(!provider?.render||!provider.onContext)throw Error('existing-Essex-map-provider-required');
const parentRender=provider.render,parentContext=provider.onContext;
let lastFocus=null,first=true;
provider.onContext=function(...args){const result=parentContext.apply(this,args),focus=debug.runtime?.state?.hold?.slotKey||null,changed=focus!==lastFocus||first;lastFocus=focus;first=false;return result||changed;};
provider.render=function(body,api){
 parentRender.call(this,body,api);
 const list=body.querySelector('.scene-map-location-list');if(!list)return;
 const buttons=Array.from(list.querySelectorAll('button[data-slot-key]'));
 if(!buttons.length)return;
 list.classList.add('essex-track-list');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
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
  const detail=label.split('·').slice(1).join('·').trim(),number=key==='engine'?'车头':key.replace(/^car/,'');
  const index=document.createElement('span'),name=document.createElement('span');index.className='essex-slot-index';name.className='essex-slot-name';index.textContent=number;name.textContent=detail==='未揭示'?'迷雾':detail==='已移出'?'移出':detail;
  button.replaceChildren(index,name);button.title=label;button.setAttribute('aria-pressed',String(key===focus));button.classList.toggle('is-current',key===focus);button.classList.toggle('is-unrevealed',detail==='未揭示');
 }
 list.prepend(svg);
};
window.EssexRouteMapUI=Object.freeze({version:1,provider,newMapOwner:false,changesFacts:false,createsTimers:false,slotOrder:['car1','car2','car3','car4','car5','car6','engine']});
window.sceneMapDebug?.refresh?.();
})();
