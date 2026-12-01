from pathlib import Path
import json,hashlib,difflib
O=Path(__file__).resolve().parent;load=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'));H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ASR=O/'独立CPU盲核/九片参考与角色全文盲核.json';before=H(ASR);d=load(ASR);assert d['complete']and len(d['results'])==9
canon=lambda s:s.replace('後','后').replace('麽','么').replace('於','于').replace('屍','尸')
rows=[]
for r in d['results']:
    a,b=canon(r['normalizedExpected']),canon(r['normalizedRecognized']);s=difflib.SequenceMatcher(None,a,b,autojunk=False);res=[{'kind':op,'expected':a[x:y],'recognized':b[z:w]}for op,x,y,z,w in s.get_opcodes()if op!='equal'];notes=[]
    if r['jobId']=='reference:adam_lynch':notes=['簿/部 is a Mandarin homophone; transcription does not prove wrong source phoneme. 後/后 and 麽/么 are glyph variants. Reference transcript remains original, review not auto-approved.']
    elif r['jobId']=='reference:harold_walsted':notes=['桌/周 is a distinct-word recognition flag. Do not silently change the reference text or declare equivalent. 麽/么 is glyph-only.']
    elif r['jobId'].endswith('part_2:text:unit0:quote3'):notes=['将书/江叔 is a homophone string; 维/绑 in proper name is unresolved original-word listening. Tail可怕的事情 is recognized. No homophone/name auto replacement.']
    elif r['jobId'].endswith('02123:flavor:unit0:quote4'):notes=['Final particle 啊 is not recognized even after glyph-only comparison. Flag possible tail omission, strict text blocked; ASR alone is not auditory proof of omission.']
    elif r['jobId'].endswith('02122:back_text:branch:0:unit0:quote2'):notes=['Only 麽/么 differs after raw normalizer. All original syllable text is glyph-equivalent; keep technicalTextPass=false as originally reported.']
    rows.append({'jobId':r['jobId'],'kind':r['kind'],'actualWAVSHA256':r['actualSHA256'],'technicalTextPassUnchanged':r['technicalTextPass'],'hardFailure':r['hardFailure'],'glyphOnlyEquivalent':a==b,'residualDifferencesAfterExplicitGlyphOnlyComparison':res,'notes':notes,'rawASRUnmodified':True,'voiceIdentityOrEmotionApproved':False})
result={'sourceASRPath':str(ASR),'sourceASRSHA256':before,'complete':True,'rawASRUnmodified':True,'glyphComparisonMap':{'後':'后','麽':'么','於':'于','屍':'尸'},'glyphMapForAnalysisOnlyNotStrictPassRewrite':True,'rolesStrictPassCount':sum(r['technicalTextPass']for r in d['results']if r['kind']=='actual-role-take'),'roleCount':7,'referenceStrictPassCount':sum(r['technicalTextPass']for r in d['results']if r['kind']=='original-reference'),'referenceCount':2,'hardAcousticFailureCount':sum(r['hardFailure']for r in d['results']),'results':rows,'artisticListeningApproved':False,'published':False}
(O/'独立CPU盲核/字形同音与尾词单列分析.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
gate={'complete':True,'independent':True,'planSHA256':H(O/'Museum七角色引语与旁白分区.json'),'ASRManifestSHA256':before,'allSevenTechnicalTextPass':False,'voiceReferenceOriginalWordListeningApproved':False,'artisticListeningApproved':False,'published':False,'results':[{'jobId':r['jobId'],'sha256':r['actualSHA256'],'hardFailure':r['hardFailure'],'technicalTextPass':r['technicalTextPass'],'pendingNotes':next(x['notes']for x in rows if x['jobId']==r['jobId'])}for r in d['results']if r['kind']=='actual-role-take']}
(O/'独立CPU盲核/七角色严格ASR接入门槛.json').write_text(json.dumps(gate,ensure_ascii=False,indent=2),encoding='utf-8')
assert H(ASR)==before
print(json.dumps({'roleStrictPass':result['rolesStrictPassCount'],'roles':7,'referenceStrictPass':result['referenceStrictPassCount'],'hardAcousticFailures':result['hardAcousticFailureCount'],'ASRUnmodified':True,'ASRSHA256':before},ensure_ascii=False))
