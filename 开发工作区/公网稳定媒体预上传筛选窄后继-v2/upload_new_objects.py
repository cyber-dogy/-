"""Exact new-object plan adapter over the existing immutable R2 uploader.
Default does not read credentials or open network. No manifest/Pages/deploy mutation.
"""
from pathlib import Path
import argparse,hashlib,importlib.util,json,re,time,uuid
D=Path(__file__).resolve().parent.parent
ORIGINAL=D/'DWL活动媒体幂等上传准备-v1/upload_active_dwl.py'
PIN='e325bc4afd164b3c954bc20322c0e14948d26812669fe659ace652e9541de05b'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def require(ok,why):
 if not ok:raise ValueError(why)
def validate(plan):
 require(plan.get('schemaVersion')==1 and plan.get('bucket')=='arkham-tabletop-content','Exact bucket/schema required');rows=plan['rows'];require(plan['objects']==len(rows) and plan['bytes']==sum(r['size']for r in rows),'Object count/byte sum mismatch');keys=set()
 for r in rows:
  require(re.fullmatch(r'[a-f0-9]{64}',r['sha256']) and re.fullmatch(r'dwl/immutable/sha256/'+r['sha256']+r'\.(?:png|jpg|jpeg|svg|wav|mp3|ogg|json|m4a|webp)',r['objectKey']),'Exact immutable SHA prefix/format required');require(r['objectKey']not in keys,'Duplicate key');keys.add(r['objectKey']);p=Path(r['localPath']).resolve();require(p.is_relative_to(Path('G:/诡镇奇谈/自建过场').resolve()) and p.is_file() and p.stat().st_size==r['size'],'Existing exact-sized G file required');require(not r.get('reusePublicRange'),'Legacy packed ranges must remain reuse-only')
 return rows

MEDIA_EXTENSIONS=frozenset(('.png','.jpg','.jpeg','.svg','.wav','.mp3','.ogg','.m4a','.webp'))
def media_rows(rows):
 selected=[]
 for row in rows:
  source_ext=Path(row['localPath']).suffix.lower();key_ext=Path(row['objectKey']).suffix.lower()
  if source_ext in MEDIA_EXTENSIONS and key_ext==source_ext and str(row.get('mime','')).split(';',1)[0] not in ('application/json','text/javascript','application/javascript'):selected.append(row)
 return selected

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--plan',type=Path,required=True);ap.add_argument('--plan-sha256',required=True);ap.add_argument('--workdir',type=Path,required=True);ap.add_argument('--rate',type=int,default=375000);ap.add_argument('--max-objects',type=int);ap.add_argument('--media-only',action='store_true',help='Only exact-plan media source/key extensions; all JSON/bank/payload/manifest/profile excluded');ap.add_argument('--credential-file',type=Path);ap.add_argument('--profile',default='r2');ap.add_argument('--curl',default='C:/Windows/System32/curl.exe');mode=ap.add_mutually_exclusive_group();mode.add_argument('--head-only',action='store_true');mode.add_argument('--execute',action='store_true');a=ap.parse_args();require(H(a.plan)==a.plan_sha256,'Reviewed plan SHA mismatch');plan=json.loads(a.plan.read_text('utf-8-sig'));all_rows=validate(plan);rows=media_rows(all_rows)if a.media_only else all_rows;require(0<a.rate<=4*1024*1024,'Rate outside bounded transfer');require(a.max_objects is None or a.max_objects>0,'Positive object bound required');require(a.workdir.resolve().is_relative_to(D.resolve()),'G dev-only work directory required')
 if not(a.execute or a.head_only):print(json.dumps({'mode':'offline-dry-run','objects':len(rows),'bytes':sum(r['size']for r in rows),'completePlanObjects':len(all_rows),'completePlanBytes':plan['bytes'],'mediaOnly':a.media_only,'excludedObjects':len(all_rows)-len(rows),'minutesPayloadAtRate':round(sum(r['size']for r in rows)/a.rate/60,1),'rate':a.rate,'networkRequests':0,'credentialRead':False,'uploaded':False}));return
 require(H(ORIGINAL)==PIN,'Original immutable transport changed');spec=importlib.util.spec_from_file_location('frozen_immutable_uploader',ORIGINAL);u=importlib.util.module_from_spec(spec);spec.loader.exec_module(u);credentials=u.credentials(a.credential_file,a.profile);u.validate_credentials(credentials);a.workdir.mkdir(parents=True,exist_ok=True);lock=a.workdir/'upload.lock';token=uuid.uuid4().hex
 try:
  with lock.open('x')as f:f.write(token)
 except FileExistsError:raise RuntimeError('Existing upload.lock requires owner check; no auto-removal')
 ledger=a.workdir/'ledger.json';state=u.J(ledger)if ledger.exists()else{'planSHA256':a.plan_sha256,'bucket':plan['bucket'],'selection':'media-only'if a.media_only else'all','objects':{}}
 try:
  require(state['planSHA256']==a.plan_sha256 and state['bucket']==plan['bucket'] and state.get('selection','all')==('media-only'if a.media_only else'all'),'Ledger belongs to another exact plan/selection');transport=u.CurlR2(credentials,plan['bucket'],a.rate,a.workdir,a.curl)
  for index,r in enumerate(rows[:a.max_objects]if a.max_objects else rows):
   if(a.workdir/'pause.requested').exists():print(json.dumps({'pausedAtObjectBoundary':True,'autoResume':False}));break
   # Existing process(): always HEAD; verify full local SHA+MD5 immediately before PUT;
   # If-None-Match create-only; re-HEAD after PUT/412. Unknown403 never becomes missing.
   result=u.process(r,transport,a.execute);state['objects'][r['sha256']]={'key':r['objectKey'],'size':r['size'],**result,'checkedAt':time.time()};u.atom(ledger,state);print(json.dumps({'object':index+1,'of':len(rows),'sha256':r['sha256'],'bytes':r['size'],'status':result['status']}),flush=True)
 finally:
  if lock.exists()and lock.read_text()==token:lock.unlink()
if __name__=='__main__':main()
