import ast,hashlib,http.server,importlib.util,json,re,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;D=P.parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
def put(name,value):
 p=P/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(value if isinstance(value,str)else json.dumps(value,ensure_ascii=False,indent=2),'utf-8')
def pin(path,expected):
 assert H(path)==expected,path
 for row in J(path)['members']:assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes']
 return{'path':str(path),'sha256':expected}
assert not (P/'H85仅RAW18848候选冻结.json').exists(),'frozen: no rebuild'
prior=D/'Doom正式单次开场整合-H84-v1';feature=D/'Unseen独立正式标题同owner接续候选-v1';entry=D/'H84固定本机端口薄入口与用户切换-v2'
inputs=[pin(prior/'H84本机最小候选冻结.json','abc84d9392ada0ee2f50d784d22de7dc388c3d279caef64fd81fa5aa561f8999'),pin(feature/'Unseen正式标题原owner单alias候选冻结.json','41bf6f9beaee88b8f9c00b27b5bfed4389b191bd1d225f33284089a1cb89fea4'),pin(entry/'H84固定端口薄入口候选冻结.json','11155b6f95a8b760ce3b4e21f48e2567b0fe3381d0053b0acc50d7f80940aedc')]
oldPlan=J(prior/'H84来源HTTP计划.json');aliases=J(prior/'aliases-checkpoint84.json');assert H(prior/'aliases-checkpoint84.json')==oldPlan['aliasesSHA256'];assert len(aliases)==965
assert H(aliases['restart-game.js'])=='50099b86f499a23977b65c407e15dd7a00d3d1689afe375e2014d6d6143ffb93'
patch=J(feature/'alias-delta.json');assert list(patch)==['restart-game.js'];assert H(patch['restart-game.js'])=='ed834bd782908d2edd39d103bd58499130515813b9d34cd1f09eb752ae972761'
version=Path(aliases['framework-version.js']).read_text('utf-8-sig');assert version.count('V.20261204.84')==1 and version.count('revision:84')==1
# Semantic field replacements only. Never replace bare version digits in wrapper/source text.
put('framework-version.preview.js',version.replace('V.20261204.84','V.20261204.85').replace('revision:84','revision:85'))
delta={**patch,'framework-version.js':str(P/'framework-version.preview.js')};put('alias-delta.json',delta);aliases.update(delta);put('aliases-checkpoint85.json',aliases);put('approved-inputs.json',inputs)
oldHTML=prior/'app-checkpoint84/诡镇氛围伴侣.html';html=P/'app-checkpoint85/诡镇氛围伴侣.html';html.parent.mkdir(exist_ok=True);html.write_bytes(oldHTML.read_bytes());assert H(html)==H(oldHTML) and len(re.findall(rb'<script[^>]+src="',html.read_bytes()))==404
before={r['url']:r for r in oldPlan['endpoints']};rows=[]
for r in oldPlan['endpoints']:
 row=dict(r)
 if r['url'] in delta:
  f=Path(delta[r['url']]);row.update(path=str(f),size=f.stat().st_size,sha256=H(f))
 elif r['url']=='诡镇氛围伴侣.html':row['path']=str(html)
 rows.append(row)
assert len(rows)==1087 and len({r['url']for r in rows})==1087
changed=sorted(r['url']for r in rows if r['sha256']!=before[r['url']]['sha256']);assert changed==sorted(delta)
assert all(r==before[r['url']]for r in rows if r['url']not in delta and r['url']!='诡镇氛围伴侣.html')
put('H85来源HTTP计划.json',{**oldPlan,'version':'V.20261204.85 · 本地预览','kind':'RAW isolated H84 + one Unseen formal-title alias + visible revision only','inputs':inputs,'aliasesSHA256':H(P/'aliases-checkpoint85.json'),'nativeAccepted':False,'published':False,'served':False,'endpoints':rows})
server=r"""import argparse,hashlib,importlib.util,json,sys
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
PARENTS=__PARENTS__
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
for item in PARENTS:
 assert H(item['path'])==item['sha256'],'input freeze drift'
 for row in json.loads(Path(item['path']).read_text('utf-8'))['members']:
  assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
assert H(HERE/'aliases-checkpoint85.json')=='__ALIAS_SHA__'
assert H(HERE/'H85来源HTTP计划.json')=='__PLAN_SHA__'
# Import ONLY the fixed-port H84 v2 wrapper; no frozen broken v1 CLI is executed.
spec=importlib.util.spec_from_file_location('fixed_h84_checkpoint_import_only',HERE.parent/'H84固定本机端口薄入口与用户切换-v2/serve_checkpoint84.py')
parent=importlib.util.module_from_spec(spec);spec.loader.exec_module(parent);base=parent.base
base.OVER=HERE/'app-checkpoint85'
base.ALIASES=json.loads((HERE/'aliases-checkpoint85.json').read_text('utf-8'))
plan=json.loads((HERE/'H85来源HTTP计划.json').read_text('utf-8'));base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert args.port==18848,'H85 isolated loopback 18848 only; all user/other QA ports refused'
 server=ThreadingHTTPServer(('127.0.0.1',18848),base.Handler);server.daemon_threads=True
 print('V.20261204.85 isolated RAW on127.0.0.1:18848; no save/PWA/public change',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
"""
server=server.replace('__PARENTS__',repr(inputs)).replace('__ALIAS_SHA__',H(P/'aliases-checkpoint85.json')).replace('__PLAN_SHA__',H(P/'H85来源HTTP计划.json'));ast.parse(server);put('serve_matrix18848.py',server)
put('H84精确两响应差量证明.json',{'passed':True,'parentH84FreezeSHA256':inputs[0]['sha256'],'changedHTTPBodyURLs':changed,'allOther1085HTTPBodyHashesExactH84':True,'other1084EndpointRowsExactH84':True,'HTMLBytesExactH84':True,'counts':{'tags':404,'aliases':965,'pins':1087},'sourceClockBoards7FXMapAndBankUnchanged':True,'noMediaCopied':True,'RAWPort18848Only':True})
sp=importlib.util.spec_from_file_location('h85_cli_fixture',P/'test_real_main85_no_listener.py');test=importlib.util.module_from_spec(sp);sp.loader.exec_module(test);result=test.verify_cases();assert result['passed'];put('真正Main固定18848与HTTP闭合受控回归.json',result)
verify=r"""import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
p=argparse.ArgumentParser();p.add_argument('--expected-freeze-sha256',required=True);args=p.parse_args()
f=P/'H85仅RAW18848候选冻结.json';assert H(f)==args.expected_freeze_sha256
z=json.loads(f.read_text('utf-8'))
for row in z['members']:assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
for row in z['inputs']:assert H(row['path'])==row['sha256']
sp=importlib.util.spec_from_file_location('h85_pre_stop_main_fixture',P/'test_real_main85_no_listener.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);r=m.verify_cases();assert r['passed']
print(json.dumps({'passed':True,'freezeSHA256':H(f),'members':len(z['members']),'trueMainControlledGroups':r['groups'],'actualListenerCreated':False,'saveOrPIDOrServicesTouched':False}))
"""
ast.parse(verify);put('verify_pre_stop85.py',verify)
put('ROOT先读.md','H85仅RAW隔离候选，固定127.0.0.1:18848；没有user/PWA/public入口。精确H84父＋41bf单Unseen正式标题alias＋可见V.20261204.85，404tag/965alias/1087pin，HTML逐字节H84、其它1085HTTP body SHA不变，不复制媒体，不改bank/source/C/B/7cue/map。serve_matrix18848.py --port18848；其余18832/18836/18842/18846/18858在Main真实参数分支拒绝。原H84v1坏端口CLI不可执行，只经固定v2以import-only继承handler。verify_pre_stop85.py --expected-freeze-sha256核冻并用fake listener真正跑Main，仅读不监听不写报告。ROOT先在84原生复现被挡，再指定是否换85；本任务不启停/不动save。禁止裸replace版本数字，构建仅替明确label/revision字段，端口固定字面量。\n')
files=sorted(set([p for p in P.rglob('*')if p.is_file()]+[Path(p)for p in patch.values()]),key=str)
put('H85仅RAW18848候选冻结.json',{'inputs':inputs,'members':[{'path':str(p),'bytes':p.stat().st_size,'sha256':H(p)}for p in files],'version':'V.20261204.85 · 本地预览','port':18848,'loopbackOnly':True,'onlyRAW':True,'counts':{'tags':404,'aliases':965,'pins':1087},'changedHTTPBodyURLs':changed,'allOther1085HTTPBodyHashesExactH84':True,'HTMLBytesExactH84':True,'sourceCBMediaBankUnchanged':True,'servicesOrRealSaveChanged':False,'nativeAccepted':False,'published':False})
print(json.dumps({'freezeSHA256':H(P/'H85仅RAW18848候选冻结.json'),'members':len(files),'actualListenerCreated':False,'mainControlledGroups':result['groups']}))
