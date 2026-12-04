"""Issue a fresh exact Base-ICL batch grant after ROOT source and host review; no models."""
from pathlib import Path
import argparse,datetime,hashlib,importlib.util,json,psutil,subprocess
D=Path(__file__).resolve().parents[1];S=D.parent/'语音工作室'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
ap=argparse.ArgumentParser(allow_abbrev=False)
for key in ['review','freeze','permit-template','window-template','prior-cpu-progress','output']:ap.add_argument('--'+key,type=Path,required=True)
ap.add_argument('--review-sha256',required=True);ap.add_argument('--freeze-sha256',required=True);ap.add_argument('--reviewed-source-and-direction',action='store_true');a=ap.parse_args()
assert a.reviewed_source_and_direction and H(a.review)==a.review_sha256 and H(a.freeze)==a.freeze_sha256
for row in J(a.freeze)['members']:assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes']
v=J(a.review);runner=Path(v['runnerPath']);assert v['runnerSHA256'] in {'7797d4ad2c5cbc98acc85bc3e13575b0351d790b52bade723946754f05a97273','c4e10e580952d750269fb0ae7cf34ac50ec0a037d62083f57b7f391d634d09ce'} and H(runner)==v['runnerSHA256'] and runner.resolve().is_relative_to(D.resolve())
spec=importlib.util.spec_from_file_location('root_reviewed_fixed_icl_batch',runner);outer=importlib.util.module_from_spec(spec);spec.loader.exec_module(outer)
m=outer if hasattr(outer,'validate_plan') else outer.adapter()
m.M=m.adapter();m.M.PLAN=Path(v['planPath']);m.M.PLAN_SHA=v['planSHA256'];q,jobs,reg,profiles=m.validate_plan();m.budget_gate()
bpath=Path(v['bindingPath']);assert H(bpath)==v['bindingSHA256'];m.validate_binding(q,jobs,reg,profiles,J(bpath));assert q['counts']==v['counts']
cpu=J(a.prior_cpu_progress);assert cpu['state']=='complete' and cpu['done']==cpu['total'] and not psutil.pid_exists(cpu['pid'])
worker=J(S/'当前语音Worker.json');assert worker['state']=='exited' and not psutil.pid_exists(worker['pid'])
assert not (D/'PTC六音体CPU游戏门与原子准入窄后继-v3/six-body-cpu-admission.lease.json').exists()
helper=m.M.safety(q);check=helper.check_safety(5.5);assert check['passed'],check
free=int(subprocess.check_output(['nvidia-smi','--query-gpu=memory.free','--format=csv,noheader,nounits'],text=True).strip());assert free>=8704
out=a.output.resolve();assert out.is_relative_to(D.resolve());out.mkdir(parents=True,exist_ok=False)
def save(name,obj):
 p=out/name;p.write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode());return p
permit=J(a.permit_template);permit.update(approvedBy='ROOT',renderAuthorized=True,templateOnlyNotIssued=False,sourceAndDirectionReviewedByROOT=True)
pp=save('ROOT精确Base对白技术许可.json',permit);m.validate_permit(q,H(bpath),pp,H(pp))
now=datetime.datetime.now(datetime.timezone.utc);w=J(a.window_template);w.update(approvedBy='ROOT',allowGPU=True,issuedUTC=now.isoformat(),expiresUTC=(now+datetime.timedelta(minutes=45)).isoformat(),hostInspectionConfirmed=True,voiceWorkerAndLocksChecked=True,singleModelAndNoOtherVoiceWorker=True,ROOTBaseBatchPermitSHA256=H(pp),observedFreeVRAMMiB=free,previousVoiceProducerPIDs=list(dict.fromkeys([worker['pid'],cpu['pid']])),templateOnlyNotIssued=False)
wp=save('ROOT实际Base对白宿主窗口.json',w);m.host_gate(q,H(bpath),H(pp),wp,H(wp),True)
args=[str(runner),'--plan',str(m.M.PLAN),'--plan-sha256',m.M.PLAN_SHA,'--execute','--bindings',str(bpath),'--bindings-sha256',H(bpath),'--permission',str(pp),'--permission-sha256',H(pp),'--host-preflight',str(wp),'--host-preflight-sha256',H(wp)]
save('实际执行参数.json',args);report=save('ROOT准录前实际源与宿主核.json',dict(passed=True,counts=q['counts'],reviewSHA256=H(a.review),freezeSHA256=H(a.freeze),safety=check,freeVRAMMiB=free,permitSHA256=H(pp),windowSHA256=H(wp),APPInstalled=False,artisticListeningPassed=False))
print(json.dumps(dict(passed=True,counts=q['counts'],reportSHA256=H(report),modelLoaded=False),ensure_ascii=False))
