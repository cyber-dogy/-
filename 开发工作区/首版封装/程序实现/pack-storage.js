/* Shared by the page and Service Worker. All records use the same committed package index. */
'use strict';
self.AHStore=(()=>{
 let opened;const db=()=>opened??=(new Promise((resolve,reject)=>{const q=indexedDB.open('arkham-release-v1',1);q.onupgradeneeded=()=>{for(const s of ['packs','locks'])if(!q.result.objectStoreNames.contains(s))q.result.createObjectStore(s,{keyPath:'id'})};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)}));
 async function run(store,mode,action){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(store,mode),s=t.objectStore(store);let result;try{const q=action(s);if(q){q.onsuccess=()=>{result=q.result};q.onerror=()=>reject(q.error)}}catch(e){reject(e);t.abort();return}t.oncomplete=()=>resolve(result);t.onabort=t.onerror=()=>reject(t.error||Error('Storage transaction failed'))})}
 const get=(s,id)=>run(s,'readonly',x=>x.get(id)),all=s=>run(s,'readonly',x=>x.getAll()),put=(s,v)=>run(s,'readwrite',x=>x.put(v)),del=(s,id)=>run(s,'readwrite',x=>x.delete(id));
 async function lease(owner,release=false){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('locks','readwrite'),s=t.objectStore('locks'),q=s.get('package-operation');let ok=false;q.onsuccess=()=>{const v=q.result;if(release){if(v?.owner===owner){s.delete('package-operation');ok=true}}else if(!v||v.owner===owner||v.expires<Date.now()){s.put({id:'package-operation',owner,expires:Date.now()+90000});ok=true}};t.oncomplete=()=>resolve(ok);t.onerror=t.onabort=()=>reject(t.error)})}
 const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
 return {get,all,put,del,lease,hash};
})();
