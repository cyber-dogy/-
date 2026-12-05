/* Candidate QA only. Attach once after the normal classic scripts and DOM readiness; never auto-collect. */
(function(W){'use strict';if(W.MuseumFogDiagnosticBootstrap)return;let state='waiting-for-DOM';
function boot(){const parent=document.getElementById('dwlExtraReadonlyQA'),api=W.MuseumFogReadOnlyDiagnostic;
if(!parent||parent.tagName!=='DETAILS'){state=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[0]));return;}
if(!api||!Object.isFrozen(api)||typeof api.collect!=='function'||typeof api.attach!=='function'||api.writesFacts!==false||api.writesMedia!==false||api.writesStorage!==false){state=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[1]));return;}
if(document.getElementById('readMuseumFogGates')){state='already-attached';return;}
const section=api.attach(parent),button=document.getElementById('readMuseumFogGates'),pre=document.getElementById((window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[2])));
if(!section||section.parentElement!==parent||!button||!pre){state=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[3]));return;}
button.type='button';pre.style.cssText=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[4]));pre.textContent=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[5]));state=(window.AHNativeLiteralValue(window.DWL_NATIVE_LITERAL_51fa317fa2fe32e9[6]));}
W.MuseumFogDiagnosticBootstrap=Object.freeze({get status(){return state;},readsOnlyAfterExplicitClick:true,gameSourceQueueStorageWrites:false});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
