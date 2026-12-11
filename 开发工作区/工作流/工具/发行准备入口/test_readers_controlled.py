"""Replay the original bounded reader on staged code via a controlled transport; no network or media."""
from pathlib import Path
import argparse,sys,json,hashlib,urllib.parse,socket,ssl,http.client
sys.dont_write_bytecode=True
import release_readback as m
ap=argparse.ArgumentParser();ap.add_argument('--binding',type=Path,required=True);ap.add_argument('--pages',type=Path,required=True);a=ap.parse_args();cfg=json.loads(a.binding.read_bytes());rows=[];attempts=[];oldsocket=socket.socket
class Response:
 def __init__(self,status,body=b'',location=None):self.status=status;self.body=body;self.at=0;self.location=location
 def getheader(self,k,default=None):return {'Content-Length':str(len(self.body)),'Content-Encoding':'identity','Location':self.location}.get(k,default)
 def read(self,n):b=self.body[self.at:self.at+n];self.at+=len(b);return b
 def isclosed(self):return self.at>=len(self.body)
 def close(self):pass
class Sock:
 def settimeout(self,t):assert t>0
class Conn:
 def __init__(self,host,timeout,context):assert host=='arkham-tabletop-cyberdogy.pages.dev';self.sock=Sock()
 def connect(self):pass
 def request(self,method,target,headers):assert method=='GET' and 'Cookie'not in headers;self.target=urllib.parse.unquote(target)
 def getresponse(self):
  canon={'/index.html':'/','/诡镇氛围伴侣.html':'/诡镇氛围伴侣','/native-player-template.html':'/native-player-template'}
  if self.target in canon:return Response(301,location=urllib.parse.quote(canon[self.target],safe='/'))
  reverse={v:k[1:]for k,v in canon.items()};alias=reverse.get(self.target,self.target[1:]);q=a.pages/alias;assert q.suffix in ['.json','.html','.js','.svg'] and 'native-data'not in q.name and q.stat().st_size<3000000;return Response(200,q.read_bytes())
 def close(self):pass
class Clock:
 def __init__(self):self.t=0
 def now(self):return self.t
 def sleep(self,x):self.t+=x
try:
 def deny(*a,**k):attempts.append(True);raise AssertionError('no real network')
 socket.socket=deny
 for key,item in cfg['readers'].items():
  if item['kind']!='small':continue
  b,ns=m.load(a.binding,key);plan=ns['load_plan']();clock=Clock();r=ns['execute'](plan,'00000000-0000-0000-0000-000000000000',_factory=Conn,_now=clock.now,_sleep=clock.sleep);assert r['allTargetsMatched'],r;rows.append(dict(reader=key,GETs=r['GETRequestsSent'],bytes=r['actualBodyBytes'],targets=len(r['results']),canonicalHops=r['redirectsFollowed'],allSHA=True))
 assert not attempts
finally:socket.socket=oldsocket
expected=cfg['coverage'];assert sum(r['GETs']for r in rows)==expected['totalGETs'] and sum(r['bytes']for r in rows)==expected['totalBodyBytes'] and sum(r['targets']for r in rows)==expected['totalTargets']
report=dict(passed=True,scope='original immutable reader on actual staged small bodies via controlled transport; not HTTPS or GUI',batches=rows,realNetworkRequests=0,socketAttempts=attempts,bankReads=0,mediaReads=0,legacySuiteRerun=False,readerBindingSHA=hashlib.sha256(a.binding.read_bytes()).hexdigest());out=a.binding.parent/'实际正文受控GET有限核.json';out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report,ensure_ascii=False))
