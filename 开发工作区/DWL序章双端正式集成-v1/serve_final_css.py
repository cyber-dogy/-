"""Read-only loopback APP overlay; zero media copies; optional --max-mbps."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import unquote,urlsplit
import argparse,threading,time,mimetypes,json
ROOT=Path('G:\\诡镇奇谈\\自建过场\\开发工作区\\DWL序章开场接线-v2-实际选择与发布'); APP=ROOT.parents[1]/'氛围伴侣'; OVER=ROOT/'app'
ALIASES=json.loads((ROOT/'aliases.json').read_text(encoding='utf-8'))
ALIASES['dwl-prologue-next.css']='G:\\诡镇奇谈\\自建过场\\开发工作区\\DWL序章选择与地图可见性-v3-等比字体\\dwl-prologue-next.css'
P=argparse.ArgumentParser();P.add_argument('--port',type=int,default=8812);P.add_argument('--max-mbps',type=float,default=3);args=P.parse_args();lock=threading.Lock();next_send=0
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,p):
  raw=unquote(urlsplit(p).path).lstrip('/');raw=raw or '诡镇氛围伴侣.html'
  if raw in ALIASES:
   q=Path(ALIASES[raw]).resolve()
   if q.is_relative_to(APP.parent.resolve()) and q.is_file():return str(q)
  for base in [OVER,ROOT.parent/'DWL序章开场接线-v1/app',APP]:
   q=(base/raw).resolve()
   if q.is_relative_to(base.resolve()) and q.is_file():return str(q)
  return str(OVER/'__not_found__')
 def send_head(self):
  p=Path(self.translate_path(self.path))
  if not p.is_file():self.send_error(404);return None
  f=p.open('rb');size=p.stat().st_size;start=0;end=size-1;status=200
  r=self.headers.get('Range')
  if r and r.startswith('bytes='):
   try:
    lo,hi=r[6:].split('-',1);start=int(lo) if lo else max(0,size-int(hi));end=min(size-1,int(hi)) if hi and lo else size-1
    if start<0 or start>end or start>=size:raise ValueError()
    status=206
   except ValueError:f.close();self.send_error(416);return None
  self.send_response(status);self.send_header('Content-Type',self.guess_type(str(p)));self.send_header('Content-Length',str(end-start+1));self.send_header('Accept-Ranges','bytes');self.send_header('Cache-Control','no-store');
  if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
  self.end_headers();f.seek(start);self.remaining=end-start+1;return f
 def copyfile(self,source,out):
  global next_send
  try:
   while self.remaining>0:
    b=source.read(min(65536,self.remaining))
    if not b:break
    if args.max_mbps>0:
     with lock:
      now=time.monotonic();wait=max(0,next_send-now);next_send=max(now,next_send)+len(b)*8/(args.max_mbps*1000000)
     if wait:time.sleep(wait)
    out.write(b);self.remaining-=len(b)
  except (BrokenPipeError,ConnectionResetError):pass
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler);server.daemon_threads=True
print(f'PID/read-only candidate loopback {args.port}; APP={APP}',flush=True)
server.serve_forever()
