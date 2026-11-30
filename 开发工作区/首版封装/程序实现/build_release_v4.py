"""Candidate build v4: immutable v3 preflight plus reviewed narration-snapshot overlay fix."""
from pathlib import Path
import argparse, hashlib, json, mimetypes, sys
import build_release_v3 as base

class Planner(base.Planner):
    def prepare(self):
        # Never silently rebase a child builder on edited parent source.
        parent=base.DEV/'核心声景增量/v0.1.2/新版构建器候选冻结.json'
        frozen=json.loads(parent.read_text('utf-8'));expected=next(f['sha256']for f in frozen['files']if f['name'].replace('\\','/')=='程序实现/build_release_v3.py')
        if base.SHA(Path(base.__file__).read_bytes())!=expected:raise ValueError('Parent builder source changed; review and freeze a new parent')
        report=super().prepare();folder=base.DEV/'程序适配候选/v4c-配音快照替换';fix=self.jsn(folder/'配音快照修复冻结.json')
        if fix['checks']!=9 or fix['liveChanged']:raise ValueError('Unexpected narration fix evidence')
        for f in fix['implementationFiles']:
            data=self.read(folder/f['name'])
            if base.SHA(data)!=f['sha256']:raise ValueError('Narration fix frozen implementation mismatch')
            if f['name']=='release-payload-policy.js'and data!=self.program[f['name']]:raise ValueError('Narration snapshot patch may not relax payload acceptance')
            self.add_program(f['name'],data=data)
        self.runtime_files=[{'path':name,'size':len(data),'sha256':base.SHA(data),'mime':mimetypes.guess_type(name)[0]or'application/octet-stream'}for name,data in sorted(self.program.items())if name not in ('runtime-manifest.json','sw.js')]
        build=base.SHA(''.join(f['path']+f['sha256']for f in self.runtime_files).encode())[:20]
        self.add_program('runtime-manifest.json',data=json.dumps({'schemaVersion':1,'id':'runtime','packId':'runtime','version':self.runtime_version,'buildId':build,'files':self.runtime_files},ensure_ascii=False,indent=2))
        template=self.read(base.SRC/'sw.js').decode('utf-8-sig')
        if template.count('__BUILD_ID__')!=1:raise ValueError('Unexpected worker template')
        self.add_program('sw.js',data=template.replace('__BUILD_ID__',build))
        report.update(runtimeBuildId=build,runtimeFiles=len(self.runtime_files),runtimeBytes=sum(f['size']for f in self.runtime_files),narrationSnapshotFix=True,parentBuilderSHA256=expected,mapV4bMerged=False)
        return report

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',required=True,type=Path);p.add_argument('--runtime-version',default='0.2.0');p.add_argument('--core-version',default='0.1.2',choices=['0.1.1','0.1.2']);p.add_argument('--build',action='store_true');p.add_argument('--plan-report',type=Path);a=p.parse_args();planner=Planner(a.out,a.runtime_version,a.core_version,True);report=planner.prepare()
    if a.build:report['buildResult']=planner.build()
    if a.plan_report:
        target=a.plan_report.resolve()
        if not target.is_relative_to(base.DEV.resolve()):raise ValueError('Report must remain in packaging development folder')
        target.parent.mkdir(parents=True,exist_ok=True);target.write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8')
    print(json.dumps({k:v for k,v in report.items()if k not in ['inputs','protectedFilesPreserved']},ensure_ascii=False))

if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8');main()
