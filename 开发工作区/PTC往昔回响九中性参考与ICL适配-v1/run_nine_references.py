"""Exact nine-reference/ICL successor. Check-only by default; never renders dialogue."""
from pathlib import Path
import argparse, copy, datetime, hashlib, importlib.util, json, math, os, re, struct, sys, types, wave

P = Path(__file__).resolve().parent
PLAN = P / '九中性参考与固定ICL精确执行计划.json'
PLAN_SHA = '90e8fc16009bb5292608e05e355e4527caa2af54c1050071d9aa7350cf40933c'
PERMIT_SHA = '23b378250dc871896392f186d8cb13637b9ae5374354f3dc1ac83f86304f40a0'
DEV = P.parent
STUDIO = DEV.parent / '语音工作室'
OUTPUT = DEV / 'PTC往昔回响九中性参考与ICL实际输出-v1'
BATCH = 'ptc-echoes-nine-neutral-reference-icl-v1'
GENERATION = dict(do_sample=True, top_k=50, top_p=.85, temperature=.65,
                  repetition_penalty=1.05, non_streaming_mode=True)
LIMITS = dict(singleGPUModelAtATime=True, maxCPUThreads=4,
              maxProcessGPUAllocationGiB=5.5, minimumSystemFreeVRAMMiB=3072,
              allowExclusiveGPU=False, batchSize=1, pauseAtObjectBoundary=True)

def load(p):
    return json.loads(Path(p).read_text('utf-8-sig'))

def sha(p):
    h = hashlib.sha256()
    with Path(p).open('rb') as f:
        for block in iter(lambda: f.read(8 * 1024**2), b''):
            h.update(block)
    return h.hexdigest()

def text_sha(s):
    return hashlib.sha256(s.encode('utf-8')).hexdigest()

def require(value, message):
    if not value:
        raise ValueError(message)

def within(p):
    p = Path(p).resolve()
    require(p.is_relative_to(OUTPUT.resolve()), 'Output escapes independent G directory')
    return p

def validate_plan(document=None, permission=None, permission_sha=None):
    require(sha(PLAN) == PLAN_SHA, 'Adapter plan changed')
    q = copy.deepcopy(document) if document is not None else load(PLAN)
    permit_path = Path(permission or q['permission']['path'])
    require((permission_sha or PERMIT_SHA) == PERMIT_SHA and sha(permit_path) == PERMIT_SHA,
            'Exact independent ROOT reference/ICL permit required')
    permit = load(permit_path)
    require(q['batchId'] == BATCH and q['resourceLimits'] == LIMITS
            and permit['resourceLimits'] == LIMITS, 'Resource scope changed')
    require(q['dialogueProductionAuthorized'] is False
            and q['completed49AndInterlude12MustNotRender'] is True,
            'Dialogue/old narrator production is outside this adapter')
    require(Path(q['outputRoot']).resolve() == OUTPUT.resolve(), 'Output root changed')
    for key, pin in permit['inputPins'].items():
        # The signed budget is a historical observation; the live budget is checked at execution.
        if key != 'currentBudget':
            require(sha(pin['path']) == pin['sha256'], 'Input changed: ' + key)
    require(q['inputs'] == permit['inputPins'], 'Permit input tuple changed')
    require(q['target19Manifest'] == permit['target19Manifest']
            and sha(q['target19Manifest']['path']) == q['target19Manifest']['sha256'],
            'Target19 source manifest changed')
    for key in ['reusedEngine', 'reusedSafety', 'identityGuard']:
        require(sha(q[key]['path']) == q[key]['sha256'], 'Pinned engine changed: ' + key)
    recipes = load(q['inputs']['recipes']['path'])
    keys = load(q['inputs']['keys']['path'])
    require(q['originalKeySetSHA256'] == keys['keySetSHA256'], 'Original keys changed')
    require(q['sourceModelPins'] == recipes['modelPinsInheritedMetadataOnly'], 'Model pins changed')
    require(len(q['jobs']) == len(permit['profiles']) == len(recipes['recipes']) == 9,
            'Exact nine profiles required')
    seen = set()
    for j, r, approved in zip(q['jobs'], recipes['recipes'], permit['profiles']):
        expected = {k: r[k] for k in approved}
        require(approved == expected, 'ROOT profile differs from proposed exact recipe')
        require(j['canonicalId'] == r['sourceActorId'] and j['canonicalId'] not in seen,
                'Missing/duplicate/substituted actor')
        seen.add(j['canonicalId'])
        require(j['voiceId'] == r['proposedProfileId'] and j['speakerSeed'] == r['proposedSpeakerSeed']
                and j['designSeed'] == r['proposedDesignSeed'], 'Fixed voice/seed changed')
        require(j['referenceText'] == r['referenceTextExactProposal']
                and text_sha(j['referenceText']) == j['referenceTextSHA256'] == r['referenceTextSHA256'],
                'Reference text changed')
        require(j['voiceDesignInstruction'] == r['designInstructExactProposal']
                and text_sha(j['voiceDesignInstruction']) == j['voiceDesignInstructionSHA256'],
                'Exact neutral design direction changed')
        require(j['baseVoice'] == r['creativeVoiceDirectionNotLore'], 'Identity direction changed')
        require(j['originalReferenceKey'] == next(k for k in keys['originalReferenceKeys']
                                                if k['sourceActorId'] == j['canonicalId']),
                'Original reference key changed')
        require(not j['realPersonAudioUsed'] and not j['publicationAllowed']
                and not j['identityReady'], 'Proposal cannot claim actual identity')
        g, icl = j['referenceGenerationJob'], j['fixedBaseICLJob']
        require(g['seed'] == j['designSeed'] and g['text'] == j['referenceText']
                and g['instruct'] == j['voiceDesignInstruction'] and g['generation'] == GENERATION
                and g['engine'] == 'VoiceDesign' and g['modelPin'] == 'Qwen3-TTS-12Hz-1.7B-VoiceDesign'
                and g['maxNewTokens'] == 1600 and g['rejectNearTokenCap'] is True,
                'Original bounded generation recipe changed')
        require(icl['speakerSeed'] == j['speakerSeed'] and icl['iclMode'] is True
                and icl['xVectorOnlyMode'] is False and icl['referenceAudioSHA256'] is None
                and icl['cachedPromptSHA256'] is None
                and icl['modelPin'] == 'Qwen3-TTS-12Hz-1.7B-Base'
                and icl['expectedReferenceWAV'] == g['outputWAV']
                and icl['referenceTextSHA256'] == j['referenceTextSHA256'], 'ICL proposal/fixed identity changed')
        expected_dir = OUTPUT / '参考' / j['voiceId']
        require(Path(g['outputWAV']).resolve() == (expected_dir / '原创参考.wav').resolve()
                and Path(g['outputMetadata']).resolve() == (expected_dir / 'reference.json').resolve()
                and Path(icl['cachedPromptPath']).resolve() == (expected_dir / '固定ICL.pt').resolve()
                and Path(icl['outputMetadata']).resolve() == (expected_dir / '固定ICL.json').resolve(),
                'Exact output tuple changed')
        for output in [g['outputWAV'], g['outputMetadata'], icl['cachedPromptPath'], icl['outputMetadata']]:
            within(output)
        require(all(r[k] is None for k in ['actualReferencePath', 'actualReferenceSHA256',
                                           'actualICLPath', 'actualICLSHA256',
                                           'actualImmutableIdentitySHA256']), 'Frozen null proposal changed')
    original_registry = load(q['originalRegistry']['path'])
    require(sha(q['originalRegistry']['path']) == q['originalRegistry']['sha256']
            and len(original_registry['profiles']) == 41, 'Original41 registry changed')
    require(not {j['voiceId'] for j in q['jobs']} & {p['profileId'] for p in original_registry['profiles']},
            'Profile already exists; do not redesign it')
    actual = load(q['inputs']['actual49Manifest']['path'])
    require(len(actual['bodies']) == 49 and len(actual['chunks']) == 62, 'Completed49 manifest changed')
    return q

def validate_models_light(q):
    for name in ['Qwen3-TTS-12Hz-1.7B-VoiceDesign', 'Qwen3-TTS-12Hz-1.7B-Base']:
        pin = q['sourceModelPins'][name]
        root = Path(pin['directory'])
        require(sha(root / '官方下载来源.json') == pin['sourceManifestSHA256'], 'Model provenance changed')
        for f in pin['files']:
            actual = root / f['path']
            require(actual.stat().st_size == f['bytes'], 'Pinned model size changed')
            if f['bytes'] < 100000:
                require(sha(actual) == f['expectedSHA256'], 'Pinned model config changed')

def pcm_check(path, metadata):
    """Full PCM decode; input transcript is checked separately, never called ASR proof."""
    with wave.open(str(path), 'rb') as w:
        channels, rate, width, frames = w.getnchannels(), w.getframerate(), w.getsampwidth(), w.getnframes()
        require(channels == 1 and width == 2 and 8000 <= rate <= 96000 and frames > 0,
                'Expected mono PCM16 reference')
        data = w.readframes(frames)
        require(len(data) == frames * width, 'Truncated PCM body')
    values = struct.unpack('<' + 'h' * frames, data)
    peak = max(abs(x) for x in values) / 32768
    rms = math.sqrt(sum(x*x for x in values) / frames) / 32768
    trailing = 0
    for x in reversed(values):
        if x != 0:
            break
        trailing += 1
    duration = frames / rate
    require(abs(duration - metadata['durationSeconds']) <= 1 / rate + 1e-8,
            'Actual PCM duration differs from metadata')
    require(duration > .5 and peak > .002 and rms > .0005 and peak < 1,
            'Silent/clipped/unusable reference PCM')
    require(max(abs(x) for x in values) < 32767
            and abs(peak - metadata['peak']) <= 2/32768
            and abs(rms - metadata['rms']) <= 2/32768
            and metadata['sampleRate'] == rate, 'PCM peak/RMS/rate metadata mismatch or clipping')
    require(trailing / rate <= 2, 'Long exact-zero tail: preserve evidence, do not crop/rerender')
    require(metadata.get('nearTokenCap') is False and metadata.get('trimmed') is False,
            'Reference cap/trim rejection')
    return dict(frames=frames, sampleRate=rate, durationSeconds=duration, peak=peak, rms=rms,
                trailingExactZeroSeconds=trailing/rate, allPCMDecoded=True,
                transcriptMetadataExact=True, actualSpokenContentASRVerified=False)

def patch_safety_source(source):
    changes = [("os.environ[k]='6'", "os.environ[k]='4'"),
               ('(1<<min(6,os.cpu_count() or 1))-1', '(1<<min(4,os.cpu_count() or 1))-1'),
               ("'profileId':'dwl_armitage_original_v1'", "'batchId':'"+BATCH+"','profileId':'ptc-echoes-nine-neutral-reference-ICL'")]
    original = source
    for before, after in changes:
        require(source.count(before) == 1, 'Exact safety patch parent differs')
        source = source.replace(before, after)
    inverse = source
    for before, after in reversed(changes):
        require(inverse.count(after) == 1, 'Ambiguous safety reverse patch')
        inverse = inverse.replace(after, before)
    require(inverse == original, 'Safety reverse parent mismatch')
    return source, changes, inverse

def safety_helper(q):
    source, changes, inverse = patch_safety_source(Path(q['reusedSafety']['path']).read_text('utf-8-sig'))
    m = types.ModuleType('exact_nine_existing_safety')
    m.__file__ = q['reusedSafety']['path']
    exec(compile(source, m.__file__, 'exec'), m.__dict__)
    return m

def host_gate(q, stage, window, window_sha, beginning=False):
    require(window and window_sha and sha(window) == window_sha, 'Pinned ROOT host preflight required')
    w = load(window)
    now = datetime.datetime.now(datetime.timezone.utc)
    try:
        issued = datetime.datetime.fromisoformat(w['issuedUTC'].replace('Z', '+00:00'))
        expires = datetime.datetime.fromisoformat(w['expiresUTC'].replace('Z', '+00:00'))
    except (KeyError, ValueError, TypeError, AttributeError):
        raise ValueError('Host preflight timestamps required')
    require(issued <= now < expires <= issued + datetime.timedelta(hours=1), 'Host preflight expired')
    if beginning:
        require((now-issued).total_seconds() <= 600, 'Fresh host inspection required at launch')
    require(w.get('approvedBy') == 'ROOT' and w.get('allowGPU') is True
            and w.get('batchId') == BATCH and w.get('stage') == stage
            and w.get('hostInspectionConfirmed') is True
            and w.get('voiceWorkerAndLocksChecked') is True
            and w.get('singleModelAndNoOtherVoiceWorker') is True
            and w.get('ROOTTechnicalPermissionSHA256') == PERMIT_SHA
            and w.get('runnerSHA256') == sha(__file__)
            and w.get('planSHA256') == PLAN_SHA and w.get('resourceLimits') == LIMITS,
            'Exact same-stage ROOT host authorization required')
    require(isinstance(w.get('observedFreeVRAMMiB'), (int, float))
            and w['observedFreeVRAMMiB'] >= 5.5*1024+3072,
            'Host launch evidence must allow cap plus >=3072MiB reserve')
    budget = load(STUDIO / '资源预算.json')
    require(budget.get('gameMode') is False and budget.get('allowExclusiveGPU') is False
            and budget.get('resumeLibraryAfterExclusive') is False,
            'Gaming/exclusive/legacy-auto-resume budget is outside this nonexclusive batch')
    require(float(budget.get('reservedFreeVRAMGiB', 0)) >= 3
            and float(budget.get('gpuMemoryGiB', 0)) <= 5.5,
            'Live resource limits conflict with approved cap/reserve')
    if beginning:
        require(not budget.get('paused'), 'Pause requested before object boundary')
    # Recheck static input/permit pins, but never rewrite the budget/proposal/registry.
    validate_plan()
    return w

def patch_engine_source(source):
    changes = []
    def change(old, new, count=1):
        nonlocal source
        require(source.count(old) == count, 'Exact engine patch parent differs: ' + old[:70])
        source = source.replace(old, new)
        changes.append(dict(old=old, new=new, count=count))
    change(" assert load(STUDIO/'资源预算.json').get('pauseReason')==REASON,'GPU window no longer owns budget pause'", " _host_gate(stage,window,beginning=True)")
    change(" helper=DEV/'角色模块开发/阿米蒂奇声线开发/run_armitage_pilot.py';sp=importlib.util.spec_from_file_location('anonymous_reference_safety',helper);s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)", ' s=_safety_helper()')
    change("s.K.SetProcessAffinityMask(s.K.GetCurrentProcess(),3);s.window_valid(window,'lastking-original-'+stage)", "s.K.SetProcessAffinityMask(s.K.GetCurrentProcess(),(1<<min(4,os.cpu_count()or 1))-1);_host_gate(stage,window,beginning=True)")
    change("'purpose':'lastking-five-original-reference-ICL'", "'purpose':'ptc-echoes-nine-neutral-reference-ICL'")
    change("os.environ[k]='2'", "os.environ[k]='4'")
    change('torch.set_num_threads(2)', 'torch.set_num_threads(4)')
    change("assert load(STUDIO/'资源预算.json').get('pauseReason')==REASON,'User resource budget changed';s.window_valid(window,'lastking-original-'+stage)", '_host_gate(stage,window)')
    change("max_memory={0:'4812MiB','cpu':'6GiB'}", "max_memory={0:'5632MiB','cpu':'6GiB'}")
    change(" for j in plan['jobs']:\n  guard()", " for j in plan['jobs']:\n  _object_boundary();guard()")
    change("audio=np.asarray(waves[0],dtype=np.float32).reshape(-1)", "assert len(waves)==1,'Batch must remain one';audio=np.asarray(waves[0],dtype=np.float32).reshape(-1)")
    change("'voiceRecipeSHA256':fingerprint(j),", "'voiceRecipeSHA256':fingerprint(j),'producerPID':os.getpid(),'producerStage':stage,'ROOTPermissionSHA256':_permission_sha,'ROOTHostPreflightSHA256':_host_preflight_sha,'ROOTHostPreflightPath':str(window),", count=2)
    # Reverse proof includes every inherited change, not just a statement of intent.
    inverse = source
    for c in reversed(changes):
        require(inverse.count(c['new']) == c['count'], 'Ambiguous inverse patch')
        inverse = inverse.replace(c['new'], c['old'])
    return source, changes, inverse

def engine(q, window_sha=None):
    parent = Path(q['reusedEngine']['path']).read_text('utf-8-sig')
    source, changes, inverse = patch_engine_source(parent)
    require(inverse == parent, 'Engine reverse patch did not recover parent')
    m = types.ModuleType('exact_echoes_nine_pinned_engine')
    m.__file__ = q['reusedEngine']['path']
    exec(compile(source, m.__file__, 'exec'), m.__dict__)
    m.HERE, m.SOURCE, m.OUTROOT, m.CAP = OUTPUT, PLAN, OUTPUT / '参考', 5.5
    m.REASON = BATCH
    m.validate = validate_plan
    m._permission_sha = PERMIT_SHA
    m._host_preflight_sha = window_sha
    m._safety_helper = lambda: safety_helper(q)
    m._host_gate = lambda stage, window, beginning=False: host_gate(q, stage, window, window_sha, beginning)
    def boundary():
        require(not load(STUDIO / '资源预算.json').get('paused')
                and not (OUTPUT / 'STOP_AFTER_CURRENT_OBJECT.json').exists(),
                'Pause after completed object; keep actual checkpoints unchanged')
    m._object_boundary = boundary
    original_reference = m.reference
    def historical_host(record, stage):
        require(isinstance(record.get('ROOTHostPreflightSHA256'), str)
                and re.fullmatch('[a-f0-9]{64}', record['ROOTHostPreflightSHA256'])
                and sha(record['ROOTHostPreflightPath']) == record['ROOTHostPreflightSHA256'],
                'Actual object host evidence missing/changed')
        w = load(record['ROOTHostPreflightPath'])
        require(w.get('approvedBy') == 'ROOT' and w.get('stage') == stage
                and w.get('batchId') == BATCH and w.get('ROOTTechnicalPermissionSHA256') == PERMIT_SHA
                and w.get('planSHA256') == PLAN_SHA, 'Historical host evidence belongs to another stage/batch')
    def checked_reference(job):
        r = original_reference(job)
        if r is None:
            require(not Path(job['referenceGenerationJob']['outputWAV']).exists(),
                    'Orphan WAV without matching metadata; preserve it for ROOT inspection')
            return None
        require(r.get('ROOTPermissionSHA256') == PERMIT_SHA and r.get('producerStage') == 'design'
                and isinstance(r.get('producerPID'), int), 'Reference provenance missing')
        historical_host(r, 'design')
        pcm_check(r['path'], r)
        return r
    m.reference = checked_reference
    original_prompt = m.prompt
    def checked_prompt(job):
        p = original_prompt(job)
        if p is None:
            require(not Path(job['fixedBaseICLJob']['cachedPromptPath']).exists(),
                    'Orphan ICL without matching metadata; preserve it for inspection')
        else:
            require(p.get('ROOTPermissionSHA256') == PERMIT_SHA and p.get('producerStage') == 'prompt'
                    and isinstance(p.get('producerPID'), int), 'ICL provenance missing')
            historical_host(p, 'prompt')
        return p
    m.prompt = checked_prompt
    m.adapterPatchProof = dict(changes=changes, exactReverseParent=True,
                               originalEngineSHA256=q['reusedEngine']['sha256'])
    return m

def require_previous_exit(q, m, stage):
    helper = safety_helper(q)
    for j in q['jobs']:
        r = m.reference(j) if stage == 'design' else m.prompt(j)
        require(r is not None, 'All nine previous-stage objects required')
        pid = r['producerPID']
        require(pid != os.getpid() and helper.pid_state(pid) == 'exited',
                'Previous model process not proven exited/unloaded; inaccessible is blocked')

def require_reference_text_review(q, m, window):
    """Do not equate an exact requested transcript with actual spoken-content proof."""
    reviews = window.get('actualReferenceTextReviews')
    require(isinstance(reviews, list) and len(reviews) == 9, 'Actual nine reference text reviews required before ICL')
    require(len({r.get('sourceActorId') for r in reviews}) == 9, 'Duplicate reference text review')
    for j in q['jobs']:
        ref = m.reference(j)
        require(ref is not None, 'Actual reference required before text review')
        r = next((r for r in reviews if r.get('sourceActorId') == j['canonicalId']), None)
        require(r and r.get('actualWAVSHA256') == ref['sha256']
                and r.get('referenceTextSHA256') == j['referenceTextSHA256']
                and r.get('actualSpokenReferenceTextConfirmed') is True
                and r.get('method') in ['ROOT-listening', 'CPU-ASR-reviewed-by-ROOT'],
                'Actual spoken reference text not confirmed for exact PCM')

def profile_spans(text):
    hit = re.search(r'"profiles"\s*:\s*\[', text)
    require(hit is not None, 'Missing profile array')
    i, result, decoder = hit.end(), [], json.JSONDecoder()
    while True:
        while text[i].isspace() or text[i] == ',':
            i += 1
        if text[i] == ']':
            return result
        obj, end = decoder.raw_decode(text, i)
        result.append((obj['characterId'], text[i:end], i, end))
        i = end

def register_successor(q, m):
    require_previous_exit(q, m, 'prompt')
    spec = importlib.util.spec_from_file_location('exact_nine_identity_guard', q['identityGuard']['path'])
    guard = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(guard)
    old_path = Path(q['originalRegistry']['path'])
    old_bytes = old_path.read_bytes()
    old_text = old_bytes.decode('utf-8-sig')
    old = json.loads(old_text)
    reg = copy.deepcopy(old)
    for j in q['jobs']:
        r, icl = m.reference(j), m.prompt(j)
        require(r and icl, 'Cannot register planned/null reference or ICL')
        profile = dict(characterId=j['canonicalId'], profileId=j['voiceId'], profileVersion=1,
                       baseVoice=j['baseVoice'], globalTone=j['globalDelivery'], speakerSeed=j['speakerSeed'],
                       modelPin='Qwen3-TTS-12Hz-1.7B-Base', realPersonAudioUsed=False,
                       artisticListeningPassed=False, publicationAllowed=False, emotionInstructSupported=False,
                       method='fixed-reference-ICL', sourceRoleRecordSHA256=m.fingerprint(j),
                       sourceActorScope=j['scope'], reference=dict(path=r['path'], sha256=r['sha256'],
                       text=j['referenceText'], textSHA256=j['referenceTextSHA256'], cachedPrompt=dict(
                       path=icl['path'], sha256=icl['sha256'], trustedSelfGeneratedPickle=True)),
                       renderAllowed=True, referenceTextASRVerified=False,
                       ROOTReferenceTechnicalPermissionSHA256=PERMIT_SHA,
                       actualSpokenReferenceTextVerifiedByROOT=True,
                       referenceContentReviewHostSHA256=icl['ROOTHostPreflightSHA256'],
                       dialogueProductionAuthorizedByThisRegistration=False)
        profile['immutableIdentitySHA256'] = guard.identity_digest(profile)
        reg['profiles'].append(profile)
    reg.update(profileCount=50, actualRegisteredProfileCount=50, sourceCanonicalLibraryPath=str(old_path),
               sourceCanonicalLibrarySHA256=q['originalRegistry']['sha256'],
               source41ProfilesExactlyUnchanged=True, EchoesNineReferenceCandidateOnly=True,
               ROOTNineReferencePermitSHA256=PERMIT_SHA)
    reg['sourceFiles'] = copy.deepcopy(old['sourceFiles']) + [dict(path=str(PLAN), sha256=PLAN_SHA)]
    for j in q['jobs']:
        for record in [j['referenceGenerationJob']['outputMetadata'], j['fixedBaseICLJob']['outputMetadata']]:
            reg['sourceFiles'].append(dict(path=record, sha256=sha(record)))
    require(reg['profiles'][:41] == old['profiles'], 'Original41 profile objects changed')
    for p in reg['profiles']:
        guard.check_profile(reg, p['characterId'])
    text = json.dumps(reg, ensure_ascii=False, indent=2)
    before, generated = profile_spans(old_text), profile_spans(text)
    for prior, replacement in reversed(list(zip(before, generated[:41]))):
        require(prior[0] == replacement[0], 'Original profile order changed')
        text = text[:replacement[2]] + prior[1] + text[replacement[3]:]
    require([(x[0], x[1].encode('utf-8')) for x in profile_spans(text)[:41]]
            == [(x[0], x[1].encode('utf-8')) for x in before], 'Original41 raw profile bytes changed')
    dest = within(OUTPUT / '角色声线库-v19-九实际新增' / '可渲染角色声线库.json')
    payload = text.encode('utf-8')
    if dest.exists():
        require(dest.read_bytes() == payload, 'Existing immutable successor differs; do not overwrite')
    else:
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open('xb') as f:
            f.write(payload)
    require(old_path.read_bytes() == old_bytes, 'Original registry file changed')
    m.save(OUTPUT / '九角色真实参考与ICL注册后继.json', dict(profiles=50,
           original41ObjectsAndRawProfileBytesPreserved=True, registryPath=str(dest), registrySHA256=sha(dest),
           ROOTReferencePermitSHA256=PERMIT_SHA, dialogueProductionAuthorized=False,
           humanListeningAccepted=False, APPModified=False))
    return dict(status='registered-independent-successor', profiles=50, registryPath=str(dest), sha256=sha(dest))

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--permission', required=True, type=Path)
    ap.add_argument('--permission-sha256', required=True)
    ap.add_argument('--stage', choices=['check', 'design', 'prompt', 'register'], default='check')
    ap.add_argument('--execute', action='store_true')
    ap.add_argument('--host-preflight', type=Path)
    ap.add_argument('--host-preflight-sha256')
    a = ap.parse_args()
    q = validate_plan(permission=a.permission, permission_sha=a.permission_sha256)
    validate_models_light(q)
    m = engine(q, a.host_preflight_sha256)
    if not a.execute:
        result = m.check(q)
        result.update(dryRun=True, stagesPermitted=['design', 'prompt', 'register'],
                      newAudio=0, dialogueProductionAuthorized=False, GPUStarted=False,
                      previousHostProcessStateVerified=False, exactEngineReverseProof=True)
        print(json.dumps(result, ensure_ascii=False))
        return
    require(a.stage != 'check', 'Check stage never executes')
    if a.stage == 'register':
        print(json.dumps(register_successor(q, m), ensure_ascii=False))
        return
    host_gate(q, a.stage, a.host_preflight, a.host_preflight_sha256, beginning=True)
    if a.stage == 'prompt':
        require_previous_exit(q, m, 'design')
        require_reference_text_review(q, m, load(a.host_preflight))
    m.execute(q, a.stage, a.host_preflight)
    if a.stage == 'design':
        actual = [dict(actorId=j['canonicalId'], path=m.reference(j)['path'],
                       sha256=m.reference(j)['sha256'], **pcm_check(m.reference(j)['path'], m.reference(j)))
                  for j in q['jobs']]
        m.save(OUTPUT / '九实际PCM完整解码与原文metadata核.json', dict(roles=actual,
               exactInputTextVerified=True, actualSpokenContentASRVerified=False,
               humanListeningAccepted=False, ROOTPermissionSHA256=PERMIT_SHA))

if __name__ == '__main__':
    main()
