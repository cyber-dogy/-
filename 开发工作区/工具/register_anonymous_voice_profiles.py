"""Register actual five anonymous references, preserving all seven existing fixed actors."""
from pathlib import Path
import argparse,sys,json,hashlib,copy,importlib.util
ROOT=Path(__file__).resolve().parents[2];DEV=ROOT/'开发工作区';sys.path.insert(0,str(DEV/'工具'));import verify_voice_identity as guard
load=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
h=lambda v:hashlib.sha256(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--apply',action='store_true');a=ap.parse_args();oldpath=DEV/'角色声线固定接续-v1/可渲染角色声线库.json';assert sha(oldpath)=='e381205d5007e6fae125f6b562ef029f52b865364d9947970b0b524dbfa8adb1';old=load(oldpath);registry=copy.deepcopy(old)
 script=DEV/'匿名角色固定参考执行-v1/render_anonymous_references.py';sp=importlib.util.spec_from_file_location('actual_five',script);actual=importlib.util.module_from_spec(sp);sp.loader.exec_module(actual);plan=actual.validate();check=actual.check(plan);assert check['referenceAndPromptReady'],'All five real references and ICL prompts must exist before registration'
 newids=[];equivalent=[]
 for job in plan['jobs']:
  ref=actual.reference(job);prompt=actual.prompt(job);cid=job['canonicalId'];assert cid not in {p['characterId']for p in old['profiles']};newids.append(cid);equivalent.append(job['voiceId'])
  p={'characterId':cid,'profileId':job['voiceId'],'profileVersion':1,'baseVoice':job['baseVoice'],'globalTone':job['globalDelivery'],'speakerSeed':job['speakerSeed'],'modelPin':'Qwen3-TTS-12Hz-1.7B-Base','realPersonAudioUsed':False,'artisticListeningPassed':False,'publicationAllowed':False,'emotionInstructSupported':False,'sourceRoleRecordSHA256':h(job),'sourceActorScope':job['scope'],'method':'fixed-reference-ICL','reference':{'path':ref['path'],'sha256':ref['sha256'],'text':job['referenceText'],'textSHA256':job['referenceTextSHA256'],'cachedPrompt':{'path':prompt['path'],'sha256':prompt['sha256'],'trustedSelfGeneratedPickle':True,'GPUModelLoadingNotPerformed':True}},'renderAllowed':True,'referenceTextASRVerified':False,'creativeAgeBrief':job['creativeAgeBrief'],'creativeAgeIsNotOfficialLore':True,'voiceGenderDirection':job['voiceGenderDirection'],'sourceSpeakerAttributionPending':any(t['speakerAttributionPending']for t in job['sourceLineTargets'])}
  p['immutableIdentitySHA256']=guard.identity_digest(p);registry['profiles'].append(p)
 registry['missingProfiles']=[p for p in old['missingProfiles']if p['profileId']not in equivalent];registry.update(schemaVersion=2,sourceCanonicalLibrarySHA256=sha(oldpath),newSourceActorIds=newids,legacyProfilesExactlyUnchanged=True)
 registry['sourceFiles']+= [{'path':str(actual.SOURCE),'sha256':sha(actual.SOURCE)}]+[{'path':j['referenceGenerationJob']['outputMetadata'],'sha256':sha(j['referenceGenerationJob']['outputMetadata'])}for j in plan['jobs']]+[{'path':j['fixedBaseICLJob']['outputMetadata'],'sha256':sha(j['fixedBaseICLJob']['outputMetadata'])}for j in plan['jobs']]
 for p in registry['profiles']:guard.check_profile(registry,p['characterId'])
 assert registry['profiles'][:len(old['profiles'])]==old['profiles'];source=DEV/'导演战役任务包-v1/DWL-01-百赌百胜/整章逐场导演与声线分区.json';director=load(source);scenes={s['sceneId']:s for s in director['scenes']};profiles={p['characterId']:p for p in registry['profiles']};bindings=[]
 for take in director['voiceTakeJobs']:
  p=profiles[take['characterId']];binding={'characterId':p['characterId'],'profileId':p['profileId'],'immutableIdentitySHA256':p['immutableIdentitySHA256'],'directorTakeSHA256':h(take),'legacyDirectorProfileAlias':take['voiceProfileId']};spec=guard.validate_take(take,binding,registry,scenes[take['sceneId']]);bindings.append({'binding':binding,'renderSpec':spec,'enqueued':False,'existingMediaReuseAuditRequired':True})
 assert len(bindings)==62;selected=[b for b in bindings if b['binding']['characterId']in newids];assert len(selected)==6
 report={'sourceDirectorPath':str(source),'sourceDirectorSHA256':sha(source),'sourceCanonicalLibraryPath':str(oldpath),'sourceCanonicalLibrarySHA256':sha(oldpath),'renderablePlannedTakes':bindings,'blockedTakes':[],'newAnonymousTakes':selected,'actualFixedProfiles':len(registry['profiles']),'actualNewDialogueProduced':0,'artisticListeningPassed':False,'publicationAllowed':False,'originalQueueChanged':False,'GPUUsed':False}
 if a.apply:
  dest=DEV/'角色声线固定接续-v2';dest.mkdir(parents=True,exist_ok=True)
  for name,v in [('可渲染角色声线库.json',registry),('百赌62声线源词锁定渲染候选.json',report)]:
   p=dest/name;text=json.dumps(v,ensure_ascii=False,indent=2);assert not p.exists()or p.read_text('utf-8')==text,'Do not overwrite different frozen identity';p.write_text(text,encoding='utf-8')
  assert sha(oldpath)==registry['sourceCanonicalLibrarySHA256']
 print(json.dumps({'actualProfiles':len(registry['profiles']),'sourceLockedTakes':len(bindings),'newAnonymousTakes':len(selected),'legacySevenUnchanged':True,'written':a.apply,'publicationAllowed':False},ensure_ascii=False))
if __name__=='__main__':main()
