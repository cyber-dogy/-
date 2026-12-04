import pathlib, json, hashlib

p=pathlib.Path(__file__).resolve().parent; d=p.parent
h=lambda f:hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
j=lambda f:json.loads(pathlib.Path(f).read_text('utf-8-sig'))
parent=d/'Core共用推进布置与地图隔离-H86-v2/H86-v2仅18850布局候选冻结.json'
assert h(parent)=='38c0c20efa69762875446b96b85f62ef442161b99dc914c9a3dad3d25b45c04f'
assert not (p/'小横窗单CSS候选冻结.json').exists()
for m in j(parent)['members']:
 assert h(m['path'])==m['sha256'] and pathlib.Path(m['path']).stat().st_size==m['bytes']
plan=j(parent.parent/'H86来源HTTP计划.json')
row=next(r for r in plan['endpoints'] if r['url']=='cinematic-control-layout.css')
source=pathlib.Path(row['path']); assert h(source)==row['sha256']
suffix='''
/* Narrow ordinary landscape windows reserve the picture before the catalogue.
   Native/soft fullscreen and all existing diagram map sizing stay with their owners. */
@media (max-width:900px) and (orientation:landscape) {
 body:not(.ah-soft-mode):not(:has(:fullscreen)) main {display:flex;flex-direction:column}
 body:not(.ah-soft-mode):not(:has(:fullscreen)) main>.center {order:1;padding:8px 10px 20px;min-width:0}
 body:not(.ah-soft-mode):not(:has(:fullscreen)) main>.library {order:2;max-height:42dvh;position:static}
 body:not(.ah-soft-mode):not(:has(:fullscreen)) .screen.core-navigation-active:not(.ah-soft-fullscreen):not(:fullscreen) {height:auto!important;aspect-ratio:16/9!important}
 body:not(.ah-soft-mode):not(:has(:fullscreen)) .screen.core-navigation-active.map-proportional:not(.ah-soft-fullscreen):not(:fullscreen) #sceneMap.scene-map:not([data-map-sizing="diagram-balanced"]) {
  max-height:max(calc(var(--screen-touch-min-y,44px) * 2),calc(var(--scene-picture-height,100%) - var(--core-footer-height,0px) - var(--core-caption-reserve,0px) - var(--map-u) * 20))!important;
  display:flex;flex-direction:column;overflow:hidden!important;
 }
 body:not(.ah-soft-mode):not(:has(:fullscreen)) .screen.core-navigation-active.map-proportional:not(.ah-soft-fullscreen):not(:fullscreen) #sceneMap.scene-map:not([data-map-sizing="diagram-balanced"]) .scene-map-header {flex:0 0 auto}
 body:not(.ah-soft-mode):not(:has(:fullscreen)) .screen.core-navigation-active.map-proportional:not(.ah-soft-fullscreen):not(:fullscreen) #sceneMap.scene-map:not([data-map-sizing="diagram-balanced"]) .scene-map-body {flex:1 1 auto!important;min-height:0!important;max-height:none!important;overflow:auto!important;scrollbar-width:thin}
}
'''
target=p/'cinematic-control-layout.narrow-window.css'
target.write_bytes(source.read_bytes()+suffix.encode('utf-8'))
alias={'cinematic-control-layout.css':str(target)}
(p/'alias-delta.json').write_text(json.dumps(alias,ensure_ascii=False,indent=2),'utf-8')
inputs=[{'path':str(parent),'sha256':h(parent)}]
(p/'sourceInputs.json').write_text(json.dumps(inputs,ensure_ascii=False,indent=2),'utf-8')
proof={'passed':True,'sourcePath':str(source),'sourceSHA256':h(source),'parentPrefixExact':target.read_bytes().startswith(source.read_bytes()),
 'changedAliases':list(alias),'newJSOrTimersOrStorage':False,'sceneFactsOrGraphChanges':False,
 'scope':'ordinary landscape viewport <=900; excludes soft/native fullscreen; bounded map excludes existing diagram-balanced owner',
 'nativeUIAccepted':False,'nativeRetestRequired':[667,641,640,600,543,1024]}
(p/'最小边界静态核对.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2),'utf-8')
files=sorted(f for f in p.iterdir() if f.is_file())
freeze={'sourceInputs':inputs,'inputs':inputs,'members':[{'path':str(f),'bytes':f.stat().st_size,'sha256':h(f)}for f in files],
 'aliases':[{'url':k,'path':v,'bytes':pathlib.Path(v).stat().st_size,'sha256':h(v)}for k,v in alias.items()],
 'nativeAccepted':False,'published':False}
f=p/'小横窗单CSS候选冻结.json';f.write_text(json.dumps(freeze,ensure_ascii=False,indent=2),'utf-8')
print(json.dumps({'freeze':str(f),'sha256':h(f),'members':len(files),'aliasSHA256':h(target)},ensure_ascii=False))
