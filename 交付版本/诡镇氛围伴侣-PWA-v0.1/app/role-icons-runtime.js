(()=>{
 const icons=window.CORE_ROLE_ICONS||{};
 function imageFor(id){const data=icons[id];if(!data)return null;const img=document.createElement('img');img.className='cast-role-icon';img.src=data.src;img.alt='';img.title=data.kind==='class'?'调查员职业 · '+data.key:'遭遇组 · '+data.key;img.setAttribute('aria-hidden','true');return img}
 function decorate(){
  if(document.hidden)return;
  if(window.sessionCastDebug?.state?.version!==2)for(const label of document.querySelectorAll('.session-cast-team-option')){if(label.querySelector('.cast-role-icon'))continue;const id=label.querySelector('input')?.value,im=imageFor(id);if(im)label.insertBefore(im,label.querySelector('span'))}
  if(window.sessionCastDebug?.state?.version!==2)for(const b of document.querySelectorAll('[data-cast-action=focus]'))if(!b.querySelector('.cast-role-icon')){const im=imageFor(b.dataset.investigator);if(im)b.prepend(im)}
  if(window.sessionCastDebug?.state?.version!==2)for(const row of document.querySelectorAll('.session-cast-occupant'))if(!row.querySelector('.cast-role-icon')){const im=imageFor(row.dataset.assetId);if(im)row.prepend(im)}
  const state=window.sessionCastDebug?.state,map=window.sceneMapDebug?.state;if(!state||!map)return;
  const definition=window.sceneMapDebug.maps[map.context?.chapter];
  for(const node of document.querySelectorAll('.scene-map-art .scene-map-hotspot')){
   const def=definition?.nodes.find(n=>n.key===node.dataset.nodeKey);if(!def)continue;let card=def.cards[0];if(def.slot!==undefined)card=map.layout.forest[def.slot];if(['downtown','south'].includes(def.key))card=map.layout[def.key]||card;
   const ids=state.team.filter(id=>state.positions[id]?.locationKey==='core:'+card);for(const actor of state.occupants)if(actor.locationKey==='core:'+card)ids.push(actor.assetId);
   const signature=ids.join('|');let strip=node.querySelector('.scene-map-cast-markers');if(strip?.dataset.signature===signature)continue;strip?.remove();if(!ids.length)continue;
   strip=document.createElement('span');strip.className='scene-map-cast-markers';strip.dataset.signature=signature;for(const id of ids.slice(0,5)){const im=imageFor(id);if(im)strip.append(im)}node.append(strip);
  }
 }
 document.addEventListener('companion:castchange',decorate);setInterval(decorate,650);decorate();
})();
