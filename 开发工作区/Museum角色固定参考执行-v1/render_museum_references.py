"""Five source-bound synthetic actors. Read-only by default; exclusive staged GPU execution."""
from pathlib import Path
import os,sys,json,hashlib,argparse,time,threading,random,importlib.util,atexit,datetime,tempfile
ROOT=Path(r'G:\诡镇奇谈\自建过场');DEV=ROOT/'开发工作区';STUDIO=ROOT/'语音工作室';HERE=Path(__file__).resolve().parent
SOURCE=HERE/'两角色原创参考与固定ICL作业.json'
OUTROOT=HERE/'原创实际参考';REASON='root-museum-fixed-voices-v1';CAP=5.2
load=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(8*1024**2),b''):h.update(b)
 return h.hexdigest()
def fingerprint(j):return hashlib.sha256(json.dumps(j,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def save(p,v):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);fd,n=tempfile.mkstemp(prefix='.'+p.name+'.',dir=p.parent)
 try:
  with os.fdopen(fd,'w',encoding='utf-8') as f:json.dump(v,f,ensure_ascii=False,indent=2);f.flush();os.fsync(f.fileno())
  os.replace(n,p)
 finally:
  if os.path.exists(n):os.unlink(n)
def within(p):
 p=Path(p).resolve();assert p.is_relative_to(OUTROOT.resolve()),'Reference output escaped prepared folder';return p

def validate():
 plan=load(SOURCE);assert sha(plan['sourceDirectorOverlay'])==plan['sourceDirectorOverlaySHA256'];assert sha(plan['sourceCanonicalLibrary'])==plan['sourceCanonicalLibrarySHA256'];assert len(plan['jobs'])==2 and {j['canonicalId'] for j in plan['jobs']}=={'adam_lynch','harold_walsted'}
 for dep in plan['sourceDependencies']:assert sha(dep['path'])==dep['sha256']
 seen=set()
 for j in plan['jobs']:
  assert j['canonicalId'] not in seen;seen.add(j['canonicalId']);assert not j['realPersonAudioUsed'] and not j['publicationAllowed']
  assert hashlib.sha256(j['referenceText'].encode()).hexdigest()==j['referenceTextSHA256']
  assert hashlib.sha256(j['voiceDesignInstruction'].encode()).hexdigest()==j['voiceDesignInstructionSHA256']
  g=j['referenceGenerationJob'];p=j['fixedBaseICLJob'];assert g['seed']==j['designSeed'] and g['text']==j['referenceText'] and g['instruct']==j['voiceDesignInstruction'];assert p['speakerSeed']==j['speakerSeed'] and p['iclMode'] and not p['xVectorOnlyMode']
  for value in [g['outputWAV'],g['outputMetadata'],p['cachedPromptPath'],p['outputMetadata']]:within(value)
 for name in ['Qwen3-TTS-12Hz-1.7B-VoiceDesign','Qwen3-TTS-12Hz-1.7B-Base']:
  pin=plan['sourceModelPins'][name];d=Path(pin['directory']);assert sha(d/'官方下载来源.json')==pin['sourceManifestSHA256']
  for f in pin['files']:
   p=d/f['path'];assert p.stat().st_size==f['bytes']
   if f['bytes']<100000:assert sha(p)==f['expectedSHA256']
 return plan

def reference(j):
 dest=within(j['referenceGenerationJob']['outputMetadata'])
 if not dest.exists():return None
 r=load(dest);assert r['canonicalId']==j['canonicalId'] and r['voiceId']==j['voiceId'] and r['voiceRecipeSHA256']==fingerprint(j) and r['designSeed']==j['designSeed']
 assert r['sourceJobFileSHA256']==sha(SOURCE) and r['referenceText']==j['referenceText'] and r['referenceTextSHA256']==j['referenceTextSHA256'];assert within(r['path'])==within(j['referenceGenerationJob']['outputWAV']) and sha(r['path'])==r['sha256'];return r

def prompt(j):
 dest=within(j['fixedBaseICLJob']['outputMetadata'])
 if not dest.exists():return None
 r=reference(j);v=load(dest);assert r and v['canonicalId']==j['canonicalId'] and v['voiceId']==j['voiceId'] and v['voiceRecipeSHA256']==fingerprint(j)
 assert v['referenceSHA256']==r['sha256'] and v['referenceTextSHA256']==j['referenceTextSHA256'] and v['speakerSeed']==j['speakerSeed'] and v['iclMode'] and not v['xVectorOnlyMode'];assert within(v['path'])==within(j['fixedBaseICLJob']['cachedPromptPath']) and sha(v['path'])==v['sha256'];return v

def check(plan):
 rows=[]
 for j in plan['jobs']:
  r=reference(j);p=prompt(j);rows.append({'canonicalId':j['canonicalId'],'voiceId':j['voiceId'],'referenceReady':bool(r),'promptReady':bool(p),'referenceSHA256':r['sha256'] if r else None,'promptSHA256':p['sha256'] if p else None})
 return {'sourceJobFileSHA256':sha(SOURCE),'roles':rows,'referenceAndPromptReady':all(r['referenceReady'] and r['promptReady'] for r in rows),'artisticListeningPassed':False,'publicationAllowed':False,'torchImported':'torch' in sys.modules}

def execute(plan,stage,window):
 assert load(STUDIO/'资源预算.json').get('pauseReason')==REASON,'GPU window no longer owns budget pause'
 helper=DEV/'角色模块开发/阿米蒂奇声线开发/run_armitage_pilot.py';sp=importlib.util.spec_from_file_location('anonymous_reference_safety',helper);s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
 s.LOCK=STUDIO/'GPU单任务锁.json';s.K.SetProcessAffinityMask(s.K.GetCurrentProcess(),3);s.window_valid(window,'museum-original-'+stage);safe=s.check_safety(CAP);assert safe['passed'],safe['errors'];token=os.urandom(24).hex();s.acquire_lock(token)
 active={'pid':os.getpid(),'script':str(Path(__file__)),'state':'active','stage':stage,'gpuWorker':True,'purpose':'museum-two-original-reference-ICL','startedAt':datetime.datetime.now().isoformat()};save(STUDIO/'当前语音Worker.json',active)
 def cleanup():
  if load(STUDIO/'当前语音Worker.json').get('pid')==os.getpid():save(STUDIO/'当前语音Worker.json',{**active,'state':'exited'})
  if s.LOCK.exists():
   own=load(s.LOCK)
   if own.get('pid')==os.getpid() and own.get('token')==token:s.LOCK.unlink()
 atexit.register(cleanup)
 name='Qwen3-TTS-12Hz-1.7B-'+('VoiceDesign' if stage=='design' else 'Base');pin=plan['sourceModelPins'][name];model=Path(pin['directory']);checked=[]
 for f in pin['files']:
  actual=sha(model/f['path']);assert actual==f['expectedSHA256'];checked.append({'path':f['path'],'revision':f['revision'],'sha256':actual})
 save(HERE/('实际模型校验-'+stage+'.json'),{'model':name,'files':checked})
 for k in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS']:os.environ[k]='2'
 os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',CUDA_VISIBLE_DEVICES='0',PYTHONDONTWRITEBYTECODE='1')
 import torch,numpy as np,soundfile as sf
 from dataclasses import asdict
 from qwen_tts import Qwen3TTSModel,Qwen3TTSTokenizer
 torch.set_num_threads(2);torch.set_num_interop_threads(1);torch.cuda.set_per_process_memory_fraction(CAP*1024**3/torch.cuda.get_device_properties(0).total_memory)
 original=Qwen3TTSTokenizer.from_pretrained.__func__;olddecode=Qwen3TTSTokenizer.decode;frames=[];limit=[1600];done=threading.Event();deadline=time.monotonic()+1200
 @classmethod
 def codec(cls,*a,**kw):
  for k in ['quantization_config','max_memory','offload_folder','offload_state_dict']:kw.pop(k,None)
  kw.update(device_map='cpu',dtype=torch.float32,local_files_only=True);return original(cls,*a,**kw)
 def decode(self,encoded,*a,**kw):
  got=[int(e['audio_codes'].shape[0]) for e in encoded] if isinstance(encoded,list) else [];frames.extend(got)
  if got and max(got)>=limit[0]-2:raise RuntimeError('Near token limit; reference rejected')
  return olddecode(self,encoded,*a,**kw)
 Qwen3TTSTokenizer.from_pretrained=codec;Qwen3TTSTokenizer.decode=decode
 def watchdog():
  if not done.wait(1210):os._exit(124)
 threading.Thread(target=watchdog,daemon=True).start();last=[0]
 def guard(*args):
  if time.monotonic()>deadline:raise RuntimeError('Reference stage exceeded deadline')
  if torch.cuda.mem_get_info()[0]<3*1024**3 or torch.cuda.memory_reserved()>CAP*1024**3:raise RuntimeError('VRAM budget exceeded')
  if time.monotonic()-last[0]>3:
   assert load(STUDIO/'当前语音Worker.json').get('pid')==os.getpid(),'GPU ownership changed';assert load(STUDIO/'资源预算.json').get('pauseReason')==REASON,'User resource budget changed';s.window_valid(window,'museum-original-'+stage);last[0]=time.monotonic()
 guard();tts=Qwen3TTSModel.from_pretrained(str(model),device_map='auto',max_memory={0:'4812MiB','cpu':'6GiB'},offload_folder=str(HERE/('offload-'+stage)),local_files_only=True,attn_implementation='sdpa',dtype=torch.bfloat16);tts.model.talker.register_forward_pre_hook(guard);tts.model.speech_tokenizer.model.register_forward_pre_hook(guard)
 for j in plan['jobs']:
  guard()
  if (reference(j) if stage=='design' else prompt(j)):print('EXISTING_IMMUTABLE_STAGE_SKIP',stage,j['canonicalId'],flush=True);continue
  frames.clear();torch.cuda.reset_peak_memory_stats();start=time.monotonic();save(HERE/'阶段状态.json',{'stage':stage,'canonicalId':j['canonicalId'],'pid':os.getpid(),'state':'running'});print('BEGIN',stage,j['canonicalId'],flush=True)
  if stage=='design':
   g=j['referenceGenerationJob'];seed=j['designSeed'];torch.manual_seed(seed);random.seed(seed);np.random.seed(seed%(2**32));limit[0]=g['maxNewTokens']
   with torch.inference_mode():waves,sr=tts.generate_voice_design(text=j['referenceText'],language='Chinese',instruct=j['voiceDesignInstruction'],max_new_tokens=limit[0],**g['generation'])
   audio=np.asarray(waves[0],dtype=np.float32).reshape(-1);duration=len(audio)/sr;peak=float(np.max(np.abs(audio)));rms=float(np.sqrt(np.mean(audio**2)));assert frames and np.isfinite(audio).all() and duration>.5 and rms>.0005 and peak>.002 and len(j['referenceText'])/duration<12
   gain=min(1,.9/peak);audio*=gain;dest=within(g['outputWAV']);dest.parent.mkdir(parents=True,exist_ok=True);assert not dest.exists();temp=dest.with_name(dest.name+'.tmp');sf.write(str(temp),audio,sr,format='WAV',subtype='PCM_16');os.replace(temp,dest)
   save(g['outputMetadata'],{'canonicalId':j['canonicalId'],'voiceId':j['voiceId'],'voiceRecipeSHA256':fingerprint(j),'sourceJobFileSHA256':sha(SOURCE),'model':name,'modelManifestSHA256':pin['sourceManifestSHA256'],'designSeed':seed,'referenceText':j['referenceText'],'referenceTextSHA256':j['referenceTextSHA256'],'path':str(dest),'sha256':sha(dest),'sampleRate':sr,'durationSeconds':duration,'peak':peak*gain,'rms':rms*gain,'postGainAttenuationOnly':gain,'trimmed':False,'decoderFrames':frames.copy(),'nearTokenCap':False,'peakReservedVRAMGiB':torch.cuda.max_memory_reserved()/1024**3,'wallSeconds':time.monotonic()-start,'realPersonAudioUsed':False,'referenceTextASRVerified':False,'artisticListeningPassed':False,'publicationAllowed':False});del waves
  else:
   r=reference(j);assert r;audio,sr=sf.read(r['path'],dtype='float32')
   with torch.inference_mode():items=tts.create_voice_clone_prompt(ref_audio=(audio,sr),ref_text=j['referenceText'],x_vector_only_mode=False)
   assert len(items)==1 and items[0].icl_mode and not items[0].x_vector_only_mode and int(items[0].ref_code.shape[0])>0
   p=j['fixedBaseICLJob'];dest=within(p['cachedPromptPath']);assert not dest.exists();payload={'items':[{**asdict(x),'ref_code':x.ref_code.detach().cpu(),'ref_spk_embedding':x.ref_spk_embedding.detach().cpu()}for x in items]};temp=dest.with_name(dest.name+'.tmp');torch.save(payload,temp);os.replace(temp,dest)
   save(p['outputMetadata'],{'canonicalId':j['canonicalId'],'voiceId':j['voiceId'],'voiceRecipeSHA256':fingerprint(j),'referenceSHA256':r['sha256'],'referenceTextSHA256':j['referenceTextSHA256'],'speakerSeed':j['speakerSeed'],'path':str(dest),'sha256':sha(dest),'model':name,'modelManifestSHA256':pin['sourceManifestSHA256'],'iclMode':True,'xVectorOnlyMode':False,'referenceCodeFrames':int(items[0].ref_code.shape[0]),'peakReservedVRAMGiB':torch.cuda.max_memory_reserved()/1024**3,'wallSeconds':time.monotonic()-start,'independentEmotionInstructSupported':False,'artisticListeningPassed':False,'publicationAllowed':False});del items,payload
  torch.cuda.empty_cache();print('DONE',stage,j['canonicalId'],flush=True)
 done.set();save(HERE/('阶段完成-'+stage+'.json'),{'stage':stage,'actualCompletedRoles':len(plan['jobs']),'GPURelease':'only after process exit','artisticListeningPassed':False});print('STAGE_COMPLETE',stage,flush=True)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--stage',choices=['check','design','prompt'],default='check');ap.add_argument('--execute',action='store_true');ap.add_argument('--window',type=Path);a=ap.parse_args();plan=validate()
 if a.execute:assert a.stage!='check' and a.window;execute(plan,a.stage,a.window)
 else:
  result=check(plan);save(HERE/'实际参考检查.json',result);print(json.dumps(result,ensure_ascii=False))
if __name__=='__main__':main()
