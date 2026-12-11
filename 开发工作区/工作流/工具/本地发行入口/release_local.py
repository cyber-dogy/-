"""Single binding to the used exact-owner/CAS local flow. Default guards only; never auto-activates."""
from pathlib import Path
import argparse,ast,hashlib,json,sys,types
sys.dont_write_bytecode=True
ROOT=Path(__file__).resolve().parents[4];F=ROOT/'开发工作区/工作流'
def require(v,msg):
 if not v:raise ValueError(msg)
def local(v):
 p=Path(v).resolve();require(p.is_relative_to(ROOT.resolve()),'G project only');return p
def raw(p):
 p=local(p);require(p.suffix in ['.json','.py'] and p.stat().st_size<5*1024**2 and 'native-data'not in p.name,'small binding/source only');return p.read_bytes()
def H(b):return hashlib.sha256(b).hexdigest()
def config(path,sha=None):
 b=raw(path);require(not sha or H(b)==sha,'local binding changed');c=json.loads(b);require(c['schema']=='local-exact-owner-parameter-binding/1','local binding schema');require(local(c['workingRoot']).is_relative_to(F.resolve()),'owned workflow only');return c
def source(c,key):
 b=c['components'][key];original=raw(b['source']['path']);require(H(original)==b['source']['sha256'],'original local method changed');s=original.decode('utf8')
 for h in b['changes']:require(s.count(h['before'])==h['count'],'local anchor changed');s=s.replace(h['before'],h['after'])
 require(H(s.encode())==b['derivedSHA256'],'derived local method changed');inverse=s
 for h in reversed(b['changes']):
  for at in reversed(h['afterPositions']):require(inverse[at:at+len(h['after'])]==h['after'],'local reverse position changed');inverse=inverse[:at]+h['before']+inverse[at+len(h['after']):]
 require(inverse.encode()==original,'local method reverse not byteexact');ast.parse(s);return s
def load(path,sha=None):
 c=config(path,sha);common=types.ModuleType('activation_common');common.__file__=str(local(c['workingRoot'])/'virtual-common.py');exec(compile(source(c,'common'),c['components']['common']['source']['path'],'exec'),common.__dict__);sys.modules['activation_common']=common;return c,common
def run_component(c,key,args):
 ns=dict(__file__=str(local(c['workingRoot'])/('virtual-'+key+'.py')),__name__='bound_local_component');exec(compile(source(c,key),c['components'][key]['source']['path'],'exec'),ns);old=sys.argv;sys.argv=[ns['__file__']]+args
 try:return ns['main']()
 finally:sys.argv=old
def main(argv=None):
 p=argparse.ArgumentParser();p.add_argument('--binding',type=Path,required=True);p.add_argument('--binding-sha',required=True);p.add_argument('--action',choices=['preflight','activate','sync','serve'],default='preflight');g=p.add_mutually_exclusive_group();g.add_argument('--execute',action='store_true');g.add_argument('--rollback',action='store_true');g.add_argument('--sync',action='store_true');a=p.parse_args(argv)
 try:
  require(not(a.execute or a.rollback)or a.action=='activate','execute/rollback only explicit activate');require(not a.sync or a.action=='sync','sync only explicit sync action');require(a.action!='preflight'or not(a.execute or a.rollback or a.sync),'preflight is read-only');c,common=load(a.binding,a.binding_sha)
  keys=['activate','sync','serve']if a.action=='preflight'else[a.action]
  for key in keys:run_component(c,key,['--execute']if a.execute else['--rollback']if a.rollback else['--sync']if a.sync else[])
  return 0
 except(ValueError,OSError,KeyError,AssertionError)as e:print(json.dumps(dict(status='REFUSED-exact-local-binding',error=str(e)),ensure_ascii=False));return 2
if __name__=='__main__':raise SystemExit(main())
