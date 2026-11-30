"""Candidate v4 integration preflight; retain actual game budget and immutable parent."""
from pathlib import Path
import hashlib,json,sys
from unittest.mock import patch
import build_release_v4 as v4
import build_release_v3 as base
HERE=Path(__file__).resolve().parent;checks=[];out=base.CANDIDATES/'core-0.1.2-runtime-0.2.0-snapshotfix';assert not out.exists()
opened=set();original=Path.open

def trace(self,*args,**kwargs):
    mode=args[0]if args else kwargs.get('mode','r')
    if 'r'in mode:opened.add(self.resolve())
    return original(self,*args,**kwargs)
def passed(name,detail=None):checks.append({'name':name,'detail':detail});print('PASS '+name)
with patch.object(Path,'open',trace):
    child=v4.Planner(out);report=child.prepare()
assert not opened&{r['source'].resolve()for r in child.media};assert not out.exists();passed('Snapshot-fix child preflight opens no bundled media bodies and creates no app output')
parent=base.Planner(base.CANDIDATES/'TEST_ONLY-compare-parent');old=parent.prepare();changed=[name for name in parent.program if parent.program[name]!=child.program[name]];assert set(changed)=={'release-pack-runtime.js','runtime-manifest.json','sw.js'};assert len(child.runtime_files)==149 and len(child.media)==512
passed('Child changes only playback adapter and derived runtime manifest/worker; all other frozen program bytes identical',{'changed':changed})
fix=json.loads((base.DEV/'程序适配候选/v4c-配音快照替换/配音快照修复冻结.json').read_text('utf-8'));expected=next(f['sha256']for f in fix['implementationFiles']if f['name']=='release-pack-runtime.js');assert hashlib.sha256(child.program['release-pack-runtime.js']).hexdigest()==expected
manifest=json.loads(child.program['runtime-manifest.json']);assert next(f['sha256']for f in manifest['files']if f['path']=='release-pack-runtime.js')==expected;assert manifest['buildId']==report['runtimeBuildId'];assert manifest['buildId']in child.program['sw.js'].decode()
passed('Frozen repaired adapter is actually included in the generated runtime hash and worker version')
assert child.program['release-payload-policy.js']==parent.program['release-payload-policy.js'];assert report['narrationSnapshotFix']and not report['mapV4bMerged'];assert json.loads((base.ROOT/'语音工作室/资源预算.json').read_text('utf-8'))['paused']
try:child.build()
except ValueError as e:assert 'Game resource mode'in str(e)
else:raise AssertionError('Full build must stay blocked during gaming')
assert not out.exists();passed('Original acceptance policy and paused-game full-build gate remain unchanged')
result={'passed':True,'checks':checks,'scope':'Real frozen program/input preflight only, 0 large-media reads or app output; not full build, browser, audio or iPad certification','builderSHA256':hashlib.sha256((HERE/'build_release_v4.py').read_bytes()).hexdigest(),'parentBuilderSHA256':hashlib.sha256((HERE/'build_release_v3.py').read_bytes()).hexdigest(),'plannedBuildId':report['runtimeBuildId'],'outputCreated':False}
(HERE/'配音快照构建集成纯验证.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf-8')
