"""Original pinned Range transport; optional metadata response logger is read-only."""
import argparse,importlib.util,json,sys,threading
from pathlib import Path
from datetime import datetime,timezone
from http.server import ThreadingHTTPServer
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent
transport=P/'transport-reference.candidate.json'
original=P.parent/'H49独立包接线候选-v2/serve_qa18834.py'
prior_argv=sys.argv[:]
try:
 sys.argv=[str(original),'--transport',str(transport)]
 spec=importlib.util.spec_from_file_location('original_reference_range',original);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
finally:sys.argv=prior_argv
base.FILES=json.loads(transport.read_text('utf-8'))['files']
manifest=json.loads(Path(base.FILES['packs/dwl/manifest.json']['path']).read_text('utf-8'))
METADATA_PATHS=frozenset((manifest['nativeData']['path'],manifest['dataFile']))
LOG_PATH=None
LOG_LOCK=threading.Lock()
def utc():return datetime.now(timezone.utc).isoformat()
class CountingWriter:
 def __init__(self,raw,owner):self.raw,self.owner=raw,owner
 def write(self,data):
  result=self.raw.write(data)
  if self.owner._metadata_body_started:self.owner._metadata_bytes+=len(data) if result is None else result
  return result
 def __getattr__(self,name):return getattr(self.raw,name)
class Handler(base.Handler):
 def send_header(self,name,value):
  if name=='X-AH-Isolated-Test':value='H85-PWA85-Unseen-single-entry-native-candidate; not-public'
  if getattr(self,'_metadata_event',None) is not None and name.lower()=='content-length':self._metadata_event['declaredContentLength']=int(value)
  return super().send_header(name,value)
 def send_response(self,code,message=None):
  if getattr(self,'_metadata_event',None) is not None:self._metadata_event['status']=code
  return super().send_response(code,message)
 def end_headers(self):
  result=super().end_headers()
  if getattr(self,'_metadata_event',None) is not None:self._metadata_body_started=True
  return result
 def respond(self,body):
  from urllib.parse import unquote,urlsplit
  name=unquote(urlsplit(self.path).path).lstrip('/')
  if LOG_PATH is None or self.command!='GET' or name not in METADATA_PATHS:return super().respond(body)
  row=base.FILES[name];self._metadata_event={'startedAtUTC':utc(),'method':'GET','path':name,'status':None,'declaredContentLength':None,'expectedSize':row['size'],'expectedSHA256':row['sha256'],'rangeRequested':bool(self.headers.get('Range'))};self._metadata_body_started=False;self._metadata_bytes=0;raw=self.wfile;self.wfile=CountingWriter(raw,self)
  try:return super().respond(body)
  finally:
   self.wfile=raw;event={**self._metadata_event,'finishedAtUTC':utc(),'bodyBytesWrittenSuccessfully':self._metadata_bytes,'cookiesAndQueryAndSaveNeverRecorded':True};self._metadata_event=None
   try:
    with LOG_LOCK:
     with LOG_PATH.open('a',encoding='utf-8') as log:log.write(json.dumps(event,ensure_ascii=False)+'\n');log.flush()
   except OSError as error:print('Read-only metadata log unavailable: '+str(error),file=sys.stderr,flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=18846);p.add_argument('--verify-only',action='store_true');p.add_argument('--log-online-metadata',type=Path,help='Optional G-local JSONL; only the two exact current metadata GET responses');a=p.parse_args()
 if a.port!=18846:p.error('H85 PWA fixed isolated port18846 only; no other listener may be created')
 if a.verify_only:print(json.dumps({'referenceFiles':len(base.FILES),'listening':False,'fixedPort':18846,'originalRangeHandler':str(original),'metadataPaths':sorted(METADATA_PATHS),'loggerDefaultOff':True}));sys.exit(0)
 if a.log_online_metadata:
  LOG_PATH=a.log_online_metadata.resolve();root=P.parents[1].resolve()
  if not LOG_PATH.is_relative_to(root):p.error('Metadata log must stay inside the G project')
  LOG_PATH.parent.mkdir(parents=True,exist_ok=True)
 s=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);s.daemon_threads=True
 print(f'Isolated Core+DWL candidate http://127.0.0.1:{a.port}/ ; metadata log '+(str(LOG_PATH) if LOG_PATH else 'OFF')+' ; existing services untouched',flush=True)
 try:s.serve_forever()
 finally:s.server_close()

