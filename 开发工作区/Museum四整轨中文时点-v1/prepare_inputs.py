from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent.parent;O=Path(__file__).resolve().parent;V=D/'导演博物馆实际接续-v3-声景';H=D/'百赌全章整轨中文时点补缺-v1';sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();C=json.loads((V/'museum-source-contract.json').read_text(encoding='utf-8-sig'));inputs=[]
for s in C['scenes'].values():
 if not s.get('candidateAudioPlayable'):continue
 assert len(s['actualAudioClips'])==1;clip=s['actualAudioClips'][0];assert sha(clip['actual']['path'])==clip['actual']['sha256'];timeline=[]
 for p in clip['pcmSegments']:
  if p['kind']=='inserted-silence':continue
  a,b=p['sourceRangeUTF16'];timeline.append({'type':'actual-take','jobId':p['jobId'],'characterId':p['actorId'],'actualWAVSHA256':p['actualInputWAVSHA256'],'startFrame':p['startFrame'],'endFrame':p['endFrame'],'startSeconds':p['startFrame']/24000,'endSeconds':p['endFrame']/24000,'sourceSpans':[{'sourceUnitIndex':p['sourceUnitIndex'],'sourceCharStartUTF16':a,'sourceCharEndUTF16':b}]})
 scene={'sceneId':s['sceneId'],'audioKey':clip['audioKey'],'actualWAVSHA256':clip['actual']['sha256'],'sourceUnits':[{'sourceUnitIndex':u['unitIndex'],'textExact':u['textExact'],'sourceUnitTextSHA256':u['textSHA256']}for u in s['units']],'timeline':timeline,'historicalIdentityEvidencePending':False}
 inputs.append({'audioId':clip['audioKey'],'actualWAVPath':clip['actual']['path'],'actualWAVSHA256':clip['actual']['sha256'],'expectedTextExact':s['textExact'],'durationSeconds':clip['durationSeconds'],'sceneBindings':[scene]})
assert len(inputs)==4
old=json.loads((H/'实际24场输入与优先级.json').read_text(encoding='utf-8'));meta=old['summary'];plan={'sourceChainId':C['sourceChainId'],'sourceContractSHA256':sha(V/'museum-source-contract.json'),'baseFreezeSHA256':sha(V/'Museum接续v3声景最终冻结.json'),'inputs':inputs,'modelDirectory':meta['modelDirectory'],'modelSourceMetadataSHA256':meta['modelSourceMetadataSHA256'],'totalAudioSeconds':sum(x['durationSeconds']for x in inputs),'CPUThreads':2,'GPUUsed':False,'expectedPromptGivenToModel':False}
(O/'实际四整轨输入计划.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2),encoding='utf-8')
for n in ['literal_token_helpers.py','map_whole_tokens.py']:
 (O/n).write_bytes((H/n).read_bytes())
print(json.dumps({'inputs':len(inputs),'seconds':plan['totalAudioSeconds'],'allSHARechecked':True}))
