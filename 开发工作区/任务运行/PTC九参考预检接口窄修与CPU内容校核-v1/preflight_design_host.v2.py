"""Read-only preflight successor; defaults to interface/model checks, never launches GPU."""
from pathlib import Path
import argparse, datetime, hashlib, importlib.util, inspect, json, sys

D = Path(r'G:/诡镇奇谈/自建过场/开发工作区')
P = Path(__file__).resolve().parent
A = D/'PTC往昔回响九中性参考与ICL适配-v1'
ORIGINAL = D/'任务运行/PTC九参考ROOT技术审核-v1/preflight_design_host.py'
ORIGINAL_SHA = 'bb6d5c6715ebdf5e7039baa64ea22d1a24e55ddb8481f940998682fdf127a554'
FREEZE_SHA = '461835528fc4274521583865ebbfdbabf58257d6e2abf78e7175f344ca968547'
RUNNER_SHA = '1fc9309944e5205fdbb761a93707015f2a82ef2d1bf1b75e80f880ec0a2e575a'
H = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()

def compact_safety(check):
    inv = check.get('inventory', {})
    errors = []
    for error in check.get('errors', []):
        # Avoid writing names/details of unrelated desktop GPU applications.
        errors.append(error.split(':', 1)[0])
    return dict(passed=check['passed'], errors=errors,
                workerPIDState=check.get('workerPIDState'),
                knownVoiceWorkerPID=check.get('workerRecord', {}).get('pid'),
                activeProjectLocks=check.get('activeLocks', []),
                inventory={k: inv.get(k) for k in ['totalBytes','freeBytes','totalGiB','freeGiB','queryError']},
                computeEntryCount=len(inv.get('computeProcesses', [])),
                capGiB=check.get('capGiB'), reserveGiB=check.get('reserveGiB'))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host-check', action='store_true', help='ROOT may invoke in verified host context; still read-only')
    parser.add_argument('--execution-context', choices=['sandbox','ROOT-host'], default='sandbox')
    parser.add_argument('--report-output', type=Path)
    args = parser.parse_args()
    dest = (args.report_output or P/('ROOT-host只读预检v2.json' if args.host_check else '接口与模型只读dryrun-v2.json')).resolve()
    assert dest.is_relative_to((D/'任务运行').resolve()), 'New report must remain under G task directory'
    out = dict(atUTC=datetime.datetime.now(datetime.timezone.utc).isoformat(),
               scope='read-only preflight, not a GPU permit', GPUStarted=False,
               callerDeclaredExecutionContext=args.execution_context,
               authoritativeHostContextNotIndependentlyProven=True, hostChecked=False)
    stage = 'parent-pins'
    code = 0
    try:
        assert H(ORIGINAL) == ORIGINAL_SHA, 'Original ROOT helper changed'
        freeze = A/'九参考适配与十九情绪候选冻结.json'
        assert H(freeze) == FREEZE_SHA
        for r in json.loads(freeze.read_text('utf-8'))['members']:
            assert H(r['path']) == r['sha256'] and Path(r['path']).stat().st_size == r['bytes']
        runner = A/'run_nine_references.py'
        assert H(runner) == RUNNER_SHA
        spec = importlib.util.spec_from_file_location('root_exact_nine_preflight_v2', runner)
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        stage = 'validate-plan-single-dict-return'
        q = m.validate_plan()  # Original helper incorrectly unpacked this dict as (q,permit).
        assert isinstance(q, dict) and len(q['jobs']) == 9
        permit = m.load(q['permission']['path'])
        stage = 'light-model-files'
        m.validate_models_light(q)
        out.update(interfaceSignature=str(inspect.signature(m.validate_plan)),
                   validatePlanReturnType=type(q).__name__, exactProfiles=len(q['jobs']),
                   planSHA256=H(m.PLAN), runnerSHA256=H(runner),
                   permissionSHA256=H(q['permission']['path']),
                   resourceLimits=permit['resourceLimits'], lightModelChecksPassed=True,
                   correctedOriginalLine='q = m.validate_plan(); permit = m.load(q["permission"]["path"])')
        if args.host_check:
            stage = 'read-only-worker-lock-vram'
            helper = m.safety_helper(q)
            helper.LOCK = m.STUDIO/'GPU单任务锁.json'
            safety = helper.check_safety(5.5)
            out.update(hostChecked=True, safety=compact_safety(safety), passed=safety['passed'])
            if not safety['passed']:
                code = 2
        else:
            out.update(passed=True, currentHostPreflightStillRequired=True,
                       workerOrLockAbsenceNotInferred=True)
        out['originalHelperSHAUnchanged'] = H(ORIGINAL) == ORIGINAL_SHA
    except Exception as error:
        out.update(passed=False, blockedStage=stage, errorType=type(error).__name__, error=str(error))
        code = 2
    out['torchImported'] = 'torch' in sys.modules
    out['executionReady'] = False
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2)+'\n', 'utf-8')
    print(json.dumps(dict(passed=out.get('passed'), report=str(dest),
                         hostChecked=out['hostChecked'], torchImported=out['torchImported'],
                         GPUStarted=False, blockedStage=out.get('blockedStage'),
                         error=out.get('error'), errors=out.get('safety', {}).get('errors', [])), ensure_ascii=False))
    raise SystemExit(code)

if __name__ == '__main__':
    main()
