'use strict';
(()=>{
 const base='扩展内容包/01-狂热之夜/声音/环境/';
 const definitions={
  study_quiet:{label:'书房 · 无钟摆静室',file:'书房-无钟摆静室.mp3',gain:.8},
  attic_wood:{label:'阁楼 · 木结构轻响',file:'阁楼-木结构轻响.mp3',gain:1},
  cellar_drips:{label:'地窖 · 零星滴水',file:'地窖-零星滴水.mp3',gain:1},
  city_distant:{label:'城区 · 远处人声',file:'城区-远处人声.mp3',gain:.8},
  graveyard_wind:{label:'墓地 · 低风远林',file:'墓地-低风远林.mp3',gain:.9},
  forest_ne:{label:'密林 · 东北美夜色',file:'密林-东北美夜色.mp3',gain:.7},
  ritual_cavern:{label:'仪式 · 空旷穴室',file:'仪式-空旷穴室.mp3',gain:.9},
  library_quiet:{label:'图书馆 · 低声静室',file:'图书馆-低声静室.mp3',gain:.8},
  rain:{label:'零星窗外小雨',file:'零星窗外小雨-v3.mp3',gain:1},
  fire:{label:'轻柔柴火',file:'轻柔柴火-v2.mp3',gain:1}
 };
 const aliases={wind:'graveyard_wind',drone:'ritual_cavern',quiet:'study_quiet',forest:'forest_ne',library:'library_quiet',cellar:'cellar_drips',attic:'attic_wood',city:'city_distant',graveyard:'graveyard_wind'};
 window.AMBIENT_PRESETS=Object.fromEntries(Object.entries(definitions).map(([id,value])=>[id,{id,...value,src:base+value.file}]));
 window.resolveAmbientPreset=id=>window.AMBIENT_PRESETS[aliases[id]||id]||null;
 window.ambientPresetOptions=()=>[{id:'none',label:'安静'},...Object.values(window.AMBIENT_PRESETS).map(({id,label})=>({id,label}))];
 const rooms={study:'study_quiet',street:'city_distant',forest:'forest_ne',crypt:'cellar_drips'};
 const cardPresets={111:'study_quiet',112:'study_quiet',113:'attic_wood',114:'cellar_drips',115:'fire',
  124:'study_quiet',125:'city_distant',126:'city_distant',127:'city_distant',128:'library_quiet',129:'library_quiet',
  130:'city_distant',131:'city_distant',132:'city_distant',133:'graveyard_wind',134:'city_distant',
  149:'forest_ne',150:'forest_ne',151:'forest_ne',152:'forest_ne',153:'forest_ne',154:'forest_ne',155:'forest_ne',156:'ritual_cavern'};
 window.sceneAmbientAuto=(scene,options={})=>{
  if(options.explicit!=null)return window.resolveAmbientPreset(options.explicit)?.id||'none';
  if(!scene)return'none';
  // Never apply a summer insect field to other campaigns merely due to a generic forest illustration.
  if(scene.campaign&&!['core','*'].includes(scene.campaign))return window.resolveAmbientPreset(scene.ambient)?.id||'none';
  const room=String(scene.id||'').match(/^room:([^:]+)/);if(room&&rooms[room[1]])return rooms[room[1]];
  const card=String(scene.id||scene.pointer||'').match(/(?:card:|\b)01(\d{3})(?::|\b)/);
  if(card){const number=Number(card[1]);if(cardPresets[number])return cardPresets[number]}
  const image=String(options.backgroundAssetId||scene.backgroundAssetId||scene.image||scene.art||'');
  if(/graveyard/.test(image))return'graveyard_wind';
  if(/attic/.test(image))return'attic_wood';
  if(/cellar|crypt/.test(image))return'cellar_drips';
  if(/ritual|cave/.test(image))return'ritual_cavern';
  if(/library|university/.test(image))return'library_quiet';
  if(/heat|civic|street_brawl|street/.test(image))return'city_distant';
  if(/forest|bridge/.test(image))return'forest_ne';
  if(scene.chapter==='torch')return'study_quiet';
  if(scene.chapter==='arkham')return'city_distant';
  if(scene.chapter==='tentacles')return'forest_ne';
  return window.resolveAmbientPreset(scene.ambient)?.id||'study_quiet';
 };
})();
