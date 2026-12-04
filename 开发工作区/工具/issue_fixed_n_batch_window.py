"""Issue one explicitly reviewed N batch window; no model load or production start."""
from pathlib import Path
import argparse,datetime,hashlib,importlib.util,json,psutil,subprocess,sys
sys.dont_write_bytecode=True
D=Path(__file__).resolve().parents[1];R=D.parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
ap=argparse.ArgumentParser(allow_abbrev=False)
for name in ['plan','freeze','template','prior-cpu-progress','output']:ap.add_argument('--'+name,type=Path,required=True)
for name in ['plan-sha256','freeze-sha256']:ap.add_argument('--'+name,required=True)
for name in ['bodies','chunks','characters']:ap.add_argument('--'+name,type=int,required=True)
ap.add_argument('--reviewed-source-and-direction',action='store_true');a=ap.parse_args()
assert a.reviewed_source_and_direction,'Caller must actually review this exact source/direction before issuing'
assert a.output.resolve().is_relative_to(D.resolve()) and not a.output.exists()
assert H(a.freeze)==a.freeze_sha256 and H(a.plan)==a.plan_sha256
freeze=J(a.freeze)
if 'members' in freeze:
 assert 'files' not in freeze;frozenRows=freeze['members']
else:
 assert freeze.get('schema')=='two-anonymous-source-quotes-fixed-N-reader-candidate/1';frozenRows=freeze['files']
assert isinstance(frozenRows,list) and frozenRows
for row in frozenRows:
 p=Path(row['path']);p=p if p.is_absolute() else a.freeze.parent/p
 assert H(p)==row['sha256'] and p.stat().st_size==row['bytes']
trustedRunners={
 '373471bb40717b1afdc3ec227fbdb5718275a2eb6bee52e5a9ec3838b59f7718':D/'PTC邪秽B04B05六固定N同核心接续候选-v1/run_fixed_n_batch_scope_v2.py',
 '671c3c270e9cab5f3f28d0af14f433374f479b93d5b9e08316dee65a5cc41a83':D/'PTC邪秽B06前八完整N源候选-v1/run_fixed_n_source_parts.py',
 'a60b5b8116c3d44f795aba76832b158a9fa818f2fa9441989210c6163584efac':D/'PTC邪秽两匿名引述固定N代读候选-v1/run_reader_proxy_n.py',
}
template=J(a.template);runner=trustedRunners[template['runnerSHA256']]
assert H(runner)==template['runnerSHA256']
s=importlib.util.spec_from_file_location('original_scope_N_batch_window',runner);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);owner=m.adapter();owner.budget_gate();q,reg,n=owner.validate(a.plan,a.plan_sha256)
assert (q['counts']['wholeBodies'],q['counts']['naturalChunks'],q['counts']['charactersUTF16'])==(a.bodies,a.chunks,a.characters)
cpu=J(a.prior_cpu_progress);assert cpu['state']=='complete' and cpu['done']==cpu['total'] and not psutil.pid_exists(cpu['pid'])
worker=J(R/'语音工作室/当前语音Worker.json');assert worker['state']=='exited' and not psutil.pid_exists(worker['pid'])
assert not (R/'语音工作室/GPU单任务锁.json').exists() and not (D/'PTC六音体CPU游戏门与原子准入窄后继-v3/six-body-cpu-admission.lease.json').exists()
free=int(subprocess.run(['nvidia-smi','--query-gpu=memory.free','--format=csv,noheader,nounits'],check=True,capture_output=True,text=True).stdout.strip());assert free>=8704
w=J(a.template);assert w['approvedJobs']==owner.stage_keys(q) and w['runnerSHA256']==H(runner) and w['planSHA256']==a.plan_sha256
now=datetime.datetime.now(datetime.timezone.utc)
w.update(issuedUTC=now.isoformat(),expiresUTC=(now+datetime.timedelta(minutes=45)).isoformat(),approvedBy='ROOT',renderAuthorized=True,allowGPU=True,hostInspectionConfirmed=True,voiceWorkerAndLocksChecked=True,singleModelAndNoOtherVoiceWorker=True,observedFreeVRAMMiB=free,previousVoiceProducerPIDs=list(dict.fromkeys([worker['pid'],cpu['pid']])),templateOnlyNotIssued=False,sourceAndDirectionReviewedByROOT=True,issuanceToolSHA256=H(__file__))
assert all(w[k] is False for k in ['registrationAuthorized','APPInstallAuthorized','newReferencesAuthorized'])
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_bytes((json.dumps(w,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
print(json.dumps({'permission':str(a.output),'sha256':H(a.output),'freeVRAMMiB':free,'counts':q['counts'],'modelsLoaded':False},ensure_ascii=False))
