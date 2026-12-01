from pathlib import Path
import os
O=Path(__file__).resolve().parent
for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMBA_NUM_THREADS']:os.environ[k]='2'
os.environ.update(CUDA_VISIBLE_DEVICES='-1',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false',PYTHONDONTWRITEBYTECODE='1',NUMBA_CACHE_DIR=str(O/'numba-cache'),HF_HOME=str(O/'hf-cache'),TORCH_HOME=str(O/'torch-cache'))
import json,hashlib,time,subprocess,psutil
from literal_token_helpers import norm
from map_whole_tokens import map_result
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(n,v):
 p=O/n;q=p.with_suffix('.tmp');q.write_text(json.dumps(v,ensure_ascii=False,indent=2),encoding='utf-8');q.replace(p)
def main():
 own=psutil.Process();own.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS);own.cpu_affinity([2,3]);excluded={own.pid,*[x.pid for x in own.parents()]};other=[]
 for p in psutil.process_iter(['pid','name','cmdline']):
  try:
   if p.pid in excluded or not (p.info['name']or'').lower().startswith('python'):continue
   scripts=' '.join(x for x in p.info['cmdline']or[]if x.lower().endswith('.py')).lower()
   if any(x in scripts for x in ['dtw','whisper','盲识别','中文时点']):other.append({'pid':p.pid,'script':scripts})
  except(psutil.AccessDenied,psutil.NoSuchProcess):pass
 assert not other,other
 planPath=O/'实际六整轨输入计划.json';P=json.loads(planPath.read_text(encoding='utf-8'));D=O.parent;R=D.parent;assert sha(P['sourceContractPath'])==P['sourceContractSHA256'];modeldir=Path(P['modelDirectory']);assert sha(modeldir/'官方下载来源.json')==P['modelSourceMetadataSHA256']
 save('CPU识别进度.json',{'state':'loading','pid':own.pid,'done':0,'total':len(P['inputs']),'CPUThreads':2,'affinity':own.cpu_affinity(),'GPUUsed':False})
 import numpy as np,torch
 assert not torch.cuda.is_initialized()
 def forbidden(*a,**k):raise RuntimeError('CPU-only ASR forbids CUDA initialization')
 torch.cuda._lazy_init=forbidden;torch._C._cuda_init=forbidden;torch.set_num_threads(2);torch.set_num_interop_threads(1)
 from transformers import WhisperProcessor,WhisperForConditionalGeneration,pipeline
 processor=WhisperProcessor.from_pretrained(str(modeldir),local_files_only=True);processor.tokenizer.set_prefix_tokens(language='chinese',task='transcribe');model=WhisperForConditionalGeneration.from_pretrained(str(modeldir),local_files_only=True,dtype=torch.float32,attn_implementation='eager').to('cpu').eval();assert next(model.parameters()).device.type=='cpu';asr=pipeline('automatic-speech-recognition',model=model,tokenizer=processor.tokenizer,feature_extractor=processor.feature_extractor,device=-1,chunk_length_s=24,stride_length_s=(3,3));results=[];literal=[];rejected=[]
 ff=R/'语音工作室/.venv/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe';assert sha(ff)=='3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec'
 for g in P['inputs']:
  assert sha(g['actualWAVPath'])==g['actualWAVSHA256'];save('CPU识别进度.json',{'state':'transcribing','pid':own.pid,'done':len(results),'total':len(P['inputs']),'scene':g['sceneBindings'][0]['sceneId'],'GPUUsed':False});print('START '+g['sceneBindings'][0]['sceneId'],flush=True)
  dec=subprocess.run([str(ff),'-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','1','-i',g['actualWAVPath'],'-map','0:a:0','-vn','-ac','1','-ar','16000','-acodec','pcm_f32le','-f','f32le','pipe:1'],capture_output=True,timeout=50,creationflags=0x08000000);assert dec.returncode==0 and not dec.stderr.strip();signal=np.frombuffer(dec.stdout,dtype='<f4').copy();assert np.isfinite(signal).all() and abs(len(signal)/16000-g['durationSeconds'])<.001;start=time.monotonic()
  with torch.inference_mode():out=asr({'raw':signal,'sampling_rate':16000},generate_kwargs={'language':'zh','task':'transcribe','do_sample':False,'num_beams':1,'max_new_tokens':256},return_timestamps='word')
  assert not torch.cuda.is_initialized() and sha(g['actualWAVPath'])==g['actualWAVSHA256'];report={'audioId':g['audioId'],'actualWAVSHA256':g['actualWAVSHA256'],'blindTranscript':out['text'],'wordTimestampEstimates':out.get('chunks',[]),'decodedDurationSeconds':len(signal)/16000,'decodedSignalSHA256':hashlib.sha256(dec.stdout).hexdigest(),'strictWholeTextMatch':norm(g['expectedTextExact'])==norm(out['text']),'noExpectedTextPrompt':True,'wordTimesHumanVerified':False,'voiceIdentityApproved':False,'secondsASRWall':round(time.monotonic()-start,2)};mapped=map_result(report,g);results.append(report);literal+=mapped['literalTokens'];rejected+=mapped['rejectedTokens'];complete=len(results)==len(P['inputs'])
  save('六整轨实际CPU盲识别.json',{'complete':complete,'inputPlanSHA256':sha(planPath),'results':results,'CPUThreads':2,'GPUUsed':False,'allWAVUnchanged':True});save('六整轨literalTokens.json',{'complete':complete,'sourceChainId':P['sourceChainId'],'sourceContractSHA256':P['sourceContractSHA256'],'literalTokens':literal,'rejectedTokens':rejected,'sourcePromptUsed':False,'insideTokenInterpolation':False,'artisticApproved':False,'publicationAllowed':False});print(json.dumps({'done':len(results),'tokens':len(literal),'rejected':len(rejected),'wall':report['secondsASRWall']}),flush=True)
 save('CPU识别进度.json',{'state':'complete','pid':own.pid,'done':len(P['inputs']),'total':len(P['inputs']),'CPUThreads':2,'GPUUsed':False,'affinity':own.cpu_affinity()})
if __name__=='__main__':
 try:main()
 except Exception as e:save('CPU识别失败.json',{'error':str(e),'pid':os.getpid(),'GPUUsed':False});raise
