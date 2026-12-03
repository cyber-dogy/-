"""Read-only, loopback-only transport for the isolated original-installation browser test."""
import argparse,json,mimetypes,re,hashlib,sys
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote,urlsplit

HERE=Path(__file__).resolve().parent
PINPATH=Path(sys.argv[sys.argv.index('--transport')+1]) if '--transport' in sys.argv else HERE/'qa-ready/transport-reference.test-ready.json'
PIN=json.loads(PINPATH.read_text('utf-8'))
FILES=PIN['files']
for _name in ('qa-diagnostics.html','qa-diagnostics.js','qa-dom-roundtrip.js'):
    _file=HERE/_name
    if _file.is_file():
        _bytes=_file.read_bytes()
        FILES[_name]={'path':str(_file),'size':len(_bytes),'sha256':hashlib.sha256(_bytes).hexdigest(),'mime':'text/html;charset=utf-8' if _name.endswith('.html') else 'text/javascript;charset=utf-8'}

class Handler(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,fmt,*args):
        # Avoid thousands of media/Range log lines; failures remain visible in the error log.
        if args and str(args[1] if len(args)>1 else '').startswith(('4','5')):
            super().log_message(fmt,*args)
    def do_HEAD(self): self.respond(False)
    def do_GET(self): self.respond(True)
    def respond(self,body):
        name=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        if '\\' in name or any(x in ('.','..') for x in name.split('/')):
            self.send_error(404);return
        row=FILES.get(name)
        if not row:
            self.send_error(404,'Not in isolated candidate inventory');return
        file=Path(row['path'])
        if not file.is_file() or file.stat().st_size!=row['size']:
            self.send_error(409,'Candidate source changed; rebuild test transport');return
        size=row['size'];start=0;end=size-1;status=200
        value=self.headers.get('Range')
        if value:
            m=re.fullmatch(r'bytes=(\d*)-(\d*)',value.strip())
            if not m or not any(m.groups()):
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return
            a,b=m.groups()
            if a:
                start=int(a);end=min(size-1,int(b)) if b else size-1
            else:
                length=int(b);start=max(0,size-length)
                if length<=0:start=size
            if start>=size or start>end:
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return
            status=206
        self.send_response(status)
        self.send_header('Content-Type',row.get('mime') or mimetypes.guess_type(name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(max(0,end-start+1)))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('ETag','"'+row['sha256']+'"')
        self.send_header('Cache-Control','no-store')
        self.send_header('Service-Worker-Allowed','/')
        self.send_header('X-AH-Isolated-Test','18834; metadata-test-ready; not-public')
        if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        if body:
            try:
                with file.open('rb') as src:
                    src.seek(start);remaining=end-start+1
                    while remaining>0:
                        chunk=src.read(min(1024*1024,remaining))
                        if not chunk:break
                        self.wfile.write(chunk);remaining-=len(chunk)
            except (BrokenPipeError,ConnectionResetError):pass

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=18834);parser.add_argument('--transport',type=Path);args=parser.parse_args()
    if args.port!=18834:raise SystemExit('Only the authorized isolated port18834 is permitted')
    server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler);server.daemon_threads=True
    print(f'Isolated H49 package QA http://127.0.0.1:{args.port}/ ; no save writes / no public release',flush=True)
    try:server.serve_forever()
    finally:server.server_close()
