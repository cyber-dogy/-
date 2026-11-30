from pathlib import Path
import hashlib,json,shutil,re,mimetypes,datetime,sys,argparse
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(r'G:\诡镇奇谈\自建过场');DEV=ROOT/'开发工作区/首版封装';SRC=DEV/'程序实现';INV=DEV/'资源清单';argp=argparse.ArgumentParser();argp.add_argument('--out',type=Path,default=ROOT/'交付版本/诡镇氛围伴侣-PWA-v0.1');argp.add_argument('--runtime-version',default='0.1.0');argp.add_argument('--audio-packs',action='store_true');args=argp.parse_args();OUT=args.out.resolve();assert OUT.is_relative_to(ROOT.resolve());APP=OUT/'app';SNAP=Path(json.loads((INV/'current-snapshot.json').read_text('utf-8'))['snapshotApp']);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def dump(path,value):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value,ensure_ascii=False,indent=2),'utf-8')
# Inventory is immutable input; copy only declared paths, never its whole working directory.
base=json.loads((INV/'runtime-manifest.json').read_text('utf-8'))
CORE_INV=INV/'v0.1.1-补动态地图/packs/core/manifest.json';EXTRAS=INV/'v0.1.1-补动态地图/snapshotextras/app'
def media_manifest(id):return json.loads((CORE_INV if id=='core' else INV/('packs/'+id+'/manifest.json')).read_text('utf-8'))
for manifest in [base,*[media_manifest(p) for p in ['shared','core']]]:
 for f in manifest['files']:
  source=(EXTRAS/f['path']) if (EXTRAS/f['path']).is_file() else SNAP/f['path'];dest=APP/f['path'];assert (source.resolve().is_relative_to(SNAP.resolve()) or source.resolve().is_relative_to(EXTRAS.resolve())) and dest.resolve().is_relative_to(APP.resolve());assert source.stat().st_size==f['size'] and H(source)==f['sha256'];dest.parent.mkdir(parents=True,exist_ok=True)
  if not dest.exists() or H(dest)!=f['sha256']:shutil.copy2(source,dest)
# Install the reviewed compatibility layer in this delivery copy only.
ADAPTER=DEV/'程序适配候选/v2-媒体字段收紧';frozen=json.loads((ADAPTER/'交付适配四文件v2冻结清单.json').read_text('utf-8'))
for f in frozen['files']:assert H(ADAPTER/f['name'])==f['sha256'];shutil.copy2(ADAPTER/f['name'],APP/f['name'])
V3=DEV/'程序适配候选/v3-仅开放已注册场景';v3=json.loads((V3/'交付适配v3单文件冻结清单.json').read_text('utf-8'));assert H(V3/'release-pack-runtime.js')=='cbf30be38d576242f8d32fc009ae9c027f9031d4937f68cd06f196e702db8902';shutil.copy2(V3/'release-pack-runtime.js',APP/'release-pack-runtime.js')
if args.audio_packs:
 V4=DEV/'程序适配候选/v4a-声景数据载入'
 for name,sha in [('release-payload-policy.js','f8e850ebae0f26638b22ba68d83476770b37007932a01f36afca114bf9880523'),('release-pack-runtime.js','1d7ab72024dc9e87db0d278ba2dbedb88cf73859c2862d95fd688d0c94d8fb6b')]:
  assert H(V4/name)==sha;shutil.copy2(V4/name,APP/name)
for name in ['pack-storage.js','pack-manager.js','sw.js','durable-session.js','release-checkpoint.js','release-boot.js','graph-release.js','index.html','home.css','home.js','manifest.webmanifest']:shutil.copy2(SRC/name,APP/name)
(APP/'icons').mkdir(exist_ok=True);shutil.copy2(SRC/'icon.svg',APP/'icons/icon.svg')
for icon in (SRC/'icons').glob('*.png'):shutil.copy2(icon,APP/'icons'/icon.name)
# Remove only the development-only voice workshop link, retain all original script order.
html=(SNAP/'诡镇氛围伴侣.html').read_text('utf-8');html,n=re.subn(r'<a\b[^>]*id="voiceAuditions"[^>]*>.*?</a>','',html,flags=re.S);assert n==1
metadata='<meta name="theme-color" content="#161714"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/icon-192.png">'
early=''.join('<script src="'+n+'"></script>' for n in ['pack-storage.js','durable-session.js','release-payload-policy.js','pack-manager.js'])
assert html.count('<header>')==1;html=html.replace('<html lang="zh-CN">','<html lang="zh-CN"><head>',1).replace('<header>',metadata+early+'</head><body><header>',1)
late='<link rel="stylesheet" href="release-pack-runtime.css">'+''.join('<script src="'+n+'"></script>' for n in ['release-pack-runtime.js','release-checkpoint.js','release-boot.js'])
html=html.replace('</html>',late+'</body></html>');(APP/'诡镇氛围伴侣.html').write_text(html,'utf-8')
graph=APP/'剧情推进图谱/剧情推进审阅.html';html=(SNAP/'剧情推进图谱/剧情推进审阅.html').read_text('utf-8');html=html.replace('<script src="graph-view.js"></script>','<script src="../pack-storage.js"></script><script src="../release-payload-policy.js"></script><script src="../pack-manager.js"></script><script src="../graph-release.js"></script>');graph.write_text(html,'utf-8')
# A single application lists all 17 campaigns; only complete released packs can be installed.
source=(SNAP/'companion-data.js').read_text('utf-8');data=json.loads(source[source.index('=')+1:].strip().rstrip(';'));campaigns=data['campaigns'];catalog={'schemaVersion':1,'runtimeVersion':args.runtime_version,'packs':[]}
for id,title,campaign in [('shared','共用氛围资源','*'),('core','狂热之夜','core')]:
 m=media_manifest(id);m.update(title=title,status='ready',campaignIds=[campaign]);dump(APP/('packs/'+id+'/manifest.json'),m);catalog['packs'].append({'id':id,'title':title,'campaignId':campaign,'campaignIds':[campaign],'manifest':'packs/'+id+'/manifest.json','status':'ready','bytes':sum(f['size']for f in m['files']),'dependencies':m['dependencies']})
for c in campaigns:
 if c['id']=='core':continue
 catalog['packs'].append({'id':c['id'],'title':c['name'],'campaignId':c['id'],'campaignIds':[c['id']],'status':'pending','manifest':None,'dependencies':['shared']})
dump(APP/'packs/catalog.json',catalog)
config={'schemaVersion':1,'version':1,'runtimeVersion':args.runtime_version,'defaultCampaign':'core','bundledPackIds':['shared','core'],'catalogURL':'packs/catalog.json','packs':catalog['packs'],'snapshotSource':{'coreContentVersion':'2026-11-30','activeCoreScenes':92,'allCampaignsComplete':False},'minimumRecommendedIPadOS':'18.4','offlineInstallRequiresHTTPSOrLocalhost':True};dump(APP/'release-config.json',config)
# Program files may be amended by the release adapters; generate new hashes from actual output.
paths={f['path'] for f in base['files']};paths.update(n.name for n in SRC.iterdir()if n.suffix in ['.js','.css','.html','.webmanifest'] and n.name not in ['sw.js','icon.svg']);paths.update(f['name']for f in frozen['files']);paths.update(['release-config.json','packs/catalog.json','packs/shared/manifest.json','packs/core/manifest.json','icons/icon.svg']);paths.update(p.relative_to(APP).as_posix()for p in (APP/'icons').glob('*.png'))
files=[]
for path in sorted(paths):
 p=APP/path;assert p.is_file(),path;files.append({'path':path,'size':p.stat().st_size,'sha256':H(p),'mime':mimetypes.guess_type(path)[0]or'application/octet-stream'})
build=hashlib.sha256(''.join(f['path']+f['sha256']for f in files).encode()).hexdigest()[:20];runtime={'schemaVersion':1,'id':'runtime','packId':'runtime','version':args.runtime_version,'buildId':build,'files':files};dump(APP/'runtime-manifest.json',runtime)
sw=(SRC/'sw.js').read_text('utf-8');assert '__BUILD_ID__' in sw;(APP/'sw.js').write_text(sw.replace('__BUILD_ID__',build),'utf-8')
# Local launcher is independent of G: and of the production service; do not expose LAN automatically.
server=(ROOT/'开发工作区/serve-companion.py').read_text('utf-8');server=server.replace("ROOT=Path(r'G:\\诡镇奇谈\\自建过场\\氛围伴侣')","ROOT=Path(__file__).resolve().parent/'app'").replace('PORT=8765','PORT=8767');assert "G:\\" not in server
server=server.replace('server=create_server()','import argparse\n    parser=argparse.ArgumentParser();parser.add_argument(\'--port\',type=int,default=PORT);args=parser.parse_args()\n    server=create_server(args.port)');(OUT/'启动服务.py').write_text(server,'utf-8')
summary={'builtAt':datetime.datetime.now().isoformat(),'runtimeBuildId':build,'runtimeFiles':len(files),'runtimeBytes':sum(f['size']for f in files),'sharedBytes':catalog['packs'][0]['bytes'],'coreBytes':catalog['packs'][1]['bytes'],'allContentComplete':False,'sourceSnapshot':str(SNAP),'productionAPPChangedByPackaging':False,'packIds':['shared','core'],'runtimeVersion':args.runtime_version,'audioPackSupport':args.audio_packs,'pendingCampaigns':len(campaigns)-1}
dump(OUT/'构建清单.json',summary);dump(DEV/'最近封装结果.json',summary);print(json.dumps(summary,ensure_ascii=False))
