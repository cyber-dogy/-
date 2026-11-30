"""Actual frozen input preflight and no-write/gaming guards. No full media build."""
from pathlib import Path
import hashlib, importlib.util, json, sys
from unittest.mock import patch
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('candidate_builder',HERE/'build_release_v3.py');B=importlib.util.module_from_spec(spec);spec.loader.exec_module(B)
checks=[]
def passed(name,detail=None):checks.append({'name':name,'detail':detail});print('PASS '+name)
def rejects(fn,contains):
    try:fn()
    except ValueError as e:assert contains in str(e),str(e)
    else:raise AssertionError('Expected rejection: '+contains)
out=B.CANDIDATES/'core-0.1.2-runtime-0.2.0';assert not out.exists()
opened=set();original=Path.open

def tracking(self,*args,**kwargs):
    mode=args[0]if args else kwargs.get('mode','r')
    if 'r'in mode:opened.add(self.resolve())
    return original(self,*args,**kwargs)
with patch.object(Path,'open',tracking):
    planner=B.Planner(out);report=planner.prepare()
assert not out.exists();assert report['runtimeFiles']==149 and report['mediaFiles']==512
passed('Actual frozen Core0.1.2 and framework0.2 preflight completes without creating the candidate output',{'runtimeFiles':149,'mediaFiles':512})
assert not opened&{r['source'].resolve()for r in planner.media};assert sum(r['file']['size']for r in planner.media)==587507750
passed('Instrumented preflight opens zero declared large-media bodies; only validates sizes and planned hashes',{'declaredMediaBytes':587507750,'openedMediaBodies':0})
html=planner.program['诡镇氛围伴侣.html'].decode();tags=['core-foley-v6.js','core-foley-v7-data.js','core-foley-v7.js','core-prologue-sound-windows-data.js'];pos=[]
for name in tags:
    tag='src="'+name+'"';assert html.count(tag)==1;pos.append(html.index(tag))
assert pos==sorted(pos)
passed('Frozen v7 data/runtime scripts each occur once after v6 and before semantic prologue windows')
assert 'device-check.html'in planner.program and 'device-check.js'in planner.program
assert b'href="device-check.html"'in planner.program['index.html'];assert b'src="device-check.js"'in planner.program['device-check.html']
assert all(any(f['path']==p for f in report_row)for p in ['device-check.html','device-check.js']for report_row in [planner.runtime_files])
passed('Homepage device-check entry, page, code and runtime cache rows are all included')
for name,h in report['protectedFilesPreserved'].items():assert hashlib.sha256(planner.program[name]).hexdigest()==h
passed('All six protected narrative, narration, map, gate and updater source bytes are unchanged')
rejects(lambda:B.Planner(out,'0.1.0','0.1.2').prepare(),'requires runtime')
passed('Core0.1.2 cannot be built against old framework0.1')
for target in [B.ROOT/'交付版本/诡镇氛围伴侣-PWA-v0.1',B.ROOT/'氛围伴侣',B.CANDIDATES,B.ROOT.parent/'elsewhere']:
    rejects(lambda t=target:B.candidate_output(t),'Output must be')
for rel in ['../evil','a/../evil','/absolute','C:/outside','a\\b','name?x','name%2fother']:
    rejects(lambda p=rel:B.relative(p),'Unsafe relative path')
passed('Live trial, production app, candidate parent and escaping file targets are rejected')
assert json.loads((B.ROOT/'语音工作室/资源预算.json').read_text('utf-8'))['paused']
rejects(lambda:planner.build(),'Game resource mode');assert not out.exists()
passed('Actual paused game budget rejects full build before media SHA/copy and before output creation')
rejects(lambda:B.Planner(out).build(),'Complete preflight')
passed('Unprepared builder cannot create a misleading empty app')
core=json.loads(planner.program['packs/core/manifest.json']);assert core['version']=='0.1.2'and core['minRuntimeVersion']=='0.2.0'
catalog=json.loads(planner.program['packs/catalog.json']);assert len([c for c in catalog['packs']if c['status']=='pending'])==16
assert 'sw.js'not in [f['path']for f in planner.runtime_files];assert '__BUILD_ID__'not in planner.program['sw.js'].decode();assert report['runtimeBuildId']in planner.program['sw.js'].decode()
passed('Generated catalog retains 16 pending campaigns and consistent Core/runtime/worker versions')
result={'passed':True,'scope':'Actual frozen-input, program-byte, HTML-dependency and no-write/gaming preflight only; no large-media body read, browser, network or GPU. Full build/offline/iPad QA remains undone.','checks':checks,'builderSHA256':hashlib.sha256((HERE/'build_release_v3.py').read_bytes()).hexdigest(),'buildIdPlannedOnly':report['runtimeBuildId'],'fullBuildExecuted':False,'candidateOutputExists':out.exists()}
(HERE/'新版构建器轻量预检验证.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf-8')
