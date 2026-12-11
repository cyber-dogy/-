"""Actual132/133 replay, with project writes, media/bank body reads and network denied."""
from pathlib import Path
import json,socket,hashlib
P=Path(__file__).resolve().parent
ns={'__file__':str(P/'release_workflow.py'),'__name__':'release_readonly_test'}
exec(compile((P/'release_workflow.py').read_bytes(),str(P/'release_workflow.py'),'exec'),ns)
parser=ns['parser'];evaluate=ns['evaluate'];Refusal=ns['Refusal'];rows=[];counts={'writeAttempts':0,'mediaOrBankBodyReadAttempts':0,'networkAttempts':0}
old={n:getattr(Path,n)for n in ['write_bytes','write_text','mkdir','unlink','rename','replace','read_bytes']};old_socket=socket.socket
def no_write(*a,**k):counts['writeAttempts']+=1;raise AssertionError('read-only entry attempted mutation')
def no_network(*a,**k):counts['networkAttempts']+=1;raise AssertionError('read-only entry attempted network')
def safe_read(p,*a,**k):
 if p.suffix.lower()in['.png','.jpg','.wav','.mp3','.ogg','.flac','.pdf','.zip','.pt','.safetensors']or'native-data'in p.name:counts['mediaOrBankBodyReadAttempts']+=1;raise AssertionError('forbidden body')
 return old['read_bytes'](p,*a,**k)
try:
 for n in old:
  if n!='read_bytes':setattr(Path,n,no_write)
 Path.read_bytes=safe_read;socket.socket=no_network
 status=evaluate(parser().parse_args(['status']));assert status['IO']['codeBodyReads']==0;rows.append('status reads actual CURRENT/T only, no code/media body')
 for profile,objects,bytes_,retained,files,targets,gets,smallbytes in [('132',14,11551136,854,868,25,28,1749183),('133',2,4184502,868,870,27,30,712245)]:
  r=evaluate(parser().parse_args(['preflight','--profile',profile]));assert r['passed'];assert(r['newObjects'],r['newObjectBytes'])==(objects,bytes_);assert(r['packDiff']['dwl']['retained'],r['packDiff']['dwl']['afterFiles'])==(retained,files);assert(r['smallReadback']['targets'],r['smallReadback']['maxGETs'],r['smallReadback']['bodyBytes'])==(targets,gets,smallbytes);assert r['workerRawOutsideFILESUnchanged'];assert r['packDiff']['core']['changed']==r['packDiff']['shared']['changed']==0;rows.append('actual'+profile+' retained pack tuples/new bodies/small targets/raw worker/outputs replay')
 try:evaluate(parser().parse_args(['plan','--profile','133','--candidate-sha','0'*64]))
 except Refusal:rows.append('wrong exact candidate pin refused before planning')
 else:raise AssertionError('wrong candidate pin accepted')
 destination=P/'NOT_CREATED-next-delivery';assert not destination.exists();r=evaluate(parser().parse_args(['plan','--profile','133','--delivery-root',str(destination)]));plan=r['plan'];assert not plan['preflightReady'];assert plan['publicRuntime']is None;assert plan['smallReadback']['targets']is None;assert all(Path(x).is_relative_to(destination)for x in plan['outputs']['paths'].values());assert not destination.exists();rows.append('new delivery-root parameter plans paths only; no fake public identity/totals or mkdir')
 try:ns['ReadOnly']().raw(P/'fake-native-data.json')
 except Refusal:rows.append('bank name refused before physical read')
 else:raise AssertionError('bank alias accepted')
 assert not any(counts.values()),counts
finally:
 for n,func in old.items():setattr(Path,n,func)
 socket.socket=old_socket
report={'passed':True,'cases':rows,'deniedPortAttempts':counts,'oldVersionFixturesRepeated':False,'entrySHA256':hashlib.sha256((P/'release_workflow.py').read_bytes()).hexdigest(),'profilesSHA256':hashlib.sha256((P/'profiles.json').read_bytes()).hexdigest(),'scope':'Only two actual local release replays and focused parameter/safety checks; no upload, body-media, bank, GUI or ears'}
(P/'两版只读重放与禁止端口核.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps({'passed':True,'cases':len(rows),**counts}))
