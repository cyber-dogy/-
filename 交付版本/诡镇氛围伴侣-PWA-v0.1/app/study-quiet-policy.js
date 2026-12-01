/* Study atmosphere preference: keep the music, remove the automatic hearth loop. */
(()=>{'use strict';if(window.StudyQuietPolicy)return;
 const prior=window.sceneAmbientAuto;if(typeof prior!=='function')throw Error('existing-ambient-resolver-required');
 const ids=new Set(['room:core:01111:flavor','room:core:01111:back_flavor','web:card:01111:flavor','web:card:01111:back_flavor']);
 const noisy=new Set(['fire','rich_study_hearth']);
 const applies=s=>s?.campaign==='core'&&ids.has(s.id);
 window.sceneAmbientAuto=function(s,options={}){if(!applies(s))return prior.call(this,s,options);if(options.explicit!=null&&!noisy.has(options.explicit))return prior.call(this,s,options);return 'none'};
 let currentApplied=false;
 function applyCurrent(){if(typeof live!=='function'||!applies(live()))return false;const control=document.getElementById('ambience');if(!control||!noisy.has(control.value))return false;control.value='none';currentApplied=true;if(typeof startAmbient==='function')void startAmbient();return true;}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyCurrent,{once:true});else applyCurrent();
 window.StudyQuietPolicy=Object.freeze({version:1,applies,applyCurrent,get currentApplied(){return currentApplied},automaticStudyAmbience:'none',createsMedia:false,changesMusic:false});
})();
