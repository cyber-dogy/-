"""ROOT-authorized CPU2 blind full/critical-window recheck of two actual immutable references."""
from pathlib import Path
import os,sys
for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMBA_NUM_THREADS']:os.environ[k]='2'
os.environ.update(CUDA_VISIBLE_DEVICES='-1',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false',PYTHONDONTWRITEBYTECODE='1')
import hashlib,json,subprocess,time,uuid,wave,re,math,datetime
P=Path(__file__).resolve().parent;D=P.parent.parent;S=D.parent/'语音工作室'
OLD=D/'PTC往昔回响九中性参考与ICL实际输出-v1/CPU参考内容核验-v1/九实际参考盲识别与待ROOT内容复核.json'
OLD_SHA='e2fa1df4c6ee35949f6981da651e08fd89744ef7dedbd25675c8a81cac04c3d7'
MD=S/'模型/whisper-small-文字核验'
MODEL_SHA='aea9bd02a63c050c56868ae207e35148a746c0d9c9485827a96cddf91a0adabb'
FF=S/'.venv/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'
FF_SHA='3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec'
WAVS={'mr_peabody':'d03efd55ed423437fc0353154c2b1c91f414afaa49f8bb2da02400d820a68c97',
      'historical_house_answerer':'8e664deb17033f26bc6548927542f69256ff1b5bad0a2f85cb5df7691621a1d8'}
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
L=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def save(n,x):
    p=P/n;t=p.with_name(p.name+'.tmp');t.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n','utf-8');t.replace(p)
def clean(s):return re.sub(r'[\s，。！？、,.!?…「」“”]','',s)
def window_from_blind_words(actor,words,duration):
    positions=[];joined=''
    for w in words:
        text=clean(w['text']);a=len(joined);joined+=text;positions.append((a,len(joined),w.get('timestamp')))
    if actor=='mr_peabody':lochar,hichar=0,min(8,len(joined));why='first eight characters of actual blind transcript'
    else:
        match=re.search('如果|若',joined)
        if not match:return None
        lochar,hichar=match.start(),min(len(joined),match.end()+8);why='actual blind transcript conjunction and following words'
    selected=[t for a,b,t in positions if b>lochar and a<hichar and t and t[0]is not None and t[1]is not None]
    if not selected:return None
    lo=max(0,min(t[0]for t in selected)-.35);hi=min(duration,max(t[1]for t in selected)+.25)
    return {'startSeconds':lo,'endSeconds':hi,'selection':why,'blindTextForSelection':joined[lochar:hichar],
            'timestampEstimatesNotVerifiedWordEdges':True,'notSourceCOrLiteralClock':True}
def crop_original(row,bounds):
    p=Path(row['actualWAVPath']);dest=P/(row['sourceActorId']+'-critical-audition.wav')
    with wave.open(str(p),'rb')as w:
        params=w.getparams();lo=math.floor(bounds['startSeconds']*w.getframerate());hi=math.ceil(bounds['endSeconds']*w.getframerate())
        w.setpos(lo);data=w.readframes(hi-lo)
    assert not dest.exists(),'Do not overwrite audition derivative'
    with wave.open(str(dest),'wb')as w:w.setparams(params);w.writeframes(data)
    return {'path':str(dest),'sha256':H(dest),'originalSHA256':row['actualWAVSHA256'],
            'startFrameOriginal':lo,'endFrameOriginal':hi,'sampleRate':params.framerate,
            'purpose':'audit-only PCM window; not a repaired or production reference'}
def main():
    assert H(OLD)==OLD_SHA and L(OLD)['complete']is True
    assert not (OLD.parent/'active-content-cpu.lock').exists(),'Original CPU audit lock still exists'
    assert H(MD/'官方下载来源.json')==MODEL_SHA and H(FF)==FF_SHA
    inputs=[r for r in L(OLD)['results']if r['sourceActorId']in WAVS]
    assert len(inputs)==2
    for r in inputs:assert H(r['actualWAVPath'])==r['actualWAVSHA256']==WAVS[r['sourceActorId']]
    lock=P/'active.lock';token=uuid.uuid4().hex
    with lock.open('x',encoding='utf-8')as f:json.dump({'pid':os.getpid(),'token':token,'CPUThreads':2,'GPUUsed':False},f)
    try:
        import psutil
        me=psutil.Process();allowed=me.cpu_affinity();me.cpu_affinity(allowed[2:4]if len(allowed)>=4 else allowed[:2])
        import numpy as np,torch
        assert not torch.cuda.is_initialized()
        def forbidden(*a,**k):raise RuntimeError('CPU-only reference recheck forbids CUDA')
        torch.cuda._lazy_init=forbidden;torch._C._cuda_init=forbidden
        torch.set_num_threads(2);torch.set_num_interop_threads(1)
        from transformers import WhisperProcessor,WhisperForConditionalGeneration,pipeline
        processor=WhisperProcessor.from_pretrained(str(MD),local_files_only=True)
        processor.tokenizer.set_prefix_tokens(language='chinese',task='transcribe')
        model=WhisperForConditionalGeneration.from_pretrained(str(MD),local_files_only=True,dtype=torch.float32,attn_implementation='eager').to('cpu').eval()
        assert next(model.parameters()).device.type=='cpu'
        asr=pipeline('automatic-speech-recognition',model=model,tokenizer=processor.tokenizer,feature_extractor=processor.feature_extractor,device=-1)
        results=[]
        for row in inputs:
            actor=row['sourceActorId'];print('BLIND_FULL_WORDS '+actor,flush=True)
            dec=subprocess.run([str(FF),'-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','1','-i',row['actualWAVPath'],'-map','0:a:0','-vn','-ac','1','-ar','16000','-acodec','pcm_f32le','-f','f32le','pipe:1'],capture_output=True,timeout=45,creationflags=0x08000000)
            assert dec.returncode==0 and not dec.stderr.strip()
            signal=np.frombuffer(dec.stdout,dtype='<f4').copy();assert np.isfinite(signal).all()and abs(len(signal)/16000-row['decodedDurationSeconds'])<.001
            def infer(audio,beams,words=False):
                kw={'generate_kwargs':{'language':'zh','task':'transcribe','do_sample':False,'num_beams':beams,'max_new_tokens':256}}
                if words:kw['return_timestamps']='word'
                with torch.inference_mode():return asr({'raw':audio,'sampling_rate':16000},**kw)
            # No expected source text, initial prompt or disputed words enter any inference call.
            first=infer(signal,1,True)
            print('BLIND_FULL_BEAM3 '+actor,flush=True);second=infer(signal,3)
            bounds=window_from_blind_words(actor,first.get('chunks',[]),len(signal)/16000)
            third=None;audition=None
            if bounds:
                print('BLIND_CRITICAL_WINDOW '+actor,flush=True)
                lo=math.floor(bounds['startSeconds']*16000);hi=math.ceil(bounds['endSeconds']*16000)
                third=infer(signal[lo:hi],1);audition=crop_original(row,bounds)
            assert not torch.cuda.is_initialized()and H(row['actualWAVPath'])==row['actualWAVSHA256']
            results.append({'sourceActorId':actor,'actualWAVPath':row['actualWAVPath'],'actualWAVSHA256':row['actualWAVSHA256'],
                'previousBlindTranscript':row['blindTranscript'],'fullBeam1WithRawWordTimestamps':first,'fullBeam3Blind':second,
                'criticalWindow':bounds,'criticalWindowBlind':third,'auditionDerivative':audition,
                'expectedTextComparedOnlyAfterAllInference':row['expectedReferenceText'],
                'actualSpokenReferenceTextConfirmed':False,'ROOTListeningStillRequired':True,
                'noExpectedPrompt':True,'sourceWAVUnchanged':True,'GPUUsed':False,'CPUThreads':2})
            save('两参考全句与关键窗实际盲核.json',{'complete':len(results)==2,'parentASRPath':str(OLD),'parentASRSHA256':OLD_SHA,
                'results':results,'singleCPUProcess':True,'CPUThreads':2,'GPUUsed':False,'voiceIdentityNotChanged':True})
            print('DONE '+actor,flush=True)
        assert H(OLD)==OLD_SHA
        print('TWO_REFERENCE_BLIND_RECHECK_COMPLETE',flush=True)
    finally:
        if lock.exists()and L(lock).get('pid')==os.getpid()and L(lock).get('token')==token:lock.unlink()
if __name__=='__main__':main()
