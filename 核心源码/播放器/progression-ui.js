'use strict';
(()=>{
 const P=window.coreProgression,L=window.coreLinkage;if(!P||!L)return;
 const settings=document.querySelector('#settingsDialog'),menu=document.querySelector('#settingsMenu'),choice={get open(){return !!window.SceneDecision?.open},close(){window.SceneDecision?.close('settings-opened')}};let decisionChapter=null;
 const item=document.createElement('button');item.dataset.settings='progression';item.textContent='规则与本局进度 →';menu.append(item);
 const panel=document.createElement('div');panel.id='settingsProgression';panel.className='settings-panel';panel.hidden=true;
 panel.innerHTML='<label>章节<select id="progressionChapter"><option value="torch">聚集于此</option><option value="arkham">午夜假面</option><option value="tentacles">地底噬魔</option></select></label><label>规则联动<select id="ruleLinkageMode"><option value="off">关闭：仅播放，不改变桌面位置</option><option value="hints">只提示（默认）</option><option value="verified-auto">信息完整时自动联动</option></select></label><p>自动联动只跟随主动推进。重播和切镜不改变人员位置；缺少实际信息时保留提示。</p><details><summary>从桌面当前进度继续</summary><label>当前行动<select id="progressionAct"></select></label><label>当前密谋<select id="progressionAgenda"></select></label><button id="applyProgressionRestore">按此进度继续</button><p>只登记当前卡，不重播、不重新生成或移动人物。</p></details><details><summary>战役日志：未落网的异教徒</summary><label class="inline"><input id="escapedLogVerified" type="checkbox"> 已按实体战役日志核对（未选人物表示确认为空）</label><div id="escapedCultistChoices"></div><button id="applyEscapedLog">保存日志</button></details>';
 settings.append(panel);const el=id=>document.getElementById(id);
 const cultists={'01121b':'假面猎手','01137':'“狼人”德鲁','01138':'赫尔曼·柯林斯','01139':'彼得·沃伦','01140':'维多利亚·德佛罗','01141':'露丝·特纳'};
 for(const [id,name] of Object.entries(cultists)){const label=document.createElement('label');label.className='inline';const input=document.createElement('input');input.type='checkbox';input.value=id;input.dataset.escapedCultist=id;label.append(input,document.createTextNode(name));el('escapedCultistChoices').append(label)}
 el('ruleLinkageMode').value=L.mode;el('ruleLinkageMode').onchange=e=>L.setMode(e.target.value);
 function populate(){const ch=el('progressionChapter').value,stored=P.getChapter(ch);for(const [axis,list] of [['act',P.config[ch].acts],['agenda',P.config[ch].agendas]]){const select=el('progression'+(axis==='act'?'Act':'Agenda'));select.replaceChildren(new Option('未知／尚未登记',''));for(const id of list)select.add(new Option((window.ADVANCE_CONDITIONS?.[id]?.displayName||id)+' ['+id+']',id));if(ch==='tentacles')select.add(new Option('地底噬魔（行动与密谋共同背面）','01145:B'));select.value=stored.sharedFinal?'01145:B':stored.axes[axis]?.cardId||''}}
 el('progressionChapter').onchange=populate;populate();
 function syncChapter(chapter){const current=typeof live==='function'?live():null;const ch=P.config[chapter]?chapter:current?.campaign==='core'&&P.config[current.chapter]?current.chapter:null;const select=el('progressionChapter');if(ch&&select.value!==ch){select.value=ch;select.dispatchEvent(new Event('change',{bubbles:true}))}}
 function showSettings(chapter){syncChapter(chapter);if(choice.open)choice.close();for(const p of settings.querySelectorAll('.settings-panel'))p.hidden=true;menu.hidden=true;panel.hidden=false;el('settingsBack').hidden=false;el('settingsTitle').textContent='规则与本局进度';if(!settings.open)settings.showModal();populate()}
 settings.addEventListener('click',e=>{if(e.target.dataset.settings==='progression'){el('settingsTitle').textContent='规则与本局进度';syncChapter();populate()}});
 el('applyProgressionRestore').onclick=()=>{const ch=el('progressionChapter').value,a=el('progressionAct').value,g=el('progressionAgenda').value;if((a==='01145:B')!==(g==='01145:B')){notify('地底噬魔背面同时替代行动和密谋，请两栏保持一致。');return}stopAll();P.restoreChapter(ch,{actCardId:a==='01145:B'?'01145':a,agendaCardId:g==='01145:B'?'01145':g,sharedFinal:a==='01145:B'});notify('当前进度已登记；地图和人物位置保留。')};
 el('applyEscapedLog').onclick=()=>{const verified=el('escapedLogVerified').checked,ids=[...panel.querySelectorAll('[data-escaped-cultist]:checked')].map(i=>i.value);P.setFacts({campaignLog:{cultistsEscapedVerified:verified,cultistsEscapedVerifiedIds:ids}});notify(verified?'已保存核对后的战役日志。':'日志保留为未知，不自动生成异教徒。')};
 function present(title,message,buttons){if(!window.SceneDecision){notify('剧情选项组件尚未就绪；待办已保留，请稍后继续。');return}return window.SceneDecision.show({title,message,chapter:decisionChapter,buttons:buttons.map(([label,fn])=>({label,select:fn}))})}
 async function execute(action,chapter){
  if(action.disabled)return;
  // The cinematic context may be core_prologue while an action closes over Torch.
  const supported=value=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(P.config,value);
  const sceneChapter=action.scene?.campaign==='core'&&supported(action.scene.chapter)?action.scene.chapter:null;
  const idCandidate=String(action.id||'').match(/^(?:advance|start|resume-initial|final)-(torch|arkham|tentacles)(?:-|$)/)?.[1];
  const idChapter=supported(idCandidate)?idCandidate:null;
  if(sceneChapter&&idChapter&&sceneChapter!==idChapter){notify('推进入口与卡牌章节不一致；待办保留，请重新选择当前入口。');return {status:'chapter-context-conflict'}}
  chapter=sceneChapter||idChapter||(supported(chapter)?chapter:null);
  if(!chapter)return {status:'unsupported-core-chapter'};
  decisionChapter=chapter;
  if(action.kind==='start'&&action.choices?.length){present('选择本章开场','按真实战役记录选一条；共同段随后自动继续。',action.choices.map((id,i)=>[i?'原宅邸一行（开场2）':'丽塔找到了其他人（开场1）',()=>P.startChapter(chapter,id)]));return}
  if(action.kind==='final'){present('按实际桌面条件播放结局','这些条件互斥，软件不代替你判断。',action.choices.map(c=>[c.label,()=>{if(c.id==='sacrifice-lita'){present('献祭丽塔','仅在当前调查员控制丽塔、已花费行动且决定献祭时继续。',[['条件满足，献祭丽塔',()=>P.chooseFinal(chapter,c.id,{conditionConfirmed:true,controlsLita:true,actionPaid:true})]]);return}return P.chooseFinal(chapter,c.id,{conditionConfirmed:true})}]));return}
  const gate=action.gate;if(gate){if(gate.kind==='table-configuration'){if(!window.CoreChapterPreparation?.openTableConfiguration){notify('当前纸面布置入口尚未就绪，待办保留。');return{status:'pending-table-configuration-drawer'};}return window.CoreChapterPreparation.openTableConfiguration(chapter,action);}const buttons=(gate.choices||[]).map(c=>[c.label,()=>{if(c.id==='log-settings')return showSettings(chapter);return P.resolvePending(chapter,c.id==='configuration-confirmed'?{tableConfigurationConfirmed:true,tableEffectResolved:true}:c.id==='table-resolved'?{tableEffectResolved:true}:{choice:c.id,tableEffectResolved:true})}]);if(gate.kind==='missing-facts')buttons.unshift(['核对实际桌面状态',()=>{showSettings(chapter);const facts=el('tableFactsDetails');if(facts)facts.open=true}]);if(!buttons.length)buttons.push(['登记当前实际进度',()=>showSettings(chapter)]);present(gate.kind==='house-choice'?'房屋的命运':gate.kind==='table-configuration'?'屏障已经消散':action.label,gate.message,buttons);return}
  const decisionEpoch=window.SceneDecision?.epoch;const result=await action.execute?.();if(result?.status==='manual-required'&&!P.busy){const next=P.getFooterActions(chapter).find(a=>a.gate);if(next)return execute(next,chapter)}return result;
 }
 window.coreProgressionUI={execute,showSettings,present};
 setTimeout(()=>{const candidates=Object.entries(P.getState().chapters).filter(([,c])=>c.pending?.gate);if(candidates.length===1){const [ch]=candidates[0];const action=P.getFooterActions(ch).find(a=>a.gate);if(action)execute(action,ch)}},0);
})();
