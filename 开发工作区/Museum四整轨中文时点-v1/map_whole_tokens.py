"""Pure exact-source/token mapping; called after blind ASR in the same CPU2 process."""
from pathlib import Path
import json,hashlib
from literal_token_helpers import norm,norm_map,unique_equal_map
s16=lambda s,a,b:s.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')
def map_result(report,group):
 E,index=norm_map(group['expectedTextExact']);tokens=report['wordTimestampEstimates'];R=''.join(norm(t['text'])for t in tokens);compatible=R==norm(report['blindTranscript']);choices,other,cost=unique_equal_map(E,R);cursor=0;literal=[];rejected=[]
 for ti,t in enumerate(tokens):
  n=norm(t['text']);j0,j1=cursor,cursor+len(n);cursor=j1;ts=t.get('timestamp');reason=None;ei=[];a=z=None
  if not compatible:reason='returned-token-stream-differs-from-blind-transcript'
  elif not n:reason='nonspoken-punctuation-token'
  elif not ts or len(ts)!=2 or not all(isinstance(v,(float,int))for v in ts)or not 0<=ts[0]<ts[1]<=report['decodedDurationSeconds']+.001:reason='invalid-or-absent-raw-DTW-boundary'
  elif any(len(choices[j])!=1 or other[j]for j in range(j0,j1)):reason='ASR-word-not-equal-or-all-minimum-edit-source-map-ambiguous'
  else:
   ei=[next(iter(choices[j]))for j in range(j0,j1)]
   if ei!=list(range(ei[0],ei[0]+len(ei)))or E[ei[0]:ei[-1]+1]!=n:reason='whole-token-crosses-source-omission-no-internal-token-time'
  if not reason:
   e0,e1=ei[0],ei[-1]+1;a,z=index[e0][0],index[e1-1][1]
   if(e0>0 and index[e0-1]==index[e0])or(e1<len(index)and index[e1-1]==index[e1]):reason='would-split-normalization-expanded-character'
   elif norm(s16(group['expectedTextExact'],a,z))!=n:reason='source-substring-not-equal-after-limited-glyph-normalization'
  for scene in group['sceneBindings']:
   why=reason;unit=None;lo=hi=None;take=None
   if not why:
    offset=0
    for u in scene['sourceUnits']:
     end=offset+len(u['textExact'].encode('utf-16-le'))//2
     if offset<=a<z<=end:unit=u;lo=a-offset;hi=z-offset;break
     offset=end
    if unit is None:why='whole-token-crosses-original-source-unit-boundary'
   if not why:
    rows=[r for r in scene['timeline']if r['type']=='actual-take'and any(p['sourceUnitIndex']==unit['sourceUnitIndex']and p['sourceCharStartUTF16']<=lo<hi<=p['sourceCharEndUTF16']for p in r['sourceSpans'])]
    if len(rows)!=1:why='whole-token-crosses-actual-take-or-source-span-is-not-unique'
    else:
     take=rows[0]
     if not take['startSeconds']<=ts[0]<ts[1]<=take['endSeconds']:why='raw-DTW-time-escapes-the-actual-source-take-frame-bounds'
   if why:
    rejected.append({'sceneId':scene['sceneId'],'audioId':group['audioId'],'actualWAVSHA256':group['actualWAVSHA256'],'tokenIndex':ti,'tokenText':t['text'],'sourceCharStartUTF16':None,'sourceCharEndUTF16':None,'startSecondsScene':None,'endSecondsScene':None,'rawDTWSeconds':ts,'reason':why,'sourceMatch':False});continue
   assert norm(s16(unit['textExact'],lo,hi))==n
   literal.append({'sceneId':scene['sceneId'],'audioId':group['audioId'],'jobId':take['jobId'],'characterId':take['characterId'],'sourceUnitIndex':unit['sourceUnitIndex'],'sourceUnitTextSHA256':unit['sourceUnitTextSHA256'],'sourceCharStartUTF16':lo,'sourceCharEndUTF16':hi,'sourceTextExact':s16(unit['textExact'],lo,hi),'tokenIndex':ti,'tokenText':t['text'],'startSecondsScene':ts[0],'endSecondsScene':ts[1],'startFrameScene':round(ts[0]*24000),'endFrameScene':round(ts[1]*24000),'roundedDTWFramesNotMeasuredAcousticEdges':True,'actualWAVSHA256':group['actualWAVSHA256'],'audioKey':scene['audioKey'],'sourceTakeMediaSHA256':take['actualWAVSHA256'],'actualTakeStartFrame':take['startFrame'],'actualTakeEndFrame':take['endFrame'],'sourceMatch':True,'noTokenInternalInterpolation':True,'wordTimesHumanVerified':False,'ASRDoesNotProveVoiceIdentity':True,'historicalIdentityEvidencePending':scene['historicalIdentityEvidencePending'],'timingGranularity':'whole returned Chinese-prefix CPU DTW token boundaries only','artisticApproved':False,'publicationAllowed':False})
 return{'audioId':group['audioId'],'sourceSceneIds':[s['sceneId']for s in group['sceneBindings']],'rawDTWTokens':len(tokens),'sourceNormalizedEditDistance':cost,'tokenStreamMatchesBlindTranscript':compatible,'literalTokens':literal,'rejectedTokens':rejected,'strictWholeTextMatch':norm(report['blindTranscript'])==E}
def source_cut_binding(scene,unitIndex,char,tokens):
 start=[];end=[]
 for r in scene['timeline']:
  if r['type']!='actual-take':continue
  if any(p['sourceUnitIndex']==unitIndex and p['sourceCharStartUTF16']==char for p in r['sourceSpans']):start.append(r)
  if any(p['sourceUnitIndex']==unitIndex and p['sourceCharEndUTF16']==char for p in r['sourceSpans']):end.append(r)
 if len(start)==1:return{'seconds':start[0]['startSeconds'],'basis':'actual-continuous-take-start-frame; not a measured word/acoustic edge','frame24000':start[0]['startFrame'],'tokenIndex':None}
 candidates=[t for t in tokens if t['sourceUnitIndex']==unitIndex and t['sourceCharStartUTF16']==char]
 if len(candidates)==1:return{'seconds':candidates[0]['startSecondsScene'],'basis':'literal-whole-token-start-raw-DTW-estimate','tokenIndex':candidates[0]['tokenIndex']}
 candidates=[t for t in tokens if t['sourceUnitIndex']==unitIndex and t['sourceCharEndUTF16']==char]
 if len(candidates)==1:return{'seconds':candidates[0]['endSecondsScene'],'basis':'literal-whole-token-end-raw-DTW-estimate','tokenIndex':candidates[0]['tokenIndex']}
 if len(end)==1:return{'seconds':end[0]['endSeconds'],'basis':'actual-continuous-take-end-frame; not a measured word/acoustic edge','frame24000':end[0]['endFrame'],'tokenIndex':None}
 return None
