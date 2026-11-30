"""Loopback companion preview; single bytes Range only, stdlib Python3.12.
No import-time listener. Default endpoint/root/cache policy match the old server.
Unsupported range units and multiple ranges are deliberately ignored (normal200).
Malformed/syntactically reversed/unsatisfiable single bytes ranges return416.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
from email.utils import parsedate_to_datetime
from datetime import timezone
import os,re
ROOT=Path(r'G:\诡镇奇谈\自建过场\氛围伴侣')
BIND='127.0.0.1'
PORT=8765
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,directory=None,**kwargs):
        self._range_remaining=None
        self._serving_file=False
        super().__init__(*args,directory=str(ROOT if directory is None else directory),**kwargs)
    def end_headers(self):
        self.send_header('Cache-Control','no-store, max-age=0')
        if self._serving_file:self.send_header('Accept-Ranges','bytes')
        super().end_headers()
    def log_message(self,*args):pass
    def handle(self):
        try:super().handle()
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            self.close_connection=True
    def _range_error(self,size,last_modified):
        self.send_response(416)
        self.send_header('Content-Range',f'bytes */{size}')
        self.send_header('Content-Length','0')
        self.send_header('Last-Modified',last_modified)
        self.end_headers()
        return None
    @staticmethod
    def _date(value):
        try:
            t=parsedate_to_datetime(value)
            if t.tzinfo is None:t=t.replace(tzinfo=timezone.utc)
            return int(t.timestamp())
        except (TypeError,ValueError,OverflowError):return None
    def send_head(self):
        # Per request state, including on repeated requests to one handler.
        self._range_remaining=None
        self._serving_file=False
        path=self.translate_path(self.path)
        self._serving_file=os.path.isfile(path)
        raw=self.headers.get('Range')
        if not self._serving_file or not raw:return super().send_head()
        value=raw.strip()
        if not value.lower().startswith('bytes=') or ',' in value:
            return super().send_head()
        try:f=open(path,'rb')
        except OSError:return super().send_head()
        try:
            stat=os.fstat(f.fileno());size=stat.st_size;last=self.date_time_string(stat.st_mtime)
            # Honor the same basic IMS condition as SimpleHTTPRequestHandler.
            ims=self.headers.get('If-Modified-Since')
            if ims and not self.headers.get('If-None-Match'):
                stamp=self._date(ims)
                if stamp is not None and int(stat.st_mtime)<=stamp:
                    f.close();return super().send_head()
            if_range=self.headers.get('If-Range')
            if if_range and self._date(if_range)!=int(stat.st_mtime):
                f.close();return super().send_head()
            match=re.fullmatch(r'bytes=(\d*)-(\d*)',value,re.IGNORECASE)
            if not match or not any(match.groups()) or size==0:
                f.close();return self._range_error(size,last)
            first,last_digit=match.groups()
            try:
                if first:
                    start=int(first);end=min(int(last_digit),size-1) if last_digit else size-1
                    valid=start<size and end>=start
                else:
                    suffix=int(last_digit);start=max(0,size-suffix);end=size-1;valid=suffix>0
            except ValueError:
                valid=False
            if not valid:
                f.close();return self._range_error(size,last)
            f.seek(start);self._range_remaining=end-start+1
            self.send_response(206)
            self.send_header('Content-Type',self.guess_type(path))
            self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
            self.send_header('Content-Length',str(self._range_remaining))
            self.send_header('Last-Modified',self.date_time_string(stat.st_mtime))
            self.end_headers()
            return f
        except BaseException:
            f.close();raise
    def copyfile(self,source,outputfile):
        try:
            if self._range_remaining is None:
                return super().copyfile(source,outputfile)
            remaining=self._range_remaining
            while remaining>0:
                block=source.read(min(64*1024,remaining))
                if not block:break
                outputfile.write(block);remaining-=len(block)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            self.close_connection=True

def create_server(port=PORT,directory=ROOT):
    # Host deliberately not configurable: never open LAN/0.0.0.0.
    return ThreadingHTTPServer((BIND,port),partial(Handler,directory=directory))

def main():
    server=create_server()
    print(f'Companion local preview: http://{BIND}:{PORT}/',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
if __name__=='__main__':main()
