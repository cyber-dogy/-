"""Independently approve scoped Unseen wording deltas; never mutate sources or queue."""
from pathlib import Path
import hashlib,json,datetime
O=Path(__file__).resolve().parent
V=O.parent/'DWL未见者游戏后声音队列-v1'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
H=lambda s:hashlib.sha256(s.encode('utf-8')).hexdigest()
def at(d,p):
 for k in p.lstrip('/').split('/'):
  k=k.replace('~1','/').replace('~0','~');d=d[int(k)] if isinstance(d,list) else d[k]
 return d
def cut(s,a,b):return s.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')
def length(s):return len(s.encode('utf-16-le'))//2
f=V/'未见者声音队列候选冻结.json'
assert sha(f)=='609e8bf164bdf1993a088d850ba468e1e548ddbdc07caa468ae9824333dbc0a3'
for r in J(f)['files']:assert sha(V/r['path'])==r['sha256'],r['path']
p=V/'四处英中源疑点忠实候选-不应用.json';C=J(p)
assert len(C['issues'])==4 and sum(len(i['instances']) for i in C['issues'])==5
fields={};instances=[]
for issue in C['issues']:
 for x in issue['instances']:
  r=x['canonicalRawSource'];e=x['englishSource'];assert sha(r['file'])==r['fileSHA256'];assert sha(e['path'])==e['sha256']
  raw=at(J(r['file']),r['jsonPointer']);en=at(J(e['path']),x['englishPointer'])
  assert raw==r['fieldTextExact'] and H(raw)==r['fieldTextSHA256']==x['fullFieldBeforeSHA256']
  assert H(en)==x['englishFullTextSHA256'] and x['englishEvidenceExact'] in en
  a,b=x['sourceStartUTF16'],x['sourceEndUTF16'];assert cut(raw,a,b)==x['sourceTextBeforeExact']
  assert cut(raw,0,a)+x['sourceTextAfterCandidateExact']+cut(raw,b,length(raw))==x['fullFieldAfterCandidateExact']
  assert H(x['fullFieldAfterCandidateExact'])==x['fullFieldAfterCandidateSHA256']
  key=(r['file'],r['jsonPointer']);fields.setdefault(key,{'raw':raw,'source':r,'englishSource':e,'englishPointer':x['englishPointer'],'EnglishTextSHA256':H(en),'changes':[]})['changes'].append(x)
  instances.append({'issue':issue['issue'],'jobId':x['jobId'],'rawSourcePointer':r['jsonPointer'],'rawStartUTF16':a,'rawEndUTF16':b,'replacementSHA256':H(x['sourceTextAfterCandidateExact'])})
merged=[]
for (file,ptr),g in fields.items():
 s=g['raw'];xs=sorted(g['changes'],key=lambda x:x['sourceStartUTF16']);last=0
 for x in xs:assert x['sourceStartUTF16']>=last;last=x['sourceEndUTF16']
 for x in reversed(xs):s=cut(s,0,x['sourceStartUTF16'])+x['sourceTextAfterCandidateExact']+cut(s,x['sourceEndUTF16'],length(s))
 merged.append({'sourceFile':file,'sourceFileSHA256':g['source']['fileSHA256'],'jsonPointer':ptr,'sourceFieldSHA256':H(g['raw']),'approvedDerivedFieldExact':s,'approvedDerivedFieldSHA256':H(s),'derivedFieldUTF16Length':length(s),'sourceChanges':len(xs),'EnglishSource':g['englishSource'],'EnglishPointer':g['englishPointer'],'EnglishTextSHA256':g['EnglishTextSHA256']})
assert len(merged)==2 and sorted(x['sourceChanges']for x in merged)==[2,3]
report={'at':datetime.datetime.now().astimezone().isoformat(),'reviewedBy':'root-agent independent full-English and scoped Chinese delta review; not human translation or artistic approval','candidateFreezePath':str(f),'candidateFreezeSHA256':sha(f),'wordingProposalPath':str(p),'wordingProposalSHA256':sha(p),'sourceOwnerApprovedForDerivedCandidate':True,'scope':'Four proposed corrections only; remaining pre-existing translations not approved by this record.','approvedIssueCount':4,'approvedSourceInstances':instances,'approvedMergedFields':merged,'findings':['Past wish not to have seen the creature is regret, not current refusal or inability to forget.','The powder request addresses the investigators as you; do not blindly insert we into the broken raw Chinese.','Returning for us does not establish an explicit revenge motive.','May be more than one preserves uncertainty; no definite multiple-monster assertion.'],'integrationConditions':['Only create a new derived source successor; preserve raw Narrator, upstream English and every frozen predecessor byte.','Rebuild whole chapter source chain and all affected source/clean UTF16 spans and fixed-role partitions from merged fields.','Do not unlock old queue by relabeling approval. Rebuild job identities, expected source checks and actor continuity for changed and shifted spans.','Retire old timings and audio whenever their exact spoken source span changes; reuse unchanged takes only with explicit exact-text, actor and SHA verification.','Keep source parent gates, current campaign facts and unknown literary speakers unchanged.','No GPU production or automatic resume until the user explicitly ends game mode.'],'formalAPPOrPWAChanged':False,'queueChanged':False,'actualAudioProducedOrApproved':False,'rawOrFrozenFilesModified':False}
out=O/'DWL未见者四处措辞独立源审批准.json';out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'approvalSHA256':sha(out),'issues':4,'instances':5,'mergedDerivedFields':2,'rawChanged':False,'queueChanged':False,'GPUUsed':False}))