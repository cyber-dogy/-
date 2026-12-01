"""Independent exact source/actor audit of approved Unseen successor. No rendering."""
from pathlib import Path
from collections import defaultdict
import json,hashlib,copy,importlib.util
O=Path(__file__).resolve().parent;D=O.parent;V=D/'DWL未见者批准措辞接续-v2';J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'));H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();T=lambda s:hashlib.sha256(s.encode()).hexdigest()
f=V/'未见者批准措辞后继最终冻结.json';assert H(f)=='c87cd1813e62ef30559ba444ba45f11bd854159e2ba191250856542f1ee649db'
for x in J(f)['files']:assert H(V/x['path'])==x['sha256']
C=J(V/'unseen-approved-source-contract.json');B=J(C['parentSourceContractPath']);A=J(O/'DWL未见者四处措辞独立源审批准.json');assert H(O/'DWL未见者四处措辞独立源审批准.json')=='fd5cd0ba3a5020c11c11ef953e1407ce3ecbc075dbb0b3c956c84bb9e6ca8978'
# All rules, cards, resolutions, map evidence, slots and next offers are byte-semantic identical.
for k in B:
 if k not in ['steps','scenes','sourceChainId']:assert C[k]==B[k],k
changed=[]
for k,old in B['steps'].items():
 new=copy.deepcopy(C['steps'][k])
 if new==old:continue
 text=new['raw']['text'];assert text in [m['approvedDerivedFieldExact']for m in A['approvedMergedFields']]
 assert new.pop('originalNarratorPointer')==old['pointer'];p=new.pop('derivedTextSource');assert p['sha256']==H(O/'DWL未见者四处措辞独立源审批准.json')
 new['raw']['text']=old['raw']['text'];assert new==old,k;changed.append(k)
assert set(changed)=={'part1','part2'}
for sid,s in C['scenes'].items():
 assert s['actualAudioClips']==[]and not s['actualAudioReady']and not s['sourceSpansValid']
 old=B['scenes'][sid]
 if 'sourceOwnerApprovedMergedField'in s:
  assert s['textExact']in [m['approvedDerivedFieldExact']for m in A['approvedMergedFields']]
  assert s['textSHA256']==T(s['textExact'])and not s['oldAudioTimingInherited']
 else:
  new=copy.deepcopy(s)
  for key in ['actualAudioReady','published']:
   if key not in old:new.pop(key,None)
  assert new==old,sid
v=copy.deepcopy(C);chain=v.pop('sourceChainId');assert chain=='unseen:'+T(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')))
newD=J(V/'未见者34源精确声线分区.json');oldD=J(D/'DWL未见者游戏后声音队列-v1/未见者34源精确声线分区.json');Q=J(V/'唯一游戏后精确声音队列.json');oldQ=J(D/'DWL未见者游戏后声音队列-v1/唯一游戏后精确声音队列.json')
assert newD['sourceChainId']==Q['sourceChainId']==chain
oldroles=defaultdict(list);newroles=defaultdict(list)
for t in oldD['voiceTakeJobs']:oldroles[t['sceneId']].append(t['characterId'])
for t in newD['voiceTakeJobs']:newroles[t['sceneId']].append(t['characterId'])
assert oldroles==newroles and len(newD['voiceTakeJobs'])==61
assert {r['jobId']for r in Q['sourceTurns']}.isdisjoint({r['jobId']for r in oldQ['sourceTurns']})
spec=importlib.util.spec_from_file_location('root_unseen_exact_guard',V/'unseen_v2_source_guard.py');G=importlib.util.module_from_spec(spec);spec.loader.exec_module(G);scenes={s['sceneId']:s for s in newD['scenes']};count=0
for take in newD['voiceTakeJobs']:
 G.validate_partition(take,scenes[take['sceneId']]);count+=1
budget=J(D.parent/'语音工作室/资源预算.json');assert budget['gameMode']and budget['paused']
try:G.validate_render_permission(newD['voiceTakeJobs'][0],scenes[newD['voiceTakeJobs'][0]['sceneId']],Q,budget,explicit_user_game_end=False)
except ValueError as e:assert 'game-mode'in str(e)
else:raise AssertionError('Game mode guard bypass')
assert all(not r.get('priorSceneOrWordTimingInherited',False)for r in Q['sourceTurns'])
report={'reviewedBy':'root independent structural/source/actor guard review','freezeSHA256':H(f),'sourceChainId':chain,'allFrozenFilesSHARechecked':len(J(f)['files']),'parentRulesCardsResolutionsMapSlotsAndNextOffersUnchanged':True,'onlyTwoApprovedStepTextsChanged':changed,'all61ActorSequencesRetained':True,'all61CanonicalRawAndProjectionSpansIndependentlyValidated':count,'allNewChainJobIdsDisjointFromOld':True,'allActualAudioStillEmpty':True,'currentGameBudgetRenderDenied':True,'newAudioProducedOrArtisticApproved':False,'formalAPPChanged':False,'nativeBrowserQA':False}
p=O/'未见者批准后继源与角色独立复核.json';p.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report))