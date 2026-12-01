from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,unquote
import argparse,json,hashlib,mimetypes,re,os,threading,time
HERE=Path(__file__).resolve().parent;DEV=HERE.parent;V2=DEV/'导演卡尔克萨运行时-v2-谢幕补镜与最后王者';V1=DEV/'导演卡尔克萨运行时-v1-谢幕';V3=DEV/'导演卡尔克萨运行时-v3-整轨词时点与纠字接续';APP=HERE/'app';V4=DEV/'导演卡尔克萨运行时-v4-单一导演控件接续';FALLBACKS=[V4/'app',V3/'app',V2/'app',V1/'app'];ALIASES=json.loads((HERE/'静态别名白名单.json').read_text(encoding='utf-8-sig'))
ap=argparse.ArgumentParser();ap.add_argument('--port',type=int,default=8790);ap.add_argument('--max-mbps',type=float,default=3);args=ap.parse_args();limit=max(0,args.max_mbps)*1000000/8;lock=threading.Lock();next_send=0
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_HEAD(self):self.serve(True)
 def do_GET(self):self.serve(False)
 def serve(self,head):
  global next_send
  key=unquote(urlsplit(self.path).path).lstrip('/')or'material-preview.html'
  if '\\'in key or any(x in ('.','..')for x in key.split('/')):self.send_error(400);return
  if key in ALIASES:
   entry=ALIASES[key];p=Path(entry['path'])
   if not p.is_file()or p.stat().st_size!=entry['bytes']:self.send_error(409,'aliased file changed');return
  else:
   p=None
   for folder in [APP,*FALLBACKS]:
    candidate=(folder/key).resolve()
    if not candidate.is_relative_to(folder.resolve()):self.send_error(403);return
    if candidate.is_file():p=candidate;break
   if p is None:self.send_error(404);return
  size=p.stat().st_size;start=0;end=size-1;partial=False
  if self.headers.get('Range'):
   m=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers['Range'])
   if not m:self.send_error(416);return
   start=int(m[1]);end=min(int(m[2])if m[2]else end,end);partial=True
   if start>end or start>=size:self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.end_headers();return
  self.send_response(206 if partial else 200);self.send_header('Content-Type',mimetypes.guess_type(p.name)[0]or'application/octet-stream');self.send_header('Content-Length',str(end-start+1));self.send_header('Accept-Ranges','bytes');self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
  if partial:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
  self.end_headers()
  if not head:
   try:
    with p.open('rb')as f:
     f.seek(start);left=end-start+1
     while left:
      block=f.read(min(32768,left))
      if not block:break
      if limit:
       with lock:
        now=time.monotonic();slot=max(now,next_send);next_send=slot+len(block)/limit;delay=slot-now
       if delay>0:time.sleep(delay)
      self.wfile.write(block);left-=len(block)
   except(ConnectionResetError,BrokenPipeError):pass
print(f'PID {os.getpid()} Candidate only http://127.0.0.1:{args.port}/material-preview.html; aggregate cap {args.max_mbps}Mbps; no external network',flush=True);ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
