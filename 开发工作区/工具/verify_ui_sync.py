"""Read-only parity check for the explicitly shared UI subset, never content-pack parity.
Default writes JSON to stdout only. --report is the only optional report write.
"""
from pathlib import Path,PurePosixPath
from html.parser import HTMLParser
import argparse,datetime,hashlib,json,re,sys
ROOT=Path('G:/诡镇奇谈/自建过场')
BASE_FILES=['core-pronunciation-fix.js','core-hotfixes/01108-jia2-v1.wav','framework-version.js','home-guides.js','offline-rules.js','offline-rules.css','mobile-fullscreen.js','mobile-fullscreen.css','cinematic-control-layout.js','cinematic-control-layout.css','title-credit.js','title-credit.css','title-screen.css','rules-reader/reader.html','rules-reader/reader.css','rules-reader/reader.js','rules-reader/books.js','剧情推进图谱/graph-return.js','剧情推进图谱/graph-return.css']
BASE_FILES += ['rules-reader/pages/'+book+'/page-'+str(n).zfill(2)+'.jpg' for book,total in [('learn-zh',16),('reference-zh',32)] for n in range(1,total+1)]
BASE_FILES += ['rules/arkham-lcg-'+name+'.pdf' for name in ['ahc01-learn-to-play-zh-Hant-reprint','ahc01-rules-reference-zh-Hant-reprint','ahc60-learn-to-play-en','ahc60-rules-reference-en']]
COMMON_OPENING_RUNTIME=['dwl-prologue-choice-install.js', 'dwl-prologue-next.css', 'dwl-prologue-next.js', 'dwl-prologue-opening-bootstrap.js', 'dwl-prologue-opening-install.js', 'dwl-prologue-sound-bootstrap.js', 'dwl-prologue-sound-data.js', 'presentation-controls.js', 'prologue-source-soundscape-v2.js', 'restart-game.js', 'scene-map.js', 'source-opening-completion.js', 'source-opening-cursor.js', 'storyboard-runtime.js']
BASE_FILES += COMMON_OPENING_RUNTIME
CORE_20261202_SHARED=['chapter-entry-gates.js', 'chapter-entry-transport.js', 'chapter-preparation-view.css', 'chapter-preparation-view.js', 'core-01105B-literal-clock-data.js', 'core-01105B-literal-clock-install.js', 'core-chapter-preparation-adapter.js', 'core-chapter-preparation-bootstrap.js', 'core-chapter-preparation-data.js', 'core-current-configuration.js', 'core-next-chapter.js', 'core-opening-navigation.js', 'core-progression.js', 'core-prologue-phone-barn-literal-data.js', 'core-prologue-phone-barn-literal-install.js', 'core-torch-opening-literal-data.js', 'core-torch-opening-literal-install.js', 'director-runtime.js', 'durable-session.js', 'dwl-campus-map-provider.js', 'dwl-house-map-provider.js', 'dwl-museum-map-provider.js', 'framework-version.js', 'immersive-controls.js', 'preparation-entry-visibility.css', 'preparation-entry-visibility.js', 'presentation-controls.js', 'progression-ui.js', 'restart-game.js', 'scene-map.js', 'source-opening-cursor.js', 'storyboard-runtime.js', 'study-quiet-policy.js', 'table-state-facts.js', 'title-screen.js']
BASE_FILES += CORE_20261202_SHARED
REGEX_PREFIX={'','(','[','{',',',':',';','=','!','~','?','&','|','+','-','*','%','^','<','>','return','throw','case','yield','await','void','typeof','delete','in','of','instanceof'}
def lex_js(source,start=0,stop=None):
    """Lex without executing JS. Ignore strings/comments/regex/templates while balancing code.
    This supports the present classic function declaration; ambiguous or incomplete syntax fails closed.
    """
    tokens=[];i=start;depth=0;previous='';length=len(source)
    def literal(quote,at):
        j=at+1
        while j<length:
            if source[j]=='\\':j+=2;continue
            if source[j]==quote:return j+1
            if source[j]in '\r\n':raise ValueError('Unterminated quoted JS literal')
            j+=1
        raise ValueError('Unterminated quoted JS literal')
    def template(at):
        j=at+1
        while j<length:
            if source[j]=='\\':j+=2;continue
            if source[j]=='`':return j+1
            if source.startswith('${',j):_,j=lex_js(source,j+2,'}');continue
            j+=1
        raise ValueError('Unterminated JS template')
    while i<length:
        c=source[i]
        if c.isspace():i+=1;continue
        if source.startswith('//',i):
            end=source.find('\n',i+2);i=length if end<0 else end+1;continue
        if source.startswith('/*',i):
            end=source.find('*/',i+2)
            if end<0:raise ValueError('Unterminated JS comment')
            i=end+2;continue
        begin=i
        if c in "'\"":i=literal(c,i);value='LITERAL'
        elif c=='`':i=template(i);value='LITERAL'
        elif c=='/' and previous in REGEX_PREFIX:
            i+=1;in_class=False
            while i<length:
                if source[i]=='\\':i+=2;continue
                if source[i]in '\r\n':raise ValueError('Unterminated JS regex')
                if source[i]=='[':in_class=True
                elif source[i]==']':in_class=False
                elif source[i]=='/' and not in_class:break
                i+=1
            if i>=length:raise ValueError('Unterminated JS regex')
            i+=1
            while i<length and source[i].isalpha():i+=1
            value='REGEX'
        elif c.isalnum() or c in '_$':
            i+=1
            while i<length and (source[i].isalnum()or source[i]in '_$'):i+=1
            value=source[begin:i]
        else:
            if stop and c==stop and depth==0:return tokens,i+1
            if c=='{':depth+=1
            elif c=='}':depth-=1
            i+=1;value=c
        tokens.append((value,begin,i));previous=value
    if stop:raise ValueError('Unclosed JS template interpolation')
    return tokens,i

def extract_function(source,name='guide'):
    tokens,_=lex_js(source);matches=[]
    for index,token in enumerate(tokens):
        if token[0]!='function':continue
        j=index+1
        if j<len(tokens)and tokens[j][0]=='*':j+=1
        if j+1>=len(tokens)or tokens[j][0]!=name or tokens[j+1][0]!='(':continue
        j+=1;level=0
        while j<len(tokens):
            level+=tokens[j][0]=='(';level-=tokens[j][0]==')'
            if level==0:break
            j+=1
        j+=1
        if j>=len(tokens)or tokens[j][0]!='{':raise ValueError('Function body not found: '+name)
        level=0
        for k in range(j,len(tokens)):
            level+=tokens[k][0]=='{';level-=tokens[k][0]=='}'
            if level==0:
                matches.append(source[token[1]:tokens[k][2]]);break
        else:raise ValueError('Unclosed function: '+name)
    if len(matches)!=1:raise ValueError('Expected one named function '+name+', got '+str(len(matches)))
    return matches[0]

class References(HTMLParser):
    def __init__(self):super().__init__();self.scripts=[];self.styles=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=='script'and attrs.get('src'):self.scripts.append(attrs['src'])
        if tag=='link'and attrs.get('rel')=='stylesheet':self.styles.append(attrs.get('href',''))

def snapshot(path):
    try:
        before=path.stat();data=path.read_bytes();after=path.stat()
        stable=(before.st_size,before.st_mtime_ns,before.st_ino)==(after.st_size,after.st_mtime_ns,after.st_ino)
        return {'exists':True,'size':len(data),'sha256':hashlib.sha256(data).hexdigest(),'stableRead':stable},data
    except FileNotFoundError:return {'exists':False,'stableRead':True},None

def font_dependencies(root):
    names=set();errors=[]
    for name in ['title-credit.css','title-screen.css']:
        p=root/name
        if not p.is_file():continue
        for match in re.finditer(r'url\(\s*[\'\"]?([^\s)\'\"]+)',p.read_text('utf-8-sig')):
            value=match.group(1)
            if '/fonts/'not in value:continue
            path=PurePosixPath(value)
            if path.is_absolute()or'..'in path.parts or':'in value or'\\'in value:errors.append('Unsafe font URL in '+name+': '+value)
            else:names.add(path.as_posix())
    return names,errors

def parse_update_marker(data,name):
    """Parse one JSON assignment without executing JS; reject ambiguous/duplicate/non-JSON payloads."""
    source=data.decode('utf-8-sig');match=re.fullmatch(r'\s*window\.'+re.escape(name)+r'\s*=\s*(\{.*\})\s*;\s*',source,re.S)
    if not match:raise ValueError('Expected one window.'+name+' JSON assignment')
    def unique_pairs(pairs):
        value={}
        for key,item in pairs:
            if key in value:raise ValueError('Duplicate JSON key: '+key)
            value[key]=item
        return value
    def invalid_constant(value):raise ValueError('Non-JSON constant: '+value)
    value=json.loads(match[1],object_pairs_hook=unique_pairs,parse_constant=invalid_constant)
    if not isinstance(value,dict)or not isinstance(value.get('id'),str)or not value['id']:raise ValueError('Marker payload requires a nonempty string id')
    return value


def verify_update_markers(app,pwa):
    """Separate semantic check; never changes the existing shared-UI file set or writes compared trees."""
    issues=[];endpoints={};unstable=False;canonical=lambda value:json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)
    names={'player-build.js':'PLAYER_BUILD','player-version.js':'PLAYER_AVAILABLE_BUILD'}
    for label,root in [('APP',Path(app)),('PWA',Path(pwa))]:
        markers={}
        for filename,variable in names.items():
            info,data=snapshot(root/filename);unstable|=not info['stableRead'];row={'file':info,'variable':variable,'payload':None}
            if not info['exists']:issues.append('Update marker missing: '+label+' '+filename)
            elif not info['stableRead']:issues.append('Update marker unstable: '+label+' '+filename)
            if data is not None:
                try:row['payload']=parse_update_marker(data,variable)
                except (ValueError,UnicodeError)as error:row['parseError']=str(error);issues.append('Update marker format: '+label+' '+filename+': '+str(error))
            markers[filename]=row
        valid=all(row['payload']is not None for row in markers.values());equal=valid and len({canonical(row['payload'])for row in markers.values()})==1
        if valid and not equal:
            same_id=len({row['payload']['id']for row in markers.values()})==1
            issues.append('Update marker payload mismatch within '+label+(' (same id, metadata differs)'if same_id else ''))
        endpoints[label]={'completePayloadEqual':equal,'markers':markers}
    all_valid=all(row['payload']is not None for endpoint in endpoints.values()for row in endpoint['markers'].values())
    cross_equal=all_valid and all(canonical(endpoints['APP']['markers'][name]['payload'])==canonical(endpoints['PWA']['markers'][name]['payload'])for name in names)
    if all_valid and not cross_equal:issues.append('Update marker payload mismatch across APP/PWA')
    manifest_info,data=snapshot(Path(pwa)/'runtime-manifest.json');unstable|=not manifest_info['stableRead'];bindings=[];manifest={'file':manifest_info,'bindings':bindings}
    if not manifest_info['exists']:issues.append('PWA runtime manifest missing for update-marker binding')
    elif not manifest_info['stableRead']:issues.append('PWA runtime manifest unstable for update-marker binding')
    if data is not None:
        try:
            value=json.loads(data.decode('utf-8-sig'))
            if not isinstance(value,dict)or not isinstance(value.get('files'),list):raise ValueError('Expected manifest files array')
            manifest.update(buildId=value.get('buildId'),displayVersion=value.get('displayVersion'))
            for name in names:
                matches=[row for row in value['files']if isinstance(row,dict)and row.get('path')==name];actual=endpoints['PWA']['markers'][name]['file'];ok=len(matches)==1 and actual['exists']and actual['stableRead']and type(matches[0].get('size'))is int and matches[0]['size']==actual['size']and matches[0].get('sha256')==actual['sha256']
                bindings.append({'path':name,'entryCount':len(matches),'matchActualSizeAndSHA256':ok})
                if not ok:issues.append('PWA runtime manifest update-marker binding missing/duplicate/hash-size mismatch: '+name)
        except (ValueError,UnicodeError)as error:manifest['parseError']=str(error);issues.append('PWA runtime manifest format for update markers: '+str(error))
    return {'ok':not issues,'method':'nonexecuting JSON assignment parse; complete typed canonical payload equality within and across endpoints; actual PWA marker size/SHA256 binding','endpoints':endpoints,'crossEndpointPayloadEqual':cross_equal,'runtimeManifest':manifest,'concurrentChangeObserved':unstable,'writesToAPPOrPWA':False,'issues':issues}


# Closed, read-only representation bridge for one formerly standalone shared JSON step.
TYPED_SOUND_SLOT='dwl-prologue-sound-data.js'
TYPED_SOUND_GLOBAL='DWLPrologueSoundBootstrapData'
TYPED_SOUND_PROFILE='dwl-native-h82display-f05c4b5074e2/1'
# Fail closed if the real loader protocol changes; review its semantics before updating these pins.
TYPED_SOUND_PROTOCOL={
 'native-entry-response.js':'cd30b7bd981042de9377cd5e3a584e459555da2bfbdfbe19183728515f05489f',
 'native-pack-data-policy.js':'d2e84d975df248e3d3465f1d015d5e8b487f0350492b1c93e96b82a84e556c8a',
 'dwl-native-data-apply.js':'e7dbb978efb8505a5cfd0cf73b3a4dca356075e47e829868b0eb7ddfa12e16f7',
 'dwl-prologue-sound-bootstrap.js':'c9588fa10bdd2d4541521df83c651b7f5722b8228e47fdcc5b1d13b1617f7161'}
_TYPED_BANK_CACHE={}
_TYPED_BANK_READS=0

def _typed_json(data):
    def pairs(items):
        out={}
        for key,value in items:
            if key in out:raise ValueError('Duplicate JSON key: '+key)
            if key in ('__proto__','prototype','constructor'):raise ValueError('Reserved native-data key: '+key)
            out[key]=value
        return out
    def constant(value):raise ValueError('Non-JSON number: '+value)
    return json.loads(data.decode('utf-8-sig'),object_pairs_hook=pairs,parse_constant=constant)

def _typed_canonical(value):
    return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)

def _typed_relative(value):
    if not isinstance(value,str)or not value or '\\'in value or ':'in value:raise ValueError('Unsafe typed-bank path')
    p=PurePosixPath(value)
    if p.is_absolute()or'..'in p.parts or p.as_posix()!=value:raise ValueError('Unsafe typed-bank path')
    return value

def _typed_bank(path):
    """Read/hash/parse each stable physical file once per process; retain only this step and owner metadata."""
    global _TYPED_BANK_READS
    path=Path(path).resolve();stat=path.stat();key=(stat.st_dev,stat.st_ino,stat.st_size,stat.st_mtime_ns)
    if key in _TYPED_BANK_CACHE:
        return _TYPED_BANK_CACHE[key]
    info,data=snapshot(path);_TYPED_BANK_READS+=1
    if not info['exists']or not info['stableRead']:raise ValueError('Typed bank missing/unstable')
    after=path.stat()
    if key!=(after.st_dev,after.st_ino,after.st_size,after.st_mtime_ns):raise ValueError('Typed bank changed before cache commit')
    value=_typed_json(data)
    if not isinstance(value,dict)or type(value.get('schemaVersion'))is not int or value['schemaVersion']!=1 or value.get('packId')!='dwl' or not isinstance(value.get('steps'),dict):raise ValueError('Typed bank schema/pack/steps mismatch')
    owners={}
    for alias,step in value['steps'].items():
        if not isinstance(step,dict)or not isinstance(step.get('globals'),dict):raise ValueError('Typed bank step/global shape mismatch')
        owners[alias]={'mode':step.get('mode'),'globals':sorted(step['globals'])}
    step=value['steps'].get(TYPED_SOUND_SLOT)
    if not isinstance(step,dict)or step.get('mode')!='assign-exact' or set(step.get('globals',{}))!={TYPED_SOUND_GLOBAL}:raise ValueError('Typed bank sound slot mode/global mismatch')
    definition=step['globals'][TYPED_SOUND_GLOBAL]
    if not isinstance(definition,dict)or not isinstance(definition.get('catalog'),dict)or not isinstance(definition.get('aliases'),list)or any(not isinstance(definition.get(k),str)or not definition[k]for k in ['openingSourceFieldSHA256','openingTrackSetFingerprint']):raise ValueError('Typed sound definition consumer shape mismatch')
    canonical=_typed_canonical(definition)
    result={'file':info,'bankSchemaVersion':value['schemaVersion'],'packId':value['packId'],'buildId':value.get('buildId'),'owners':owners,'definitionCanonical':canonical,'definitionSHA256':hashlib.sha256(canonical.encode()).hexdigest(),'definitionKeys':sorted(definition)}
    _TYPED_BANK_CACHE[key]=result
    return result

def verify_typed_sound_step(dev,pwa,dev_bank=None,pwa_bank=None):
    """Both legacy files must be absent. Bind real registration, loader, manifest and actual JSON definition."""
    endpoints={};issues=[];unstable=False;reads_before=_TYPED_BANK_READS
    for label,root,bank_path in [('dev',Path(dev),dev_bank),('installed',Path(pwa),pwa_bank)]:
        row={};endpoints[label]=row
        try:
            if (root/TYPED_SOUND_SLOT).exists():raise ValueError('Typed fallback requires both legacy JS files absent')
            runtime_info,runtime_raw=snapshot(root/'runtime-manifest.json')
            if not runtime_info['exists']or not runtime_info['stableRead']:raise ValueError('Typed runtime manifest missing/unstable')
            runtime=_typed_json(runtime_raw)
            if not isinstance(runtime,dict)or not isinstance(runtime.get('files'),list):raise ValueError('Typed runtime manifest shape mismatch')
            def bound(name):
                nonlocal unstable
                info,data=snapshot(root/_typed_relative(name));unstable|=not info['stableRead']
                entries=[f for f in runtime['files']if isinstance(f,dict)and f.get('path')==name]
                if len(entries)!=1 or not info['exists']or not info['stableRead']or type(entries[0].get('size'))is not int or entries[0]['size']!=info['size']or entries[0].get('sha256')!=info['sha256']:raise ValueError('Typed runtime binding missing/duplicate/hash-size: '+name)
                return info,data
            protocol={}
            for name,expected in TYPED_SOUND_PROTOCOL.items():
                info,_=bound(name)
                if info['sha256']!=expected:raise ValueError('Typed loader protocol requires source review: '+name)
                protocol[name]=info['sha256']
            _,profile_raw=bound('dwl-native-profile.js');profile=parse_update_marker(profile_raw,'DWL_NATIVE_DATA_PROFILE')
            if type(profile.get('schemaVersion'))is not int or profile['schemaVersion']!=1 or profile.get('id')!=TYPED_SOUND_PROFILE or profile.get('campaignId')!='dwl' or not isinstance(profile.get('steps'),dict):raise ValueError('Typed profile schema/id/campaign mismatch')
            expected=profile['steps'].get(TYPED_SOUND_SLOT)
            if expected!={'mode':'assign-exact','globals':[TYPED_SOUND_GLOBAL]}:raise ValueError('Typed profile sound slot mode/global mismatch')
            _,plan_raw=bound('native-framework-load-plan.json');plan=_typed_json(plan_raw)
            _,template_raw=bound('native-player-template.html');refs=References();refs.feed(template_raw.decode('utf-8-sig'))
            if type(plan.get('schemaVersion'))is not int or plan['schemaVersion']!=1 or plan.get('packId')!='dwl' or not isinstance(plan.get('scriptOrder'),list)or refs.scripts!=plan['scriptOrder']or refs.scripts.count(TYPED_SOUND_SLOT)!=1 or refs.scripts.count('dwl-prologue-sound-bootstrap.js')!=1 or refs.scripts.index(TYPED_SOUND_SLOT)>=refs.scripts.index('dwl-prologue-sound-bootstrap.js'):raise ValueError('Typed original loader/plan slot order mismatch')
            _,catalog_raw=bound('packs/catalog.json');catalog=_typed_json(catalog_raw);packs=[x for x in catalog.get('packs',[])if isinstance(x,dict)and x.get('id')=='dwl']
            if len(packs)!=1 or packs[0].get('status')!='ready':raise ValueError('Typed selected DWL catalog entry mismatch')
            manifest_name=_typed_relative(packs[0].get('manifest'));manifest_info,manifest_raw=bound(manifest_name);manifest=_typed_json(manifest_raw);descriptor=manifest.get('nativeData')
            if (manifest.get('id')or manifest.get('packId'))!='dwl' or manifest.get('status')!='ready'or not isinstance(descriptor,dict)or type(descriptor.get('schemaVersion'))is not int or descriptor['schemaVersion']!=1 or descriptor.get('profileId')!=profile['id']or not isinstance(descriptor.get('buildId'),str)or not descriptor['buildId']:raise ValueError('Typed selected manifest descriptor/profile mismatch')
            relative=_typed_relative(descriptor.get('path'))
            if not relative.endswith('.json')or type(descriptor.get('size'))is not int or descriptor['size']<=0 or not re.fullmatch('[0-9a-f]{64}',str(descriptor.get('sha256',''))):raise ValueError('Typed bank descriptor path/size/SHA mismatch')
            matches=[x for x in manifest.get('files',[])if isinstance(x,dict)and x.get('path')==relative]
            if len(matches)!=1 or matches[0].get('size')!=descriptor['size']or matches[0].get('sha256')!=descriptor['sha256']:raise ValueError('Typed selected manifest bank file binding mismatch')
            if plan.get('nativeData',{}).get('path')!=relative:raise ValueError('Typed plan source-lineage bank path mismatch')
            bank=_typed_bank(bank_path if bank_path is not None else root/relative)
            if bank['file']['size']!=descriptor['size']or bank['file']['sha256']!=descriptor['sha256']or bank['buildId']!=descriptor['buildId']:raise ValueError('Actual typed bank byte identity/build mismatch')
            expected_owners={}
            for alias,item in profile['steps'].items():
                if not isinstance(item,dict)or not isinstance(item.get('globals'),list):raise ValueError('Typed profile owner shape mismatch')
                expected_owners[alias]={'mode':item.get('mode'),'globals':sorted(item['globals'])}
            if bank['owners']!=expected_owners:raise ValueError('Typed bank/profile owner registry mismatch')
            row.update(ok=True,profileId=profile['id'],bankIdentity={k:descriptor[k]for k in ['schemaVersion','profileId','path','size','sha256','buildId']},actualBankFile=bank['file'],definitionSHA256=bank['definitionSHA256'],definitionKeys=bank['definitionKeys'],slotMode='assign-exact',globalName=TYPED_SOUND_GLOBAL,originalSlotCount=refs.scripts.count(TYPED_SOUND_SLOT),protocol=protocol,selectedManifest={'path':manifest_name,**manifest_info},planNativeDataUsedForPathOnlySourceLineage=True)
        except (OSError,ValueError,TypeError,KeyError,UnicodeError)as error:
            row.update(ok=False,error=str(error));issues.append(label+' typed sound step: '+str(error))
    if all(row.get('ok')for row in endpoints.values()):
        a,b=endpoints.values()
        if a['bankIdentity']!=b['bankIdentity']:issues.append('Typed selected bank identities differ across endpoints')
        if a['definitionSHA256']!=b['definitionSHA256']:issues.append('Typed sound definitions differ across endpoints')
    return {'ok':not issues,'slot':TYPED_SOUND_SLOT,'representation':'verified-assign-exact-typed-bank','endpoints':endpoints,'issues':issues,'concurrentChangeObserved':unstable,'actualBankReadsThisCall':_TYPED_BANK_READS-reads_before,'writesToAPPOrPWA':False,'wholeContentPackParityClaimed':False}


def verify(dev,pwa,reference=None,dev_native_bank=None,pwa_native_bank=None):
    dev=Path(dev).resolve();pwa=Path(pwa).resolve();files=set(BASE_FILES);issues=[]
    for root in [dev,pwa]:
        extra,errors=font_dependencies(root);files.update(extra);issues.extend(errors)
        font_root=root/'title-assets/fonts'
        files.update(p.relative_to(root).as_posix()for p in font_root.rglob('*')if p.is_file())
    rows=[];unstable=False;typed_sound=None
    for name in sorted(files):
        a,_=snapshot(dev/name);b,_=snapshot(pwa/name);ok=a['exists']and b['exists']and a['sha256']==b['sha256']and a['size']==b['size']and a['stableRead']and b['stableRead'];unstable|=not(a['stableRead']and b['stableRead'])
        if name==TYPED_SOUND_SLOT and not a['exists']and not b['exists']:
            typed_sound=verify_typed_sound_step(dev,pwa,dev_native_bank,pwa_native_bank);ok=typed_sound['ok'];issues.extend(typed_sound['issues']);unstable|=typed_sound['concurrentChangeObserved']
        rows.append({'path':name,'equal':ok,'dev':a,'installed':b,**({'typedBankComparison':typed_sound}if name==TYPED_SOUND_SLOT and typed_sound is not None else {})})
        if not ok:issues.append('Shared file missing/different/unstable: '+name)
    functions={}
    for label,root in [('dev',dev),('installed',pwa)]:
        try:
            raw,data=snapshot(root/'title-screen.js');source=data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n');body=extract_function(source);functions[label]={'sha256':hashlib.sha256(body.encode()).hexdigest(),'characters':len(body),'method':'lexical balanced function declaration, not neighbouring-function slicing','wholeFileCompared':False};unstable|=not raw['stableRead']
        except (ValueError,OSError)as error:issues.append(label+' guide extraction: '+str(error));functions[label]={'error':str(error)}
    guide_equal=all('sha256'in functions.get(key,{})for key in ['dev','installed'])and functions['dev']['sha256']==functions['installed']['sha256']
    if not guide_equal:issues.append('title-screen.js guide() differs or cannot be extracted')
    refs=[]
    for label,root,entry,after in [('dev',dev,'诡镇氛围伴侣.html','title-screen.js'),('installed-player',pwa,'诡镇氛围伴侣.html','title-screen.js'),('installed-home',pwa,'index.html','home.js')]:
        try:
            parser=References();parser.feed((root/entry).read_text('utf-8-sig'));ok=parser.scripts.count('title-credit.js')==1 and parser.styles.count('title-credit.css')==1 and after in parser.scripts and parser.scripts.index('title-credit.js')>parser.scripts.index(after)
            if label!='installed-home':ok=ok and parser.scripts.count('offline-rules.js')==1 and parser.scripts.index('offline-rules.js')<parser.scripts.index('title-screen.js')
            if label!='installed-home':ok=ok and parser.scripts.count('core-pronunciation-fix.js')==1
            ok=ok and parser.scripts.count('framework-version.js')==1 and parser.scripts.index('framework-version.js')<parser.scripts.index('title-credit.js')
            refs.append({'entry':label,'creditScriptExactlyOnceAfter':after,'creditStyleExactlyOnce':True,'pass':ok})
            if not ok:issues.append(label+' credit/reader references missing, duplicate or out of order')
        except (OSError,ValueError)as error:issues.append(label+' refs: '+str(error))
    for label,root in [('dev',dev),('installed',pwa)]:
        try:
            parser=References();parser.feed((root/'剧情推进图谱/剧情推进审阅.html').read_text('utf-8-sig'));ok=parser.scripts.count('graph-return.js')==1 and parser.styles.count('graph-return.css')==1
            refs.append({'entry':label+'-graph','graphReturnScriptExactlyOnce':parser.scripts.count('graph-return.js')==1,'graphReturnStyleExactlyOnce':parser.styles.count('graph-return.css')==1,'pass':ok})
            if not ok:issues.append(label+' graph-return references missing or duplicated')
        except OSError as error:issues.append(label+' graph-return entry: '+str(error))
    for label,root in [('dev',dev),('installed',pwa)]:
        parser=References();parser.feed((root/'诡镇氛围伴侣.html').read_text('utf-8-sig'))
        ok=parser.scripts.count('source-opening-cursor.js')==1 and parser.scripts.count('source-opening-completion.js')==1 and parser.scripts.index('source-opening-cursor.js')<parser.scripts.index('storyboard-runtime.js')
        refs.append({'entry':label+'-shared-opening-libraries','pass':ok,'DWLPlayableClaimed':False})
        if not ok:issues.append(label+' shared opening library order missing or duplicate')
    readers={}
    expected={n for n in files if n.startswith('rules-reader/')}
    for label,root in [('dev',dev),('installed',pwa)]:
        actual={p.relative_to(root).as_posix()for p in (root/'rules-reader').rglob('*')if p.is_file()};readers[label]={'missing':sorted(expected-actual),'extraNotCompared':sorted(actual-expected),'expectedPageImages':48}
        if expected-actual:issues.append(label+' reader is incomplete')
    update_markers=verify_update_markers(dev,pwa);issues.extend(update_markers['issues']);unstable|=update_markers['concurrentChangeObserved']
    ref_info=None
    if reference and Path(reference).is_file():
        try:
            data=json.loads(Path(reference).read_text('utf-8-sig'));listed={r['path']for r in data.get('sharedFiles',[])};ref_info={'path':str(reference),'usedAsHistoricalNameReferenceOnly':True,'referenceBuildId':data.get('buildId'),'referenceHashesNotUsedAsCurrentTruth':True,'fixedRequiredPathsNotInReference':sorted(files-listed),'referencePathsOutsideCurrentScope':sorted(listed-files)}
        except (OSError,ValueError,TypeError,KeyError)as error:ref_info={'error':str(error)}
    return {'ok':not issues,'checkedAt':datetime.datetime.now().astimezone().isoformat(),'mode':'read-only shared UI parity','devApp':str(dev),'installedPWA':str(pwa),'scope':'Only explicitly listed shared opening framework/runtime code plus shared UI scripts/styles/all actual title-assets/fonts files, the two explicitly listed core pronunciation hotfix files, 48 original page images, four rule PDFs, graph-return scripts/styles/refs, guide() and signature/reader HTML refs, plus parsed update-marker payload closure and PWA manifest bindings for both marker files. This is NOT all assets/content-pack/campaign parity.','excluded':['whole title-screen.js campaign/start logic','content packs/audio/images/models','pack compatibility and game saves','browser cache/device installed build','actual visual/native browser QA'],'wholeContentPackParityClaimed':False,'writesToAPPOrPWA':False,'comparisonFiles':len(files),'files':rows,'typedSoundStep':typed_sound,'guideFunction':{'equal':guide_equal,**functions},'entryReferences':refs,'readerInventory':readers,'updateMarkerClosure':update_markers,'concurrentChangeObserved':unstable,'reference':ref_info,'issues':issues}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--dev-app',type=Path,default=ROOT/'氛围伴侣');parser.add_argument('--pwa-app',type=Path,default=ROOT/'交付版本/诡镇氛围伴侣-PWA-v0.1/app');parser.add_argument('--dev-native-bank',type=Path,help='Explicit local selected DWL bank; exact manifest size/SHA/build required');parser.add_argument('--pwa-native-bank',type=Path,help='Explicit local selected DWL bank; exact manifest size/SHA/build required');parser.add_argument('--reference',type=Path,default=ROOT/'开发工作区/开始界面重整/PWA运行时集成-v6-署名与同步/本地与安装版共同文件核验.json');parser.add_argument('--report',type=Path,help='Optional explicit JSON report; default stdout only');args=parser.parse_args();report=verify(args.dev_app,args.pwa_app,args.reference,args.dev_native_bank,args.pwa_native_bank);raw=json.dumps(report,ensure_ascii=False,indent=2)+'\n'
    if args.report:
        report_path=args.report.resolve()
        if report_path.is_relative_to(args.dev_app.resolve())or report_path.is_relative_to(args.pwa_app.resolve()):parser.error('Report must be outside compared APP/PWA trees')
        report_path.parent.mkdir(parents=True,exist_ok=True);report_path.write_text(raw,encoding='utf-8')
    print(raw,end='');return 0 if report['ok']else 1
if __name__=='__main__':
    try:sys.exit(main())
    except (OSError,ValueError)as error:print(json.dumps({'ok':False,'error':str(error),'mode':'read-only'},ensure_ascii=False));sys.exit(2)

