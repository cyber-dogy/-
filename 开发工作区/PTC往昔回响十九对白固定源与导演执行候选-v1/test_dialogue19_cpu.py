"""CPU-only source, inverse-core and rejection checks. Synthetic binding tests are not actual voice evidence."""
from pathlib import Path
import ast, copy, hashlib, importlib.util, json, subprocess, sys, types

P=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('dialogue19_candidate_cpu',P/'run_dialogue19_candidate.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
checks=[]
def passed(name):checks.append(dict(name=name,passed=True))
def rejects(name,fn):
    try:fn()
    except (ValueError,KeyError,AssertionError,FileNotFoundError):passed(name);return
    raise AssertionError('Expected rejection: '+name)

q=m.validate_plan();passed('actual19 exact original words/chunks/UTF16/actor/seed/performance/inputs')
assert len(q['jobs'])==19 and len({j['sourceActorId'] for j in q['jobs']})==9
assert sum(len(j['textExact'].encode('utf-16-le'))//2 for j in q['jobs'])==301
assert not Path(q['outputRoot']).exists(),'Do not mix candidate with existing production output'
output_existed_before=Path(q['outputRoot']).exists()
raw_before={p['path']:m.sha(p['path']) for p in q['inputs'].values()}

for name,modify in [
 ('reject changed spoken word',lambda x:x['jobs'][0].update(textExact='丹尼尔')),
 ('reject replaced actor',lambda x:x['jobs'][0].update(sourceActorId='narrator')),
 ('reject changed seed',lambda x:x['jobs'][0].update(speakerSeed=1)),
 ('reject changed chunk key',lambda x:x['jobs'][0]['naturalChunks'][0].update(chunkKey='foreign')),
 ('reject unknown identity promoted',lambda x:x['jobs'][0].update(actualICLSHA256='0'*64)),
 ('reject fabricated clock',lambda x:x['jobs'][0].update(actualWordClock={'start':0})),
 ('reject performance falsely applied',lambda x:x['jobs'][0].update(performanceApplied=True)),
 ('reject actor/span shifted',lambda x:x['jobs'][0]['sourceReferences'][0].update(sourceCharStartUTF16=61)),
 ('reject changed director recipe',lambda x:x['jobs'][0]['performanceTarget'].update(intensity=.9)),
 ('reject falsely authorized static plan',lambda x:x.update(productionAuthorized=True))]:
    changed=copy.deepcopy(q);modify(changed);rejects(name,lambda c=changed:m.validate_plan(c))

parent=Path(q['inputs']['parentBaseEngine']['path']).read_text('utf-8-sig')
core,changes=m.core_source(parent);compile(core,'cpu-only-pinned-base-core','exec')
assert len(changes)==14;passed('14 Base patches exactly reverse to actual parent core')
tree=ast.parse(core)
calls=[n for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr=='generate_voice_clone']
assert len(calls)==1
assert [k.arg for k in calls[0].keywords]==['text','language','voice_clone_prompt','max_new_tokens','do_sample']
args={k.arg:ast.unparse(k.value) for k in calls[0].keywords}
assert args=={'text':"spec['exactText']",'language':"'Chinese'",'voice_clone_prompt':'prompt','max_new_tokens':'1800','do_sample':'False'}
assert 'if got and max(got)>=1798' in core
assert "'performanceApplied':False" in core
passed('actual original generation call unchanged; no independent emotion/instruct; original token cap reject retained')

sources=m.load(q['inputs']['source42']['path'])
orig=m.load(q['inputs']['originalWholePlan']['path'])
refs=m.load(q['inputs']['referencePlan']['path'])
profiles={}
for j in q['jobs']:
    profiles[j['sourceActorId']]=dict(characterId=j['sourceActorId'],profileId=j['proposedProfileId'],
       speakerSeed=j['speakerSeed'],immutableIdentitySHA256='SYNTHETIC-IDENTITY-NOT-ACTUAL',method='fixed-reference-ICL',
       modelPin='Qwen3-TTS-12Hz-1.7B-Base',emotionInstructSupported=False,actualSpokenReferenceTextVerifiedByROOT=True,
       reference={'path':'SYNTHETIC-NOT-A-WAV','sha256':'SYNTHETIC-NOT-A-SHA','cachedPrompt':{'sha256':'SYNTHETIC-NOT-A-PROMPT'}})
fake_registry=dict(profiles=list(profiles.values())+[{}]*41,source41ProfilesExactlyUnchanged=True,
    ROOTNineReferencePermitSHA256='23b378250dc871896392f186d8cb13637b9ae5374354f3dc1ac83f86304f40a0')
fake_bound=dict(batchId=m.BATCH,candidatePlanSHA256=m.PLAN_SHA,
    registry={'path':q['actualRegistryExpectedPath'],'sha256':'SYNTHETIC-NOT-A-SHA'},dialogueTakes=[])
for j in q['jobs']:
    p=profiles[j['sourceActorId']]
    field=next(f for f in sources['fields'] if f['index']==j['sourceReferences'][0]['fieldIndex'])
    original=next(t for t in orig['voiceTakeJobs'] if t['jobId']==j['jobId'])
    fake_bound['dialogueTakes'].append(dict(binding=dict(characterId=p['characterId'],profileId=p['profileId'],
        immutableIdentitySHA256=p['immutableIdentitySHA256'],directorTakeSHA256=m.objsha(j)),
        renderSpec=dict(jobId=j['jobId'],characterId=j['sourceActorId'],profileId=p['profileId'],
          immutableIdentitySHA256=p['immutableIdentitySHA256'],speakerSeed=p['speakerSeed'],reference=p['reference'],
          exactText=j['textExact'],textSHA256=j['textSHA256'],sourceFileSHA256=q['inputs']['source42']['sha256'],
          originalRawSourceFileSHA256=field['CN']['sha256'],originalRawJSONPointer=field['CN']['pointer'],
          sourceOriginalFullJobSHA256=m.objsha(original),performanceSequence=[j['performanceTarget']],
          performanceRecipeSHA256=j['performanceRecipeSHA256'],naturalChunkKey=j['naturalChunks'][0]['chunkKey'],
          sourceReferences=j['sourceReferences'],performanceApplied=False,independentEmotionInstructSupported=False)))

# Pure, isolated in-memory negative fixtures. No real profile is manufactured or written.
old_guard,old_pin=m.identity_guard,m.pinned
try:
    m.identity_guard=lambda _:types.SimpleNamespace(check_profile=lambda reg,a:profiles[a])
    m.pinned=lambda p:None
    assert m.validate_binding(q,fake_bound,fake_registry)
    passed('synthetic binding baseline only; NOT actual registry/reference/ICL evidence')
    for name,path,value in [
      ('reject synthetic changed actor','characterId','narrator'),
      ('reject synthetic foreign profile','profileId','foreign'),
      ('reject synthetic source SHA','sourceFileSHA256','foreign'),
      ('reject synthetic raw pointer','originalRawJSONPointer','/wrong'),
      ('reject synthetic parent job SHA','sourceOriginalFullJobSHA256','foreign'),
      ('reject synthetic seed','speakerSeed',0),
      ('reject synthetic recipe','performanceRecipeSHA256','foreign'),
      ('reject synthetic independent emotion supported','independentEmotionInstructSupported',True)]:
        b=copy.deepcopy(fake_bound);b['dialogueTakes'][0]['renderSpec'][path]=value
        rejects(name,lambda b=b:m.validate_binding(q,b,fake_registry))
    p=profiles[q['jobs'][0]['sourceActorId']];p['actualSpokenReferenceTextVerifiedByROOT']=False
    rejects('reject unreviewed reference text even in synthetic binding',lambda:m.validate_binding(q,fake_bound,fake_registry))
    p['actualSpokenReferenceTextVerifiedByROOT']=True
finally:m.identity_guard,m.pinned=old_guard,old_pin

rejects('missing actual registry cannot bind or invent ICL',lambda:m.bind_actual(q,None,None,None))
rejects('missing ROOT19 permission blocks',lambda:m.validate_permit(q,'none',None,None))
permit_path=refs['ROOTPermission']['path'] if 'ROOTPermission' in refs else None
# The known nine-reference grant authorizes only reference design/ICL, not nineteen source lines.
grant=P.parent/'任务运行/PTC九参考ROOT技术审核-v1/ROOT九原创中性参考与ICL技术许可.json'
rejects('reference-only grant cannot authorize dialogue19',lambda:m.validate_permit(q,'none',grant,m.sha(grant)))
rejects('missing exact ROOT host window blocks before model',lambda:m.host_gate(q,'none','none',None,None,True))

run=subprocess.run([sys.executable,'-B','-X','utf8',str(P/'run_dialogue19_candidate.py')],capture_output=True,text=True,check=True)
dry=json.loads(run.stdout)
assert dry['GPUStarted'] is False and dry['newAudio']==0 and dry['torchImported'] is False
passed('actual default CLI exit0: no torch/GPU/audio')
assert {p:m.sha(p) for p in raw_before}==raw_before
assert Path(q['outputRoot']).exists()==output_existed_before
passed('all frozen input hashes unchanged; actual19 production output still absent')
result=dict(passed=True,checks=checks,count=len(checks),actualDryrun=dry,
    runnerSHA256=m.sha(P/'run_dialogue19_candidate.py'),planSHA256=m.PLAN_SHA,
    sourceContextFields=[17,18,22,24,28,29],actualRegistryBound=False,actualAudioGenerated=0,
    actualICLGenerated=0,actualActorCGenerated=0,GPUUsed=False,torchImported='torch' in sys.modules,
    syntheticCasesNotEvidenceOfActualVoice=True,ROOT19PermitStillRequired=True)
m.write_once(P/'CPU源契约与拒绝分支实跑.json',result)
print(json.dumps({'passed':True,'groups':len(checks),'torchImported':'torch' in sys.modules,
    'GPUUsed':False,'actualGeneratedAudio':0,'result':str(P/'CPU源契约与拒绝分支实跑.json')},ensure_ascii=False))
