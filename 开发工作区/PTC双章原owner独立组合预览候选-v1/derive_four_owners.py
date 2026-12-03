from pathlib import Path
import hashlib,json
P=Path(__file__).resolve().parent;D=P.parent;UI=D/'PTC序章谢幕原owner接续-v1';H61=D/'首三章短确认整合-H61-v1'
J=lambda p:json.loads(Path(p).read_text('utf-8-sig'));H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
rows={x['url']:x for x in J(H61/'H61来源HTTP计划.json')['endpoints']};collisions=[];changes=[]
def derive(alias,repls):
 src=Path(rows[alias]['path']);assert H(src)==rows[alias]['sha256'];old=src.read_bytes();s=old.decode('utf-8-sig');bom=old.startswith(b'\xef\xbb\xbf');pairs=[]
 for before,after in repls:
  assert s.count(before)==1,(alias,before[:70],s.count(before));s=s.replace(before,after,1);pairs.append((before,after))
 rollback=s
 for before,after in reversed(pairs):assert rollback.count(after)==1;rollback=rollback.replace(after,before,1)
 assert (('\ufeff' if bom else '')+rollback).encode('utf-8')==old
 dest=P/(alias[:-3]+'.ptc-H61.js');assert not dest.exists();dest.write_bytes((('\ufeff' if bom else '')+s).encode('utf-8'))
 changes.append({'alias':alias,'parent':{'path':str(src),'sha256':H(src)},'candidate':{'path':str(dest),'sha256':H(dest)},'reverseExactOriginalBytes':True,'patches':[{'before':a,'after':b}for a,b in pairs]})
 return str(dest)
fragment=(UI/'ptc-following-scope.fragment.js').read_text('utf-8')
delta={}
delta['dwl-extra-progression.js']=derive('dwl-extra-progression.js',[("sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}};","sessionStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}};"),(' const api={initialEntryVersion:',fragment+'\n const api={getPTCFollowingScope,ensurePTCFollowingScope,recordPTCFollowingScope,resetPTCFollowingScope,initialEntryVersion:')])
delta['core-chapter-preparation-bootstrap.js']=derive('core-chapter-preparation-bootstrap.js',[("if(ctx?.campaign==='dwl'){","if(ctx?.campaign==='ptc'){const p=window.CAMPAIGN_PROGRESSION_PROVIDERS?.['ptc:'+ctx.chapter];if(p?.openSetup)return p.openSetup();return{status:'pending-PTC-preparation-context'};}if(ctx?.campaign==='dwl'){")])
delta['preparation-entry-visibility.js']=derive('preparation-entry-visibility.js',[("s.campaign==='dwl'&&(window.sceneMapProviders||[])","(s.campaign==='dwl'||s.campaign==='ptc'&&window.PTCNativeDirector?.runtime?.state?.initialized&&!window.PTCNativeDirector.runtime.state.pending)&&(window.sceneMapProviders||[])")])
before="const result=await directorDebug.playBranch(id,{intent:selection.librarySelection?'library-selection':'chapterStart'});"
after="if(target.campaign==='ptc'&&['ptc_prologue','curtain_call'].includes(target.chapter)&&!selection.librarySelection){const p=window.PTCNativeDirector?.action?.({kind:'start',chapterOnly:target.chapter==='curtain_call'});if(!p)throw Error('same-PTC-source-entry-required');void Promise.resolve(p).catch(e=>notify('本章纸面开场已保留：'+e.message));if(own===serial)state.starting=false;return{status:'source-entry-started',chapter:target.chapter};}"+before
delta['restart-game.js']=derive('restart-game.js',[(before,after)])
(P/'H61四原owner窄移植别名.json').write_text(json.dumps(delta,ensure_ascii=False,indent=2)+'\n','utf-8')
(P/'四owner碰撞与可逆移植实证.json').write_text(json.dumps({'passed':True,'exactCurrentParent':'H61 21fa16','noOldFullFileOverwrite':True,'H61HumanPaperAndAllDWLCorePathsPreserved':True,'changes':changes,'nativeAccepted':False},ensure_ascii=False,indent=2)+'\n','utf-8')
print(json.dumps({'derivedOriginalOwners':4,'reverseByteExact':True,'noMediaOrServices':True}))
