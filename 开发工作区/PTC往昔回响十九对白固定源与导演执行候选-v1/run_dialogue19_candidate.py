"""Exact nineteen dialogue candidate. Check-only until actual registry/bindings and a new ROOT19 permit exist."""
from pathlib import Path
import argparse, copy, datetime, hashlib, importlib.util, json, os, re, sys, types

P = Path(__file__).resolve().parent
PLAN = P/'十九对白原词固定源与未绑定执行计划.json'
PLAN_SHA = '8f5c8a49f10214ef41759c17967483e80e1629c9e57ab3784cc09e8a0a929ad8'
BATCH = 'ptc-echoes-exact19-fixed-role-v1'
DEV = P.parent
STUDIO = DEV.parent/'语音工作室'

def load(p): return json.loads(Path(p).read_text('utf-8-sig'))
def sha(p):
    h=hashlib.sha256()
    with Path(p).open('rb') as f:
        for b in iter(lambda:f.read(8*1024**2),b''): h.update(b)
    return h.hexdigest()
def objsha(x): return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def textsha(x): return hashlib.sha256(x.encode()).hexdigest()
def require(v,msg):
    if not v: raise ValueError(msg)
def u16(s,a,b): return s.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')
def pinned(pin): require(sha(pin['path'])==pin['sha256'],'Input changed: '+pin['path'])
def write_once(p,value):
    p=Path(p).resolve();require(p.is_relative_to(DEV.resolve()),'Output must remain in G development workspace')
    data=(json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
    if p.exists(): require(p.read_bytes()==data,'Existing immutable output differs; do not overwrite')
    else:
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open('xb') as f:f.write(data)

def validate_plan(document=None):
    require(sha(PLAN)==PLAN_SHA,'Candidate plan changed')
    q=copy.deepcopy(document) if document is not None else load(PLAN)
    require(q['batchId']==BATCH and q['productionAuthorized'] is False
            and q['requiresSeparateROOT19Permit'] is True and q['narrator49AndInterlude12Excluded'] is True,
            'Exact unapproved nineteen-dialogue scope required')
    for p in q['inputs'].values():pinned(p)
    orig=load(q['inputs']['originalWholePlan']['path'])
    source=load(q['inputs']['source42']['path'])
    for raw in source['rawSourceFiles']:pinned(raw)
    targets=load(q['inputs']['source19Manifest']['path'])
    emotion=load(q['inputs']['performanceMap']['path'])
    originals=[j for j in orig['voiceTakeJobs'] if j['sourceActorId']!='narrator']
    require(len(q['jobs'])==len(originals)==19 and sum(len(j['textExact']) for j in q['jobs'])==301,'Exact19/301 required')
    require(q['actualRegistrySHA256'] is None,'Do not invent actual registry identity')
    require(q['resourceLimits']==load(q['inputs']['referencePlan']['path'])['resourceLimits'],'Resource limits changed')
    for j,o in zip(q['jobs'],originals):
        t=next(t for t in targets['targets'] if t['jobId']==o['jobId'])
        e=next(e for e in emotion['entries'] if e['jobId']==o['jobId'])
        require(j['jobId']==o['jobId'] and j['sourceActorId']==o['sourceActorId']
                and j['proposedProfileId']==o['speakerProfileId'] and j['speakerSeed']==o['speakerSeed'],
                'Original actor/job/seed changed')
        require(j['textExact']==o['exactText'] and j['textSHA256']==o['textSHA256']==textsha(j['textExact'])
                and j['naturalChunks']==o['naturalChunks'] and len(j['naturalChunks'])==1,
                'Original spoken text/whole/chunk keys changed')
        require(j['sourceReferences']==t['sourceReferences'] and j['performanceTarget']==e['performanceTarget']
                and j['performanceRecipeSHA256']==e['performanceRecipeSHA256'],'Source/performance recipe changed')
        require(all(j[k] is None for k in ['immutableIdentitySHA256','actualReferenceSHA256','actualICLSHA256','actualWordClock'])
                and j['performanceApplied'] is False and j['independentEmotionInstructSupported'] is False,
                'Planned identity/clock/conditioning cannot be promoted')
        for r in j['sourceReferences']:
            f=next(f for f in source['fields'] if f['index']==r['fieldIndex'])
            require(textsha(f['proposedChineseExact'])==r['sourceFieldSHA256']
                    and u16(f['proposedChineseExact'],r['sourceCharStartUTF16'],r['sourceCharEndUTF16'])==j['textExact'],
                    'Original UTF16 words or field SHA changed')
    require(len({j['sourceActorId'] for j in q['jobs']})==9,'No narrator or substituted actor fallback')
    return q

def identity_guard(q):
    p=q['inputs']['identityGuard']['path']
    spec=importlib.util.spec_from_file_location('exact19_original_voice_identity',p)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def bind_actual(q,registry_path,registry_sha,output):
    require(registry_path and registry_sha and sha(registry_path)==registry_sha,'Actual registry SHA required')
    require(Path(registry_path).resolve()==Path(q['actualRegistryExpectedPath']).resolve(),'Expected independent actual50 successor required')
    guard=identity_guard(q);reg=guard.load_registry(registry_path)
    require(len(reg['profiles'])==50 and reg.get('source41ProfilesExactlyUnchanged') is True
            and reg.get('ROOTNineReferencePermitSHA256')=='23b378250dc871896392f186d8cb13637b9ae5374354f3dc1ac83f86304f40a0',
            'Actual nine-reference registry lineage required')
    refspec=importlib.util.spec_from_file_location('exact19_pinned_reference_adapter',q['inputs']['referenceAdapter']['path'])
    ref=importlib.util.module_from_spec(refspec);refspec.loader.exec_module(ref)
    rq=ref.validate_plan();engine=ref.engine(rq)
    ref.require_previous_exit(rq,engine,'prompt')
    rows=[]
    source_doc=load(q['inputs']['source42']['path'])
    original_jobs=load(q['inputs']['originalWholePlan']['path'])['voiceTakeJobs']
    for j in q['jobs']:
        p=guard.check_profile(reg,j['sourceActorId'])
        require(p['profileId']==j['proposedProfileId'] and p['speakerSeed']==j['speakerSeed']
                and p['method']=='fixed-reference-ICL' and p['modelPin']=='Qwen3-TTS-12Hz-1.7B-Base'
                and p['emotionInstructSupported'] is False and p['actualSpokenReferenceTextVerifiedByROOT'] is True
                and p['reference']['cachedPrompt']['sha256'],
                'Actual fixed performer differs from source proposal')
        parent=next(r for r in rq['jobs'] if r['canonicalId']==j['sourceActorId'])
        actual_ref,actual_icl=engine.reference(parent),engine.prompt(parent)
        require(actual_ref and actual_icl and actual_ref['sha256']==p['reference']['sha256']
                and actual_icl['sha256']==p['reference']['cachedPrompt']['sha256'],'Actual reference/ICL evidence changed')
        field=next(f for f in source_doc['fields'] if f['index']==j['sourceReferences'][0]['fieldIndex'])
        original_job=next(t for t in original_jobs if t['jobId']==j['jobId'])
        spec=dict(jobId=j['jobId'],characterId=j['sourceActorId'],profileId=p['profileId'],
                  immutableIdentitySHA256=p['immutableIdentitySHA256'],speakerSeed=p['speakerSeed'],
                  reference=copy.deepcopy(p['reference']),exactText=j['textExact'],textSHA256=j['textSHA256'],
                  sourceFileSHA256=q['inputs']['source42']['sha256'],
                  originalRawSourceFileSHA256=field['CN']['sha256'],
                  originalRawJSONPointer=field['CN']['pointer'],
                  sourceOriginalFullJobSHA256=objsha(original_job),performanceSequence=[j['performanceTarget']],
                  performanceRecipeSHA256=j['performanceRecipeSHA256'],naturalChunkKey=j['naturalChunks'][0]['chunkKey'],
                  sourceReferences=j['sourceReferences'],performanceApplied=False,
                  independentEmotionInstructSupported=False)
        rows.append(dict(binding=dict(characterId=p['characterId'],profileId=p['profileId'],
                         immutableIdentitySHA256=p['immutableIdentitySHA256'],directorTakeSHA256=objsha(j)),renderSpec=spec))
    bound=dict(schemaVersion=1,batchId=BATCH,candidatePlanPath=str(PLAN),candidatePlanSHA256=PLAN_SHA,
               registry=dict(path=str(Path(registry_path).resolve()),sha256=registry_sha),
               dialogueTakes=rows,Root19RenderPermitStillRequired=True,actualWordClock=None,GPUUsed=False)
    write_once(output,bound)
    return bound

def validate_binding(q,bound,registry):
    require(bound['batchId']==BATCH and bound['candidatePlanSHA256']==PLAN_SHA
            and len(bound['dialogueTakes'])==19,'Exact19 actual binding required')
    require(Path(bound['registry']['path']).resolve()==Path(q['actualRegistryExpectedPath']).resolve()
            and len(registry['profiles'])==50 and registry.get('source41ProfilesExactlyUnchanged') is True
            and registry.get('ROOTNineReferencePermitSHA256')=='23b378250dc871896392f186d8cb13637b9ae5374354f3dc1ac83f86304f40a0',
            'Exact reviewed actual50 registry required')
    pinned(bound['registry']);guard=identity_guard(q)
    source_doc=load(q['inputs']['source42']['path'])
    original_jobs=load(q['inputs']['originalWholePlan']['path'])['voiceTakeJobs']
    for row,j in zip(bound['dialogueTakes'],q['jobs']):
        p=guard.check_profile(registry,j['sourceActorId']);spec=row['renderSpec'];b=row['binding']
        field=next(f for f in source_doc['fields'] if f['index']==j['sourceReferences'][0]['fieldIndex'])
        original_job=next(t for t in original_jobs if t['jobId']==j['jobId'])
        require(b['directorTakeSHA256']==objsha(j) and b['characterId']==j['sourceActorId']
                and b['profileId']==p['profileId']==j['proposedProfileId']
                and b['immutableIdentitySHA256']==p['immutableIdentitySHA256']==spec['immutableIdentitySHA256'],
                'Actual identity binding changed')
        require(p['method']=='fixed-reference-ICL' and p['modelPin']=='Qwen3-TTS-12Hz-1.7B-Base'
                and p['emotionInstructSupported'] is False and p['actualSpokenReferenceTextVerifiedByROOT'] is True,
                'Only reviewed pinned Base fixed ICL is supported')
        require(spec['jobId']==j['jobId'] and spec['characterId']==j['sourceActorId']
                and spec['profileId']==p['profileId'] and spec['exactText']==j['textExact'] and spec['textSHA256']==j['textSHA256']
                and spec['sourceReferences']==j['sourceReferences'] and spec['reference']==p['reference']
                and spec['speakerSeed']==p['speakerSeed']==j['speakerSeed']
                and spec['sourceFileSHA256']==q['inputs']['source42']['sha256']
                and spec['originalRawSourceFileSHA256']==field['CN']['sha256']
                and spec['originalRawJSONPointer']==field['CN']['pointer']
                and spec['sourceOriginalFullJobSHA256']==objsha(original_job)
                and spec['performanceRecipeSHA256']==j['performanceRecipeSHA256']
                and spec['performanceSequence']==[j['performanceTarget']]
                and spec['naturalChunkKey']==j['naturalChunks'][0]['chunkKey']
                and spec['performanceApplied'] is False
                and spec['independentEmotionInstructSupported'] is False,'Source/reference/performance binding changed')
    return True

def validate_permit(q,bindings_sha,permission,permission_sha):
    require(permission and permission_sha and sha(permission)==permission_sha,'New exact ROOT19 render permit required')
    grant=load(permission)
    require(grant.get('approvedBy')=='ROOT' and grant.get('renderAuthorized') is True
            and grant.get('batchId')==BATCH and grant.get('wholeJobs')==19
            and grant.get('charactersUTF16')==301 and grant.get('fixedProfiles')==9
            and grant.get('candidatePlanSHA256')==PLAN_SHA and grant.get('actualBindingsSHA256')==bindings_sha
            and grant.get('performanceMapSHA256')==q['inputs']['performanceMap']['sha256']
            and grant.get('source42SHA256')==q['inputs']['source42']['sha256']
            and grant.get('resourceLimits')==q['resourceLimits'],
            'Reference-only/old narrator/partial permit cannot authorize these19')
    return grant

def safety_helper(q):
    src=Path(q['inputs']['safety']['path']).read_text('utf-8-sig')
    for old,new in [("os.environ[k]='6'","os.environ[k]='4'"),
                    ('(1<<min(6,os.cpu_count() or 1))-1','(1<<min(4,os.cpu_count() or 1))-1'),
                    ("'profileId':'dwl_armitage_original_v1'","'batchId':'"+BATCH+"','profileId':'ptc-echoes-exact19-fixed-role'")]:
        require(src.count(old)==1,'Pinned safety patch parent changed');src=src.replace(old,new)
    m=types.ModuleType('exact19_pinned_safety');m.__file__=q['inputs']['safety']['path']
    exec(compile(src,m.__file__,'exec'),m.__dict__);m.LOCK=STUDIO/'GPU单任务锁.json';return m

def host_gate(q,bindings_sha,permit_sha,window,window_sha,beginning=False):
    require(window and window_sha and sha(window)==window_sha,'Exact fresh ROOT host preflight required')
    w=load(window);now=datetime.datetime.now(datetime.timezone.utc)
    try:
        issued=datetime.datetime.fromisoformat(w['issuedUTC'].replace('Z','+00:00'))
        expiry=datetime.datetime.fromisoformat(w['expiresUTC'].replace('Z','+00:00'))
    except (KeyError,ValueError,TypeError,AttributeError):raise ValueError('Host timestamps required')
    require(issued<=now<expiry<=issued+datetime.timedelta(hours=1)
            and (not beginning or (now-issued).total_seconds()<=600),'Host window expired/not fresh')
    require(w.get('approvedBy')=='ROOT' and w.get('allowGPU') is True and w.get('batchId')==BATCH
            and w.get('stage')=='dialogue' and w.get('hostInspectionConfirmed') is True
            and w.get('voiceWorkerAndLocksChecked') is True and w.get('singleModelAndNoOtherVoiceWorker') is True
            and w.get('runnerSHA256')==sha(__file__) and w.get('candidatePlanSHA256')==PLAN_SHA
            and w.get('actualBindingsSHA256')==bindings_sha and w.get('ROOT19PermitSHA256')==permit_sha
            and w.get('resourceLimits')==q['resourceLimits'], 'Exact19 same-model host scope required')
    budget=load(STUDIO/'资源预算.json')
    require(budget.get('gameMode') is False and budget.get('allowExclusiveGPU') is False
            and budget.get('resumeLibraryAfterExclusive') is False,'Gaming/exclusive/GEN auto-resume not permitted')
    if beginning:require(not budget.get('paused'),'Pause at object boundary')
    validate_plan()

def core_source(parent):
    start=parent.index(" atexit.register(cleanup);pin=registry['modelPins']")
    tail=parent[start:parent.index("\nif __name__=='__main__':")]
    changes=[]
    def replace(old,new,count=1):
        nonlocal tail
        require(tail.count(old)==count,'Pinned Base core patch changed: '+old[:50])
        tail=tail.replace(old,new);changes.append(dict(old=old,new=new,count=count))
    replace("os.environ[k]='2'","os.environ[k]='4'")
    replace('torch.set_num_threads(2)','torch.set_num_threads(4)')
    replace('5.2*1024**3','5.5*1024**3',2)
    replace("max_memory={0:'4812MiB','cpu':'6GiB'}","max_memory={0:'5632MiB','cpu':'6GiB'}")
    replace("assert load(S/'当前语音Worker.json').get('pid')==os.getpid() and load(S/'资源预算.json').get('pauseReason')==REASON;s.window_valid(a.window,'lastking-role-takes-'+a.batch)","assert load(S/'当前语音Worker.json').get('pid')==os.getpid();_host_guard()")
    replace("实际15明确角色对白.json","实际19固定角色对白.json",3)
    replace("jobsToRun=jobs[:8]if a.batch=='A'else jobs[8:]if a.batch=='B'else jobs","jobsToRun=jobs")
    replace(" for row in jobsToRun:\n  registry=", " for row in jobsToRun:\n  _object_boundary();registry=")
    replace("if existing:assert sha(existing['path'])==existing['sha256'];continue", "if existing:_verify_existing(existing,spec,row);continue")
    replace("audio=np.asarray(waves[0],dtype=np.float32).reshape(-1)","assert len(waves)==1,'Batch must remain one';audio=np.asarray(waves[0],dtype=np.float32).reshape(-1)")
    replace("'formattingAncestryVerifiedBeforeGenerate':True", "'approvedSourceAndRawAncestryCheckedBeforeGenerate':True")
    replace("'performanceSequence':spec['performanceSequence'],", "'performanceSequence':spec['performanceSequence'],'performanceRecipeSHA256':spec['performanceRecipeSHA256'],'naturalChunkKey':spec['naturalChunkKey'],'sourceReferences':spec['sourceReferences'],'ROOT19PermitSHA256':_permit_sha,'actualBindingsSHA256':_bindings_sha,'producerPID':os.getpid(),")
    replace("assert len(results)==(8 if a.batch=='A'else 15)","assert len(results)==19")
    replace('LASTKING_15_SOURCE_ACTOR_TAKES_COMPLETE','ECHOES_19_FIXED_SOURCE_ACTOR_TAKES_COMPLETE')
    reverse=tail
    for c in reversed(changes):
        require(reverse.count(c['new'])==c['count'],'Ambiguous Base inverse patch')
        reverse=reverse.replace(c['new'],c['old'])
    require(reverse==parent[start:parent.index("\nif __name__=='__main__':")],'Base core inverse differs')
    return 'def run_gpu_core(registry,jobs,takes,scenes,a):\n'+tail,changes

def launch(q,bound,bindings_sha,permit_sha,window,window_sha):
    host_gate(q,bindings_sha,permit_sha,window,window_sha,True)
    helper=safety_helper(q);check=helper.check_safety(5.5);require(check['passed'],str(check['errors']))
    out=Path(q['outputRoot']).resolve();require(out.is_relative_to(DEV.resolve()),'Output escapes G')
    token=os.urandom(24).hex()
    active=dict(pid=os.getpid(),script=str(Path(__file__)),state='active',gpuWorker=True,purpose=BATCH)
    def save(p,value):
        p=Path(p);require(p.resolve().is_relative_to(out) or p==STUDIO/'当前语音Worker.json','Output scope changed')
        p.parent.mkdir(parents=True,exist_ok=True);tmp=p.with_name(p.name+'.tmp')
        tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n','utf-8');tmp.replace(p)
    def cleanup():
        worker=STUDIO/'当前语音Worker.json'
        if worker.exists() and load(worker).get('pid')==os.getpid():save(worker,{**active,'state':'exited'})
        if helper.LOCK.exists() and load(helper.LOCK).get('pid')==os.getpid() and load(helper.LOCK).get('token')==token:helper.LOCK.unlink()
    guard=identity_guard(q)
    def regload(p):
        pinned(bound['registry']);return guard.load_registry(p)
    def take_guard(t,b,reg,scene):
        validate_plan();validate_binding(q,bound,reg)
        row=next(r for r in bound['dialogueTakes'] if r['binding']['directorTakeSHA256']==b['directorTakeSHA256'])
        require(t['jobId']==row['renderSpec']['jobId'],'Wrong original job');return row['renderSpec']
    def existing(r,spec,row):
        require(sha(r['path'])==r['sha256'] and r['exactText']==spec['exactText']
                and r['profileId']==spec['profileId'] and r['speakerSeed']==spec['speakerSeed']
                and r['immutableIdentitySHA256']==spec['immutableIdentitySHA256']
                and r['referenceSHA256']==spec['reference']['sha256']
                and r['fixedICLSHA256']==spec['reference']['cachedPrompt']['sha256']
                and r['directorTakeSHA256']==row['binding']['directorTakeSHA256']
                and r['performanceRecipeSHA256']==spec['performanceRecipeSHA256']
                and r['actualBindingsSHA256']==bindings_sha and r['ROOT19PermitSHA256']==permit_sha,
                'Existing body belongs to different text/actor/reference/performance recipe; do not overwrite')
    def boundary():
        require(not load(STUDIO/'资源预算.json').get('paused') and not (out/'STOP_AFTER_CURRENT_OBJECT.json').exists(),
                'Pause requested at completed-object boundary')
    parent=Path(q['inputs']['parentBaseEngine']['path']).read_text('utf-8-sig')
    source,patches=core_source(parent)
    m=types.ModuleType('exact19_pinned_base_core')
    m.__dict__.update(Path=Path,os=os,sys=sys,json=json,hashlib=hashlib,load=load,sha=sha,save=save,
          S=STUDIO,H=out,O=out,REG=Path(bound['registry']['path']),s=helper,cleanup=cleanup,
          v=types.SimpleNamespace(load_registry=regload,validate_take=take_guard),
          _host_guard=lambda:host_gate(q,bindings_sha,permit_sha,window,window_sha),
          _object_boundary=boundary,_verify_existing=existing,_permit_sha=permit_sha,_bindings_sha=bindings_sha)
    try:
        helper.acquire_lock(token)
        save(STUDIO/'当前语音Worker.json',active)
        exec('import time,threading,random,atexit\n'+source,m.__dict__)
        registry=regload(bound['registry']['path']);validate_binding(q,bound,registry)
        takes={j['jobId']:{**j,'sceneId':j['sourceReferences'][0]['sceneId']} for j in q['jobs']}
        scenes={r['sceneId']:{} for j in q['jobs'] for r in j['sourceReferences']}
        m.run_gpu_core(registry,bound['dialogueTakes'],takes,scenes,types.SimpleNamespace(batch='all',window=window))
        save(out/'十九实际生成阶段完成.json',dict(jobs=19,root19PermitSHA256=permit_sha,bindingsSHA256=bindings_sha,
             performanceApplied=False,wordClockCreated=False,GPUReleasedOnlyAfterProcessExit=True))
    finally:cleanup()

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--bind-registry',type=Path);ap.add_argument('--registry-sha256');ap.add_argument('--write-bindings',type=Path)
    ap.add_argument('--bindings',type=Path);ap.add_argument('--bindings-sha256')
    ap.add_argument('--permission',type=Path);ap.add_argument('--permission-sha256')
    ap.add_argument('--host-preflight',type=Path);ap.add_argument('--host-preflight-sha256')
    ap.add_argument('--execute',action='store_true');a=ap.parse_args();q=validate_plan()
    if a.bind_registry:
        require(a.write_bindings and not a.execute,'CPU binding is independent from GPU execution')
        b=bind_actual(q,a.bind_registry,a.registry_sha256,a.write_bindings)
        print(json.dumps(dict(boundJobs=len(b['dialogueTakes']),bindingPath=str(a.write_bindings),sha256=sha(a.write_bindings),GPUStarted=False)));return
    if not a.execute:
        parent=Path(q['inputs']['parentBaseEngine']['path']).read_text('utf-8-sig');core,changes=core_source(parent)
        compile(core,'pinned-base-core-readonly','exec')
        print(json.dumps(dict(sourceLockedJobs=19,fixedRoleProposals=9,charactersUTF16=301,
             actualRegistryBound=False,actualReferenceSHAInvented=False,actualClock=None,
             performanceApplied=False,ROOT19RenderPermitRequired=True,baseCorePatches=len(changes),
             torchImported='torch' in sys.modules,GPUStarted=False,newAudio=0),ensure_ascii=False));return
    require(a.bindings and a.bindings_sha256 and sha(a.bindings)==a.bindings_sha256,'Actual19 binding SHA required')
    bound=load(a.bindings);reg=identity_guard(q).load_registry(bound['registry']['path']);validate_binding(q,bound,reg)
    validate_permit(q,a.bindings_sha256,a.permission,a.permission_sha256)
    launch(q,bound,a.bindings_sha256,a.permission_sha256,a.host_preflight,a.host_preflight_sha256)

if __name__=='__main__':main()
