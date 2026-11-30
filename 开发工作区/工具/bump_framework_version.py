"""Preview the next display release; --apply updates canonical/dev player only, never live PWA."""
from pathlib import Path
import argparse,datetime,json,os,tempfile
ROOT=Path(__file__).resolve().parents[2];DEV=ROOT/'开发工作区';APP=ROOT/'氛围伴侣'
def atomic(path,data):
 if path.is_file() and path.read_bytes()==data:return
 fd,name=tempfile.mkstemp(prefix='.'+path.name+'.version-',dir=path.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
  os.replace(name,path)
 finally:
  if os.path.exists(name):os.unlink(name)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');a=parser.parse_args();old=json.loads((DEV/'framework-version.json').read_text('utf-8-sig'));date=datetime.date.today().isoformat();revision=old['revision']+1 if old['date']==date else 0;label='V.'+date.replace('-','')+('.'+str(revision) if revision else '');new={'label':label,'date':date,'revision':revision};print(json.dumps({'previous':old['label'],'next':new,'mode':'apply-source-only' if a.apply else 'preview-read-only'},ensure_ascii=False))
 if not a.apply:return
 atomic(DEV/'framework-version.json',(json.dumps(new,ensure_ascii=False,indent=2)+'\n').encode());code=('/* Release display label; content-pack compatibility versions remain independent. */\nwindow.AH_FRAMEWORK_VERSION='+json.dumps(new,ensure_ascii=False,separators=(',',':'))+';\n').encode()
 for root in [DEV,APP]:atomic(root/'framework-version.js',code)
if __name__=='__main__':main()
