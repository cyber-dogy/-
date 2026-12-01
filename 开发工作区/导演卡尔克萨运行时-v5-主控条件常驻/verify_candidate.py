from pathlib import Path
import json,hashlib,re,subprocess,sys
H=Path(__file__).resolve().parent;D=H.parent;J=lambda p:json.loads(p.read_text(encoding='utf-8-sig'));SHA=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
a=J(H/'静态别名白名单.json');folders=[H/'app',D/'导演卡尔克萨运行时-v4-单一导演控件接续/app',D/'导演卡尔克萨运行时-v3-整轨词时点与纠字接续/app',D/'导演卡尔克萨运行时-v2-谢幕补镜与最后王者/app',D/'导演卡尔克萨运行时-v1-谢幕/app']
def resolve(k):
 if k in a:return Path(a[k]['path'])
 for d in folders:
  if (d/k).is_file():return d/k
 raise AssertionError('missing '+k)
html=(H/'app/material-preview.html').read_text(encoding='utf-8');scripts=re.findall(r'<script src="([^"]+)"',html);css=re.findall(r'<link rel="stylesheet" href="([^"]+)"',html)
assert scripts.count('ptc-material-preview.js')==1
assert scripts.index('ptc-source-timing-data.js')<scripts.index('ptc-source-timing.js')<scripts.index('ptc-material-preview.js')<scripts.index('ptc-chapter-host.js')<scripts.index('ptc-chapter-controls.js')<scripts.index('ptc-map-bootstrap.js')
assert not any(k.endswith('ptc-curtain-map-provider.js') for k in scripts)
assert a['ptc-material-preview.js']['sha256']=='74cbb121530130e97865342a2dbd33fe8d0257193c3e1dab5394111fd5221c1d'
for k in scripts:
 p=resolve(k);assert p.is_file();subprocess.run(['node','--check',str(p)],check=True,capture_output=True)
for k in css:assert resolve(k).is_file()
codehashes=0;mediaMetadata=0
for k,r in a.items():
 p=Path(r['path']);assert p.is_file() and p.stat().st_size==r['bytes'],k
 if p.suffix.lower() in ('.js','.css','.json','.txt'):
  assert SHA(p)==r['sha256'],k;codehashes+=1
 else:mediaMetadata+=1
freeze=H/'候选冻结.json'
if freeze.exists():
 for r in J(freeze)['files']:
  p=H/r['path'];assert p.stat().st_size==r['bytes'] and SHA(p)==r['sha256'],r['path']
print(json.dumps({'scriptSyntaxChecks':len(scripts),'stylesheetRefs':len(css),'smallAliasedFilesSHARechecked':codehashes,'mediaAliasesMetadataOnlyThisGameModeCheck':mediaMetadata,'singleViewer':True,'oldProviderLoaded':False,'nativeBrowserQA':False,'scope':'UI/host/map wiring only; not full PTC package/media/art approval'},ensure_ascii=False))
