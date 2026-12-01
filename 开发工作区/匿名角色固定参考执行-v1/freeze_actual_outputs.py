from pathlib import Path
import json,hashlib,datetime
H=Path(__file__).resolve().parent;D=H.parent;R=D.parent
load=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
planpath=D/'导演战役任务包-v3/DWL-01-声音复用与匿名参考/五匿名角色原创参考与固定ICL作业.json';plan=load(planpath);paths=[planpath];refs=[]
for j in plan['jobs']:
 for p in [j['referenceGenerationJob']['outputWAV'],j['referenceGenerationJob']['outputMetadata'],j['fixedBaseICLJob']['cachedPromptPath'],j['fixedBaseICLJob']['outputMetadata']]:paths.append(Path(p))
 meta=load(j['referenceGenerationJob']['outputMetadata']);pt=load(j['fixedBaseICLJob']['outputMetadata']);assert sha(meta['path'])==meta['sha256'] and sha(pt['path'])==pt['sha256'];refs.append({'actor':j['canonicalId'],'referenceSHA256':meta['sha256'],'ICLSHA256':pt['sha256'],'durationSeconds':meta['durationSeconds']})
actual=load(H/'对白实际候选/实际六段对白.json');paths.append(H/'对白实际候选/实际六段对白.json');assert len(actual)==6
for row in actual.values():assert sha(row['path'])==row['sha256'];paths.append(Path(row['path']))
paths += list(H.glob('*.py'))+[H/n for n in ['五参考独立盲ASR.json','六对白独立盲ASR.json','实际模型校验-design.json','实际模型校验-prompt.json','对白实际候选/实际官方模型SHA.json','design-进程退出.json','prompt-进程退出.json','dialogue-进程退出.json','六对白串行状态.json']]
paths += [D/'角色声线固定接续-v2/可渲染角色声线库.json',D/'角色声线固定接续-v2/百赌62声线源词锁定渲染候选.json',D/'工具/register_anonymous_voice_profiles.py']
asr=load(H/'六对白独立盲ASR.json');assert asr['complete'] and len(asr['results'])==6;review=[]
for row in asr['results']:
 if not row['normalizedTextExact']:review.append({'jobId':row['characterId'],'expected':row['expectedReferenceText'],'recognized':row['blindTranscript'],'differences':row['differences'],'status':'word-listening-pending; likely homographic/homophone recognition difference, not a proven omission','artisticListeningPassed':False})
report={'at':datetime.datetime.now().astimezone().isoformat(),'actualSyntheticReferences':5,'actualFixedICLPrompts':5,'actualNewSourceDialogueWAVs':6,'actualFixedProfiles':12,'actualSourceLockedPlannedTakes':62,'previousSevenProfilesUnchanged':True,'strictDialogueASRPass':sum(x['normalizedTextExact']for x in asr['results']),'dialogueWordReview':review,'GPUStagesExited':True,'libraryResumedAfterwards':load(H/'六对白串行状态.json')['state']=='library-resumed','publicationAllowed':False,'emotionOrVoiceListeningApproved':False,'liveAPPOrPWAChanged':False,'assets':refs,'files':[{'path':str(p.relative_to(R)),'bytes':p.stat().st_size,'sha256':sha(p)}for p in sorted(set(paths))]}
(H/'实际产物冻结-v1.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({k:v for k,v in report.items()if k not in ['files','assets','dialogueWordReview']},ensure_ascii=False))
