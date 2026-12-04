"""Controlled exact reconstruction and fail-closed checks. All test bodies stay in explicit QA output."""
import argparse,hashlib,json,os,subprocess,sys,tempfile
from pathlib import Path
sys.dont_write_bytecode=True
H=lambda b:hashlib.sha256(b).hexdigest()
def main():
 a=argparse.ArgumentParser();a.add_argument('--parent',type=Path,required=True);a.add_argument('--expected-target',type=Path,required=True);a.add_argument('--output-dir',type=Path,required=True);v=a.parse_args()
 here=Path(__file__).resolve().parent;script=here/'reconstruct_advance_renderer.py';patch=here/'advance-renderer.patch.json';old=v.parent.read_bytes();target=v.expected_target.read_bytes();oldHash=H(old);targetHash=H(target);v.output_dir.mkdir(parents=True,exist_ok=True);out=Path(tempfile.mkdtemp(prefix='run-',dir=v.output_dir));checks=[]
 def check(n,f):
  if not f:raise AssertionError(n)
  checks.append({'name':n,'passed':True})
 def run(parent,output,otherPatch=None):
  cmd=[sys.executable,'-B',str(script),'--parent',str(parent),'--output',str(output)]
  if otherPatch:cmd+=['--patch',str(otherPatch)]
  return subprocess.run(cmd,text=True,encoding='utf-8',errors='replace',capture_output=True,env={**os.environ,'PYTHONIOENCODING':'utf-8'})
 result=out/'exact-target.js';p=run(v.parent,result);check('trueCLIexactcurrenttargetbyteforbyte',p.returncode==0 and result.read_bytes()==target and H(result.read_bytes())=='59319d098872047b35f4f58f56fe3a29f64cad8a55a392b7ce90e82e5621c102')
 prefix,lf,_=old.partition(b'\n');check('externalfirstlinecopiedexactneverreconstructedfromembeddedstory',result.read_bytes().startswith(prefix+lf))
 wrong=out/'wrong-parent.js';wrong.write_bytes(old+b'\n');bad=out/'wrong-parent-output.js';p=run(wrong,bad);check('foreignparentSHArejectedandnooutput',p.returncode!=0 and 'exact-parent-SHA256-required'in p.stderr and not bad.exists())
 damaged=out/'wrong-data-parent.js';damaged.write_bytes(b'!'+old[1:]);bad=out/'wrong-data-output.js';p=run(damaged,bad);check('changedexternaldatarejectedandnooutput',p.returncode!=0 and not bad.exists())
 bad=out/'already-target-output.js';p=run(v.expected_target,bad);check('alreadytargetcannotmasqueradeasparent',p.returncode!=0 and not bad.exists())
 wrongPatch=out/'wrong-code-patch.json';wrongPatch.write_bytes(patch.read_bytes()+b' ');bad=out/'wrong-code-output.js';p=run(v.parent,bad,wrongPatch);check('changedcodemanifestrejectedandnooutput',p.returncode!=0 and 'exact-code-patch-SHA256-required'in p.stderr and not bad.exists())
 before=result.read_bytes();p=run(v.parent,result);check('existingoutputnotoverwritten',p.returncode!=0 and result.read_bytes()==before)
 p=run(v.parent,v.parent);check('cannotmodifyparentinplace',p.returncode!=0 and v.parent.read_bytes()==old)
 program=[script,patch,here/'test_reconstruct.py',here/'README.md'];check('programonlycontainsnocompletecarddataassignmentorfirstline',all(prefix not in f.read_bytes() for f in program) and not any((b'window.'+b'ADVANCE_CONDITIONS'+b'={') in f.read_bytes() for f in program))
 check('runtimeparentandtargetoriginalsunchanged',H(v.parent.read_bytes())==oldHash and H(v.expected_target.read_bytes())==targetHash)
 report={'passed':True,'groups':len(checks),'checks':checks,'outputRoot':str(out),'actualReconstructedOutput':str(result),'reconstructedBytes':result.stat().st_size,'reconstructedSHA256':H(result.read_bytes()),'parentSHA256':oldHash,'targetSHA256':targetHash,'codePatchSHA256':H(patch.read_bytes()),'realRuntimeOrGitOrServicesTouched':False,'noEmbeddedCampaignDataInProgram':True,'nativeAccepted':False}
 (out/'controlled-result.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report,ensure_ascii=False))
if __name__=='__main__':main()
