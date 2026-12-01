"""Nine actual Museum WAVs: blind Whisper-small CPU2, never source prompting or auto correction."""
from pathlib import Path
import os
for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMBA_NUM_THREADS']:os.environ[k]='2'
os.environ.update(CUDA_VISIBLE_DEVICES='-1',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false',PYTHONDONTWRITEBYTECODE='1')
import json,hashlib,ctypes,re,unicodedata,difflib,time,sys,math
O=Path(__file__).resolve().parent;R=Path(r'G:/诡镇奇谈/自建过场');DEST=O/'独立CPU盲核';DEST.mkdir(exist_ok=True);os.environ['NUMBA_CACHE_DIR']=str(DEST/'cache')
K=ctypes.windll.kernel32;K.GetCurrentProcess.restype=ctypes.c_void_p;K.SetPriorityClass.argtypes=[ctypes.c_void_p,ctypes.c_uint32];K.SetProcessAffinityMask.argtypes=[ctypes.c_void_p,ctypes.c_size_t];K.SetPriorityClass(K.GetCurrentProcess(),0x4000);assert K.SetProcessAffinityMask(K.GetCurrentProcess(),12)
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
load=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
def save(name,d):
    p=DEST/name;q=p.with_name(p.name+'.tmp');q.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8');q.replace(p)
def norm(s):
    b=ctypes.create_unicode_buffer(len(s)*3+8);assert K.LCMapStringEx('zh-CN',0x02000000,s,len(s),b,len(b),None,None,0);return re.sub(r'[^\u3400-\u9fffA-Za-z0-9]','',unicodedata.normalize('NFKC',b.value)).lower()
def main():
    import psutil
    lock=DEST/'active.lock'
    if lock.exists():assert not psutil.pid_exists(load(lock)['pid']),'ASR already active';lock.unlink()
    lock.write_text(json.dumps({'pid':os.getpid(),'script':str(Path(__file__))}),encoding='utf-8')
    try:
        plan=load(O/'两角色原创参考与固定ICL作业.json');actual=load(O/'对白实际候选/实际七段角色对白.json');assert len(actual)==7
        rows=[]
        for j in plan['jobs']:
            m=load(j['referenceGenerationJob']['outputMetadata']);rows.append({'kind':'original-reference','jobId':'reference:'+j['canonicalId'],'characterId':j['canonicalId'],'path':m['path'],'sha256':m['sha256'],'expectedText':j['referenceText'],'nearTokenCap':m['nearTokenCap']})
        for v in actual.values():rows.append({'kind':'actual-role-take','jobId':v['jobId'],'characterId':v['characterId'],'path':v['path'],'sha256':v['sha256'],'expectedText':v['exactText'],'nearTokenCap':False,'identitySHA256':v['immutableIdentitySHA256'],'referenceSHA256':v['referenceSHA256'],'fixedICLSHA256':v['fixedICLSHA256']})
        assert len(rows)==9
        for row in rows:assert H(row['path'])==row['sha256']
        import numpy as np,soundfile as sf,torch
        from scipy.signal import resample_poly
        from transformers import WhisperProcessor,WhisperForConditionalGeneration,pipeline
        torch.set_num_threads(2);torch.set_num_interop_threads(1);md=R/'语音工作室/模型/whisper-small-文字核验';processor=WhisperProcessor.from_pretrained(str(md),local_files_only=True);model=WhisperForConditionalGeneration.from_pretrained(str(md),local_files_only=True,dtype=torch.float32).to('cpu').eval();asr=pipeline('automatic-speech-recognition',model=model,tokenizer=processor.tokenizer,feature_extractor=processor.feature_extractor,device=-1,chunk_length_s=25,stride_length_s=4);results=[]
        for row in rows:
            save('进度.json',{'phase':'transcribing','jobId':row['jobId'],'done':len(results),'total':9,'pid':os.getpid(),'cpuThreads':2,'cudaInitialized':torch.cuda.is_initialized()});print('START',row['jobId'],flush=True)
            wave,sr=sf.read(row['path'],dtype='float32',always_2d=True);mono=wave.mean(axis=1);finite=bool(np.isfinite(mono).all());peak=float(np.max(np.abs(mono)));rms=float(np.sqrt(np.mean(mono**2)));assert finite and len(mono)>0
            signal=resample_poly(mono,16000,sr).astype(np.float32);t=time.monotonic()
            with torch.inference_mode():heard=asr({'raw':signal,'sampling_rate':16000},generate_kwargs={'language':'zh','task':'transcribe','do_sample':False,'num_beams':1,'max_new_tokens':440})['text']
            expected=norm(row['expectedText']);recognized=norm(heard);match=difflib.SequenceMatcher(None,expected,recognized,autojunk=False);diff=[{'kind':op,'expected':expected[a:b],'recognized':recognized[c:d],'expectedNormalizedRange':[a,b],'recognizedNormalizedRange':[c,d]}for op,a,b,c,d in match.get_opcodes()if op!='equal'];tail=expected[-6:];glyph=lambda s:s.replace('麽','么').replace('於','于');hard=not finite or peak<.002 or rms<.0005 or row['nearTokenCap'];assert not torch.cuda.is_initialized()
            e={**row,'expectedTextSHA256':hashlib.sha256(row['expectedText'].encode()).hexdigest(),'actualSHA256':H(row['path']),'blindTranscript':heard,'normalizedExpected':expected,'normalizedRecognized':recognized,'normalizedExact':expected==recognized,'glyphVariantOnlyExact':glyph(expected)==glyph(recognized),'differences':diff,'similarityForReviewOnly':round(match.ratio(),5),'expectedTail':tail,'tailPresentStrict':tail in recognized[-16:],'tailPresentGlyphEquivalent':glyph(tail)in glyph(recognized[-16:]),'durationSeconds':len(mono)/sr,'frames':len(mono),'sampleRate':sr,'channels':wave.shape[1],'peak':peak,'rms':rms,'finite':finite,'hardFailure':hard,'technicalTextPass':expected==recognized and not hard,'requiresHumanOriginalWordListening':expected!=recognized,'homophoneEquivalenceNotAutomaticallyAccepted':True,'independentNoSourceTextHint':True,'model':'local whisper-small CPU FP32','modelMetadataSHA256':H(md/'官方下载来源.json'),'secondsASRWall':round(time.monotonic()-t,2),'cpuThreads':2,'cudaInitialized':False,'voiceIdentityProvenByASR':False,'artisticListeningApproved':False};results.append(e)
            save('九片参考与角色全文盲核.json',{'complete':len(results)==9,'results':results,'actualTakeManifestSHA256':H(O/'对白实际候选/实际七段角色对白.json'),'sourcePlanSHA256':H(O/'Museum七角色引语与旁白分区.json'),'normalization':'Windows traditional to simplified + NFKC + punctuation removal, glyph variants separate; raw transcript unmodified; no homophone or name replacements','noInitialPromptOrHotwords':True,'GPUUsed':False,'voiceIdentityOrEmotionApproved':False});print(json.dumps({'jobId':row['jobId'],'blindTranscript':heard,'technicalTextPass':e['technicalTextPass'],'tail':e['tailPresentStrict'],'hardFailure':hard},ensure_ascii=False),flush=True)
        save('进度.json',{'phase':'complete','done':9,'total':9,'cpuThreads':2,'cudaInitialized':False});print('NINE_BLIND_CPU_AUDITS_COMPLETE',flush=True)
    finally:
        if lock.exists()and load(lock).get('pid')==os.getpid():lock.unlink()
if __name__=='__main__':main()
