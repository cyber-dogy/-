"""Prepare small paired source/runtime delta; never writes live or copies media."""
from pathlib import Path
import ast,datetime,hashlib,json,re,subprocess,sys
H=Path(__file__).resolve().parent;DEV=H.parent;ROOT=DEV.parent;APP=ROOT/'氛围伴侣';PWA=ROOT/'交付版本/诡镇氛围伴侣-PWA-v0.1/app';V1=DEV/'DWL序章开场接线-v1';V2=DEV/'DWL序章开场接线-v2-实际选择与发布';PROD=V2/'production';VERSION_TOOL=DEV/'工具/bump_framework_version.py'
read=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
state=lambda p:({'size':Path(p).stat().st_size,'sha256':sha(p)} if Path(p).is_file() else None)
def save(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def raw(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def build():
 if (H/'paired-plan.json').exists():raise ValueError('Prepared plan exists; no silent rebase')
 for f,expected in [(V1/'候选冻结.json','dda07c2513e77e9bf0310fb7e3cf89a604d0c02dcdd08539e3a3ff8ca91c7725'),(V2/'候选冻结.json','b638129318c9ce62cc51ff0a38882aa37dd5011e2ca35e2d1b5920d1094d2722')]:
  if sha(f)!=expected:raise ValueError('Unreviewed cinema freeze')
  for r in read(f)['files']:
   if sha(f.parent/r['path'])!=r['sha256']:raise ValueError('Cinema input drift '+r['path'])
 final=read(H/'final-inputs.json')
 for k in ['compactJS','compactCSS']:
  if sha(final[k])!=final[k+'SHA256']:raise ValueError('Final compact input drift')
 aliases=read(V2/'aliases.json');common={p.name:p.read_bytes() for p in (PROD/'common').iterdir() if p.is_file()}
 common.update({'dwl-prologue-next.js':Path(final['compactJS']).read_bytes(),'dwl-prologue-next.css':Path(final['compactCSS']).read_bytes(),'scene-map.js':Path(aliases['scene-map.js']).read_bytes()})
 pcdata={n:Path(aliases[n]).read_bytes() for n in ['dwl-prologue-choice-source.js','dwl-prologue-sound-data.js']};pcdata['dwl-prologue-opening-data.js']=(V1/'app/dwl-prologue-opening-data.js').read_bytes();common.pop('framework-version.js')
 preview=json.loads(subprocess.run([sys.executable,str(VERSION_TOOL)],capture_output=True,text=True,encoding='utf-8',check=True).stdout);nextv=preview['next']
 if nextv['label']!='V.20261201.3':raise ValueError('Expected canonical next .3; re-review newer version')
 versionJS=('/* Release display label; content-pack compatibility versions remain independent. */\nwindow.AH_FRAMEWORK_VERSION='+json.dumps(nextv,ensure_ascii=False,separators=(',',':'))+';\n').encode()
 overrides={};info={}
 def put(root,n,b):
  if Path(n).suffix.lower() not in {'.js','.css','.html','.json','.py'}:raise ValueError('Media copy forbidden')
  overrides[str(root/n)]=b;info[str(root/n)]={'root':str(root),'name':n}
 def body(root,n):return overrides[str(root/n)] if str(root/n) in overrides else (root/n).read_bytes()
 for n,b in common.items():
  for r in [DEV,APP,PWA]:put(r,n,b)
 for n,b in pcdata.items():
  for r in [DEV,APP]:put(r,n,b)
 for r,which in [(DEV,'pc'),(APP,'pc'),(PWA,'pwa')]:put(r,'title-screen.js',(PROD/which/'title-screen.js').read_bytes())
 for r in [DEV,APP,PWA]:put(r,'framework-version.js',versionJS)
 put(DEV,'framework-version.json',raw(nextv))
 before=['source-opening-cursor.js','dwl-prologue-opening-data.js','dwl-prologue-opening-install.js'];tail=['source-opening-completion.js','dwl-prologue-choice-source.js','dwl-prologue-next.js','dwl-prologue-opening-bootstrap.js','dwl-prologue-sound-data.js','prologue-source-soundscape-v2.js','dwl-prologue-sound-bootstrap.js','dwl-prologue-choice-install.js']
 scripts=lambda names:''.join('<script src="'+n+'"></script>' for n in names)
 def weave(html,pwa=False):
  if 'source-opening-cursor.js' in html:raise ValueError('Opening already integrated')
  anchor='<script src="storyboard-runtime.js"></script>'
  if html.count(anchor)!=1:raise ValueError('Nonunique storyboard anchor')
  html=html.replace(anchor,scripts(['source-opening-cursor.js','source-opening-completion.js'] if pwa else before)+anchor)
  return html if pwa else html.replace('</html>','<link rel="stylesheet" href="dwl-prologue-next.css">'+scripts(tail)+'</html>')
 put(APP,'诡镇氛围伴侣.html',weave((APP/'诡镇氛围伴侣.html').read_text('utf-8-sig')).encode());put(PWA,'诡镇氛围伴侣.html',weave((PWA/'诡镇氛围伴侣.html').read_text('utf-8-sig'),True).encode())
 deploy=(DEV/'deploy_player.py').read_text('utf-8-sig');m=re.search(r'^modules=(\[[^\r\n]+\])',deploy,re.M);mods=ast.literal_eval(m[1]);mods=list(dict.fromkeys(mods+list(common)+list(pcdata)+['restart-game.js','dwl-prologue-next.css']));deploy=deploy[:m.start(1)]+repr(mods)+deploy[m.end(1):]
 m=re.search(r'^order=(\[[^\r\n]+\])',deploy,re.M);order=ast.literal_eval(m[1]);i=order.index('storyboard-runtime.js');order[i:i]=before;order+=tail;assert len(order)==len(set(order));deploy=deploy[:m.start(1)]+repr(order)+deploy[m.end(1):];deploy=deploy.replace("'mobile-fullscreen.css']","'mobile-fullscreen.css','dwl-prologue-next.css']");put(DEV,'deploy_player.py',deploy.encode())
 css=['companion.css','immersive-controls.css','scene-map.css','session-cast.css','footer-layout.css','responsive-map.css','role-icons-runtime.css','dwl-campus-map.css','dwl-campus-parchment.css','dwl-house-map.css','dwl-museum-map.css','presentation-controls.css','core-opening-navigation.css','scene-decision.css','core-next-chapter.css','cinematic-control-layout.css','cinematic-map-proportions.css','restart-title.css','title-screen.css','title-credit.css','mobile-fullscreen.css','dwl-prologue-next.css']
 features=read(APP/'player-features.json');disabled=set() if features.get('castManagement',True) else {'session-cast.js','cast-rule-linkage.js','role-icons-runtime.js','arrival-lines-runtime.js'};digest=hashlib.sha256()
 for n in ['player-features.js']+[n for n in order if n not in disabled]+css:
  if n not in ['role-narration.js','generated-narration.js','player-build.js'] and ((APP/n).is_file() or str(APP/n) in overrides):digest.update(n.encode());digest.update(body(APP,n))
 hotfix='core-hotfixes/01108-jia2-v1.wav';digest.update(hotfix.encode());digest.update((APP/hotfix).read_bytes());stamp={'id':digest.hexdigest()[:16],'builtAt':datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S'),'note':'DWL序章实际逐句分镜与当前选章开始修复；公共框架.3'}
 for n,var in [('player-build.js','PLAYER_BUILD'),('player-version.js','PLAYER_AVAILABLE_BUILD')]:put(APP,n,('window.'+var+'='+json.dumps(stamp,ensure_ascii=False)+';\n').encode())
 verifier=(DEV/'工具/verify_ui_sync.py').read_text('utf-8-sig');shared=sorted(common);verifier=verifier.replace('REGEX_PREFIX=','COMMON_OPENING_RUNTIME='+repr(shared)+'\nBASE_FILES += COMMON_OPENING_RUNTIME\nREGEX_PREFIX=',1);verifier=verifier.replace("'scope':'Only the listed shared UI scripts/styles","'scope':'Only explicitly listed shared opening framework/runtime code plus shared UI scripts/styles")
 fragment="""    for label,root in [('dev',dev),('installed',pwa)]:
        parser=References();parser.feed((root/'诡镇氛围伴侣.html').read_text('utf-8-sig'))
        ok=parser.scripts.count('source-opening-cursor.js')==1 and parser.scripts.count('source-opening-completion.js')==1 and parser.scripts.index('source-opening-cursor.js')<parser.scripts.index('storyboard-runtime.js')
        refs.append({'entry':label+'-shared-opening-libraries','pass':ok,'DWLPlayableClaimed':False})
        if not ok:issues.append(label+' shared opening library order missing or duplicate')
    readers={}
"""
 verifier=verifier.replace('    readers={}\n',fragment);put(DEV,'工具/verify_ui_sync.py',verifier.encode())
 manifest=read(PWA/'runtime-manifest.json');old={r['path']:r for r in manifest['files']};names=sorted(set(old)|{info[t]['name'] for t in overrides if Path(t).parent==PWA});rows=[]
 for n in names:
  if str(PWA/n) in overrides:
   b=overrides[str(PWA/n)];r={'path':n,'size':len(b),'sha256':hashlib.sha256(b).hexdigest(),'mime':old.get(n,{}).get('mime') or ('text/css' if n.endswith('.css') else 'text/html' if n.endswith('.html') else 'text/javascript')}
  else:r=old[n]
  rows.append(r)
 nextBuild=hashlib.sha256(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()[:20];put(PWA,'runtime-manifest.json',raw({**manifest,'files':rows,'buildId':nextBuild}));sw=(PWA/'sw.js').read_text('utf-8-sig');needle="const RELEASE_BUILD='"+manifest['buildId']+"'"
 if sw.count(needle)!=1:raise ValueError('SW manifest baseline mismatch')
 put(PWA,'sw.js',sw.replace(needle,"const RELEASE_BUILD='"+nextBuild+"'").encode())
 oldFive=['companion-data.js','storyboard-data.js','role-narration.js','core-parlor-reveal-policy.js','player-updates.js'];guarded={str(r/n) for r in [DEV,APP,PWA] for n in oldFive if (r/n).is_file()};guarded|={str(PWA/n) for n in ['pack-manager.js','pack-storage.js','release-payload-policy.js','release-pack-runtime.js','local-pack-status.js','release-config.json','packs/catalog.json','packs/shared/manifest.json','packs/core/manifest.json'] if (PWA/n).is_file()};guarded|={str(p) for p in PWA.glob('lan-https-setup-v1/*') if p.is_file()};invariants=[{'path':p,'before':state(p)} for p in sorted(guarded)]
 versionManaged={str(DEV/'framework-version.json'),str(DEV/'framework-version.js'),str(APP/'framework-version.js')};changes=[]
 for target,b in sorted(overrides.items()):
  p=Path(target);a={'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)};beforeState=state(p)
  if beforeState==a:continue
  x=info[target];scope='pwa' if x['root']==str(PWA) else 'pc' if x['root']==str(APP) else 'dev';src=H/'delta'/scope/x['name'];src.parent.mkdir(parents=True,exist_ok=True);src.write_bytes(b);phase='sw-last' if p.name=='sw.js' else 'manifest' if p.name=='runtime-manifest.json' else 'entry' if p.suffix=='.html' else 'body';changes.append({'target':target,'source':str(src),'before':beforeState,'after':a,'phase':phase,'versionManaged':target in versionManaged})
 plan={'schemaVersion':1,'displayVersion':nextv['label'],'baselineRuntimeBuild':manifest['buildId'],'nextRuntimeBuild':nextBuild,'versionTool':str(VERSION_TOOL),'versionToolSHA256':sha(VERSION_TOOL),'rows':changes,'invariants':invariants,'DWLFullPackReady':False,'mediaCopies':0,'fullDeployExecuted':False,'explicitSceneMapNarrowChange':{'oldProtectedBatchNotPermanentPolicy':True,'baseline':state(APP/'scene-map.js'),'afterSHA256':hashlib.sha256(common['scene-map.js']).hexdigest()},'sourceOpeningFreezeSHA256':sha(V2/'候选冻结.json'),'approvedFinalInputs':final};save(H/'paired-plan.json',plan);save(H/'准备回执.json',{'ok':True,'mode':'prepare-only','changedFiles':len(changes),'candidateBytes':sum(x['after']['size'] for x in changes),'mediaCopies':0,'fullAPPOrPWACopy':False,'newRuntimeBuild':nextBuild,'displayVersion':nextv['label'],'writesToLive':False,'planSHA256':sha(H/'paired-plan.json')});print(json.dumps(read(H/'准备回执.json'),ensure_ascii=False))
if __name__=='__main__':build()
