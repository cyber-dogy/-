"""Apply four exact renderer-code edits to an externally supplied pinned source.
No card/plot payload is embedded. Existing output files are never overwritten.
"""
import argparse,hashlib,json
from pathlib import Path
PATCH_SHA256='9426b54880537e1b7bd86c04bf7cf6dfee350943c98fe2f8ab354833817e8a45'
PARENT_SHA256='119483b882d48f1f442f184bc2fe75d0a7d33794e0f1bfe72bc182cf1c712f20'
TARGET_SHA256='59319d098872047b35f4f58f56fe3a29f64cad8a55a392b7ce90e82e5621c102'
def sha(value):return hashlib.sha256(value).hexdigest()
def reconstruct(parent_bytes,patch_bytes):
 if sha(parent_bytes)!=PARENT_SHA256:raise ValueError('exact-parent-SHA256-required')
 if sha(patch_bytes)!=PATCH_SHA256:raise ValueError('exact-code-patch-SHA256-required')
 p=json.loads(patch_bytes.decode('utf-8'))
 if p['schema']!='advance-renderer-code-only-exact-patch/1' or p['parentSHA256']!=PARENT_SHA256 or p['targetSHA256']!=TARGET_SHA256:raise ValueError('exact-approved-patch-schema-required')
 first,newline,code=parent_bytes.partition(b'\n');prefix=first+newline
 if not newline or len(prefix)!=p['externalDataPrefixBytes'] or sha(prefix)!=p['externalDataPrefixSHA256']:raise ValueError('external-first-line-required-unchanged')
 if sha(code)!=p['parentRendererSHA256'] or p['codeNewline']!='CRLF':raise ValueError('exact-parent-renderer-required')
 for op in p['operations']:
  before=op['before'].replace('\n','\r\n').encode('utf-8');after=op['after'].replace('\n','\r\n').encode('utf-8')
  if code.count(before)!=1:raise ValueError('unique-renderer-code-span-required')
  code=code.replace(before,after,1)
 if sha(code)!=p['targetRendererSHA256']:raise ValueError('exact-target-renderer-required')
 result=prefix+code
 if len(result)!=p['targetBytes'] or sha(result)!=TARGET_SHA256:raise ValueError('exact-target-SHA256-required')
 return result

def main(argv=None):
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--parent',type=Path,required=True);a.add_argument('--output',type=Path,required=True);a.add_argument('--patch',type=Path,default=Path(__file__).with_name('advance-renderer.patch.json'));v=a.parse_args(argv)
 if v.output.resolve()==v.parent.resolve():raise ValueError('output-must-not-replace-parent')
 if v.output.exists():raise FileExistsError('existing-output-will-not-be-overwritten')
 result=reconstruct(v.parent.read_bytes(),v.patch.read_bytes())
 # Parent source and patch remain read-only. Output path is explicit and must be new.
 with v.output.open('xb') as out:out.write(result)
 print(json.dumps({'status':'exact-reconstruction-written','targetSHA256':sha(result),'bytes':len(result),'parentUnchanged':True,'embeddedCampaignDataInProgram':False}))
if __name__=='__main__':main()
