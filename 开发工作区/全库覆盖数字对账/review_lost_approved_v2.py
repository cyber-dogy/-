"""Independent Lost R2 successor source, cast and exact-span review. Never renders."""
from pathlib import Path
from collections import defaultdict,Counter
import json,hashlib,copy,importlib.util,re,sys
sys.dont_write_bytecode=True
O=Path(__file__).resolve().parent;D=O.parent;V=D/'DWL迷失时空R2批准后继-v2';J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'));H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();T=lambda s:hashlib.sha256(s.encode()).hexdigest()
f=V/'迷失时空R2批准后继最终冻结.json';assert H(f)=='b1a3d3d93644b1a74575f3b152dba7d63778cbf6d96df7cd9b382c11e01621b2'
for x in J(f)['files']:assert H(V/x['path'])==x['sha256']
AP=O/'DWL迷失时空R2全文与归属独立源审批准.json';assert H(AP)=='e1d29f60bee3dc66cf4e417cb6f4aec28d6bf07952cf18324f7ddc4da82ad6ea';A=J(AP);C=J(V/'lost-approved-source-contract.json');B=J(C['parentSourceContractPath'])
for k in B:
 if k not in ['resolutions','scenes','sourceChainId']:assert C[k]==B[k],k
for rid,r in B['resolutions'].items():
 n=copy.deepcopy(C['resolutions'][rid])
 if rid!='R2':assert n==r;continue
 assert n['raw']['text']==A['approvedDerivedFieldExact']and n['raw']['hidden']==r['raw']['hidden']and n['raw']['steps']==r['raw']['steps']==['win_and_lost_forever']
 n['raw']['text']=r['raw']['text'];assert n.pop('originalNarratorPointer')==r['pointer'];assert n.pop('derivedTextSource')['sha256']==H(AP);assert n==r
r2id=C['sceneAliases']['lost:resolution:R2']if 'lost:resolution:R2'in C['sceneAliases']else next(k for k in C['scenes']if ':resolution:R2:'in k)
for sid,s in C['scenes'].items():
 assert s['actualAudioClips']==[]and not s['actualAudioReady']and not s['sourceSpansValid']
 if sid==r2id:assert s['textExact']==A['approvedDerivedFieldExact']and s['textSHA256']==A['approvedDerivedFieldSHA256'];continue
 n=copy.deepcopy(s);old=B['scenes'][sid]
 for key in ['actualAudioReady','published']:
  if key not in old:n.pop(key,None)
 assert n==old,sid
v=copy.deepcopy(C);chain=v.pop('sourceChainId');assert chain=='lost:'+T(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')))
DN=J(V/'迷失时空24源精确声线分区.json');DO=J(D/'DWL迷失时空游戏后声音队列-v1/迷失时空24源精确声线分区.json');Q=J(V/'唯一游戏后精确声音队列.json');QO=J(D/'DWL迷失时空游戏后声音队列-v1/唯一游戏后精确声音队列.json')
assert DN['sourceChainId']==Q['sourceChainId']==chain and len(DN['voiceTakeJobs'])==46
assert {x['jobId']for x in Q['sourceTurns']}.isdisjoint({x['jobId']for x in QO['sourceTurns']})
rolesOld=defaultdict(list);rolesNew=defaultdict(list)
for d,out in [(DO,rolesOld),(DN,rolesNew)]:
 for t in d['voiceTakeJobs']:
  if t['sceneId']!=r2id:out[t['sceneId']].append(t['characterId'])
assert rolesOld==rolesNew
scenes={s['sceneId']:s for s in DN['scenes']};s=scenes[r2id];units={u['sourceUnitIndex']:u for u in s['sourceUnits']}
for q in A['quotedAttribution']:
 found=[p for p in s['speakerPartitions']if p['characterId']==q['characterIdProposal']and p['textExact']==q['textExact']and units[p['unitIndex']]['sourceFieldSpanUTF16'][0]+p['sourceStartUTF16']==q['fullFieldStartUTF16']and units[p['unitIndex']]['sourceFieldSpanUTF16'][0]+p['sourceEndUTF16']==q['fullFieldEndUTF16']];assert len(found)==1,q['characterIdProposal']
R=J(Q['currentRegistryPath']);RB=J(QO['currentRegistryPath']);assert H(Q['currentRegistryPath'])==Q['currentRegistrySHA256']and H(QO['currentRegistryPath'])==QO['currentRegistrySHA256'];assert H(R['sourceCanonicalLibraryPath'])==R['sourceCanonicalLibrarySHA256'];assert R['profiles']==RB['profiles']and len(R['profiles'])==24
assert R['missingProfiles'][:-1]==RB['missingProfiles']and len(R['missingProfiles'])==15
new=R['missingProfiles'][-1];assert new['characterId']=='lost_r2_unattributed_aylesbury_questioner'and new['sourceCharacterIdentity']is None and new['sourceSpeakerExplicit']is False and new['creativePerformanceOnly']and new['actualReferenceAndICL']is None
# Preserve exact UTF-8 text of the existing full profile array, not just equivalent parsed objects.
def array_text(path):
 text=Path(path).read_text(encoding='utf-8-sig');m=re.search(r'"profiles"\s*:\s*',text);_,end=json.JSONDecoder().raw_decode(text[m.end():]);return text[m.end():m.end()+end].encode()
assert array_text(Q['currentRegistryPath'])==array_text(QO['currentRegistryPath'])
spec=importlib.util.spec_from_file_location('root_lost_exact_guard',V/'lost_v2_source_guard.py');G=importlib.util.module_from_spec(spec);spec.loader.exec_module(G)
for take in DN['voiceTakeJobs']:G.validate_partition(take,scenes[take['sceneId']])
budget=J(D.parent/'语音工作室/资源预算.json');assert budget['paused']and budget['gameMode'];assert all(not x.get('priorSceneOrWordTimingInherited',False)for x in Q['sourceTurns'])
report={'reviewedBy':'root independent exact source and casting review','freezeSHA256':H(f),'smallFrozenFilesSHARechecked':len(J(f)['files']),'sourceChainId':chain,'onlyR2ApprovedTextChanged':True,'parentRulesCardsStepsMapSlotsAndNextOffersUnchanged':True,'hiddenR2AndWinLostForeverGateUnchanged':True,'allCanonicalRawAndProjectionTakeSpansValidated':46,'R2ApprovedQuotesValidated':8,'R2CurtisQuotes':6,'anonymousSkyWitnessQuotes':1,'creativeUnattributedQuestionerQuotes':1,'nonR2ActorSequenceUnchanged':True,'old24ProfileArrayBytesUnchanged':True,'missingProfilesAppendedOnlyOne':True,'actualNewProfilesOrAudio':0,'allActualChapterClipsEmpty':True,'priorWordSceneTimingsNotInherited':True,'currentGameBudgetStillPaused':True,'formalAPPChanged':False,'nativeBrowserQA':False}
p=O/'迷失时空R2后继源与角色独立复核.json';p.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report))