"""Read-only fixed-role identity and source-span guard. Never imports a TTS model."""
from pathlib import Path
import json,hashlib,copy,re
ROOT=Path(__file__).resolve().parents[2]
DEFAULT_REGISTRY=ROOT/'开发工作区/角色声线固定接续-v1/可渲染角色声线库.json'
REVIEW_FIELDS={'immutableIdentitySHA256','artisticListeningPassed','publicationAllowed','renderAllowed','referenceTextASRVerified'}
def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def identity_digest(profile):return hashlib.sha256(json.dumps({k:v for k,v in profile.items() if k not in REVIEW_FIELDS},ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def load_registry(path=DEFAULT_REGISTRY):
 data=json.loads(Path(path).read_text('utf-8-sig'));assert len({p['characterId']for p in data['profiles']})==len(data['profiles']);return data
def check_profile(registry,character):
 matches=[p for p in registry['profiles'] if p['characterId']==character]
 if len(matches)!=1:raise ValueError('missingVoiceProfile: '+character)
 p=matches[0]
 if identity_digest(p)!=p['immutableIdentitySHA256']:raise ValueError('Voice identity fields changed without a new locked binding')
 if not p['renderAllowed']:raise ValueError('Profile is not renderable')
 pin=registry['modelPins'][p['modelPin']];directory=Path(pin['directory']);metadata=directory/'官方下载来源.json'
 if digest(metadata)!=pin['sourceManifestSHA256']:raise ValueError('Model pin manifest changed')
 for item in pin['files']:
  f=directory/item['path']
  if not f.is_file() or f.stat().st_size!=item['bytes']:raise ValueError('Missing or resized pinned model file')
  if item['bytes']<1024*1024 and digest(f)!=item['expectedSHA256']:raise ValueError('Pinned model configuration changed')
 reference=p.get('reference')
 if reference:
  if digest(reference['path'])!=reference['sha256']:raise ValueError('Reference waveform changed')
  if hashlib.sha256(reference['text'].encode()).hexdigest()!=reference['textSHA256']:raise ValueError('Reference transcript changed')
  cached=reference.get('cachedPrompt')
  if cached and digest(cached['path'])!=cached['sha256']:raise ValueError('Fixed ICL prompt changed')
 return p

def utf16_slice(text,start,end):
 if not isinstance(start,int) or not isinstance(end,int) or start<0 or end<start:raise ValueError('Invalid UTF16 interval')
 raw=text.encode('utf-16-le')
 if end*2>len(raw):raise ValueError('Source interval exceeds unit')
 return raw[start*2:end*2].decode('utf-16-le')
def pointer_value(document,pointer):
 value=document
 for token in pointer.split('/')[1:]:
  token=token.replace('~1','/').replace('~0','~');value=value[int(token)]if isinstance(value,list)else value[token]
 return value

def validate_take(take,binding,registry,scene):
 p=check_profile(registry,take['characterId'])
 take_hash=hashlib.sha256(json.dumps(take,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
 if binding.get('directorTakeSHA256')!=take_hash:raise ValueError('Director take differs from its bound plan')
 if binding['characterId']!=p['characterId'] or binding['profileId']!=p['profileId'] or binding['immutableIdentitySHA256']!=p['immutableIdentitySHA256']:raise ValueError('Take binding would change actor')
 if take.get('voiceIdentityOverrides'):raise ValueError('Per-take voice identity overrides are forbidden')
 source=scene['source'];path=Path(source['file'])
 if digest(path)!=source['fileSHA256']:raise ValueError('Script source changed')
 field=pointer_value(json.loads(path.read_text('utf-8-sig')),source['jsonPointer'])
 if field!=source['fieldTextExact'] or hashlib.sha256(field.encode()).hexdigest()!=source['fieldTextSHA256']:raise ValueError('Source field mismatch')
 units={u['sourceUnitIndex']:u for u in scene['sourceUnits']};texts=[];performances=[]
 for segment in take['sourceSegments']:
  if segment['characterId']!=p['characterId']:raise ValueError('A continuous take mixes actors')
  unit=units[segment['unitIndex']];text=unit['textExact']
  if hashlib.sha256(text.encode()).hexdigest()!=unit['sourceUnitTextSHA256']:raise ValueError('Source unit mismatch')
  if utf16_slice(field,*unit['sourceFieldSpanUTF16'])!=text:raise ValueError('Source unit is not the frozen field interval')
  a,b=segment['sourceCharStartUTF16'],segment['sourceCharEndUTF16']
  if utf16_slice(text,a,b)!=segment['textExact']:raise ValueError('Spoken source span differs')
  performance=segment['performance']
  if not set(performance)<={'emotion','intensity','pauseSeconds','breath','turnGapSeconds'}:raise ValueError('Unknown performance override')
  if not 0<=performance['intensity']<=1 or not 0<=performance['pauseSeconds']<=3 or not 0<=performance['turnGapSeconds']<=4:raise ValueError('Invalid performance range')
  texts.append(segment['textExact']);performances.append(copy.deepcopy(performance))
 if '\n'.join(texts)!=take['ttsInputExact']:raise ValueError('Continuous turn input changed')
 return {'jobId':take['jobId'],'characterId':p['characterId'],'profileId':p['profileId'],'immutableIdentitySHA256':p['immutableIdentitySHA256'],'engineMethod':p['method'],'modelPin':p['modelPin'],'modelDirectory':registry['modelPins'][p['modelPin']]['directory'],'preset':p.get('preset'),'speakerSeed':p['speakerSeed'],'reference':copy.deepcopy(p.get('reference')),'exactText':take['ttsInputExact'],'identityPrompt':p['baseVoice'],'performanceSequence':performances,'independentEmotionInstructSupported':p['emotionInstructSupported'],'performanceApplied':False,'artisticListeningPassed':False,'publicationAllowed':False,'sourceFileSHA256':source['fileSHA256']}

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--registry',type=Path,default=DEFAULT_REGISTRY);args=parser.parse_args();registry=load_registry(args.registry);rows=[]
 for p in registry['profiles']:
  try:check_profile(registry,p['characterId']);rows.append({'characterId':p['characterId'],'identityInputsValid':True,'publicationAllowed':p['publicationAllowed']})
  except (ValueError,AssertionError,OSError,KeyError) as error:rows.append({'characterId':p['characterId'],'identityInputsValid':False,'reason':str(error)})
 print(json.dumps({'ok':all(r['identityInputsValid']for r in rows),'profiles':rows,'GPUUsed':False,'modelWeightsImported':False,'heavyModelSHARecomputed':False},ensure_ascii=False));raise SystemExit(0 if all(r['identityInputsValid']for r in rows)else 1)
