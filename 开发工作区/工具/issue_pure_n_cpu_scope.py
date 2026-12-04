"""Issue exact ROOT CPU scopes for frozen N or explicitly typed actor inputs; no models."""
from pathlib import Path
import argparse,datetime,hashlib,importlib.util,json,os,psutil,sys
ap=argparse.ArgumentParser(allow_abbrev=False)
for key in ['source','template','output']:ap.add_argument('--'+key,type=Path,required=True)
ap.add_argument('--source-sha256',required=True);ap.add_argument('--previous-pid',type=int,action='append',default=[])
ap.add_argument('--typed',action='store_true');ap.add_argument('--reviewed-source-and-proof',action='store_true')
ap.add_argument('--typed-coordinate-v4',action='store_true')
a=ap.parse_args();D=Path(__file__).resolve().parents[1];S=D.parent/'语音工作室'
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();J=lambda p:json.loads(Path(p).read_text('utf-8-sig'))
assert a.reviewed_source_and_proof,'ROOT must actually review exact source/proof before issuance'
assert not a.typed_coordinate_v4 or a.typed
shared=D/('PTC固定演员CPU原渲染坐标守卫窄后继-v4' if a.typed_coordinate_v4 else ('PTC固定N与ICL角色CPU共用类型接续-v2' if a.typed else 'PTC纯N实际批CPU2共用准备与执行-v1'));sys.path.insert(0,str(shared))
if a.typed:
 prepSHA,entrySHA=('c34ffc69062da0d8d367a5eb8329df6d14a220aa91ed67955e51e1ad0d8dbf93','16e8a379cbe923ea7a17ba57daab7c806037fdcf80e3c030ce2dd9b1fb2eefa3')if a.typed_coordinate_v4 else('55a48f01755ed612e1cfa4e901c5fd5c76ff1d48fdb1b7518f343dd86c8fc9b8','cc7e79b15d528ad48a3013d961edc9b26fe65ba459944ccbc51d56074355105e')
 assert H(shared/'prepare_fixed_actor_batch.py')==prepSHA
 assert H(shared/'run_fixed_actor_batch_cpu2.py')==entrySHA
 import prepare_fixed_actor_batch as prep
else:
 assert H(shared/'prepare_pure_n_batch.py')=='bd59e4577d9c80489c794ee5689fb05c4315bd3faac8b72c43c7affad0399a4c'
 import prepare_pure_n_batch as prep
s,rows,N,plan=prep.source(a.source,a.source_sha256)
b=J(S/'资源预算.json');assert not b['gameMode'] and not b['paused'] and b['allowBackgroundModelLoads']
assert all(not psutil.pid_exists(p) for p in a.previous_pid)
worker=J(S/'当前语音Worker.json');assert worker.get('state')=='exited' and not psutil.pid_exists(worker['pid'])
assert not (S/'GPU单任务锁.json').exists()
for process in psutil.process_iter(['pid','name','cmdline']):
 if process.pid==os.getpid() or 'python' not in (process.info['name'] or '').lower():continue
 cmd=' '.join(process.info['cmdline'] or [])
 assert not any(part in cmd for part in ['run_fixed_icl_source_batch','run_fixed_n_source_parts','run_fixed_n_batch','run_fixed_actor_batch_cpu2','run_pure_n_batch_cpu2','run_actual_cpu','render_fifteen_locked_actor_takes']),cmd
assert not (D/'PTC六音体CPU游戏门与原子准入窄后继-v3/six-body-cpu-admission.lease.json').exists()
e=J(a.template);assert e['scopeId']==s['scopeId'] and e['inputSourceSHA256']==a.source_sha256 and e['counts']==s['counts']
if a.typed:assert e['sourceKind']==s['kind'] and e['actualPCMProofSHA256']==s['actualPCMProofSHA256']
else:assert e['ROOTPCMReportSHA256']==s['inputs']['ROOTPCMReport']['sha256']
now=datetime.datetime.now(datetime.timezone.utc)
e.update(approvedBy='ROOT',actualAllProducersExit0=True,actualPCMChecked=True,CPUInputPreparationAuthorized=True,CPUASRExecutionAuthorized=True,templateOnlyNotAuthorization=False,issuedUTC=now.isoformat(),expiresUTC=(now+datetime.timedelta(minutes=40)).isoformat(),hostNoOtherSpeechModelConfirmed=True,CPUThreads=2,GPUUsed=False,priorProducerPIDsActuallyExited=a.previous_pid)
assert not a.output.exists() and a.output.resolve().is_relative_to(D.resolve());a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_bytes((json.dumps(e,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
print(json.dumps(dict(passed=True,scope=str(a.output),scopeSHA256=H(a.output),counts=s['counts'],modelLoaded=False),ensure_ascii=False))
