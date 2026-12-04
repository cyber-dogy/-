"""Inspect now; after actual design exit, prepare PCM-pinned audition/CPU2 blind ASR. No synthesis."""
from pathlib import Path
import argparse, datetime, difflib, hashlib, importlib.util, json, os, subprocess, sys, unicodedata, uuid

P = Path(__file__).resolve().parent
D = P.parent.parent
A = D/'PTC往昔回响九中性参考与ICL适配-v1'
RUNNER_SHA = '1fc9309944e5205fdbb761a93707015f2a82ef2d1bf1b75e80f880ec0a2e575a'
ASR_MODEL = D.parent/'语音工作室/模型/whisper-small-文字核验'
MODEL_SOURCE_SHA = 'aea9bd02a63c050c56868ae207e35148a746c0d9c9485827a96cddf91a0adabb'
FF = D.parent/'语音工作室/.venv/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'
FF_SHA = '3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec'

def load(p):
    return json.loads(Path(p).read_text('utf-8-sig'))

def sha(p):
    h = hashlib.sha256()
    with Path(p).open('rb') as f:
        for b in iter(lambda: f.read(8*1024**2), b''):
            h.update(b)
    return h.hexdigest()

def require(v, msg):
    if not v:
        raise ValueError(msg)

def save(p, value):
    p = Path(p).resolve()
    require(p.is_relative_to(D.resolve()), 'New output must remain in G development workspace')
    p.parent.mkdir(parents=True, exist_ok=True)
    temp = p.with_name(p.name+'.tmp')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n', 'utf-8')
    temp.replace(p)

def adapter():
    script = A/'run_nine_references.py'
    require(sha(script) == RUNNER_SHA, 'Frozen nine-reference adapter changed')
    spec = importlib.util.spec_from_file_location('exact_nine_content_readonly', script)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    q = m.validate_plan()
    return m, q, m.engine(q)

def inspect_actual(m, q, engine):
    ready, missing = [], []
    for j in q['jobs']:
        # Production writes WAV then atomically commits reference.json. Do not open
        # the WAV or any .tmp during that short uncommitted interval.
        if not Path(j['referenceGenerationJob']['outputMetadata']).is_file():
            missing.append(j['canonicalId'])
            continue
        r = engine.reference(j)  # Exact PCM/source/recipe/host SHA and full PCM decode.
        if r is None:
            missing.append(j['canonicalId'])
            continue
        ready.append(dict(sourceActorId=j['canonicalId'], profileId=j['voiceId'],
                          actualWAVPath=r['path'], actualWAVSHA256=r['sha256'],
                          referenceMetadataPath=j['referenceGenerationJob']['outputMetadata'],
                          referenceMetadataSHA256=sha(j['referenceGenerationJob']['outputMetadata']),
                          expectedReferenceText=j['referenceText'], referenceTextSHA256=j['referenceTextSHA256'],
                          durationSeconds=r['durationSeconds'], producerPID=r['producerPID'],
                          PCMCompleteDecode= m.pcm_check(r['path'], r)))
    return ready, missing

def prepare_actual(m, q, engine, ready, missing):
    require(not missing and len(ready) == 9, 'Actual nine references not complete; no ASR plan fabricated')
    completion = Path(q['outputRoot'])/'阶段完成-design.json'
    require(completion.is_file(), 'Design stage has no completed-object checkpoint')
    done = load(completion)
    require(done.get('stage') == 'design' and done.get('actualCompletedRoles') == 9,
            'Exact nine design objects not committed')
    m.require_previous_exit(q, engine, 'design')
    require(sha(ASR_MODEL/'官方下载来源.json') == MODEL_SOURCE_SHA, 'Existing CPU ASR model provenance changed')
    require((ASR_MODEL/'model.safetensors').stat().st_size == 966995080, 'Existing CPU model missing/resized')
    require(sha(FF) == FF_SHA, 'Existing CPU decoder changed')
    output = Path(q['outputRoot'])/'CPU参考内容核验-v1'
    plan = dict(schemaVersion=1, sourceReferencePlan=str(m.PLAN), sourceReferencePlanSHA256=m.PLAN_SHA,
                rootNineReferencePermitSHA256=m.PERMIT_SHA, adapterSHA256=RUNNER_SHA,
                inputs=ready, modelDirectory=str(ASR_MODEL), modelSourceMetadataSHA256=MODEL_SOURCE_SHA,
                designCompletionPath=str(completion), designCompletionSHA256=sha(completion),
                ffmpegPath=str(FF), ffmpegSHA256=FF_SHA, outputDirectory=str(output),
                CPUThreads=2, GPUUsed=False, expectedTextIsNeverASRPrompt=True,
                noWordClockOrCProduced=True)
    dest = output/'九实际参考CPU盲识别输入计划.json'
    if dest.exists():
        require(load(dest) == plan, 'Existing actual ASR plan changed; do not overwrite')
    else:
        save(dest, plan)
    md = ['# 九实际中性参考试听', '', '均为实际WAV原路径，不复制音频。以下文字是预期参考稿，不能冒充已听到的实际内容。', '']
    for row in ready:
        md += ['## '+row['sourceActorId'], '', row['expectedReferenceText'], '',
               'WAV SHA：`'+row['actualWAVSHA256']+'`', '',
               '!['+row['sourceActorId']+']('+row['actualWAVPath'].replace('\\','/')+')', '']
    (output/'九实际参考逐条试听.md').write_text('\n'.join(md), 'utf-8')
    return dest

def norm(s):
    return ''.join(c.lower() for c in s if unicodedata.category(c)[0] in ['L','N'])

def execute_asr(m, q, engine, plan_path, expected_sha):
    require(plan_path and expected_sha and sha(plan_path) == expected_sha, 'Exact actual PCM ASR plan SHA required')
    plan = load(plan_path)
    ready, missing = inspect_actual(m, q, engine)
    require(not missing and ready == plan['inputs'], 'Actual reference tuple changed')
    m.require_previous_exit(q, engine, 'design')
    require(plan['sourceReferencePlanSHA256'] == m.PLAN_SHA and plan['adapterSHA256'] == RUNNER_SHA
            and plan['CPUThreads'] == 2 and plan['GPUUsed'] is False
            and plan['expectedTextIsNeverASRPrompt'] is True, 'CPU-only source plan required')
    require(sha(plan['designCompletionPath']) == plan['designCompletionSHA256'],
            'Actual design completion checkpoint changed')
    require(sha(ASR_MODEL/'官方下载来源.json') == MODEL_SOURCE_SHA and sha(FF) == FF_SHA,
            'ASR model/decoder pin changed')
    out = Path(plan['outputDirectory']).resolve()
    require(out == (Path(q['outputRoot'])/'CPU参考内容核验-v1').resolve(), 'Output directory differs')
    for key in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMBA_NUM_THREADS']:
        os.environ[key] = '2'
    os.environ.update(CUDA_VISIBLE_DEVICES='-1', HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                      TOKENIZERS_PARALLELISM='false', PYTHONDONTWRITEBYTECODE='1',
                      NUMBA_CACHE_DIR=str(out/'numba-cache'))
    import psutil
    proc = psutil.Process()
    allowed = proc.cpu_affinity()
    proc.cpu_affinity(allowed[2:4] if len(allowed) >= 4 else allowed[:2])
    lock, token = out/'active-content-cpu.lock', uuid.uuid4().hex
    with lock.open('x', encoding='utf-8') as f:
        json.dump(dict(pid=os.getpid(), token=token, script=str(Path(__file__)), GPUUsed=False), f)
    try:
        import numpy as np, torch
        require(not torch.cuda.is_initialized(), 'CUDA was already initialized')
        def forbidden(*a, **k):
            raise RuntimeError('Reference content audit forbids CUDA initialization')
        torch.cuda._lazy_init = forbidden
        torch._C._cuda_init = forbidden
        torch.set_num_threads(2)
        torch.set_num_interop_threads(1)
        from transformers import WhisperProcessor, WhisperForConditionalGeneration, pipeline
        processor = WhisperProcessor.from_pretrained(str(ASR_MODEL), local_files_only=True)
        processor.tokenizer.set_prefix_tokens(language='chinese', task='transcribe')
        model = WhisperForConditionalGeneration.from_pretrained(str(ASR_MODEL), local_files_only=True,
                 dtype=torch.float32, attn_implementation='eager').to('cpu').eval()
        require(next(model.parameters()).device.type == 'cpu', 'ASR model not on CPU')
        asr = pipeline('automatic-speech-recognition', model=model, tokenizer=processor.tokenizer,
                       feature_extractor=processor.feature_extractor, device=-1)
        result_path = out/'九实际参考盲识别与待ROOT内容复核.json'
        results = []
        if result_path.exists():
            prior = load(result_path)
            require(prior['inputPlanSHA256'] == expected_sha, 'Previous ASR result belongs to different PCM plan')
            results = prior['results']
        for row in ready:
            require(sha(row['actualWAVPath']) == row['actualWAVSHA256'], 'Actual WAV changed')
            if any(r['actualWAVSHA256'] == row['actualWAVSHA256'] for r in results):
                continue
            save(out/'CPU内容核验进度.json', dict(state='transcribing', done=len(results), total=9,
                 actor=row['sourceActorId'], CPUThreads=2, GPUUsed=False))
            decoded = subprocess.run([str(FF),'-nostdin','-hide_banner','-loglevel','error','-xerror',
                      '-threads','1','-i',row['actualWAVPath'],'-map','0:a:0','-vn','-ac','1','-ar','16000',
                      '-acodec','pcm_f32le','-f','f32le','pipe:1'], capture_output=True, timeout=60,
                      creationflags=0x08000000)
            require(decoded.returncode == 0 and not decoded.stderr.strip(), 'Complete actual WAV decode failed')
            signal = np.frombuffer(decoded.stdout, dtype='<f4').copy()
            require(np.isfinite(signal).all() and abs(len(signal)/16000-row['durationSeconds']) < .001,
                    'Decoded PCM duration/values mismatch')
            with torch.inference_mode():
                # No expected text, initial prompt or source hint enters inference.
                kwargs = dict(generate_kwargs=dict(language='zh', task='transcribe', do_sample=False,
                              num_beams=1, max_new_tokens=256))
                if len(signal) > 30*16000:
                    kwargs.update(chunk_length_s=30, stride_length_s=4)
                actual = asr(dict(raw=signal, sampling_rate=16000), **kwargs)
            require(not torch.cuda.is_initialized() and sha(row['actualWAVPath']) == row['actualWAVSHA256'],
                    'CUDA/PCM changed during CPU inference')
            transcript = actual['text']
            expected = row['expectedReferenceText']  # Compare only after blind inference.
            results.append(dict(sourceActorId=row['sourceActorId'], actualWAVPath=row['actualWAVPath'],
                actualWAVSHA256=row['actualWAVSHA256'], referenceTextSHA256=row['referenceTextSHA256'],
                blindTranscript=transcript, expectedReferenceText=expected,
                strictNormalizedMatch=norm(transcript)==norm(expected),
                normalizedSequenceRatio=difflib.SequenceMatcher(None,norm(expected),norm(transcript)).ratio(),
                fullDecodedSignalSHA256=hashlib.sha256(decoded.stdout).hexdigest(),
                decodedDurationSeconds=len(signal)/16000, CPUThreads=2, GPUUsed=False,
                noExpectedPrompt=True, actualSpokenReferenceTextConfirmed=False,
                ROOTReviewRequired=True, ASRDoesNotProveVoiceIdentityOrArtisticQuality=True))
            save(result_path, dict(inputPlanSHA256=expected_sha, modelSourceMetadataSHA256=MODEL_SOURCE_SHA,
                 complete=len(results)==9, results=results, GPUUsed=False,
                 noWordClockOrCProduced=True, ROOTContentReviewStillRequired=True))
        save(out/'CPU内容核验进度.json', dict(state='complete', done=9, total=9, CPUThreads=2, GPUUsed=False))
        return result_path
    finally:
        if lock.exists() and load(lock).get('token') == token and load(lock).get('pid') == os.getpid():
            lock.unlink()

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--prepare-actual-plan', action='store_true')
    ap.add_argument('--execute-asr', action='store_true')
    ap.add_argument('--actual-plan', type=Path)
    ap.add_argument('--actual-plan-sha256')
    ap.add_argument('--report-output', type=Path)
    a = ap.parse_args()
    m, q, engine = adapter()
    ready, missing = inspect_actual(m, q, engine)
    result = dict(actualReferencesReady=len(ready), missing=missing, GPUStarted=False,
                  ASRStarted=False, noExpectedTextUsedAsActualTranscript=True,
                  hostWorkerStateNotInferred=True)
    if a.prepare_actual_plan:
        p = prepare_actual(m, q, engine, ready, missing)
        result.update(actualPlan=str(p), actualPlanSHA256=sha(p))
    if a.execute_asr:
        p = execute_asr(m, q, engine, a.actual_plan, a.actual_plan_sha256)
        result.update(ASRStarted=True, actualResult=str(p), actualResultSHA256=sha(p))
    result['torchImported'] = 'torch' in sys.modules
    dest = a.report_output or P/'九参考当前实物与内容校核准备.json'
    save(dest, result)
    print(json.dumps(result, ensure_ascii=False))

if __name__ == '__main__':
    main()
