from pathlib import Path
from html.parser import HTMLParser
from urllib.request import Request,urlopen
from urllib.parse import urljoin
import hashlib,json,datetime
O=Path(__file__).resolve().parent;V=O.parent/'导演卡尔克萨运行时-v4-单一导演控件接续';sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();assert sha(V/'候选冻结.json')=='3139e8f66abdf872754ea8cea70a9704a82c732444371d4b007fe3b2d6491032';BASE='http://127.0.0.1:8789/'
def get(path,method='GET',headers=None):
 with urlopen(Request(urljoin(BASE,path),method=method,headers=headers or{}),timeout=5)as r:return r.status,dict(r.headers),r.read()
status,headers,body=get('material-preview.html');assert status==200;assert hashlib.sha256(body).hexdigest()==sha(V/'app/material-preview.html')
class P(HTMLParser):
 def __init__(self):super().__init__();self.scripts=[];self.css=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='script'and a.get('src'):self.scripts.append(a['src'])
  if tag=='link'and a.get('rel')=='stylesheet':self.css.append(a['href'])
p=P();p.feed(body.decode('utf-8-sig'));assert len(p.scripts)==len(set(p.scripts));assert p.scripts.count('ptc-material-preview.js')==1;rows=[]
for name in p.scripts+p.css:
 s,h,b=get(name,'HEAD');assert s==200 and b==b'';assert int(h['Content-Length'])>0;rows.append({'path':name,'status':s,'bytes':int(h['Content-Length']),'contentType':h.get('Content-Type')})
s,h,b=get('ptc-material-preview.js');assert hashlib.sha256(b).hexdigest()=='74cbb121530130e97865342a2dbd33fe8d0257193c3e1dab5394111fd5221c1d';assert b'ptc-single-media-hold-rollback-v2'in b
asset='/media/729c8bd23a950fc2c4e40b22.png';s,h,b=get(asset,'HEAD');assert s==200 and int(h['Content-Length'])==2144309;s,h,b=get(asset,headers={'Range':'bytes=0-7'});assert s==206 and b==bytes([137,80,78,71,13,10,26,10]);assert h['Content-Range']=='bytes 0-7/2144309';r={'at':datetime.datetime.now().astimezone().isoformat(),'actualLoopbackEntry':BASE+'material-preview.html','candidateFreezeSHA256':sha(V/'候选冻结.json'),'singleViewerSHA256':hashlib.sha256(get('ptc-material-preview.js')[2]).hexdigest(),'sameActualHTMLBytes':True,'scriptCount':len(p.scripts),'stylesheetCount':len(p.css),'HTTPHeadChecks':rows,'actualPNGRange8BytesPassed':True,'sourceOrSaveWritten':False,'externalNetworkUsed':False,'largeMediaDownloaded':False,'nativeBrowserOrPhysicalDeviceQA':False,'formalAPPOrPWAChanged':False};(O/'PTCv4实际HTTP独立核验.json').write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps({'entry':r['actualLoopbackEntry'],'scriptRefs':len(p.scripts),'styleRefs':len(p.css),'exactRollbackViewer':True,'PNGRangeBytes':8,'nativeQA':False}))