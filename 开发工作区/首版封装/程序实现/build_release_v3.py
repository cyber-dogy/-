"""Candidate-only release builder. Default is metadata/program preflight, never publication."""
from pathlib import Path
import argparse, copy, datetime, hashlib, json, mimetypes, re, shutil, sys
ROOT=Path(r'G:\诡镇奇谈\自建过场');DEV=ROOT/'开发工作区/首版封装';SRC=DEV/'程序实现';INV=DEV/'资源清单';CANDIDATES=DEV/'候选构建'
PROGRAMS=['pack-storage.js','pack-manager.js','durable-session.js','release-checkpoint.js','release-boot.js','graph-release.js','index.html','home.css','home.js','manifest.webmanifest','device-check.html','device-check.js']
PROTECTED=['companion-data.js','storyboard-data.js','role-narration.js','scene-map.js','core-parlor-reveal-policy.js','player-updates.js']
SHA=lambda b:hashlib.sha256(b).hexdigest()

def version(v):
    if not isinstance(v,str)or not re.fullmatch(r'\d+\.\d+\.\d+',v):raise ValueError('Version must be major.minor.patch')
    return tuple(map(int,v.split('.')))

def relative(p):
    if not isinstance(p,str)or not p or re.search(r'[\\?#%:\x00-\x1f]',p)or any(x in ('','.','..')for x in p.split('/')):raise ValueError('Unsafe relative path: '+str(p))
    return p

def candidate_output(out):
    target=Path(out).resolve();parent=CANDIDATES.resolve()
    if not parent.is_relative_to(ROOT.resolve()):raise ValueError('Candidate root must remain under current G project')
    if target==parent or not target.is_relative_to(parent):raise ValueError('Output must be a separate child of '+str(parent))
    return target

class Planner:
    def __init__(self,out,runtime_version='0.2.0',core_version='0.1.2',audio_packs=True):
        self.out=candidate_output(out);self.runtime_version=runtime_version;version(runtime_version)
        if core_version not in ('0.1.1','0.1.2'):raise ValueError('Unsupported frozen Core version')
        self.core_version=core_version;self.audio_packs=audio_packs;self.inputs=[];self.program={};self.media=[];self.protected={};self.prepared=False
    def read(self,path):
        path=Path(path);data=path.read_bytes();self.inputs.append({'path':str(path.relative_to(ROOT)),'bytes':len(data),'sha256':SHA(data)});return data
    def jsn(self,path):return json.loads(self.read(path).decode('utf-8-sig'))
    def add_program(self,name,path=None,data=None):
        relative(name)
        if data is None:data=self.read(path)
        if isinstance(data,str):data=data.encode('utf-8')
        self.program[name]=data
    def media_source(self,name,roots):
        relative(name)
        for root in roots:
            p=(root/name).resolve()
            if not p.is_relative_to(root.resolve()):raise ValueError('Source path escaped frozen root')
            if p.is_file():return p
        raise FileNotFoundError(name)
    def prepare(self):
        snapshot=self.jsn(INV/'current-snapshot.json');snap=Path(snapshot['snapshotApp']).resolve()
        if not snap.is_relative_to(ROOT.resolve()):raise ValueError('Frozen snapshot must resolve under current G project')
        base=self.jsn(INV/'runtime-manifest.json');maproot=INV/'v0.1.1-补动态地图';mapextra=maproot/'snapshotextras/app'
        previous=self.jsn(maproot/'packs/core/manifest.json');shared=self.jsn(INV/'packs/shared/manifest.json')
        roots=[mapextra,snap];delta=None;core=previous
        if self.core_version=='0.1.2':
            delta_root=DEV/'核心声景增量/v0.1.2';delta=self.jsn(delta_root/'增量冻结记录.json');core=self.jsn(delta_root/'packs/core/manifest.json')
            if SHA((maproot/'packs/core/manifest.json').read_bytes())!=delta['previousSHA256']:raise ValueError('Core baseline manifest changed')
            if core['files']!=previous['files']+delta['addedFiles']:raise ValueError('Core delta unexpectedly changes existing files or adds undeclared files')
            if core['version']!=delta['contentVersion']:raise ValueError('Core delta version mismatch')
            roots.insert(0,delta_root/'snapshotextras/app')
        if version(self.runtime_version)<version(core.get('minRuntimeVersion','0.1.0')):raise ValueError('Selected Core content requires runtime '+core['minRuntimeVersion'])
        for f in base['files']:
            p=self.media_source(f['path'],roots);data=self.read(p)
            if len(data)!=f['size']or SHA(data)!=f['sha256']:raise ValueError('Frozen program mismatch: '+f['path'])
            self.add_program(f['path'],data=data)
        for name in PROTECTED:self.protected[name]=SHA(self.program[name])
        targets={p.casefold():p for p in self.program}
        for group,m in [('shared',shared),('core',core)]:
            seen=set()
            for f in m['files']:
                name=relative(f['path']);key=name.casefold()
                if key in seen or key in targets:raise ValueError('Duplicate or colliding file path: '+name)
                seen.add(key);targets[key]=name;p=self.media_source(name,roots)
                if p.stat().st_size!=f['size']:raise ValueError('Frozen media size mismatch: '+name)
                self.media.append({'packId':group,'file':copy.deepcopy(f),'source':p})
        adapter=DEV/'程序适配候选/v2-媒体字段收紧';frozen=self.jsn(adapter/'交付适配四文件v2冻结清单.json')
        for f in frozen['files']:
            data=self.read(adapter/f['name'])
            if SHA(data)!=f['sha256']:raise ValueError('Frozen adapter mismatch: '+f['name'])
            self.add_program(f['name'],data=data)
        v3=DEV/'程序适配候选/v3-仅开放已注册场景/release-pack-runtime.js';data=self.read(v3)
        if SHA(data)!='cbf30be38d576242f8d32fc009ae9c027f9031d4937f68cd06f196e702db8902':raise ValueError('Frozen v3 adapter changed')
        self.add_program('release-pack-runtime.js',data=data)
        if self.audio_packs:
            folder=DEV/'程序适配候选/v4a-声景数据载入'
            for name,sha in [('release-payload-policy.js','f8e850ebae0f26638b22ba68d83476770b37007932a01f36afca114bf9880523'),('release-pack-runtime.js','1d7ab72024dc9e87db0d278ba2dbedb88cf73859c2862d95fd688d0c94d8fb6b')]:
                data=self.read(folder/name)
                if SHA(data)!=sha:raise ValueError('Frozen audio adapter changed: '+name)
                self.add_program(name,data=data)
        stability=self.jsn(SRC/'版本兼容与重复安装候选冻结.json')
        for name in ['pack-manager.js','sw.js']:
            expected=next(f['sha256']for f in stability['files']if f['name']==name)
            if SHA((SRC/name).read_bytes())!=expected:raise ValueError('Rerun/freeze candidate update checks after changing '+name)
        for name in PROGRAMS:self.add_program(name,SRC/name)
        self.add_program('icons/icon.svg',SRC/'icon.svg')
        for icon in sorted((SRC/'icons').glob('*.png')):self.add_program('icons/'+icon.name,icon)
        html=self.program['诡镇氛围伴侣.html'].decode('utf-8-sig');html,n=re.subn(r'<a\b[^>]*id="voiceAuditions"[^>]*>.*?</a>','',html,flags=re.S)
        if n!=1:raise ValueError('Expected exactly one development-only audition link')
        if delta:
            for f in delta['runtimeProgramFiles']:
                data=self.read(roots[0]/f['path'])
                if len(data)!=f['size']or SHA(data)!=f['sha256']:raise ValueError('Frozen v7 program mismatch')
                self.add_program(f['path'],data=data)
            anchor='<script src="core-foley-v6.js"></script>'
            if html.count(anchor)!=1 or 'src="core-foley-v7' in html:raise ValueError('Unexpected Foley load order baseline')
            html=html.replace(anchor,anchor+'\n<script src="core-foley-v7-data.js"></script>\n<script src="core-foley-v7.js"></script>',1)
        meta='<meta name="theme-color" content="#161714"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/icon-192.png">'
        early=''.join('<script src="'+name+'"></script>'for name in ['pack-storage.js','durable-session.js','release-payload-policy.js','pack-manager.js'])
        if html.count('<header>')!=1 or html.count('<html lang="zh-CN">')!=1:raise ValueError('Unexpected player HTML structure')
        html=html.replace('<html lang="zh-CN">','<html lang="zh-CN"><head>',1).replace('<header>',meta+early+'</head><body><header>',1)
        late='<link rel="stylesheet" href="release-pack-runtime.css">'+''.join('<script src="'+name+'"></script>'for name in ['release-pack-runtime.js','release-checkpoint.js','release-boot.js'])
        if html.count('</html>')!=1:raise ValueError('Unexpected closing player HTML')
        self.add_program('诡镇氛围伴侣.html',data=html.replace('</html>',late+'</body></html>'))
        graphname='剧情推进图谱/剧情推进审阅.html';graph=self.program[graphname].decode('utf-8-sig');tag='<script src="graph-view.js"></script>'
        if graph.count(tag)!=1:raise ValueError('Unexpected graph entry')
        graph=graph.replace(tag,'<script src="../pack-storage.js"></script><script src="../release-payload-policy.js"></script><script src="../pack-manager.js"></script><script src="../graph-release.js"></script>')
        self.add_program(graphname,data=graph)
        text=self.program['companion-data.js'].decode('utf-8-sig');campaigns=json.loads(text[text.index('=')+1:].strip().rstrip(';'))['campaigns'];catalog={'schemaVersion':1,'runtimeVersion':self.runtime_version,'packs':[]}
        for group,title,campaign,m in [('shared','共用氛围资源','*',shared),('core','狂热之夜','core',core)]:
            m=copy.deepcopy(m);m.update(title=title,status='ready',campaignIds=[campaign]);self.add_program('packs/'+group+'/manifest.json',data=json.dumps(m,ensure_ascii=False,indent=2))
            catalog['packs'].append({'id':group,'title':title,'campaignId':campaign,'campaignIds':[campaign],'manifest':'packs/'+group+'/manifest.json','status':'ready','bytes':sum(f['size']for f in m['files']),'dependencies':m['dependencies']})
        for c in campaigns:
            if c['id']!='core':catalog['packs'].append({'id':c['id'],'title':c['name'],'campaignId':c['id'],'campaignIds':[c['id']],'status':'pending','manifest':None,'dependencies':['shared']})
        config={'schemaVersion':1,'version':1,'runtimeVersion':self.runtime_version,'defaultCampaign':'core','bundledPackIds':['shared','core'],'catalogURL':'packs/catalog.json','packs':catalog['packs'],'snapshotSource':{'coreContentVersion':self.core_version,'activeCoreScenes':92,'allCampaignsComplete':False},'minimumRecommendedIPadOS':'18.4','offlineInstallRequiresHTTPSOrLocalhost':True}
        self.add_program('packs/catalog.json',data=json.dumps(catalog,ensure_ascii=False,indent=2));self.add_program('release-config.json',data=json.dumps(config,ensure_ascii=False,indent=2))
        index=self.program['index.html'].decode('utf-8-sig').replace('v0.1 · 完整播放器框架','v'+self.runtime_version+' · 完整播放器框架');self.add_program('index.html',data=index)
        for name,sha in self.protected.items():
            if SHA(self.program[name])!=sha:raise ValueError('Protected source/rules/voice file changed: '+name)
        # Every local HTML script/stylesheet/diagnostic link must name a program or declared bundled media file.
        declared=set(self.program)|{r['file']['path']for r in self.media}
        for name,data in self.program.items():
            if not name.endswith('.html'):continue
            for ref in re.findall(r'(?:src|href)="([^"]+)"',data.decode('utf-8-sig')):
                if ref.startswith(('http:','https:','#','data:','javascript:','mailto:'))or'?'in ref:continue
                dest=(Path(name).parent/ref).as_posix();parts=[]
                for part in dest.split('/'):
                    if part=='..':
                        if not parts:raise ValueError('HTML local path escaped: '+name)
                        parts.pop()
                    elif part!='.':parts.append(part)
                normalized='/'.join(parts)
                if normalized not in declared:raise ValueError('HTML dependency missing from program/media list: '+name+' -> '+ref)
        self.runtime_files=[{'path':name,'size':len(data),'sha256':SHA(data),'mime':mimetypes.guess_type(name)[0]or'application/octet-stream'}for name,data in sorted(self.program.items())]
        build=SHA(''.join(f['path']+f['sha256']for f in self.runtime_files).encode())[:20]
        self.add_program('runtime-manifest.json',data=json.dumps({'schemaVersion':1,'id':'runtime','packId':'runtime','version':self.runtime_version,'buildId':build,'files':self.runtime_files},ensure_ascii=False,indent=2))
        sw=self.read(SRC/'sw.js').decode('utf-8-sig')
        if sw.count('__BUILD_ID__')!=1:raise ValueError('Worker build placeholder is not unique')
        self.add_program('sw.js',data=sw.replace('__BUILD_ID__',build))
        self.prepared=True
        return {'mode':'preflight-only-no-large-media-read','candidateOutput':str(self.out),'runtimeBuildId':build,'runtimeVersion':self.runtime_version,'coreVersion':self.core_version,'runtimeFiles':len(self.runtime_files),'runtimeBytes':sum(f['size']for f in self.runtime_files),'mediaFiles':len(self.media),'mediaBytes':sum(r['file']['size']for r in self.media),'mediaHashChecked':False,'mediaBytesRead':0,'audioPackAdapter':self.audio_packs,'v7ProgramsIncluded':bool(delta),'deviceCheckIncluded':all(n in self.program for n in ['device-check.html','device-check.js']),'protectedFilesPreserved':self.protected,'inputs':self.inputs,'installedOrPublished':False,'browserQA':False,'portableRuntimeAndArchivesBuilt':False}
    def build(self):
        if not self.prepared:raise ValueError('Complete preflight before building')
        budget=json.loads((ROOT/'语音工作室/资源预算.json').read_text('utf-8'))
        if budget.get('paused'):raise ValueError('Game resource mode: full build deferred; only preflight is allowed')
        if self.out.exists():raise ValueError('Build output already exists; select a fresh candidate directory')
        # Verify every large media body before creating the output. Streaming avoids loading whole media packs.
        for row in self.media:
            h=hashlib.sha256()
            with row['source'].open('rb')as stream:
                for block in iter(lambda:stream.read(1024*1024),b''):h.update(block)
            if h.hexdigest()!=row['file']['sha256']:raise ValueError('Frozen media SHA mismatch: '+row['file']['path'])
        app=self.out/'app';app.mkdir(parents=True)
        state=self.out/'构建状态.json';state.write_text(json.dumps({'state':'building-not-usable','installedOrPublished':False},ensure_ascii=False),'utf-8')
        for name,data in self.program.items():
            target=app/relative(name);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
        for row in self.media:
            target=app/relative(row['file']['path']);target.parent.mkdir(parents=True,exist_ok=True);h=hashlib.sha256();written=0
            with row['source'].open('rb')as source,target.open('wb')as dest:
                for block in iter(lambda:source.read(1024*1024),b''):
                    dest.write(block);h.update(block);written+=len(block)
            if written!=row['file']['size']or h.hexdigest()!=row['file']['sha256']:raise ValueError('Copy bytes changed; partial candidate remains unusable: '+row['file']['path'])
        state.write_text(json.dumps({'state':'static-candidate-await-browser-offline-QA','installedOrPublished':False,'portableRuntimeAndArchivesBuilt':False},ensure_ascii=False),'utf-8')
        return {'status':'static-candidate-built-await-browser-offline-QA','output':str(self.out),'portableRuntimeAndArchivesBuilt':False,'installedOrPublished':False}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',required=True,type=Path);p.add_argument('--runtime-version',default='0.2.0');p.add_argument('--core-version',default='0.1.2',choices=['0.1.1','0.1.2']);p.add_argument('--without-audio-pack-adapter',action='store_true');p.add_argument('--build',action='store_true');p.add_argument('--plan-report',type=Path);a=p.parse_args();planner=Planner(a.out,a.runtime_version,a.core_version,not a.without_audio_pack_adapter);report=planner.prepare()
    if a.build:report['buildResult']=planner.build()
    if a.plan_report:
        target=a.plan_report.resolve()
        if not target.is_relative_to(DEV.resolve()):raise ValueError('Report output must remain in the development packaging folder')
        target.parent.mkdir(parents=True,exist_ok=True);target.write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8')
    print(json.dumps({k:v for k,v in report.items()if k not in ['inputs','protectedFilesPreserved']},ensure_ascii=False))

if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8');main()
