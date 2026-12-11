"""Single thin entry to the used immutable HTTPS readers; defaults verify locally, never requests a URL."""
from pathlib import Path
import argparse,ast,hashlib,json,sys
sys.dont_write_bytecode=True
ROOT=Path(__file__).resolve().parents[4];F=ROOT/'开发工作区/工作流'
def require(v,msg):
 if not v:raise ValueError(msg)
def local(p):
 q=Path(p).resolve();require(q.is_relative_to(ROOT.resolve()),'G project only');return q
def raw(p):
 p=local(p);require(p.suffix in ['.json','.py'] and p.stat().st_size<5*1024**2 and 'native-data'not in p.name,'small metadata/reader code only');return p.read_bytes()
def H(b):return hashlib.sha256(b).hexdigest()
def load(binding,key):
 c=json.loads(raw(binding));require(c['schema']=='single-reader-parameter-bindings/1','binding schema');b=c['readers'][key];original=raw(b['source']['path']);require(H(original)==b['source']['sha256'],'reader source changed');text=original.decode('utf8')
 for h in b['changes']:require(text.count(h['before'])==h['count'],'reader anchor changed');text=text.replace(h['before'],h['after'])
 require(H(text.encode())==b['derivedSourceSHA256'],'virtual reader changed');inverse=text
 for h in reversed(b['changes']):
  for at in reversed(h['afterPositions']):require(inverse[at:at+len(h['after'])]==h['after'],'inverse anchor changed');inverse=inverse[:at]+h['before']+inverse[at+len(h['after']):]
 require(inverse.encode()==original,'reader reverse not byteexact');ast.parse(text);vf=local(b['virtualFile']);require(vf.parent.is_relative_to(F.resolve()) and vf.parent.is_dir(),'owned existing directory required');ns=dict(__file__=str(vf),__name__='parameterized_original_reader');exec(compile(text,b['source']['path'],'exec'),ns);return b,ns
def main(argv=None):
 p=argparse.ArgumentParser();p.add_argument('--binding',type=Path,required=True);p.add_argument('--binding-sha',required=True);p.add_argument('--reader',required=True);p.add_argument('--run',action='store_true');p.add_argument('--production');p.add_argument('--deployment');p.add_argument('--out',type=Path);a=p.parse_args(argv)
 try:
  require(H(raw(a.binding))==a.binding_sha,'reader binding changed');b,ns=load(a.binding,a.reader);forward=[]
  if a.run:
   if b['kind']=='small':require(a.production and not a.deployment and not a.out,'small reader needs actual production UUID');forward=['--run','--production',a.production]
   else:require(a.deployment and a.out and not a.production,'media reader needs actual route-deployment UUID and fresh output');forward=['--run','--deployment',a.deployment,'--out',str(local(a.out))]
  else:require(not a.production and not a.deployment and not a.out,'default performs only local verification')
  old=sys.argv;sys.argv=[str(b['virtualFile'])]+forward
  try:result=ns['main'](forward)if b['kind']=='small'else ns['main']()
  finally:sys.argv=old
  return result or 0
 except(ValueError,OSError,KeyError,AssertionError)as e:print(json.dumps(dict(status='REFUSED-parameterized-reader',error=str(e)),ensure_ascii=False));return 2
if __name__=='__main__':raise SystemExit(main())
