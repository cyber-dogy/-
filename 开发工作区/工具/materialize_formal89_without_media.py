"""Forward-only formal89 core snapshot; update explicit mutable source, retain immutable88 and all media."""
from pathlib import Path
import argparse,json,hashlib,shutil,os
D=Path(__file__).resolve().parents[1];ROOT=D.parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_bytes());enc=lambda v:(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
def main():
 ap=argparse.ArgumentParser(allow_abbrev=False);ap.add_argument('--transport',type=Path,required=True);ap.add_argument('--transport-sha256',required=True);ap.add_argument('--output',type=Path,required=True);ap.add_argument('--apply',action='store_true');a=ap.parse_args()
 assert H(a.transport)==a.transport_sha256 and a.output.resolve().is_relative_to(D.resolve()) and not a.output.exists()
 current=ROOT/'发行版本/CURRENT.json';before=current.read_bytes();oldC=J(current);assert oldC['version']=='V.20261205.88';oldT=J(oldC['transportPath']);assert H(oldC['transportPath'])==oldC['transportSHA256'];T=J(a.transport);R=J(T['files']['runtime-manifest.json']['path']);assert R['displayVersion']=='V.20261205.89'
 source=ROOT/'核心源码/播放器';release=ROOT/'发行版本/V.20261205.89/核心';assert source.exists()and not release.exists();entries=[]
 for row in R['files']:
  u=row['path'];p=Path(u);assert not p.is_absolute()and'..'not in p.parts
  if p.suffix.lower()not in('.js','.css','.html','.svg'):continue
  r=T['files'][u];assert H(r['path'])==row['sha256'] and Path(r['path']).stat().st_size==row['size']
  target=source/p;assert target.is_file()and H(target)==oldT['files'][u]['sha256'],'Mutable source drift: '+u
  entries.append(dict(url=u,input=r['path'],sha256=r['sha256'],size=r['size'],source=str(target),release=str(release/p)))
 assert len(entries)==390 and sum(r['size']for r in entries)<12*1024*1024
 if not a.apply:print(json.dumps(dict(verifiedOnly=True,codeFiles=len(entries),bytes=sum(r['size']for r in entries),oldVersion=oldC['version'],newVersion='V.20261205.89')));return
 a.output.mkdir(parents=True);(a.output/'CURRENT88.before.json').write_bytes(before)
 for r in entries:
  target=Path(r['release']);target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r['input'],target);assert H(target)==r['sha256']
  mutable=Path(r['source'])
  if H(mutable)!=r['sha256']:shutil.copyfile(target,mutable)
  assert H(mutable)==r['sha256'];T['files'][r['url']]['path']=str(target)
 (source/'README.md').write_text('# 诡镇奇谈 · 当前播放器核心\n\n当前同步版本：V.20261205.89。此目录是可变源码；实际运行代码来自发行版本/V.20261205.89/核心不可变快照，唯一入口由发行版本/CURRENT.json指定。\n\n390份运行JS/CSS/HTML/SVG包含运行必需的剧情、分镜等JS数据。Git继续排除这些数据及配音索引、完整卡文混合文件，只提交纯程序代码。typedbank、大JSON、音图和资源包继续引用G盘原文件，没有复制到核心。\n\n本地主预览子目录只保留旧88制作溯源，已知无法作为完整正式播放器运行，不是当前用户入口，也不纳入当前核心Git提交。历史氛围伴侣85文件与88发行快照原位保留，不能覆盖修改。\n\n后续修改需生成新版本快照、完整核对实际渲染与流程，再更新CURRENT；不直接编辑已发快照。\n',encoding='utf8')
 tp=a.output/'transport-reference.json';tp.write_bytes(enc(T));server=D/'工具/serve_current_release18850.v89.py';assert server.is_file()
 new=dict(version='V.20261205.89',runtimeBuildId=T['runtimeBuildId'],transportPath=str(tp),transportSHA256=H(tp),userEntry='http://127.0.0.1:18850/',userServer=str(server),previousVersionReceipt=str(a.output/'CURRENT88.before.json'),mediaCopied=False)
 assert current.read_bytes()==before,'Concurrent CURRENT change';temp=current.with_suffix('.89.tmp');assert not temp.exists();temp.write_bytes(enc(new));os.replace(temp,current)
 report=dict(passed=True,version=new['version'],runtimeBuildId=T['runtimeBuildId'],transportPath=str(tp),transportSHA256=H(tp),currentSHA256=H(current),codeFiles=len(entries),codeBytes=sum(r['size']for r in entries),entries=entries,old88SnapshotUntouched=True,noTypedBankLargeJSONOrMediaCopied=True,oldPreviewOnlyHistoricalEvidence=True,serviceNotStartedOrStopped=True)
 (a.output/'正式89可变核心与发行快照同步回执.json').write_bytes(enc(report));print(json.dumps({k:v for k,v in report.items()if k!='entries'},ensure_ascii=False))
if __name__=='__main__':main()
