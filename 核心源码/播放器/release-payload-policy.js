/* Trusted application policy; payload JSON is data only. No player globals or DOM. */
'use strict';
(()=>{
 const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 function safePath(p){if(typeof p!=='string'||!p||p.length>2048||/[\u0000-\u001f?#]/.test(p))return false;let q;try{q=decodeURIComponent(p).replaceAll('\\','/')}catch{return false}return !/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(q)&&!q.split('/').some(x=>x==='..'||x==='.')&&!q.includes('//')}
 const owned=k=>typeof k==='string'&&/^(?:owned|role|role-candidate|museum-v2-continuous|essex-actual|essex-continuous|epilogue-fixed-whole|role-fixed-opening|role-fixed-essex|role-fixed-extra|role-fixed-house|role-fixed-museum):[\w.-]+(?::[\w.-]+)*$/.test(k);
 let baseOwnership={},baseOwnershipReady=false;
 function validate(payload,manifest,ownership=baseOwnership){
  const errors=[];const bad=t=>errors.push(t),walk=(x,depth=0)=>{if(depth>32){bad('object nesting limit');return}if(x&&typeof x==='object')for(const[k,v]of Object.entries(x)){if(['__proto__','constructor','prototype'].includes(k))bad('reserved object key');walk(v,depth+1)}};
  try{
   if(!plain(payload)||payload.schemaVersion!==1||!plain(payload.data))return{ok:false,errors:['schemaVersion1/data object required']};if(!plain(manifest)||manifest.schemaVersion!==1)return{ok:false,errors:['manifest schemaVersion1 required']};walk(payload);walk(manifest);
   const packId=manifest.id||manifest.packId;if(typeof packId!=='string'||payload.packId!==packId)bad('packId mismatch');
   const campaigns=manifest.campaignIds||(manifest.campaignId?[manifest.campaignId]:[]);if(!Array.isArray(campaigns)||!campaigns.length||campaigns.some(c=>typeof c!=='string'||c==='core'||c==='*'))return{ok:false,errors:['payload must target explicit noncore campaigns']};
   if(!Array.isArray(payload.campaignIds)||JSON.stringify([...payload.campaignIds].sort())!==JSON.stringify([...campaigns].sort()))bad('campaign scope mismatch');const scope=new Set(campaigns),p=payload.data;
   const fields=['scenes','images','voices','artOptions','campaigns','director','storyboard','generatedNarration','roleNarration','campaignCardHints'];for(const key of Object.keys(p))if(!fields.includes(key))bad('unsupported field '+key);
   if(!Array.isArray(manifest.files))bad('manifest files required');const files=new Set();for(const f of manifest.files||[]){if(!plain(f)||!safePath(f.path)||!Number.isSafeInteger(f.size)||f.size<0||!/^[a-f0-9]{64}$/i.test(f.sha256||''))bad('invalid manifest file');else files.add(f.path)}
   const media=(path,label)=>{if(!safePath(path))bad('unsafe media '+label);else if(!files.has(path))bad('media not in manifest.files '+label)};
   const ownScenes=new Map();if(!Array.isArray(p.scenes)||!p.scenes.length)bad('complete scenes required');for(const s of p.scenes||[]){if(!plain(s)||typeof s.id!=='string'||!scope.has(s.campaign)||typeof s.chapter!=='string'||typeof s.text!=='string'||!Array.isArray(s.units)){bad('invalid scene scope/shape');continue}if(ownScenes.has(s.id))bad('duplicate scene '+s.id);const prior=ownership.scenes?.[s.id];if(prior&&!scope.has(prior))bad('scene ownership '+s.id);if(s.id.startsWith('room:core:')||/^web:card:01\d{3}:/.test(s.id)||/^web:scenario:(?:core_prologue|torch|arkham|tentacles):/.test(s.id))bad('core scene namespace');if(s.voice)bad('scene direct voice override rejected; owned units only');if(s.image){if(!/\.(?:png|jpe?g|webp|avif|svg)$/i.test(s.image))bad('scene image extension');media(s.image,s.id);}ownScenes.set(s.id,s)}
   for(const key of ['images','voices'])if(!plain(p[key]))bad(key+' dictionary required');for(const[id,path]of Object.entries(p.images||{})){if(!/\.(?:png|jpe?g|webp|avif|svg)$/i.test(path||''))bad('image extension');media(path,id);}for(const[id,path]of Object.entries(p.voices||{})){if(!owned(id)||!/\.(mp3|wav|ogg)$/i.test(path||''))bad('owned audio key/path required');media(path,id);if(ownership.voices?.[id]&&ownership.voices[id]!==path)bad('base voice identity collision '+id)}
   if(!plain(p.director)||!plain(p.director.chapters)||!plain(p.director.sceneMeta))bad('director chapters/sceneMeta required');for(const[c,list]of Object.entries(p.director?.chapters||{}))if(!scope.has(c)||!Array.isArray(list)||list.some(ch=>!plain(ch)||typeof ch.id!=='string'||typeof ch.title!=='string'))bad('director chapter scope');for(const id of Object.keys(p.director?.sceneMeta||{}))if(!ownScenes.has(id))bad('meta outside scene scope');
   if(!plain(p.storyboard)||!plain(p.storyboard.assets)||!plain(p.storyboard.scenes))bad('storyboard assets/scenes required');for(const[id,a]of Object.entries(p.storyboard?.assets||{})){if(!plain(a)){bad('asset shape');continue}if(!/\.(?:png|jpe?g|webp|avif|svg)$/i.test(a.path||''))bad('asset image extension');media(a.path,id);if(a.campaignId&&!scope.has(a.campaignId))bad('asset campaign scope');const prior=ownership.assets?.[id];if(prior&&!scope.has(prior))bad('asset ownership '+id)}for(const[id,b]of Object.entries(p.storyboard?.scenes||{}))if(!ownScenes.has(id)||!plain(b)||!Array.isArray(b.beats))bad('board outside scene scope');
   for(const field of ['generatedNarration','roleNarration']){const g=p[field];if(!plain(g)||g.version!==1||!plain(g.scenes)||!plain(g.voices)){bad(field+' complete overlay required');continue}for(const[id,path]of Object.entries(g.voices)){if(!owned(id)||!/\.(?:mp3|wav|ogg)$/i.test(path||''))bad(field+' owned audio key/path required');media(path,id);if(ownership.voices?.[id]&&ownership.voices[id]!==path)bad('base voice identity collision '+id)}for(const[id,row]of Object.entries(g.scenes)){if(!ownScenes.has(id)||!plain(row)||!Array.isArray(row.units)){bad(field+' scene scope');continue}for(const u of row.units){if(!plain(u)||typeof u.text!=='string'||!owned(u.audioPath)||!g.voices[u.audioPath]||!(u.durationSeconds>0||u.audioDurationSeconds>0))bad(field+' invalid unit audio')}}}
   for(const s of ownScenes.values())for(const u of s.units){if(!plain(u)||typeof u.text!=='string')bad('scene unit text required');if(u.audioPath&&!p.voices?.[u.audioPath]&&!p.generatedNarration?.voices?.[u.audioPath]&&!p.roleNarration?.voices?.[u.audioPath])bad('scene audioPath not declared in payload');}
   if(!plain(p.campaignCardHints)||Object.keys(p.campaignCardHints).some(c=>!scope.has(c)))bad('campaignCardHints scope');
   if(p.campaigns&&(!Array.isArray(p.campaigns)||p.campaigns.some(c=>!plain(c)||!scope.has(c.id)||typeof c.name!=='string')))bad('campaign labels scope');if(p.artOptions&&(!Array.isArray(p.artOptions)||p.artOptions.some(a=>!plain(a)||typeof a.id!=='string'||typeof a.name!=='string')))bad('artOptions shape');
   return errors.length?{ok:false,errors}:{ok:true,packId,campaignIds:campaigns};
  }catch(e){return{ok:false,errors:[...errors,e.message]}}
 }
 // Native registration declares an already-booted world; it never changes owners.
 // The normal validator and every mutation/install path keep their old policy.
 function validateNativeDeclaration(payload,manifest,{ownership,assets,boot,profile}={}){
  try{
   if(!baseOwnershipReady||!plain(ownership)||!plain(assets)||!plain(boot)||!plain(profile))throw Error('verified-native-declaration-context-required');
   const d=manifest?.nativeData;if(boot.active!==true||boot.campaign!=='dwl'||!['offline','online'].includes(boot.mode)||boot.buildId!==d?.buildId||boot.nativeDataSHA256!==d?.sha256||boot.nativeProfileId!==d?.profileId||profile.id!==d?.profileId||profile.campaignId!=='dwl'||window.AHNativeDataPolicy?.profileId!==profile.id||window.AHNativeDataPolicy?.supportsManifest(manifest)!==true)throw Error('verified-current-native-bank-profile-required');
   if((manifest.id||manifest.packId)!=='dwl'||payload?.packId!=='dwl'||JSON.stringify(manifest.campaignIds)!=='["dwl"]'||JSON.stringify(payload.campaignIds)!=='["dwl"]')throw Error('native-declaration-DWL-only');
   if(!plain(payload.data?.storyboard?.assets)||!Array.isArray(manifest.files))throw Error('native-declaration-assets-required');
   const declared=new Map;for(const f of manifest.files){if(declared.has(f.path))throw Error('native-declaration-duplicate-manifest-path');declared.set(f.path,f);}
   const known=baseOwnership.assets||{},effective={...ownership,assets:{...(ownership.assets||{})}},reused=[];
   for(const[id,a]of Object.entries(payload.data.storyboard.assets)){
    const current=assets[id],base=known[id],prior=ownership.assets?.[id];
    if(base&&base!=='dwl'||current?.campaignId&&current.campaignId!=='dwl'||prior&&prior!=='dwl'&&prior!=='*')throw Error('native-declaration-known-foreign-owner:'+id);
    // Unknown prior owners are not reassigned: permit only a read-only, exact
    // existing value whose actual image SHA is in this verified pack manifest.
    if(!plain(current)||!plain(a)||JSON.stringify(current)!==JSON.stringify(a))throw Error('native-declaration-exact-existing-asset-required:'+id);
    const f=declared.get(a.path);if(!f||!safePath(a.path)||!/^[a-f0-9]{64}$/i.test(f.sha256||'')||!Number.isSafeInteger(f.size)||f.size<=0)throw Error('native-declaration-manifest-image-required:'+id);
    if(a.sha256&&a.sha256!==f.sha256)throw Error('native-declaration-image-SHA-mismatch:'+id);
    if(prior==='*'&&!base){if(!/^[a-f0-9]{64}$/i.test(a.sha256||'')||a.sha256!==f.sha256)throw Error('native-declaration-unknown-asset-exact-SHA-required:'+id);delete effective.assets[id];reused.push(id);}
   }
   const check=validate(payload,manifest,effective);if(!check.ok)return check;
   return{...check,nativeReadOnlyDeclaration:{mode:'existing-native-scope-declaration-only',exactUnknownOwnerReuseIds:reused,verifiedNativeDataSHA256:d.sha256,verifiedBuildId:d.buildId,profileId:profile.id,noOwnershipChanged:true,noAssetsOverwritten:true}};
  }catch(e){return{ok:false,errors:[e.message]};}
 }

 window.AHPayloadPolicy={schemaVersion:1,validate,validateNativeDeclaration,safePath,setBaseOwnership(data){if(!plain(data)||data.schemaVersion!==1||!plain(data.scenes)||!plain(data.assets)||!plain(data.voices))throw Error('Invalid base ownership map');baseOwnership=JSON.parse(JSON.stringify(data));baseOwnershipReady=true;return true}};
})();
