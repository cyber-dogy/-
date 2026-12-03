/* Candidate QA only. Attach once after the normal classic scripts and DOM readiness; never auto-collect. */
(function(W){'use strict';if(W.MuseumFogDiagnosticBootstrap)return;let state='waiting-for-DOM';
function boot(){const parent=document.getElementById('dwlExtraReadonlyQA'),api=W.MuseumFogReadOnlyDiagnostic;
if(!parent||parent.tagName!=='DETAILS'){state='existing-QA-parent-unavailable';return;}
if(!api||!Object.isFrozen(api)||typeof api.collect!=='function'||typeof api.attach!=='function'||api.writesFacts!==false||api.writesMedia!==false||api.writesStorage!==false){state='exact-readonly-diagnostic-API-unavailable';return;}
if(document.getElementById('readMuseumFogGates')){state='already-attached';return;}
const section=api.attach(parent),button=document.getElementById('readMuseumFogGates'),pre=document.getElementById('museumFogGateReadOnlyResult');
if(!section||section.parentElement!==parent||!button||!pre){state='diagnostic-attachment-incomplete';return;}
button.type='button';pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;max-height:45vh;overflow:auto';pre.textContent='尚未采集；点击上方按钮后只读当前Museum迷雾门槛。';state='attached-explicit-click-only';}
W.MuseumFogDiagnosticBootstrap=Object.freeze({get status(){return state;},readsOnlyAfterExplicitClick:true,gameSourceQueueStorageWrites:false});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
