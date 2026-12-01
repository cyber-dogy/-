from pathlib import Path
import sys,json,hashlib,copy
ROOT=Path(r'G:\诡镇奇谈\自建过场');DEV=ROOT/'开发工作区';HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(DEV/'工具'));import verify_voice_identity as guard
h=lambda x:hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
p=DEV/'导演战役任务包-v1/DWL-01-百赌百胜/整章逐场导演与声线分区.json';d=json.loads(p.read_text('utf-8-sig'));registry=guard.load_registry();profiles={p['characterId']:p for p in registry['profiles']};scenes={s['sceneId']:s for s in d['scenes']};ready=[];blocked=[]
for take in d['voiceTakeJobs']:
 profile=profiles.get(take['characterId'])
 if not profile:blocked.append({'jobId':take['jobId'],'characterId':take['characterId'],'reason':'missing immutable actual reference'});continue
 binding={'characterId':take['characterId'],'profileId':profile['profileId'],'immutableIdentitySHA256':profile['immutableIdentitySHA256'],'directorTakeSHA256':h(take),'legacyDirectorProfileAlias':take['voiceProfileId']}
 spec=guard.validate_take(take,binding,registry,scenes[take['sceneId']]);ready.append({'binding':binding,'renderSpec':spec,'enqueued':False,'existingMediaReuseAuditRequired':True})
assert len(ready)==56 and len(blocked)==6
sample=next(t for t in d['voiceTakeJobs']if t['characterId']=='francis_morgan');p0=profiles['francis_morgan'];binding={'characterId':'francis_morgan','profileId':p0['profileId'],'immutableIdentitySHA256':p0['immutableIdentitySHA256'],'directorTakeSHA256':h(sample)};scene=scenes[sample['sceneId']];tests=[]
def reject(name,t=sample,b=binding,r=registry,s=scene):
 try:guard.validate_take(t,b,r,s)
 except (ValueError,AssertionError,KeyError,OSError,UnicodeError) as error:tests.append({'name':name,'rejected':True,'reason':str(error)});return
 raise AssertionError(name+' did not reject')
wrong=copy.deepcopy(binding);wrong['characterId']='naomi_obannion';reject('wrong actor binding',b=wrong)
wrong=copy.deepcopy(binding);wrong['immutableIdentitySHA256']='0'*64;reject('old or altered identity hash',b=wrong)
wrong=copy.deepcopy(sample);wrong['voiceIdentityOverrides']={'preset':'Serena'};reject('per-take actor override',t=wrong)
wrong=copy.deepcopy(registry);next(x for x in wrong['profiles']if x['characterId']=='francis_morgan')['speakerSeed']+=1;reject('seed drift',r=wrong)
wrong=copy.deepcopy(registry);next(x for x in wrong['profiles']if x['characterId']=='francis_morgan')['modelPin']='Qwen3-TTS-1.7B-CustomVoice';reject('engine drift',r=wrong)
wrong=copy.deepcopy(sample);wrong['sourceSegments'][0]['textExact']='不是原文';wrong['ttsInputExact']='不是原文';b=copy.deepcopy(binding);b['directorTakeSHA256']=h(wrong);reject('wrong spoken source',t=wrong,b=b)
wrong=copy.deepcopy(scene);wrong['sourceUnits'][0]['textExact']='伪造的原文';wrong['sourceUnits'][0]['sourceUnitTextSHA256']=hashlib.sha256('伪造的原文'.encode()).hexdigest();reject('unit must still belong to source field',s=wrong)
wrong=copy.deepcopy(sample);wrong['characterId']='not-a-real-profile';reject('unknown speaker cannot fall back',t=wrong)
wrong=copy.deepcopy(sample);wrong['sourceSegments'][0]['performance']['referenceAudio']='other';b=copy.deepcopy(binding);b['directorTakeSHA256']=h(wrong);reject('performance cannot carry voice identity',t=wrong,b=b)
report={'ok':True,'sourceDirectorSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'sourceRegistrySHA256':hashlib.sha256(guard.DEFAULT_REGISTRY.read_bytes()).hexdigest(),'renderablePlannedTakes':ready,'blockedTakes':blocked,'actualNewAudioProduced':0,'GPUUsed':False,'enqueued':False,'originalQueueChanged':False,'publicationAllowed':False};(HERE/'百赌56声线源词锁定渲染候选.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');(HERE/'身份与源词拒绝检查.json').write_text(json.dumps({'ok':True,'tests':tests,'real56TakesChecked':True},ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'renderable':len(ready),'blocked':len(blocked),'negativeChecks':len(tests),'newAudio':0,'GPU':False}))
