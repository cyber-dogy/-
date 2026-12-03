from pathlib import Path
import hashlib,json,re,ast,datetime
P=Path(__file__).resolve().parent;D=P.parent;UI=D/'PTC序章谢幕原owner接续-v1';S=D/'PTC79双静态声表原刷新接续-v2';H61=D/'首三章短确认整合-H61-v1'
J=lambda p:json.loads(Path(p).read_text('utf-8-sig'));H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def out(n,b):
 p=P/n;data=b if isinstance(b,bytes)else(b if isinstance(b,str)else json.dumps(b,ensure_ascii=False,indent=2)).encode('utf-8')
 if p.exists():assert p.read_bytes()==data,'existing non-identical output '+str(p);return
 p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
freezes=[(H61/'H61组合候选冻结.json','21fa16b0ce99bb84c00ad6f956c73343fb26ebc1e4d94eda3a34e3c03b44a475'),(S/'双静态表与原刷新实际接续候选冻结.json','7b15ae9e53d2c092fad124a631da4c9f5d2f75efb3f6110ea446a8eb53a4ee18'),(D/'PTC谢幕R2单79实际修复-v1/单79实际修复源媒体C与guard冻结.json','73738e73e821b30bcebeabfbaa3b52f204ac761a16521e2228138bb483dfeb43'),(D/'PTC谢幕R2新59秒真实C融合板窄后继-v1/仅R2新59秒真实C融合板后继冻结.json','3c3254'),(D/'PTC39真实C融合分镜原owner接续-v1/39真C融合板与原renderer窄继承最终冻结.json','6b447'),(D/'PTC最后王者40原生ID唯一源媒体接续-v1/40原生ID唯一源媒体与三guard后继候选冻结.json','b6ff131105bf1218887e13690e2a3c3a5bcbc153286a029ccd12f30f50727fc3'),(UI/'原owner候选冻结.json','12c58f')]
inputs=[];known={}
for f,want in freezes:
 assert H(f).startswith(want),str(f);inputs.append({'path':str(f),'sha256':H(f)})
 for m in J(f).get('files',J(f).get('members',[])):
  q=Path(m['path']);q=q if q.is_absolute()else f.parent/q;known[str(q.resolve())]=m['sha256']
A=J(H61/'aliases-checkpoint61.json');rows={x['url']:x for x in J(H61/'H61来源HTTP计划.json')['endpoints']};delta=J(S/'alias-delta.json');wire=J(S/'既有源媒体与修复板精确引用接线.json')['phases']
for phase in ['replaceOriginalStrictGuardSlots','earlyBeforeCompanion','lateAfterSourceOpeningCursorCoreAndApprovedGuards','PTC39ApprovedBoardsAfterOwnLateMediaBeforePTCFollowingUI']:
 for x in wire[phase]:assert H(x['path'])==x['sha256'];delta[x['alias']]=x['path']
x=wire['existingStoryboardRuntimeSlot'];assert H(x['path'])==x['sha256'];delta[x['alias']]=x['path']
B=J(D/'PTC39真实C融合分镜原owner接续-v1/实际融合板与全部准确alias增量.json')
for n,p in B.items():
 if not n.endswith('.js'):delta[n]=p
for n,p in J(UI/'准确HTTP别名增量.json').items():
 if n not in ['dwl-extra-progression.js','core-chapter-preparation-bootstrap.js','preparation-entry-visibility.js','restart-game.js']:delta[n]=p
for n,p in J(P/'H61四原owner窄移植别名.json').items():delta[n]=p
mediaSHA={}
for file in [D/'PTC谢幕R2单79实际修复-v1/R2修复后39源媒体精确增量-未接板.json',D/'PTC最后王者40原生ID唯一源媒体接续-v1/40原生叙事1空面新issuedC与角色增量.json']:
 z=J(file)
 for e in z['entries']:
  for u in e['roleScene']['units']:
   url=z['roleDelta']['voices'][u['audioPath']];assert url in z['mediaAliases'];mediaSHA[url]=u['audioSHA256']
 for n,p in z['mediaAliases'].items():
  assert n in mediaSHA,n
  if n in delta:assert Path(delta[n]).resolve()==Path(p).resolve()
  delta[n]=p
assert not any('4188626395b441c8930658ded' in n for n in delta)
version="window.AH_FRAMEWORK_VERSION={label:'V.20261203.PTC1 · 独立候选（未发布）',date:'2026-12-03',revision:61,preview:true,formalBaseLabel:'V.20261202.3'};\n";out('framework-version.preview.js',version);delta['framework-version.js']=str(P/'framework-version.preview.js');delta['lastking-preview-readiness-gate.js']=str(P/'lastking-preview-readiness-gate.js')
merged={**A,**delta};out('aliases-preview.json',merged);out('alias-delta.json',delta)
# Preserve every old tag position and inject only declared early/late dependencies once.
html=(H61/'app-checkpoint61/诡镇氛围伴侣.html').read_text('utf-8-sig');parentTags=re.findall(r'<script\b[^>]*\bsrc="([^"]+)"',html)
def tags(ns):return ''.join('<script src="'+n+'"></script>'for n in ns)
early=[x['alias']for x in wire['earlyBeforeCompanion']];late=[x['alias']for x in wire['lateAfterSourceOpeningCursorCoreAndApprovedGuards']]+[x['alias']for x in wire['PTC39ApprovedBoardsAfterOwnLateMediaBeforePTCFollowingUI']]+J(UI/'准确增量指纹与加载序.json')['newLateScriptOrder']+['lastking-preview-readiness-gate.js']
assert all(n not in parentTags for n in early+late)
needle='<script src="companion.js"></script>';assert html.count(needle)==1;html=html.replace(needle,tags(early)+needle,1)
needle='<link rel="stylesheet" href="companion.css">';assert html.count(needle)==1;html=html.replace(needle,needle+'<link rel="stylesheet" href="ptc-native-map.css">',1)
needle='</html>';assert html.count(needle)==1;html=html.replace(needle,tags(late)+needle,1)
actualTags=re.findall(r'<script\b[^>]*\bsrc="([^"]+)"',html);assert [n for n in actualTags if n not in early+late]==parentTags;assert len(actualTags)==len(set(actualTags))
out('app/诡镇氛围伴侣.html',html)
user=(H61/'app-user61/诡镇氛围伴侣.html').read_text('utf-8-sig')
user=user.replace('<script src="companion.js"></script>',tags(early)+'<script src="companion.js"></script>',1).replace('<link rel="stylesheet" href="companion.css">','<link rel="stylesheet" href="companion.css"><link rel="stylesheet" href="ptc-native-map.css">',1).replace('</html>',tags(late)+'</html>',1)
out('app-user/诡镇氛围伴侣.html',user)
collisions=[];computed={};mediaHashReadBytes=0
for n,p in delta.items():
 q=Path(p);assert q.exists(),str(q);key=str(q.resolve())
 if n in mediaSHA:sha=mediaSHA[n];method='actual-issued-audio-SHA-in-frozen-role-contract'
 elif key in known:sha=known[key];method='existing-frozen-member-SHA'
 else:sha=H(q);method='actual-small-file-SHA';mediaHashReadBytes+=q.stat().st_size if q.suffix.lower()in['.png','.jpg','.wav','.mp3']else 0
 r={'url':n,'path':str(q),'size':q.stat().st_size,'sha256':sha,'hashEvidence':method};computed[n]=r
 if n in rows:collisions.append({'url':n,'parent':rows[n],'candidate':r,'sameBytes':rows[n]['sha256']==sha,'resolution':'exact-H61-four-owner-reversible-port'if n in J(P/'H61四原owner窄移植别名.json')else'previously-approved-original-slot-successor'})
allrows=dict(rows);allrows.update(computed);htmlpath=P/'app/诡镇氛围伴侣.html';allrows['诡镇氛围伴侣.html']={'url':'诡镇氛围伴侣.html','path':str(htmlpath),'size':htmlpath.stat().st_size,'sha256':H(htmlpath)}
for n in parentTags+early+late:assert n in allrows and Path(allrows[n]['path']).exists(),n
for n in A:
 if n not in delta:assert merged[n]==A[n]
for n in ['house-source-branch-provider.js','house-native-source-runtime.js','immersive-controls.js','dwl-house-map-provider.js','dwl-campus-map-provider.js','core-progression.js','core-linkage-rules.js']:
 if n in A:assert merged[n]==A[n]
plan={'createdAt':datetime.datetime.now().astimezone().isoformat(),'version':'V.20261203.PTC1-independent-candidate','inputs':inputs,'aliasesSHA256':H(P/'aliases-preview.json'),'nativeAccepted':False,'published':False,'endpoints':list(allrows.values())};out('独立预览完整HTTP计划.json',plan)
out('精确父碰撞与HTML原slot顺序.json',{'passed':True,'inputs':inputs,'collisions':collisions,'parentScriptTags':len(parentTags),'actualScriptTags':len(actualTags),'newEarlyTags':early,'newLateTags':late,'allOriginalTagPositionsRelativePreserved':True,'originalDWLCoreRowsAndMapAndPaperOwnersKept':True,'fourOnlyReversiblePTCPorts':True,'newAliases':len(set(merged)-set(A)),'mediaCopied':0,'newTTS':0,'actualSmallUncachedMediaHashReadBytes':mediaHashReadBytes,'audioSHAReusedFromIssuedContractsNotRescanned':True,'LastKingCompleteArtHoldUIReady':False,'nativeAccepted':False,'servicesExecuted':False})
server="""import argparse,hashlib,importlib.util,json\nfrom pathlib import Path\nfrom http.server import ThreadingHTTPServer\nhere=Path(__file__).parent\nspec=importlib.util.spec_from_file_location('ptc_preview_parent',here.parent/'首三章短确认整合-H61-v1/serve_checkpoint61.py')\nprior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base\nbase.OVER=here/'app';base.ALIASES=json.loads((here/'aliases-preview.json').read_text('utf-8'))\nplan=json.loads((here/'独立预览完整HTTP计划.json').read_text('utf-8'))\nassert hashlib.sha256((here/'aliases-preview.json').read_bytes()).hexdigest()==plan['aliasesSHA256']\nbase.PINS={x['url']:x for x in plan['endpoints']}\nif __name__=='__main__':\n parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()\n assert 1024<=args.port<=65535 and args.port not in [8765,8767,8768,8839,18832,18833,18834,18836], 'isolated ROOT-chosen unused port required'\n server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True\n print(f'PTC independent candidate at127.0.0.1:{args.port}; not published',flush=True)\n try:server.serve_forever()\n finally:server.server_close()\n""";ast.parse(server);out('serve_ptc_preview.py',server)
print(json.dumps({'endpoints':len(allrows),'scripts':len(actualTags),'aliases':len(merged),'collisions':len(collisions),'noMediaCopied':True,'serverPreparedNotStarted':True},ensure_ascii=False))
