"""Eight complete source-locked narrator takes with independent word timestamp estimates, independent blind CPU2 whisper-small. No prompt/hotwords."""
from pathlib import Path
import os
for key in ['OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS','NUMBA_NUM_THREADS']:os.environ[key]='2'
os.environ.update(CUDA_VISIBLE_DEVICES='-1',HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false',PYTHONDONTWRITEBYTECODE='1')
import json,hashlib,ctypes,re,unicodedata,difflib,time,sys
O=Path(__file__).resolve().parent;R=Path('G:/诡镇奇谈/自建过场');D=R/'开发工作区';LIB=D/'角色声线固定接续-v1/可渲染角色声线库.json';os.environ['NUMBA_CACHE_DIR']=str(O/'cache');K=ctypes.windll.kernel32;K.GetCurrentProcess.restype=ctypes.c_void_p;K.SetPriorityClass.argtypes=[ctypes.c_void_p,ctypes.c_uint32];K.SetProcessAffinityMask.argtypes=[ctypes.c_void_p,ctypes.c_size_t];K.SetPriorityClass(K.GetCurrentProcess(),0x4000);assert K.SetProcessAffinityMask(K.GetCurrentProcess(),12)
def H(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(name,obj):
 p=O/name;q=p.with_suffix(p.suffix+'.tmp');q.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');q.replace(p)
def norm(text):
 b=ctypes.create_unicode_buffer(len(text)*3+8);assert K.LCMapStringEx('zh-CN',0x02000000,text,len(text),b,len(b),None,None,0);return re.sub(r'[^\u3400-\u9fffA-Za-z0-9]','',unicodedata.normalize('NFKC',b.value)).lower()
def main():
 records=json.loads((O/'旁白实际候选/实际八段旁白.json').read_text('utf-8'));assert len(records)==8;selected=[]
 for row in records.values():
  selected.append({'characterId':row['jobId'],'profileId':row['profileId'],'immutableIdentitySHA256':row['immutableIdentitySHA256'],'reference':{'path':row['path'],'sha256':row['sha256'],'text':row['exactText'],'textSHA256':hashlib.sha256(row['exactText'].encode()).hexdigest()}})
 for profile in selected:assert H(profile['reference']['path'])==profile['reference']['sha256']
 import numpy as np,soundfile as sf,torch
 from scipy.signal import resample_poly
 from transformers import WhisperProcessor,WhisperForConditionalGeneration,pipeline
 torch.set_num_threads(2);torch.set_num_interop_threads(1);modeldir=R/'语音工作室/模型/whisper-small-文字核验';processor=WhisperProcessor.from_pretrained(str(modeldir),local_files_only=True);processor.tokenizer.set_prefix_tokens(language='chinese',task='transcribe');assert processor.tokenizer.language=='chinese';model=WhisperForConditionalGeneration.from_pretrained(str(modeldir),local_files_only=True,dtype=torch.float32,attn_implementation='eager').to('cpu').eval();asr=pipeline('automatic-speech-recognition',model=model,tokenizer=processor.tokenizer,feature_extractor=processor.feature_extractor,device=-1,chunk_length_s=24,stride_length_s=(3,3));results=[]
 for profile in selected:
  cid=profile['characterId'];ref=profile['reference'];save('八旁白中文时点-v2进度.json',{'phase':'transcribing','characterId':cid,'done':len(results),'total':8,'pid':os.getpid(),'cpuThreads':2,'cpuAffinity':[2,3],'cudaInitialized':torch.cuda.is_initialized()});print('START '+cid,flush=True);audio,sr=sf.read(ref['path'],dtype='float32',always_2d=True);mono=audio.mean(axis=1);assert np.isfinite(mono).all();signal=resample_poly(mono,16000,sr).astype(np.float32);t=time.monotonic()
  with torch.inference_mode():transcription=asr({'raw':signal,'sampling_rate':16000},generate_kwargs={'language':'zh','task':'transcribe','do_sample':False,'num_beams':1,'max_new_tokens':256},return_timestamps='word');heard=transcription['text']
  expected=norm(ref['text']);recognized=norm(heard);m=difflib.SequenceMatcher(None,expected,recognized,autojunk=False);diff=[{'kind':op,'expected':expected[a:b],'recognized':recognized[c:d],'expectedNormalizedRange':[a,b],'recognizedNormalizedRange':[c,d]}for op,a,b,c,d in m.get_opcodes()if op!='equal'];tail=expected[-6:];tailok=tail in recognized[-14:];glyph=lambda s:s.replace('麽','么').replace('於','于');entry={'characterId':cid,'profileId':profile['profileId'],'immutableIdentitySHA256':profile['immutableIdentitySHA256'],'actualWAVPath':ref['path'],'actualWAVSHA256':H(ref['path']),'durationSeconds':len(mono)/sr,'expectedReferenceText':ref['text'],'expectedTextSHA256':ref['textSHA256'],'blindTranscript':heard,'wordTimestampEstimates':transcription.get('chunks',[]),'wordTimingsHumanVerified':False,'alignmentMethod':'independent Whisper-small DTW token-word estimate with tokenizer chinese prefix; no source text hint','tokenizerLanguage':'chinese','normalizedExpected':expected,'normalizedRecognized':recognized,'normalizedTextExact':expected==recognized,'glyphVariantOnlyTextExact':glyph(expected)==glyph(recognized),'similarityForReviewOnly':round(m.ratio(),5),'differences':diff,'expectedTail':tail,'tailPresentStrict':tailok,'tailPresentGlyphEquivalent':glyph(tail)in glyph(recognized[-14:]),'technicalTextPass':expected==recognized,'requiresHumanOriginalWordListening':expected!=recognized,'artisticListeningApproved':False,'voiceIdentityProvenByASR':False,'independentNoSourceTextHint':True,'model':'local whisper-small CPU FP32','modelMetadataSHA256':H(modeldir/'官方下载来源.json'),'secondsASRWall':round(time.monotonic()-t,2),'cpuThreads':2,'cudaInitialized':torch.cuda.is_initialized()};results.append(entry);save('八旁白中文时点-v2.json',{'complete':len(results)==8,'results':results,'actualDialogueManifestSHA256':H(O/'旁白实际候选/实际八段旁白.json'),'normalization':'Windows traditional→simplified + NFKC + punctuation removal; glyph variants reported separately; no homophone/name substitutions','noInitialPromptOrHotwords':True,'GPUUsed':False,'voiceIdentityOrEmotionApproved':False});print(json.dumps({'role':cid,'text':heard,'strictExact':entry['technicalTextPass'],'tail':tailok},ensure_ascii=False),flush=True)
 save('八旁白中文时点-v2进度.json',{'phase':'complete','done':8,'total':8,'pid':os.getpid(),'cpuThreads':2,'cudaInitialized':torch.cuda.is_initialized()})
if __name__=='__main__':main()




