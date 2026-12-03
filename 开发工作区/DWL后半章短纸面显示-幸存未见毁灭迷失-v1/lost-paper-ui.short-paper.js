/* Printed source -> existing native paper dialog. Never applies physical game effects. */
(function(g){'use strict';const Y=[['yes','已在线下完成'],['no','尚未完成']],field=(id,label,options)=>({id,label,options}),clone=x=>JSON.parse(JSON.stringify(x));
const plain=t=>String(t||'').replace(/<[^>]*>/g,' ').replace(/\[\[([^\]]+)\]\]/g,'「$1」').replace(/\[per_investigator\]/g,'×实际调查员人数').replace(/\[([a-z_]+)\]/g,(_,k)=>'〔'+({action:'行动',reaction:'反应',free:'自由触发',willpower:'意志',intellect:'智力',combat:'战力',agility:'敏捷',clue:'线索',doom:'毁灭',skull:'骷髅',cultist:'教徒',tablet:'石板',elder_thing:'古神',wild:'通配'}[k]||k)+'〕');
function create({ask}){if(!ask)throw Error('existing-askNativePaper-required');
 async function request({gate:G,state:S,contract:C,knownFacts:K}){const fields=[],lines=[plain(G.textExact)],paper={},slot=S.mapFacts.slots;
 const choose=(id,label,options)=>fields.push(field(id,label,options)),done=(text,values)=>{lines.push(text);Object.assign(paper,values);},location=()=>choose('location','实际找到并已处理显现的地点（未找到选无）',[['none','本次没有合格地点'],...C.rules.encounterLocationIDs.map(id=>[id,C.locations[id].name+' · '+id])]);
 switch(G.kind){
 case 'act-search':done('实际弃掉遭遇牌堆顶3张，至多选其中1张地点并处理其显现。软件不抽牌、不重排。',{actualTopThreeDiscarded:true});location();break;
 case 'agenda-location':done('将遭遇弃牌堆洗回牌库，弃牌直到找到地点，由队长实际处理其显现。未找到时先按印刷规则处理。',{actualEncounterDiscardShuffled:true,actualDiscardUntilLocationResolved:true});location();break;
 case 'agenda1-condition':{const k=K?.failedToSaveStudents;if(k?.status==='confirmed'&&typeof k.value==='boolean'){done('继承实际战役日志：'+(k.value?'未能救出学生。':'已救出学生。'),{currentCampaignLogReviewed:true,actualFailedToRescueStudents:k.value});}else choose('failed','实际日志是否记录未能救出学生？',[['yes','有这条记录'],['no','没有这条记录']]);break;}
 case 'agenda1-horror':done('仅本条件成立时，每位调查员受到1点恐惧；请先在线下处理。',{actualEveryInvestigatorOneHorrorHandled:true});break;
 case 'agenda2-condition':{const k=K?.sacrificedNames;if(k?.status==='confirmed'&&Number.isSafeInteger(k.exactCount)){done('继承实际日志：被献祭者姓名共'+k.exactCount+'个。',{currentCampaignLogReviewed:true,actualSacrificedNameCount:k.exactCount});}else choose('names','实际日志中被献祭者的姓名数量',Array.from({length:31},(_,i)=>[String(i),String(i)]));break;}
 case 'agenda2-tests':done('每位调查员进行难度'+G.actualDifficulty+'的意志检定，并按失败差值处理伤害。',{actualTestDifficulty:G.actualDifficulty,actualEveryInvestigatorWillpowerTestAndFailedByDamageResolved:true});break;
 case 'agenda3-yog':{const target=slot.edge.disposition==='inPlay'?'edge':'origin';done('将犹格·索托斯生成在'+(target==='edge'?'宇宙的边缘':'另一个次元')+'。只登记实际已生成的位置。',{actualYogSpawnedAt:target,actualYogSpawnResolved:true});break;}
 case 'agenda4-attacks':done('按玩家顺序，犹格·索托斯攻击每位仍在游戏中的调查员。处理完后登记实际结果。',{actualPlayerOrderAttacksAgainstEveryInPlayInvestigatorResolved:true});choose('end','本次实体处理后的实际状态',[['continue','仍在调查，继续本章'],['all-defeated','全体调查员已被击败'],['yog-defeated','犹格·索托斯已被击败']]);break;
 case 'act1-place-edge':done('将留场外的宇宙的边缘放置入场，保持未揭示。场景不代表调查员已移动。',{actualEdgePlacedUnrevealed:true});break;
 case 'act3-replace-edge':done('宇宙的边缘离场。按另一个次元的规则，将该地点上所有调查员和未交战敌人移到另一个次元，处理其余牌及当前密谋的移动恐惧；将现实裂缝放置入场且保持未揭示。',{actualTearPlacedUnrevealed:true,actualLocationLeftPlay:true,actualEveryAffectedInvestigatorAndUnengagedEnemyMovedToOrigin:true,actualOtherContentsHandledOnTable:true,actualAgendaMovementHorrorReviewed:true});choose('follow','背景画面停留（不代移动实体调查员）',[['no','保留原画面或等待选新地点'],['yes','我跟随的调查员实际从边缘回到另一个次元']]);break;
 case 'defeat-aftermath':done('仅本次实际被击败的调查员按本章规则阵亡。尚在调查的其他人继续；不能把全队都标记为阵亡。',{actualOnlyAffectedDefeatedInvestigatorsMarkedKilled:true});break;
 case 'tear-resign':done('仅当前实际在已揭示现实裂缝的调查员：支付2线索并完成撤退。',{actualTwoCluesPaidAndResignResolved:true});break;
 case 'resolution':for(const id of G.requiredPostSteps||[]){const s=C.steps[id];if(s){lines.push(plain(s.raw.text||s.raw.effects?.map(x=>x.text||'').join('；')||''));if(s.raw.input?.confirm_text)lines.push(plain(s.raw.input.confirm_text));}else if(id==='$upgrade_decks')lines.push('按本结局所得经验完成实体牌组升级。');}done('按本结局印刷内容处理实际战役记录、正确对象的创伤／阵亡／发疯与经验。软件不修改调查员卡。'+(G.resolution==='R4'?'本结局战役失败，跳过尾声。':'处理完成后提供手动尾声入口。'),{actualPrintedResolutionStepsHandled:true,actualCorrectAudienceTraumaDeathInsanityXPReviewed:true,actualCampaignResultRecordedOnTable:true});break;
 default:return{confirmed:false,reason:'unhandled-printed-Lost-gate:'+G.kind};
 }
 const answer=await ask(g.DWLHumanPaperDisplay?.project('lost.'+G.kind+(G.kind==='resolution'?'.'+G.resolution:''),{title:'迷失时空 · '+(G.kind==='resolution'?'结局处理':'纸面处理'),lines:lines.filter(Boolean),fields},G.kind==='resolution'?lines.slice(1,-1).filter(Boolean):G.kind==='agenda2-tests'?['本次意志检定难度：'+G.actualDifficulty+'。']:G.kind==='agenda1-condition'||G.kind==='agenda2-condition'?lines.slice(1).filter(Boolean):[])?.view||{title:'迷失时空 · '+(G.kind==='resolution'?'结局处理':'纸面处理'),lines:lines.filter(Boolean),fields});if(!answer?.confirmed)return{confirmed:false};const a=answer.facts||{};if(fields.some(f=>!f.options.some(x=>x[0]===a[f.id])))return{confirmed:false,reason:'actual-physical-selection-required'};
 if(G.kind==='act-search'||G.kind==='agenda-location'){if(a.location==='none')paper[G.kind==='act-search'?'actualNoEligibleLocationAmongThoseThree':'actualNoLocationFoundPrintedRulingReviewed']=true;else Object.assign(paper,{actualCardId:a.location,actualRevelationAndSideEffectsResolved:true,...G.kind==='act-search'?{actualChosenLocationFromThoseThree:true}:{}});}
 if(G.kind==='agenda1-condition'&&!('actualFailedToRescueStudents'in paper))Object.assign(paper,{currentCampaignLogReviewed:true,actualFailedToRescueStudents:a.failed==='yes'});
 if(G.kind==='agenda2-condition'&&!('actualSacrificedNameCount'in paper))Object.assign(paper,{currentCampaignLogReviewed:true,actualSacrificedNameCount:Number(a.names)});
 if(G.kind==='agenda4-attacks')Object.assign(paper,{actualPhysicalEndReason:a.end,...a.end==='all-defeated'?{actualNewDefeatEventId:'actual-all-defeated:'+S.epoch+':'+S.mapFacts.revision}:{}});
 if(G.kind==='act3-replace-edge'&&a.follow==='yes')Object.assign(paper,{focusFollowsAffectedInvestigator:true,actualFollowedInvestigatorWasAtLeavingLocation:true});
 return{confirmed:true,paper};
 }
 return{request};
}
const api={create,plain};if(typeof module==='object'&&module.exports)module.exports=api;if(g)g.LostPaperUI=api;
})(typeof window!=='undefined'?window:globalThis);
