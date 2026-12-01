"""Eight complete House narrator turns, fixed Uncle_Fu, source guarded before each generation."""
from pathlib import Path
import os,sys,json,hashlib,argparse,time,threading,random,importlib.util,atexit
ROOT=Path(r'G:\诡镇奇谈\自建过场');D=ROOT/'开发工作区';S=ROOT/'语音工作室';H=Path(__file__).resolve().parent;O=H/'实际配音候选';REG=D/'角色声线固定接续-v2/可渲染角色声线库.json';BOUND=D/'核心戛字纠音-v1/单字纠音源合同.json';sys.path.insert(0,str(D/'工具'));import verify_voice_identity as v
load=lambda p:json.loads(Path(p).read_text('utf-8-sig'));sha=v.digest;REASON='root-core-01108-jia2-correction-v1'
def save(p,d):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);q=p.with_name(p.name+'.tmp');q.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8');q.replace(p)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--execute',action='store_true');ap.add_argument('--window',type=Path);a=ap.parse_args();registry=v.load_registry(REG);b=load(BOUND);source=Path(b['sourceDirectorPath']);assert sha(source)==b['sourceDirectorSHA256'];doc=load(source);takes={t['jobId']:t for t in doc['voiceTakeJobs']};scenes={s['sceneId']:s for s in doc['scenes']};jobs=b['jobs'];assert len(jobs)==1 and {j['binding']['characterId']for j in jobs}=={'narrator'}
 for row in jobs:
  spec=row['renderSpec'];t=takes[spec['jobId']];assert v.validate_take(t,row['binding'],registry,scenes[t['sceneId']])==spec
 if not a.execute:print(json.dumps({'sourceLockedTakes':1,'fixedActors':1,'GPUUsed':False,'newAudio':0}));return
 assert a.window and load(S/'资源预算.json').get('pauseReason')==REASON
 sp=importlib.util.spec_from_file_location('six_take_safety',D/'角色模块开发/阿米蒂奇声线开发/run_armitage_pilot.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s);s.LOCK=S/'GPU单任务锁.json';s.K.SetProcessAffinityMask(s.K.GetCurrentProcess(),3);s.window_valid(a.window,'core-01108-jia2');check=s.check_safety(5.2);assert check['passed'],check['errors'];token=os.urandom(24).hex();s.acquire_lock(token);active={'pid':os.getpid(),'script':str(Path(__file__)),'state':'active','gpuWorker':True,'purpose':REASON};save(S/'当前语音Worker.json',active)
 def cleanup():
  if load(S/'当前语音Worker.json').get('pid')==os.getpid():save(S/'当前语音Worker.json',{**active,'state':'exited'})
  if s.LOCK.exists()and load(s.LOCK).get('token')==token:s.LOCK.unlink()
 atexit.register(cleanup);pin=registry['modelPins']['Qwen3-TTS-1.7B-CustomVoice'];md=Path(pin['directory']);actual=[]
 for f in pin['files']:
  got=sha(md/f['path']);assert got==f['expectedSHA256'];actual.append({'path':f['path'],'revision':f['revision'],'sha256':got})
 save(O/'实际官方模型SHA.json',{'files':actual})
 for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS']:os.environ[k]='2'
 os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',CUDA_VISIBLE_DEVICES='0')
 import numpy as np,soundfile as sf,torch
 from qwen_tts import Qwen3TTSModel,Qwen3TTSTokenizer,VoiceClonePromptItem
 torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.cuda.set_per_process_memory_fraction(5.2*1024**3/torch.cuda.get_device_properties(0).total_memory);original=Qwen3TTSTokenizer.from_pretrained.__func__;olddecode=Qwen3TTSTokenizer.decode;frames=[];refFrames=[0];deadline=time.monotonic()+1100;done=threading.Event();last=[0]
 @classmethod
 def codec(cls,*x,**kw):
  for k in ['quantization_config','max_memory','offload_folder','offload_state_dict']:kw.pop(k,None)
  kw.update(device_map='cpu',dtype=torch.float32,local_files_only=True);return original(cls,*x,**kw)
 def decode(self,encoded,*x,**kw):
  got=[int(e['audio_codes'].shape[0])-refFrames[0]for e in encoded]if isinstance(encoded,list)else[];frames.extend(got)
  if got and max(got)>=1798:raise RuntimeError('Near token cap; reject source take')
  return olddecode(self,encoded,*x,**kw)
 Qwen3TTSTokenizer.from_pretrained=codec;Qwen3TTSTokenizer.decode=decode
 def watchdog():
  if not done.wait(1110):os._exit(124)
 threading.Thread(target=watchdog,daemon=True).start()
 def guard(*unused):
  if time.monotonic()>deadline or torch.cuda.mem_get_info()[0]<3*1024**3 or torch.cuda.memory_reserved()>5.2*1024**3:raise RuntimeError('Time or VRAM safety budget exceeded')
  if time.monotonic()-last[0]>3:
   assert load(S/'当前语音Worker.json').get('pid')==os.getpid() and load(S/'资源预算.json').get('pauseReason')==REASON;s.window_valid(a.window,'core-01108-jia2');last[0]=time.monotonic()
 guard();tts=Qwen3TTSModel.from_pretrained(str(md),device_map='auto',max_memory={0:'4812MiB','cpu':'6GiB'},offload_folder=str(H/'offload-dialogue'),local_files_only=True,attn_implementation='sdpa',dtype=torch.bfloat16);tts.model.talker.register_forward_pre_hook(guard);tts.model.speech_tokenizer.model.register_forward_pre_hook(guard);results=load(O/'实际戛字纠音.json')if(O/'实际戛字纠音.json').exists()else{};prompts={}
 for row in jobs:
  registry=v.load_registry(REG);spec=row['renderSpec'];t=takes[spec['jobId']];fresh=v.validate_take(t,row['binding'],registry,scenes[t['sceneId']]);assert fresh==spec,'Actual generation binding drifted';jid=spec['jobId'];existing=results.get(jid)
  if existing:assert sha(existing['path'])==existing['sha256'];continue
  guard();assert spec['preset']=='Uncle_Fu' and spec['speakerSeed']==582019;refFrames[0]=0;frames.clear();seed=spec['speakerSeed'];torch.manual_seed(seed);random.seed(seed);np.random.seed(seed%(2**32));torch.cuda.reset_peak_memory_stats();start=time.monotonic();print('SYNTH',jid,flush=True)
  direction=spec['identityPrompt']+' '+registry['profiles'][0]['globalTone']+' 叙事低沉稳重，句间留适当停顿，句末自然降调；紧张只用少量气息和节奏表达，不喊叫，不改变音色。'+' 本段导演情绪：'+','.join(dict.fromkeys(p['emotion']for p in spec['performanceSequence']))
  correction=b['approvedPronunciationCorrection'];assert t['sceneId']==correction['scopeScene'];assert spec['exactText'].count(correction['beforePhrase'])==1;inputText=spec['exactText'].replace(correction['beforePhrase'],correction['afterPhrase']);assert hashlib.sha256(inputText.encode()).hexdigest()==correction['afterUnitTextSHA256'];direction+=' 本段中的戛然，戛读jiá，普通话第二声，连贯自然，不读gā。'
  with torch.inference_mode():waves,sr=tts.generate_custom_voice(text=inputText,language='Chinese',speaker='Uncle_Fu',instruct=direction,max_new_tokens=1800,do_sample=False)
  audio=np.asarray(waves[0],dtype=np.float32).reshape(-1);duration=len(audio)/sr;peak=float(np.max(np.abs(audio)));rms=float(np.sqrt(np.mean(audio**2)));assert frames and np.isfinite(audio).all()and duration>.3 and peak>.002 and rms>.0005 and len(spec['exactText'])/duration<12
  gain=min(1,.9/peak);audio*=gain;dest=O/(hashlib.sha256(jid.encode()).hexdigest()[:24]+'.wav');assert not dest.exists();temp=dest.with_name(dest.name+'.tmp');sf.write(str(temp),audio,sr,format='WAV',subtype='PCM_16');os.replace(temp,dest)
  results[jid]={'jobId':jid,'characterId':spec['characterId'],'profileId':spec['profileId'],'immutableIdentitySHA256':spec['immutableIdentitySHA256'],'directorTakeSHA256':row['binding']['directorTakeSHA256'],'exactText':inputText,'upstreamTextExact':spec['exactText'],'userApprovedSourceCorrection':correction,'correctionContractSHA256':sha(BOUND),'sourceFileSHA256':spec['sourceFileSHA256'],'referenceSHA256':None,'fixedICLSHA256':None,'preset':'Uncle_Fu','modelPin':'Qwen3-TTS-1.7B-CustomVoice','modelManifestSHA256':pin['sourceManifestSHA256'],'actualInstruct':direction,'speakerSeed':seed,'path':str(dest),'sha256':sha(dest),'durationSeconds':duration,'sampleRate':sr,'peak':peak*gain,'rms':rms*gain,'gainAttenuationOnly':gain,'decoderNewFrames':frames.copy(),'peakReservedVRAMGiB':torch.cuda.max_memory_reserved()/1024**3,'wallSeconds':time.monotonic()-start,'performanceSequence':spec['performanceSequence'],'independentEmotionInstructSupported':True,'performanceApplied':'emotion direction passed via instruct; exact pauses and perceived emotion unverified','textASRVerified':False,'artisticListeningPassed':False,'publicationAllowed':False};save(O/'实际戛字纠音.json',results);print('DONE',jid,duration,flush=True);del waves;torch.cuda.empty_cache()
 assert len(results)==1;done.set();print('CORE_JIA2_TAKE_COMPLETE',flush=True)
if __name__=='__main__':main()
