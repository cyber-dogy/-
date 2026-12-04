"""Build only after an exact frozen responsive input is provided. Never starts/stops a listener."""
from pathlib import Path
import argparse,ast,hashlib,importlib.util,json,re,sys
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;D=P.parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def put(n,x):
    p=P/n;assert not p.exists(),'Do not overwrite candidate: '+str(p);p.parent.mkdir(exist_ok=True)
    p.write_text(x if isinstance(x,str) else json.dumps(x,ensure_ascii=False,indent=2)+'\n','utf-8')
def pin_freeze(p,h):
    assert H(p)==h,'freeze changed: '+str(p)
    for m in J(p)['members']:assert H(m['path'])==m['sha256'] and Path(m['path']).stat().st_size==m['bytes'],m['path']
    return dict(kind='freeze',path=str(p),sha256=h)
ap=argparse.ArgumentParser();ap.add_argument('--responsive-freeze',type=Path,required=True);ap.add_argument('--responsive-sha256',required=True);args=ap.parse_args()
assert not(P/'H86-v3仅18850响应式正式视图候选冻结.json').exists(),'Frozen: do not rebuild'
prior=D/'Core共用推进布置与地图隔离-H86-v2'
parent=pin_freeze(prior/'H86-v2仅18850布局候选冻结.json','38c0c20efa69762875446b96b85f62ef442161b99dc914c9a3dad3d25b45c04f')
responsive=pin_freeze(args.responsive_freeze.resolve(),args.responsive_sha256)
old=J(prior/'H86来源HTTP计划.json');before={r['url']:r for r in old['endpoints']};aliases=J(prior/'aliases-checkpoint86.json')
assert len(before)==1087 and len(aliases)==969 and H(prior/'aliases-checkpoint86.json')==old['aliasesSHA256']
patch=J(args.responsive_freeze.parent/'alias-delta.json');assert patch and set(patch)<=set(before) and 'framework-version.js' not in patch
parent_delta_path=args.responsive_freeze.parent/'parent-delta.json'
if parent_delta_path.exists():
    parent_delta=J(parent_delta_path)
else:
    # Exact ROOT-issued single-CSS candidate pins its parent in its frozen static report.
    assert args.responsive_sha256=='e0d2d0418cee0da2b77652232139262009f9af6ea15dd1f29ff5a304c41d82d7'
    assert set(patch)=={'cinematic-control-layout.css'}
    proof=J(args.responsive_freeze.parent/'最小边界静态核对.json')
    assert proof['sourceSHA256']=='29cb8f30dd9c34805428901afd0321c647246997db6e5baff02f088014651aa0'
    assert proof['parentPrefixExact'] is True
    assert Path(patch['cinematic-control-layout.css']).read_bytes().startswith(Path(proof['sourcePath']).read_bytes())
    parent_delta=[dict(alias='cinematic-control-layout.css',parentSHA256=proof['sourceSHA256'])]
assert isinstance(parent_delta,list)
assert {r.get('alias',r.get('url')) for r in parent_delta}==set(patch),'Every responsive URL must carry its exact current parent SHA'
for r in parent_delta:
    url=r.get('alias',r.get('url'));assert r['parentSHA256']==before[url]['sha256'],'Responsive parent differs: '+url
approved={Path(r['path']).resolve():r for r in J(args.responsive_freeze)['members']}
for url,p in patch.items():
    p=Path(p).resolve();assert p in approved and H(p)==approved[p]['sha256'] and p.stat().st_size==approved[p]['bytes']
    assert url in aliases,'Do not add a new module/URL in this thin successor'
# All eight existing functional aliases stay present. Only explicit frozen replacements may differ.
functional=['advance-conditions.js','chapter-preparation-view.js','chapter-preparation-view.css','companion.js','player-updates.js','cinematic-map-proportions.js','cinematic-map-proportions.css','scene-map.js']
assert all(k in aliases for k in functional)
aliases.update(patch);assert len(aliases)==969
put('alias-delta.json',patch);put('aliases-checkpoint86.json',aliases)
hide_source=D/'Doom正式单次开场整合-H84-v1/app-user84/诡镇氛围伴侣.html'
assert H(hide_source)=='5da479fe68e9a16fd196b473216271d7c48fc5ba7d2948e1a72326a9fcb5614e'
match=re.findall(rb'<style id="user-preview-hide-readonly-qa">[^<]+</style>',hide_source.read_bytes());assert len(match)==1
hide=match[0];qa=(prior/'app-checkpoint86/诡镇氛围伴侣.html').read_bytes()
assert H(prior/'app-checkpoint86/诡镇氛围伴侣.html')==before['诡镇氛围伴侣.html']['sha256']
assert b'user-preview-hide-readonly-qa' not in qa and qa.count(b'<header>')==1
formal=qa.replace(b'<header>',hide+b'<header>',1)
assert formal.replace(hide,b'',1)==qa
tags=lambda b:re.findall(rb'<script[^>]+src="([^"]+)"',b)
assert len(tags(formal))==404 and tags(formal)==tags(qa)
for mode,body in [('formal',formal),('qa',qa)]:
    folder=P/('app-'+mode+'86');folder.mkdir(exist_ok=True);(folder/'诡镇氛围伴侣.html').write_bytes(body)
hide_pin=dict(kind='html-view-source',path=str(hide_source),sha256=H(hide_source),bytes=hide_source.stat().st_size)
inputs=[]
for r in [*old.get('sourceInputs',old.get('inputs',[])),parent,responsive,hide_pin]:
    row={**r,'kind':r.get('kind','freeze')}
    if not any(x['path']==row['path'] and x['sha256']==row['sha256'] for x in inputs):inputs.append(row)
put('sourceInputs.json',inputs)
plans={}
for mode in ['formal','qa']:
    rows=[]
    for r0 in old['endpoints']:
        r=dict(r0)
        if r['url'] in patch:
            p=Path(patch[r['url']]);r.update(path=str(p),size=p.stat().st_size,sha256=H(p))
        elif r['url']=='诡镇氛围伴侣.html':
            p=P/('app-'+mode+'86')/'诡镇氛围伴侣.html';r.update(path=str(p),size=p.stat().st_size,sha256=H(p))
        rows.append(r)
    assert len(rows)==1087 and len({r['url'] for r in rows})==1087
    assert all(r['sha256']==before[r['url']]['sha256'] for r in rows if r['url'] not in patch and r['url']!='诡镇氛围伴侣.html')
    assert next(r for r in rows if r['url']=='framework-version.js')['sha256']==before['framework-version.js']['sha256']
    plans[mode]='H86来源HTTP计划.json' if mode=='formal' else 'H86-QA来源HTTP计划.json'
    put(plans[mode],{**old,'inputs':inputs,'sourceInputs':inputs,'aliasesSHA256':H(P/'aliases-checkpoint86.json'),'endpoints':rows,
        'kind':'H86-v3 responsive fixed18850 RAW; '+mode+' exact HTML view','nativeAccepted':False,'served':False,'published':False,
        'defaultView':'formal','selectedView':mode,'readonlyQADefaultHidden':mode=='formal','parentPlanSHA256':H(prior/'H86来源HTTP计划.json')})
server=r'''import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
from http.server import ThreadingHTTPServer
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
INPUTS=__INPUTS__
for r in INPUTS:
 assert H(r['path'])==r['sha256'],'sourceInputs changed'
 if r['kind']=='freeze':
  for m in json.loads(Path(r['path']).read_text('utf-8-sig'))['members']:assert H(m['path'])==m['sha256'] and Path(m['path']).stat().st_size==m['bytes']
 else:assert r['kind']=='html-view-source' and Path(r['path']).stat().st_size==r['bytes']
assert H(P/'aliases-checkpoint86.json')=='__ALIASES__'
PLANS=__PLANS__
for n,h in PLANS.values():assert H(P/n)==h
spec=importlib.util.spec_from_file_location('h86v2_handler_import_only',P.parent/'Core共用推进布置与地图隔离-H86-v2/serve_matrix18850.py')
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent);base=parent.base
def select_view(view):
 assert view in PLANS
 base.OVER=P/('app-'+view+'86');base.ALIASES=json.loads((P/'aliases-checkpoint86.json').read_text('utf-8'))
 base.PINS={r['url']:r for r in json.loads((P/PLANS[view][0]).read_text('utf-8'))['endpoints']}
select_view('formal')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--port',type=int,required=True);p.add_argument('--view',choices=['formal','qa'],default='formal');a=p.parse_args()
 assert a.port==18850,'H86-v3 only isolated loopback18850; all other ports refused'
 select_view(a.view)
 server=ThreadingHTTPServer(('127.0.0.1',18850),base.Handler);server.daemon_threads=True
 print('V.20261204.86 responsive candidate v3 only127.0.0.1:18850 view='+a.view+'; no save/source/media/PWA/public changes',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
'''
server=server.replace('__INPUTS__',repr(inputs)).replace('__ALIASES__',H(P/'aliases-checkpoint86.json')).replace('__PLANS__',repr({mode:(name,H(P/name)) for mode,name in plans.items()}));ast.parse(server);put('serve_matrix18850.py',server)
test_source=(P/'test_true_main86.py').read_text('utf-8');ast.parse(test_source)
sp=importlib.util.spec_from_file_location('h86v3_true_main_fixture',P/'test_true_main86.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);result=m.verify_cases();assert result['passed'];put('真正Main双视图与原handler受控结果.json',result)
verify=r'''import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
a=argparse.ArgumentParser();a.add_argument('--expected-freeze-sha256',required=True);v=a.parse_args();f=P/'H86-v3仅18850响应式正式视图候选冻结.json';assert H(f)==v.expected_freeze_sha256
z=json.loads(f.read_text('utf-8'))
for r in z['members']:assert H(r['path'])==r['sha256'] and Path(r['path']).stat().st_size==r['bytes']
for r in z['inputs']:assert H(r['path'])==r['sha256']
s=importlib.util.spec_from_file_location('h86v3_no_listener_main',P/'test_true_main86.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);result=m.verify_cases();assert result['passed']
print(json.dumps({'passed':True,'freezeSHA256':H(f),'members':len(z['members']),'trueMainGroups':result['groups'],'actualListenerCreated':False,'defaultView':'formal','noServiceOrSaveChanges':True}))
'''
ast.parse(verify);put('verify_pre_stop86.py',verify)
put('H86v2精确响应式与纯HTML视图差量.json',dict(passed=True,parentFreezeSHA256=parent['sha256'],responsiveFreezeSHA256=responsive['sha256'],
    responsiveURLs=sorted(patch),allOtherBodiesExactH86v2ExceptExplicitFormalHTML=True,HTMLScript404OrderExactH86v2=True,
    formalHTMLOnlyAddsExactPriorUserHideStyle=True,QAHTMLBytesExactH86v2=True,
    eightFunctionalAliasesPreserved=functional,actualAliases=969,eachViewPins=1087,framework86Unchanged=True,
    sourceClockBoardMediaBankProvidersUnchanged=True,actualListenerCreated=False,nativeAccepted=False))
put('ROOT先读.md','H86-v3只准备固定loopback18850，不启停服务。直接父38c0c20e，叠唯一冻结responsive增量。8功能alias及原86版本保；404tag/969alias/每视图1087PIN。默认formal只给原QA HTML加既有user的精确hideQA style，不删采集脚本；serve_matrix18850.py --port 18850，另--view qa为显式诊断视图，二者各自完整PIN/计划，0新appglobal。Root先verify_pre_stop86.py --expected-freeze-sha256 <终SHA>再按精确owned PID自行切18850；本任务不碰18832或save/PWA/public。小窗/全屏实际UI待Root，受控Main不算真实CSS验收。\n')
files=sorted(set([f for f in P.rglob('*') if f.is_file()]+[Path(p) for p in patch.values()]),key=str)
put('H86-v3仅18850响应式正式视图候选冻结.json',dict(inputs=inputs,sourceInputs=inputs,
    members=[dict(path=str(p),sha256=H(p),bytes=p.stat().st_size)for p in files],port=18850,loopbackOnly=True,onlyRAW=True,
    counts=dict(tags=404,aliases=969,pinsPerView=1087),defaultView='formal',explicitQAViewAvailable=True,
    primaryDeltaURLs=sorted(patch),allOtherBodiesExactParentExceptFormalHideQA=True,framework86BytesUnchanged=True,
    nativeAccepted=False,published=False,servicesOrRealSaveChanged=False))
print(json.dumps(dict(freezeSHA256=H(P/'H86-v3仅18850响应式正式视图候选冻结.json'),members=len(files),trueMainGroups=result['groups'],actualListenerCreated=False)))
