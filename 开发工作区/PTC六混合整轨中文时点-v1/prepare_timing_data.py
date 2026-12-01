from pathlib import Path
import json,hashlib
from literal_token_helpers import norm
O=Path(__file__).resolve().parent;sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'));planpath=O/'实际六整轨输入计划.json';P=J(planpath);R=J(O/'六整轨实际CPU盲识别.json');T=J(O/'六整轨literalTokens.json');assert R['complete']and T['complete']and R['inputPlanSHA256']==sha(planpath);assert T['sourceContractSHA256']==P['sourceContractSHA256']==sha(P['sourceContractPath']);scenes={}
for g in P['inputs']:
 assert sha(g['actualWAVPath'])==g['actualWAVSHA256']
 for s in g['sceneBindings']:
  units=s['sourceUnits'];um={u['sourceUnitIndex']:u for u in units};spans=[]
  for row in s['timeline']:
   assert row['type']=='actual-take';p=row['sourceSpans'][0];spans.append({**p,'sourceUnitTextSHA256':um[p['sourceUnitIndex']]['sourceUnitTextSHA256'],'startSeconds':row['startSeconds'],'endSeconds':row['endSeconds'],'characterId':row['characterId']})
  tokens=[t for t in T['literalTokens']if t['sceneId']==s['sceneId']];assert tokens
  for t in tokens:
   u=um[t['sourceUnitIndex']];a,b=t['sourceCharStartUTF16'],t['sourceCharEndUTF16'];exact=u['textExact'].encode('utf-16-le')[a*2:b*2].decode('utf-16-le');assert exact==t['sourceTextExact']and norm(exact)==norm(t['tokenText']);assert t['actualWAVSHA256']==g['actualWAVSHA256']and t['sourceUnitTextSHA256']==u['sourceUnitTextSHA256'];assert any(p['sourceUnitIndex']==t['sourceUnitIndex']and p['sourceCharStartUTF16']<=a<b<=p['sourceCharEndUTF16']and p['startSeconds']<=t['startSecondsScene']<t['endSecondsScene']<=p['endSeconds']for p in spans)
  scenes[s['sceneId']]={'actualWAVSHA256':g['actualWAVSHA256'],'sourceChainId':P['sourceChainId'],'durationSeconds':g['durationSeconds'],'units':units,'sourceSpans':spans,'literalTokens':tokens}
data={'schemaVersion':1,'sourceContractSHA256':P['sourceContractSHA256'],'sourceChainId':P['sourceChainId'],'inputPlanSHA256':sha(planpath),'timingResultsSHA256':sha(O/'六整轨literalTokens.json'),'scenes':scenes,'expectedTextPromptUsed':False,'insideTokenInterpolation':False,'actualNativeChapterQA':False,'voiceAndEmotionListeningApproved':False};(O/'ptc-source-timing-data.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8');(O/'ptc-source-timing-data.js').write_text('window.PTC_SOURCE_TIMING_DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8');print(json.dumps({'scenes':len(scenes),'tokens':sum(len(s['literalTokens'])for s in scenes.values()),'mediaCopied':False,'dataSHA256':sha(O/'ptc-source-timing-data.js')}))