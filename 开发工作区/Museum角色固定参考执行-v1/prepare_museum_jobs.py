from pathlib import Path
import json,hashlib,copy,sys
R=Path(r'G:/诡镇奇谈/自建过场');D=R/'开发工作区';O=Path(__file__).resolve().parent;OLD=D/'角色声线固定接续-v2/可渲染角色声线库.json';CFILE=D/'导演博物馆实际接续-v1/museum-source-contract.json'
load=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
T=lambda s:hashlib.sha256(s.encode()).hexdigest()
V=lambda v:T(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')))
def save(name,obj):(O/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def n16(t):return len(t.encode('utf-16-le'))//2
assert H(OLD)=='5f554a73a1a5fc207cfd0288cab5efa9140531198746b84747bddd9b189f70de'
C=load(CFILE);old=load(OLD);assert len(old['profiles'])==12;raw=load(C['rawSource']['path']);assert H(C['rawSource']['path'])==C['rawSource']['sha256'];scenes=[];takes=[]
perf={'henry_armitage':{'emotion':'worried-restrained-urgent-without-shouting','intensity':.28,'pauseSeconds':.4,'breath':'quiet-natural','turnGapSeconds':.45},'adam_lynch':{'emotion':'guarded-nervous-uncertain-not-comic','intensity':.25,'pauseSeconds':.3,'breath':'quiet-natural','turnGapSeconds':.4},'harold_walsted':{'emotion':'shocked-frightened-restrained-fragile-not-shouted','intensity':.3,'pauseSeconds':.45,'breath':'slightly-unsteady-not-gasping','turnGapSeconds':.5}}
for s in C['scenes'].values():
    if not s.get('requiresCharacterActor'):continue
    ptr=s['source']['pointer'];field=raw
    for token in ptr.split('/')[1:]:field=field[int(token)]if isinstance(field,list)else field[token]
    units=[];cursor=0
    for u in s['units']:
        text=u['textExact'];start=field.find(text,cursor);assert start>=0 and field.find(text,start+1)<0
        units.append({'sourceUnitIndex':u['unitIndex'],'textExact':text,'sourceUnitTextSHA256':T(text),'sourceFieldSpanUTF16':[n16(field[:start]),n16(field[:start+len(text)])],'partitions':copy.deepcopy(u['speakerPartitions'])});cursor=start+len(text)
        for k,p in enumerate(u['speakerPartitions']):
            cid=p['actorId']
            if cid=='narrator':continue
            a,b=p['rangeUTF16'];assert text.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')==p['textExact']
            jid='voice:'+s['sceneId']+':unit'+str(u['unitIndex'])+':quote'+str(k+1)
            takes.append({'jobId':jid,'sceneId':s['sceneId'],'characterId':cid,'voiceProfileId':next(x['profileId']for x in old['profiles']+old['missingProfiles']if x['characterId']==cid),'sourceSegments':[{'unitIndex':u['unitIndex'],'sourceCharStartUTF16':a,'sourceCharEndUTF16':b,'characterId':cid,'textExact':p['textExact'],'performance':perf[cid]}],'ttsInputExact':p['textExact'],'voiceIdentityOverrides':None,'requiresHumanListening':True,'published':False})
    scenes.append({'sceneId':s['sceneId'],'source':{'file':C['rawSource']['path'],'fileSHA256':C['rawSource']['sha256'],'jsonPointer':ptr,'fieldTextExact':field,'fieldTextSHA256':T(field)},'sourceUnits':units,'narratorPartitionsPreserved':True,'wholeSceneNotCompletedByRoleTakesOnly':True})
assert len(takes)==7 and sorted(t['characterId']for t in takes).count('adam_lynch')==4
jobdoc={'schemaVersion':1,'sourceContract':str(CFILE),'sourceContractSHA256':H(CFILE),'scenes':scenes,'voiceTakeJobs':takes,'sourceEffectsExecuted':False,'published':False,'APPModified':False};save('Museum七角色引语与旁白分区.json',jobdoc)
legacyplan=load(D/'导演战役任务包-v3/DWL-01-声音复用与匿名参考/五匿名角色原创参考与固定ICL作业.json');jobs=[]
briefs={
 'adam_lynch':{'displayName':'亚当·林奇','age':[21,30],'base':'一位原创虚构的年轻成年男性博物馆保安，平实自然的中音，音区略轻但不是儿童或女性声。语音清楚，略拘谨，留意周围的动静，停连谨慎，口语化、克制，不故意结巴，不大喊，不作老教授干沙声，不用浑厚广播腔，不模仿真实人物。','text':'请等一下，我先看看值班簿。这里的门我还不太熟，你先别着急，等我确认清楚以后，再带你到那边去。要是有什么声音，也请先告诉我。'},
 'harold_walsted':{'displayName':'哈罗德·维尔斯特','age':[45,60],'base':'一位原创虚构的中年男性博物馆馆长，自然中低音，清楚而谨慎，声线较结实平直，带学者整理事情的习惯。说话沉着、克制，稍紧张时只以轻微停顿和气息表达。不要高龄教授的薄沙哑声，不故意颤抖，不用旁白播音腔，不大喊，不模仿真实人物。','text':'请先把东西放在桌边，让我看一眼记录。这些藏品需要按顺序登记，等我核对完毕，我们再商量该怎么办。别着急，我会把知道的情况告诉你。'}}
for cid,x in briefs.items():
    missing=next(x for x in old['missingProfiles']if x['characterId']==cid);job=copy.deepcopy(legacyplan['jobs'][0]);voice=missing['profileId'];dest=O/'原创实际参考'/voice;instr=x['base']+' '+old['profiles'][0]['globalTone'];ref=x['text']
    job.update(sceneActorId=cid,canonicalId=cid,voiceId=voice,scope='Museum named source role, source card 02139 Adam guard /02138 Harold curator; age is original casting direction, not established lore',displayName=x['displayName'],creativeAgeBrief=x['age'],creativeAgeIsNotOfficialLore=True,voiceGenderDirection='male',genderSourceStatus='named source male role; exact age is creative casting',baseVoice=x['base'],globalDelivery=old['profiles'][0]['globalTone'],voiceDesignInstruction=instr,voiceDesignInstructionSHA256=T(instr),referenceText=ref,referenceTextSHA256=T(ref),designSeed=missing['referenceDesignSeed'],speakerSeed=missing['speakerSeed'],humanNamingNeededBeforeCandidateDesign=False,realPersonAudioUsed=False,publicationAllowed=False)
    for key in ('legacyUnrenderedProposalId','legacyProposalVoiceIDAndSeedsRetained'):job.pop(key,None)
    job['referenceGenerationJob'].update(seed=job['designSeed'],text=ref,instruct=instr,outputWAV=str(dest/'原创参考.wav'),outputMetadata=str(dest/'reference.json'))
    job['fixedBaseICLJob'].update(speakerSeed=job['speakerSeed'],expectedReferenceWAV=str(dest/'原创参考.wav'),referenceTextSHA256=T(ref),cachedPromptPath=str(dest/'固定ICL.pt'),outputMetadata=str(dest/'固定ICL.json'))
    job['sourceLineTargets']=[{'directorVoiceJobId':t['jobId'],'sceneId':t['sceneId'],'sourceUnitIndex':t['sourceSegments'][0]['unitIndex'],'rangeUTF16':[t['sourceSegments'][0]['sourceCharStartUTF16'],t['sourceSegments'][0]['sourceCharEndUTF16']],'sourceTextExact':t['ttsInputExact'],'performanceTarget':t['sourceSegments'][0]['performance'],'speakerAttributionPending':False}for t in takes if t['characterId']==cid]
    job['fallbackForbidden']=['henry_armitage','francis_morgan','peter_clover','lita_chandler','Uncle_Fu narrator'];jobs.append(job)
plan={'schemaVersion':3,'sourceDirectorOverlay':str(O/'Museum七角色引语与旁白分区.json'),'sourceDirectorOverlaySHA256':H(O/'Museum七角色引语与旁白分区.json'),'sourceCanonicalLibrary':str(OLD),'sourceCanonicalLibrarySHA256':H(OLD),'sourceModelPins':old['modelPins'],'sourceDependencies':[{'path':str(CFILE),'sha256':H(CFILE)},{'path':C['rawSource']['path'],'sha256':C['rawSource']['sha256']}],'jobs':jobs,'old12ProfilesMustRemainExactlyUnchanged':True,'ArmitageReferenceAndICLReuseOnly':True,'resourcePolicy':{'capGiB':5.2,'reserveGiB':3,'singleGPU':True},'published':False};save('两角色原创参考与固定ICL作业.json',plan)
# Bounded derivation of the reviewed staged renderer: no guard removed.
s=(D/'匿名角色固定参考执行-v1/render_anonymous_references.py').read_text(encoding='utf-8-sig')
s=s.replace("SOURCE=DEV/'导演战役任务包-v3/DWL-01-声音复用与匿名参考/五匿名角色原创参考与固定ICL作业.json'","SOURCE=HERE/'两角色原创参考与固定ICL作业.json'")
s=s.replace("OUTROOT=SOURCE.parent/'匿名实际参考';REASON='root-five-anonymous-fixed-reference-v1'","OUTROOT=HERE/'原创实际参考';REASON='root-museum-fixed-voices-v1'")
s=s.replace("assert len(plan['jobs'])==5","assert len(plan['jobs'])==2 and {j['canonicalId'] for j in plan['jobs']}=={'adam_lynch','harold_walsted'}\n for dep in plan['sourceDependencies']:assert sha(dep['path'])==dep['sha256']")
s=s.replace("'five-anonymous-'","'museum-original-'").replace("'five-original-anonymous-reference-ICL'","'museum-two-original-reference-ICL'")
(O/'render_museum_references.py').write_text(s,encoding='utf-8')
s=(D/'匿名角色固定参考执行-v1/render_six_locked_takes.py').read_text(encoding='utf-8-sig')
s=s.replace("REG=D/'角色声线固定接续-v2/可渲染角色声线库.json';BOUND=D/'角色声线固定接续-v2/百赌62声线源词锁定渲染候选.json'","REG=H/'角色声线库-v3/可渲染角色声线库.json';BOUND=H/'Museum七声线源词锁定渲染候选.json'")
s=s.replace("'root-six-anonymous-source-turns-v1'","'root-museum-fixed-voices-v1'").replace("'six-anonymous-dialogue'","'museum-role-takes'")
s=s.replace("jobs=b['newAnonymousTakes'];assert len(jobs)==6 and len({j['binding']['characterId']for j in jobs})==5","jobs=b['museumTakes'];assert len(jobs)==7 and {j['binding']['characterId']for j in jobs}=={'henry_armitage','adam_lynch','harold_walsted'}")
s=s.replace('实际六段对白.json','实际七段角色对白.json').replace('assert len(results)==6','assert len(results)==7').replace('SIX_SOURCE_TAKES_COMPLETE','SEVEN_MUSEUM_SOURCE_TAKES_COMPLETE')
(O/'render_seven_locked_takes.py').write_text(s,encoding='utf-8')
print(json.dumps({'sourceLockedQuotes':len(takes),'newOriginalRoles':len(jobs),'sourceSHA':C['rawSource']['sha256'],'legacyRegistrySHA256':H(OLD),'torchImported':False},ensure_ascii=False))
