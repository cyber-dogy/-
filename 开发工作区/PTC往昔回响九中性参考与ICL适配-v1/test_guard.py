"""CPU-only negative checks. No reference audio is written or model imported."""
from pathlib import Path
import argparse, copy, importlib.util, io, json, math, struct, subprocess, sys, types, wave
from unittest.mock import patch

P = Path(__file__).resolve().parent
args_parser = argparse.ArgumentParser(description=__doc__)
args_parser.add_argument('--report-output', type=Path)
args = args_parser.parse_args()
spec = importlib.util.spec_from_file_location('nine_adapter_under_test', P/'run_nine_references.py')
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
q = M.validate_plan()
M.validate_models_light(q)
old_pins = {p['path']: M.sha(p['path']) for key, p in q['inputs'].items() if key != 'currentBudget'}
old_pins.update({q['reusedEngine']['path']: q['reusedEngine']['sha256'],
                 q['reusedSafety']['path']: q['reusedSafety']['sha256']})
rows = []

def check(name, call):
    call()
    rows.append(dict(name=name, passed=True))

def reject(name, call):
    try:
        call()
    except (ValueError, AssertionError, FileNotFoundError):
        rows.append(dict(name=name, passed=True, rejected=True))
        return
    raise AssertionError('Unexpected acceptance: '+name)

mutations = [
 ('foreign speaker seed', lambda x: x['jobs'][0].update(speakerSeed=1)),
 ('foreign identity direction', lambda x: x['jobs'][0].update(baseVoice='other performer')),
 ('changed neutral text', lambda x: x['jobs'][0].update(referenceText='wrong words')),
 ('changed design instruction', lambda x: x['jobs'][0].update(voiceDesignInstruction='other voice')),
 ('substituted actor', lambda x: x['jobs'][0].update(canonicalId='narrator')),
 ('output escape', lambda x: x['jobs'][0]['referenceGenerationJob'].update(outputWAV='G:/escape.wav')),
 ('cap escalation', lambda x: x['resourceLimits'].update(maxProcessGPUAllocationGiB=6)),
 ('unauthorized dialogue', lambda x: x.update(dialogueProductionAuthorized=True)),
 ('changed input pin', lambda x: x['inputs']['source'].update(sha256='bad')),
 ('changed original reference key', lambda x: x['jobs'][0]['originalReferenceKey'].update(designSeed=1)),
 ('raised token cap', lambda x: x['jobs'][0]['referenceGenerationJob'].update(maxNewTokens=1798)),
 ('xvector fallback', lambda x: x['jobs'][0]['fixedBaseICLJob'].update(xVectorOnlyMode=True)),
 ('proposal claims actual', lambda x: x['jobs'][0].update(identityReady=True)),
 ('changed ICL transcript SHA', lambda x: x['jobs'][0]['fixedBaseICLJob'].update(referenceTextSHA256='bad')),
]
for name, mutate in mutations:
    doc = copy.deepcopy(q)
    mutate(doc)
    reject(name, lambda doc=doc: M.validate_plan(doc))
reject('wrong independent permit SHA', lambda: M.validate_plan(permission_sha='0'*64))
reject('no host receipt cannot start', lambda: M.host_gate(q, 'design', None, None, True))

engine = M.engine(q)
parent = Path(q['reusedEngine']['path']).read_text('utf-8-sig')
adapted, changes, inverse = M.patch_engine_source(parent)
assert inverse == parent and len(changes) == 11
rows.append(dict(name='exact eleven in-memory patches reverse byte-text to pinned engine', passed=True))
safe_parent = Path(q['reusedSafety']['path']).read_text('utf-8-sig')
safe_source, safe_changes, safe_inverse = M.patch_safety_source(safe_parent)
assert safe_inverse == safe_parent and len(safe_changes) == 3
rows.append(dict(name='three CPU4/lock-label safety changes reverse to exact parent; no safety import', passed=True))
assert all(not engine.reference(j) and not engine.prompt(j) for j in q['jobs'])
rows.append(dict(name='no actual refs or ICL; no false readiness', passed=True))

for state in ['alive', 'inaccessible']:
    fake = types.SimpleNamespace(reference=lambda j: {'producerPID': 987654}, prompt=lambda j: {'producerPID': 987654})
    with patch.object(M, 'safety_helper', return_value=types.SimpleNamespace(pid_state=lambda pid: state)):
        reject('previous model process '+state+' blocks next model', lambda: M.require_previous_exit(q, fake, 'design'))
with patch.object(M, 'safety_helper', return_value=types.SimpleNamespace(pid_state=lambda pid: 'exited')):
    reject('missing actual ICL cannot register', lambda: M.register_successor(q, engine))
reject('exact requested text is not actual spoken-content review',
       lambda: M.require_reference_text_review(q, engine, {'actualReferenceTextReviews': []}))

# Decode-only unit fixtures exist only as in-memory bytes, never as character audio files.
real_open = wave.open
def bytes_pcm(values, rate=24000):
    b = io.BytesIO()
    with real_open(b, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack('<'+'h'*len(values), *values))
    return b.getvalue()

def pcm(values, **overrides):
    b = bytes_pcm(values)
    meta = dict(durationSeconds=len(values)/24000, sampleRate=24000,
                peak=max(abs(x) for x in values)/32768,
                rms=math.sqrt(sum(x*x for x in values)/len(values))/32768,
                nearTokenCap=False, trimmed=False)
    meta.update(overrides)
    with patch.object(M.wave, 'open', side_effect=lambda *a, **k: real_open(io.BytesIO(b), 'rb')):
        return M.pcm_check('in-memory-only-not-a-character-output.wav', meta)

assert pcm([1000]*24000)['allPCMDecoded']
rows.append(dict(name='complete PCM16 decode only; not spoken-text ASR proof', passed=True))
reject('silence retained/rejected, no crop', lambda: pcm([0]*24000))
reject('exact-zero long tail retained/rejected', lambda: pcm([1000]*24000+[0]*72000))
reject('clipped fullscale PCM retained/rejected', lambda: pcm([32767]*24000))
reject('duration mismatch', lambda: pcm([1000]*24000, durationSeconds=2))
reject('sample rate metadata mismatch', lambda: pcm([1000]*24000, sampleRate=22050))
reject('near token cap rejected', lambda: pcm([1000]*24000, nearTokenCap=True))

old = Path(q['originalRegistry']['path']).read_bytes().decode('utf-8-sig')
doc = json.loads(old)
text = json.dumps(doc, ensure_ascii=False, indent=2)
before, after = M.profile_spans(old), M.profile_spans(text)
for a, b in reversed(list(zip(before, after))):
    text = text[:b[2]] + a[1] + text[b[3]:]
assert [(x[0], x[1].encode()) for x in M.profile_spans(text)] == [(x[0], x[1].encode()) for x in before]
rows.append(dict(name='original41 raw profile byte preservation primitive', passed=True))

cmd = [sys.executable, '-B', '-X', 'utf8', str(P/'run_nine_references.py'),
       '--permission', q['permission']['path'], '--permission-sha256', M.PERMIT_SHA, '--stage', 'check']
result = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', check=True)
actual = json.loads(result.stdout)
assert actual['dryRun'] and not actual['torchImported'] and not actual['GPUStarted'] and actual['newAudio'] == 0
assert len(actual['roles']) == 9 and not actual['referenceAndPromptReady']
assert not M.OUTPUT.exists(), 'Check-only created actual output directory'
rows.append(dict(name='actual subprocess dryrun exit0; torch false/output absent', passed=True))
for p, digest in old_pins.items():
    assert M.sha(p) == digest, p
rows.append(dict(name='all old source/41registry/49N/partialC/engine input SHA unchanged', passed=True))
assert 'torch' not in sys.modules
out = dict(passed=True, groups=len(rows), rows=rows, dryrun=actual,
           exactEnginePatchChanges=changes, actualReferenceAudioCreated=0,
           actualICLCreated=0, modelOrGPUStarted=False, actualOutputDirectoryExists=False,
           nativeOrHumanListeningAccepted=False, oldFrozenChanged=False)
if args.report_output:
    dest = args.report_output.resolve()
    assert dest.is_relative_to(P.parent), 'Report output must stay in G development workspace'
    assert not ((P/'九参考适配与十九情绪候选冻结.json').exists() and dest.is_relative_to(P)), 'Frozen evidence cannot be overwritten'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2)+'\n', 'utf-8')
print(json.dumps(dict(passed=True, groups=len(rows), torchImported=False, GPUStarted=False, newAudio=0), ensure_ascii=False))
