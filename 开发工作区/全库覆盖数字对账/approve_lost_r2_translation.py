"""Independently approve Lost R2 full-field semantics and scoped source attribution."""
from pathlib import Path
from collections import Counter
import hashlib,json,ast,datetime
O=Path(__file__).resolve().parent;D=O.parent;P=D/'DWL迷失时空游戏后声音队列-v1/R2五段完整英中忠实修订候选-未应用.json'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();T=lambda s:hashlib.sha256(s.encode()).hexdigest();L=lambda s:len(s.encode('utf-16-le'))//2;J=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
assert H(P)=='f4bf3bf09f11005271b604b99422b6cdc04c1c5ef48c14dafa17df749d7d0dc8';C=J(P)
def at(d,p):
 for k in p.lstrip('/').split('/'):
  k=k.replace('~1','/').replace('~0','~');d=d[int(k)]if isinstance(d,list)else d[k]
 return d
def cut(s,a,b):return s.encode('utf-16-le')[a*2:b*2].decode('utf-16-le')
for key in ['sourceEnglish','sourceNarrator']:
 x=C[key];assert H(x['file'])==x['fileSHA256'];s=at(J(x['file']),x['jsonPointer']);assert s==x['fieldTextExact']and T(s)==x['fieldTextSHA256']and [0,L(s)]==x['fieldUTF16']
def po_entries(p):
 records=[];r={};cur=None
 for line in Path(p).read_text(encoding='utf-8-sig').splitlines()+['']:
  t=line.strip()
  if not t:
   if r:records.append(r);r={};cur=None
  elif t.startswith('#'):continue
  elif t.startswith('msgid ')or t.startswith('msgstr ')or t.startswith('msgctxt '):
   cur=t.split(' ',1)[0];r[cur]=ast.literal_eval(t.split(' ',1)[1])
  elif t.startswith('"')and cur:r[cur]+=ast.literal_eval(t)
 return records
for x in C['sourcePOEntries']:
 assert H(x['file'])==x['fileSHA256'];rows=[r for r in po_entries(x['file'])if r.get('msgid')==x['msgidExact']];assert len(rows)==1 and rows[0]['msgstr']==x['msgstrExact'];assert T(x['msgidExact'])==x['msgidSHA256']and T(x['msgstrExact'])==x['msgstrSHA256']
assert len(C['paragraphAlignments'])==5
for name,key in [('english','sourceEnglish'),('originalChinese','sourceNarrator'),('candidateChinese','candidateChinese')]:
 full=C[key]['fieldTextExact'];assert '\n'.join(p[name]['textExact']for p in C['paragraphAlignments'])==full
 for p in C['paragraphAlignments']:
  r=p[name];assert cut(full,r['startUTF16'],r['endUTF16'])==r['textExact']and T(r['textExact'])==r['textSHA256']
text=C['candidateChinese']['fieldTextExact'];assert T(text)==C['candidateChinese']['fieldTextSHA256']and L(text)==314
roles=Counter()
for r in C['proposedQuotedAttribution']:
 assert cut(text,r['fullFieldStartUTF16'],r['fullFieldEndUTF16'])==r['textExact'];roles[r['characterIdProposal']]+=1;assert r['actorIdentityLockCreated']is False
assert len(C['proposedQuotedAttribution'])==8 and roles['curtis_whateley']==6 and roles['sentinel_sky_villager']==1 and roles['lost_r2_unattributed_aylesbury_questioner']==1
report={'at':datetime.datetime.now().astimezone().isoformat(),'reviewedBy':'root independent full-English/Chinese paragraph and quoted attribution review; not human translation or voice-art approval','candidatePath':str(P),'candidateSHA256':H(P),'sourceOwnerApprovedForDerivedCandidate':True,'scope':'Lost R2 full field only; no claim for other Lost translations or voices.','sourceEnglish':C['sourceEnglish'],'sourceNarrator':{k:v for k,v in C['sourceNarrator'].items()if k!='fieldTextExact'},'approvedDerivedFieldExact':text,'approvedDerivedFieldSHA256':T(text),'approvedDerivedFieldUTF16Length':L(text),'paragraphPairsReviewed':5,'quotedAttribution':C['proposedQuotedAttribution'],'findings':['Last thing witnessed is not yesterday; restore sky opening and bright flash without invented thunder.','Curtis remains the speaker of both altar quotes; the young man continues him, not an invented second young man.','Bishop and associates bodies contrast with missing Arkham investigators; not a claim Bishop is missing.','Question concerns contacting Aylesbury police, not moving bodies to a mountain.','Curtis rejects police, fidgets, and suggests burying the dead and leaving; this is narrative, not a game-effect acknowledgement.'],'castingPolicy':{'curtisQuotes':'same fixed Curtis character voice; no new young-man actor','skyWitness':'source explicitly anonymous villager; performer casting allowed without named identity claim','policeQuestioner':{'sourceCharacterIdentity':None,'sourceSpeakerExplicit':False,'separateAnonymousPerformerAllowed':True,'assignmentIsCreativePerformanceNotSourceIdentity':True,'mustNotAssumeCurtisOrSkyWitness':'No attribution based on adjacent quote; stable distinct performer may be planned after game mode.'},'R1GroupQuestion':'no source evidence of Curtis or R2 young-man identity; separate source decision required'},'integrationConditions':['Create a new derived whole-chapter source successor and rebuild chain, projection, actor partitions, exact source spans and queue identities.','Keep R2 hidden/current outcome and win_and_lost_forever gates unchanged; never execute burial or police contact as automatic map/game facts.','Raw English/PO/Narrator and every frozen predecessor remain byte-identical.','All affected old R2 speech/word clocks are invalid; no relabeling the old blocked queue as approved.','Continue explicit unknown/creative attribution metadata; do not invent named source characters.','No rendering until explicit game-mode end; references/ICL and artistic listening remain required.'],'formalAPPOrPWAChanged':False,'actualAudioProducedOrApproved':False,'rawOrFrozenFilesModified':False}
p=O/'DWL迷失时空R2全文与归属独立源审批准.json';p.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'approvalSHA256':H(p),'paragraphPairs':5,'CurtisQuotes':6,'anonymousSourceRoles':1,'unknownSpeakerCreativePerformerAllowed':1,'sourceChanged':False,'GPUUsed':False}))