"""Export pinned House soundscape JSON and aliases; never copy media or publish."""
from pathlib import Path
import hashlib,json,datetime
D=Path(__file__).resolve().parent.parent;O=Path(__file__).resolve().parent
V=D/'导演百赌推进运行时-v6-整轨词时点';B=D/'框架章节导演桥接-v1-DWLHouse'
J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
H=lambda b:hashlib.sha256(b).hexdigest()
SHA=lambda p:H(Path(p).read_bytes())
assert SHA(V/'候选冻结.json')=='83820557143aea4053b2dde743e3958a0214b2a66d25b4f4d492036358c2ac93'
p=V/'app/house-sound-catalog.js';f=J(V/'候选冻结.json');assert SHA(p)==next(x['sha256']for x in f['files']if x['path']=='app/house-sound-catalog.js')
s=p.read_text(encoding='utf-8-sig').strip();pre='window.HOUSE_SOUND_CATALOG=';assert s.startswith(pre)and s.endswith(';');C=J(V/'静态别名白名单.json');S=json.loads(s[len(pre):-1])
payload=B/'chapter-payload.candidate.json';assert SHA(payload)=='79c3ffb9ef02e30c44bbc256e278bbaff113dbc46603929440065b950121ac20'
P=J(payload);contract=P['data']['director']['chapters']['dwl'][0]['runtimeContract'];src=contract['sourceIndex'];scenes={x['id']:x for x in P['data']['scenes']};aliases={};files={};checks=[];provenance=[]
def add(old,expect_sha=None,expect_bytes=None):
 a=C[old];p=Path(a['path']);b=p.read_bytes();assert H(b)==a['sha256']and len(b)==a['bytes'];assert not expect_sha or a['sha256']==expect_sha;assert expect_bytes is None or len(b)==expect_bytes
 dest='media/dwl/house/'+a['sha256'][:32]+p.suffix.lower();aliases[dest]=a;files[dest]={'path':dest,'size':len(b),'sha256':a['sha256']};checks.append({'path':str(p),'bytes':len(b),'sha256':H(b)});return dest
for item in S['music']+S['sfx']:
 old=item['src'];dest=add(old,item['sha256'],item['bytes']);provenance.append({'jobId':item['jobId'],'candidateSource':item.get('candidateSource'),'suggestedPackPath':item.get('suggestedPackPath'),'loopSeamAudition':item.get('loopSeamAudition')})
 for key in ['candidateSource','suggestedPackPath','loopSeamAudition']:item.pop(key,None)
 item['src']=dest;item['publicationAllowed']=False;item['readyForRuntime']=False
 item['portableAudioKey']='role:house.sound.'+item['sha256'][:32]
 for cue in item.get('sourceCues',[]):
  u=src[cue['sceneId']]['units'][cue['sourceUnitIndex']];text=u['textExact'];assert H(text.encode())==cue['sourceUnitTextSHA256']==u['sourceUnitTextSHA256'];a,b=cue['sourceCharStartUTF16'],cue['sourceCharEndUTF16'];assert text.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')==cue['textExact']
S['attributionHref']=add(S['attributionHref']);alignments=[]
for a in S['automaticFXAlignments']:
 scene=scenes[a['sceneId']];u=src[a['sceneId']]['units'][a['sourceUnitIndex']];assert u['sourceUnitTextSHA256']==a['sourceUnitTextSHA256']
 matches=[m for m in scene['units']if m.get('originalAudioKey')==a['audioKey']and m.get('wavSHA256')==a['actualWAVSHA256']]
 oldkey=a['audioKey'];a['originalAudioKey']=oldkey;a['currentPortableBindingVerified']=len(matches)==1
 if len(matches)==1:
  m=matches[0];assert isinstance(a['seconds'],(int,float))and 0<=a['seconds']<m['durationSeconds'];a['audioKey']=m['audioPath'];a['boundSourceChainId']=contract['sourceChainId']
 else:a['audioKey']=None;a['blockedReason']='historical-alignment-does-not-match-current-whole-track'
 # Preserve evidence without auto enabling historical, unlistened cues.
 a['enabledByDefault']=False;a['humanWordTimingApproved']=False
 alignments.append(a)
assert len(S['music'])==2 and len(S['sfx'])==9 and len(files)==12 and len(alignments)==7
S.update(schemaVersion=1,campaignId='dwl',chapterId='the_house_always_wins',sourceChainId=contract['sourceChainId'],providerId=contract['providerId'],candidateOnly=True,publicationAllowed=False,automaticAudioOwnerCreated=False,requiresExistingSingleMediaOwner=True)
for item in S['music']+S['sfx']:
 assert item['src']in files and not Path(item['src']).is_absolute()
assert len({x['jobId']for x in S['music']+S['sfx']})==11
out={'schemaVersion':1,'target':{'campaignId':'dwl','chapterId':'the_house_always_wins','runtimeContractField':'soundscape','basePayloadSHA256':SHA(payload),'sourceChainId':contract['sourceChainId']},'soundscape':S,'additionalVoices':{x['portableAudioKey']:x['src']for x in S['music']+S['sfx']},'additionalFiles':list(files.values()),'candidateOnly':True,'notAnInstallablePack':True}
(O/'house-soundscape.delta.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
(O/'媒体仅别名.json').write_text(json.dumps(aliases,ensure_ascii=False,indent=2),encoding='utf-8')
report={'at':datetime.datetime.now().astimezone().isoformat(),'catalogSourceSHA256':SHA(V/'app/house-sound-catalog.js'),'basePayloadSHA256':SHA(payload),'actualSmallMediaSHAChecks':checks,'musicLoops':2,'sfx':9,'attributionFiles':1,'sourceCueExactSpanChecks':sum(len(x.get('sourceCues',[]))for x in S['sfx']),'alignmentBindingsCurrent':sum(a['currentPortableBindingVerified']for a in alignments),'alignmentBindingsBlocked':sum(not a['currentPortableBindingVerified']for a in alignments),'originalLocalOnlyProvenance':provenance,'mediaCopied':False,'networkGPUOrAudioUsed':False,'formalInstalled':False,'artisticOrNativeQAClaimed':False}
(O/'声景数据实核.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items()if k not in ['actualSmallMediaSHAChecks','originalLocalOnlyProvenance','at']}))