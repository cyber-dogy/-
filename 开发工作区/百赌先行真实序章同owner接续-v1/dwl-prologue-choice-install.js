/* One explicit source choice delegates to the existing native chapter queue. */
(()=>{'use strict';if(!window.DWLPrologueOpening||!window.DWLPrologueNext)return;
 const root=document.createElement('div');root.id='dwlPrologueNextChoices';root.hidden=true;const footer=window.coreOpeningNavigation?.footer||document.querySelector('.screen');if(!footer)return;footer.prepend(root);
 const controller=window.DWLPrologueNext.create({source:window.DWLPrologueChoiceSource,completionPort:window.DWLPrologueOpening.completionPort,offerChapter:async(payload,options)=>{
  if(options.signal.aborted||!options.isCurrent())return{status:'stale'};
  const id='web:scenario:'+payload.chapterId+':step:prologue:text',target=scene(id);if(!target||target.campaign!=='dwl'||!['extracurricular_activity','the_house_always_wins'].includes(target.chapter))return{status:'missing-native-chapter-entry'};
  const acknowledgement={status:'offered',acceptedWhileCurrent:true,presentationId:payload.presentationId,sourceChoiceId:payload.sourceChoiceId,sourceContractId:payload.sourceContractId};
  const registered=window.dwlExtraProgression?.acceptPrologueChoice?.(payload,{isCurrent:options.isCurrent});if(registered?.status!=='confirmed'){const text='本局已有实际进度或序章凭据已失效，原进度保留；请使用当前章入口，或明确新开一局后重选。';if(typeof notify==='function')notify(text);else window.notify?.(text);return{status:'source-choice-not-recorded',result:registered||null}}
  S.campaign='dwl';S.chapter=target.chapter;S.selected=id;$('campaign').value='dwl';$('chapter').value=target.chapter;inspector();list();
  const pending=window.directorDebug.playBranch(id,{intent:'chapterStart',prologueSourceChoice:payload});const accepted=window.directorDebug.state.ids.includes(id)||live()?.id===id;await pending;
  return (accepted||window.directorDebug.state.ids.includes(id)||live()?.id===id)?acknowledgement:{status:'native-queue-not-accepted'};
 }});window.DWLPrologueNext.mount({root,controller});window.DWLPrologueChoiceView=controller;
})();
