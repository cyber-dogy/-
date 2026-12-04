"""Independent output/source/PCM audit for a finished fixed-N batch. No models."""
from pathlib import Path
import argparse,array,hashlib,importlib.util,json,psutil,wave
ap=argparse.ArgumentParser(allow_abbrev=False);ap.add_argument('--plan',type=Path,required=True);ap.add_argument('--plan-sha256',required=True);ap.add_argument('--producer-pid',type=int,required=True);ap.add_argument('--exec-handle',type=int,required=True);ap.add_argument('--observed-exit-zero',action='store_true');ap.add_argument('--output',type=Path,required=True);a=ap.parse_args()
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
assert a.observed_exit_zero and not psutil.pid_exists(a.producer_pid) and H(a.plan)==a.plan_sha256
q=J(a.plan);O=Path(q['outputRoot'])/'N';mp=O/'实际生成片与完整体.json';dp=O/'GPU阶段完成.json';m=J(mp);done=J(dp);counts=q['counts']
assert done['complete'] and done['pid']==a.producer_pid and done['bodies']==counts['wholeBodies']==len(q['jobs'])==len(m['bodies']) and done['chunks']==counts['naturalChunks']==len(m['chunks']) and done['sourceExecutionPlanSHA256']==a.plan_sha256
assert H(done['ROOTWindowPath'])==done['ROOTWindowSHA256'];permit=J(done['ROOTWindowPath']);assert permit['planSHA256']==a.plan_sha256 and permit['runnerSHA256']==done['runnerSHA256'] and permit['approvedBy']=='ROOT' and permit['stage']=='N'
for pin in q['inputs'].values():assert H(pin['path'])==pin['sha256']
gp=q['inputs']['identity'];spec=importlib.util.spec_from_file_location('original_N_guard_PCM_only',gp['path']);g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g);reg=g.load_registry(q['inputs']['registry']['path']);profile=g.check_profile(reg,'narrator')
source=J(q['inputs']['sourceContract']['path'])
def ptr(obj,p):
 for key in p.strip('/').split('/'):obj=obj[int(key)] if isinstance(obj,list) else obj[key]
 return obj
def pcm(path):
 with wave.open(str(path),'rb') as wav:assert wav.getframerate()==24000 and wav.getnchannels()==1 and wav.getsampwidth()==2;return wav.readframes(wav.getnframes())
rows=[];seenParts=set();allChunkKeys=set()
for index,job in enumerate(q['jobs']):
 assert job['actorId']=='N' and job['profileId']==profile['profileId'] and job['speakerSeed']==profile['speakerSeed']==582019 and job['immutableIdentitySHA256']==profile['immutableIdentitySHA256']
 for ref in job['sourceReferences']:
  projection=ptr(source,ref['projectionPointer']);part=ptr(source,ref['partPointer']);assert ref['partPointer'] not in seenParts;seenParts.add(ref['partPointer'])
  assert ref['partPointer'] in [ref['projectionPointer']+'/parts/'+str(i) for i in range(len(projection['parts']))] and part['actorId']=='N' and part['text']==job['textExact'] and part['textSHA256']==job['textSHA256']
  assert ref['renderSpanUTF16']==[part['renderUTF16Start'],part['renderUTF16EndExclusive']] and ref['rawSpanUTF16']==[part['originalUTF16Start'],part['originalUTF16EndExclusive']]
 body=m['bodies'][str(index)];data=pcm(body['path']);assert H(body['path'])==body['sha256'] and body['exactText']==job['textExact'] and len(data)==body['samples']*2
 assert body['textSHA256']==job['textSHA256'] and body['renderRecipeSHA256']==job['renderRecipeSHA256'] and body['immutableIdentitySHA256']==profile['immutableIdentitySHA256'] and body['speakerSeed']==582019 and body['sourceExecutionPlanSHA256']==a.plan_sha256
 parts=[];frames=0;maxVRAM=0
 assert len(body['parts'])==len(job['naturalChunks'])
 for part,planned in zip(body['parts'],job['naturalChunks']):
  assert part['key'] not in allChunkKeys;allChunkKeys.add(part['key']);clip=m['chunks'][part['key']];clipData=pcm(clip['path'])
  assert H(clip['path'])==clip['sha256']==part['chunkSHA256'] and clip['exactText']==planned['textExact'] and clip['textSHA256']==planned['textSHA256'] and clip['spanUTF16']==part['spanUTF16']==planned['spanUTF16']
  assert part['startSample']==frames and part['endSample']==frames+len(clipData)//2 and clip['instructActuallyPassed'] is True and job['customVoiceInstruction'] in clip['instruct']
  assert clip['sourceExecutionPlanSHA256']==a.plan_sha256 and clip['immutableIdentitySHA256']==profile['immutableIdentitySHA256'] and clip['speakerSeed']==582019 and clip['ROOTWindowSHA256']==done['ROOTWindowSHA256']
  maxVRAM=max(maxVRAM,clip['peakReservedGiB']);frames+=len(clipData)//2;parts.append(clipData)
 assert b''.join(parts)==data and body['insertedSilenceSamples']==0 and maxVRAM<=5.5
 samples=array.array('h');samples.frombytes(data);peak=max(abs(n) for n in samples)/32768;rms=(sum(n*n for n in samples)/len(samples))**.5/32768;assert .002<peak<32767/32768 and rms>.0005
 rows.append({'jobId':job['jobId'],'wholeWAV':body['path'],'wholeSHA256':body['sha256'],'PCM16SHA256':hashlib.sha256(data).hexdigest(),'frames':frames,'seconds':frames/24000,'exactText':job['textExact'],'textSHA256':job['textSHA256'],'sourceReferences':job['sourceReferences'],'sourceCharactersUTF16':job['charactersUTF16'],'profileId':profile['profileId'],'speakerSeed':582019,'immutableIdentitySHA256':profile['immutableIdentitySHA256'],'renderRecipeSHA256':job['renderRecipeSHA256'],'peak':peak,'rms':rms,'peakReservedGiB':maxVRAM,'originalChunkPCMExact':True})
assert len(allChunkKeys)==len(m['chunks']) and sum(r['sourceCharactersUTF16'] for r in rows)==counts['charactersUTF16']
report={'passed':True,'callerObservedExecHandleExit0':a.exec_handle,'actualProducerPIDExited':a.producer_pid,'planPath':str(a.plan),'planSHA256':a.plan_sha256,'manifestPath':str(mp),'manifestSHA256':H(mp),'completionPath':str(dp),'completionSHA256':H(dp),'counts':counts,'seconds':sum(r['seconds'] for r in rows),'rows':rows,'fixedNAndExactSourceAndActualInstructVerified':True,'wordClockPending':True,'artisticListeningPassed':False,'APPInstalled':False,'verificationToolSHA256':H(__file__)}
assert not a.output.exists();a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode('utf-8'));print(json.dumps({'passed':True,'seconds':report['seconds'],'counts':counts,'report':str(a.output),'sha256':H(a.output)},ensure_ascii=False))
