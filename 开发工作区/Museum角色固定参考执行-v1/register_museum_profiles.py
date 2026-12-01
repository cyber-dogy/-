"""Register two actual Museum actors, exact-preserving all twelve prior profiles and sources."""
from pathlib import Path
import json,hashlib,copy,sys,importlib.util
R=Path(r'G:/诡镇奇谈/自建过场');D=R/'开发工作区';O=Path(__file__).resolve().parent;OLD=D/'角色声线固定接续-v2/可渲染角色声线库.json';sys.path.insert(0,str(D/'工具'));import verify_voice_identity as v
load=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'));H=v.digest
hashobj=lambda x:hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def write_once(p,d):
    p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);s=json.dumps(d,ensure_ascii=False,indent=2)
    if p.exists():assert p.read_text(encoding='utf-8')==s,'immutable Museum registry/binding differs'
    else:p.write_text(s,encoding='utf-8')
def chunks(text):
    i=text.index('[',text.index('"profiles"'))+1;out=[];decoder=json.JSONDecoder()
    while True:
        while text[i].isspace()or text[i]==',':i+=1
        if text[i]==']':return out
        obj,end=decoder.raw_decode(text,i);out.append((obj['characterId'],text[i:end].encode('utf-8')));i=end
assert H(OLD)=='5f554a73a1a5fc207cfd0288cab5efa9140531198746b84747bddd9b189f70de';old=load(OLD);assert len(old['profiles'])==12
sp=importlib.util.spec_from_file_location('museum_actual_refs',O/'render_museum_references.py');a=importlib.util.module_from_spec(sp);sp.loader.exec_module(a);plan=a.validate();assert a.check(plan)['referenceAndPromptReady'];reg=copy.deepcopy(old)
for j in plan['jobs']:
    ref=a.reference(j);prompt=a.prompt(j);cid=j['canonicalId'];assert cid not in {p['characterId']for p in old['profiles']}
    p={'characterId':cid,'profileId':j['voiceId'],'profileVersion':1,'baseVoice':j['baseVoice'],'globalTone':j['globalDelivery'],'speakerSeed':j['speakerSeed'],'modelPin':'Qwen3-TTS-12Hz-1.7B-Base','realPersonAudioUsed':False,'artisticListeningPassed':False,'publicationAllowed':False,'emotionInstructSupported':False,'sourceRoleRecordSHA256':hashobj(j),'sourceActorScope':j['scope'],'method':'fixed-reference-ICL','reference':{'path':ref['path'],'sha256':ref['sha256'],'text':j['referenceText'],'textSHA256':j['referenceTextSHA256'],'cachedPrompt':{'path':prompt['path'],'sha256':prompt['sha256'],'trustedSelfGeneratedPickle':True,'GPUModelLoadingNotPerformed':True}},'renderAllowed':True,'referenceTextASRVerified':False,'creativeAgeBrief':j['creativeAgeBrief'],'creativeAgeIsNotOfficialLore':True,'voiceGenderDirection':'male','sourceSpeakerAttributionPending':False}
    p['immutableIdentitySHA256']=v.identity_digest(p);reg['profiles'].append(p)
reg['missingProfiles']=[p for p in old['missingProfiles']if p['characterId']not in {'adam_lynch','harold_walsted'}];reg.update(schemaVersion=3,sourceCanonicalLibrarySHA256=H(OLD),sourceCanonicalLibraryPath=str(OLD),newSourceActorIds=['adam_lynch','harold_walsted'],legacyProfilesExactlyUnchanged=True,MuseumCandidateOnly=True)
reg['sourceFiles']+= [{'path':str(a.SOURCE),'sha256':H(a.SOURCE)}]+[{'path':j[k]['outputMetadata'],'sha256':H(j[k]['outputMetadata'])}for j in plan['jobs']for k in ('referenceGenerationJob','fixedBaseICLJob')]
assert reg['profiles'][:12]==old['profiles'];assert len(reg['profiles'])==14
for p in reg['profiles']:v.check_profile(reg,p['characterId'])
newtext=json.dumps(reg,ensure_ascii=False,indent=2);before=chunks(OLD.read_text(encoding='utf-8-sig'));after=chunks(newtext);assert before==after[:12],'Original profile byte spans must remain exactly identical'
source=O/'Museum七角色引语与旁白分区.json';doc=load(source);scenes={s['sceneId']:s for s in doc['scenes']};profiles={p['characterId']:p for p in reg['profiles']};rows=[]
for t in doc['voiceTakeJobs']:
    p=profiles[t['characterId']];binding={'characterId':p['characterId'],'profileId':p['profileId'],'immutableIdentitySHA256':p['immutableIdentitySHA256'],'directorTakeSHA256':hashobj(t)}
    spec=v.validate_take(t,binding,reg,scenes[t['sceneId']]);rows.append({'binding':binding,'renderSpec':spec,'enqueued':False})
assert len(rows)==7
bound={'sourceDirectorPath':str(source),'sourceDirectorSHA256':H(source),'sourceCanonicalLibraryPath':str(OLD),'sourceCanonicalLibrarySHA256':H(OLD),'museumTakes':rows,'actualFixedProfiles':14,'old12ProfileObjectsAndRawUTF8SpansExactlyUnchanged':True,'artisticListeningPassed':False,'publicationAllowed':False,'originalQueueChanged':False}
checks=[]
for name,mutate in [('identity override',lambda t,b,r:t.update(voiceIdentityOverrides={'speakerSeed':123})),('wrong source words',lambda t,b,r:t['sourceSegments'][0].update(textExact=t['ttsInputExact']+'错')),('bad span',lambda t,b,r:t['sourceSegments'][0].update(sourceCharStartUTF16=1)),('different profile binding',lambda t,b,r:b.update(profileId='wrong')),('identity seed changed',lambda t,b,r:r['profiles'][2].update(speakerSeed=1)),('unknown actor',lambda t,b,r:t.update(characterId='unregistered'))]:
    t=copy.deepcopy(doc['voiceTakeJobs'][0]);b=copy.deepcopy(rows[0]['binding']);r=copy.deepcopy(reg);mutate(t,b,r)
    # Rebind take content to test downstream checks too, where appropriate.
    if name in ('wrong source words','bad span','identity override','unknown actor'):b['directorTakeSHA256']=hashobj(t)
    try:v.validate_take(t,b,r,scenes[t['sceneId']]);raise AssertionError('guard unexpectedly passed '+name)
    except ValueError:checks.append({'name':name,'rejected':True})
write_once(O/'角色声线库-v3/可渲染角色声线库.json',reg);write_once(O/'Museum七声线源词锁定渲染候选.json',bound)
proof={'sourceRegistry':str(OLD),'sourceRegistrySHA256':H(OLD),'newRegistrySHA256':H(O/'角色声线库-v3/可渲染角色声线库.json'),'original12FileUnchanged':True,'profileObjectsEqual':True,'rawProfileUTF8ByteSpansEqual':True,'oldProfiles':[{'characterId':p['characterId'],'immutableIdentitySHA256':p['immutableIdentitySHA256'],'rawUTF8SpanSHA256':hashlib.sha256(before[i][1]).hexdigest()}for i,p in enumerate(old['profiles'])],'all14ActualReferenceAndPinChecksPassed':True,'sourceLockedTakes':7,'negativeGuardCases':checks,'GPUUsed':False,'APPModified':False,'published':False}
write_once(O/'注册表扩名与原十二字节身份保留.json',proof)
print(json.dumps({'profiles':14,'old12ProfileRawBytesUnchanged':True,'quotes':7,'negativeGuards':len(checks),'newRegistrySHA256':proof['newRegistrySHA256']},ensure_ascii=False))
