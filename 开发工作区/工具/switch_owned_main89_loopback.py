"""Formal89 exact-owner switch; verified CURRENT rollback before restoring old server. No browser access."""
from pathlib import Path
import argparse, hashlib, json, subprocess, time, urllib.request, psutil, os

D = Path(__file__).resolve().parents[1]
H = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
J = lambda p: json.loads(Path(p).read_bytes())

def identity(p):
    return dict(pid=p.pid, create_time=p.create_time(), exe=p.exe(), cmdline=p.cmdline())

def exact(p, i):
    try:
        return p.pid == i['pid'] and abs(p.create_time()-i['create_time']) < .001 and p.exe() == i['exe'] and p.cmdline() == i['cmdline']
    except psutil.Error:
        return False

def owned_listener(p, launcher, expected, launched_at):
    """Observe exact listener and its live launcher ancestry before recording ownership."""
    try:
        if p.create_time() < launched_at-1 or p.exe() != expected['exe'] or p.cmdline() != expected['cmdline']:
            return False
        chain = [p, *p.parents()]
        return any(exact(parent, launcher) for parent in chain)
    except psutil.Error:
        return False

def main():
    ap=argparse.ArgumentParser(allow_abbrev=False)
    ap.add_argument('--plan',type=Path,required=True); ap.add_argument('--plan-sha256',required=True)
    ap.add_argument('--output',type=Path,required=True); ap.add_argument('--execute',action='store_true')
    a=ap.parse_args()
    assert a.plan.resolve().is_relative_to(D.resolve()) and a.output.resolve().is_relative_to(D.resolve()) and not a.output.exists()
    assert H(a.plan)==a.plan_sha256
    q=J(a.plan); assert q['port']==18850 and q['bind']=='127.0.0.1'
    pointer=q['releasePointerRollback'];current=Path(pointer['path']);old_pointer=Path(pointer['previousFile'])
    assert current.resolve()==(D.parent/'发行版本/CURRENT.json').resolve() and old_pointer.resolve().is_relative_to(D.resolve())
    assert H(current)==pointer['expectedNewSHA256'] and H(old_pointer)==pointer['previousSHA256']
    for r in q['pins']: assert H(r['path'])==r['sha256']
    previous=psutil.Process(q['oldIdentity']['pid']); assert exact(previous,q['oldIdentity'])
    def listeners():
        return [c for c in psutil.net_connections('tcp') if c.status=='LISTEN' and c.laddr.port==18850]
    found=listeners(); assert len(found)==1 and found[0].pid==previous.pid and found[0].laddr.ip=='127.0.0.1'
    def read(url):
        with urllib.request.urlopen(url,timeout=4) as r: return r.read()
    def bodies(rows):
        for row in rows:
            assert hashlib.sha256(read(row['url'])).hexdigest()==row['sha256'], 'HTTP body drift: '+row['url']
    # Required old bodies prove exact version/content before stopping and after rollback.
    assert q['rollbackHTTPBodies'] and any('framework-version.js' in r['url'] for r in q['rollbackHTTPBodies'])
    bodies(q['rollbackHTTPBodies'])
    v=subprocess.run(q['verifyCommand'],check=True,capture_output=True,text=True,encoding='utf8')
    verification=json.loads(v.stdout); assert verification.get('passed') is True
    if not a.execute:
        print(json.dumps(dict(verifiedOnly=True,port=18850,oldPID=previous.pid,newVerification=verification,noProcessOrBrowserStateChanged=True),ensure_ascii=False)); return
    a.output.parent.mkdir(parents=True,exist_ok=True)
    out=a.output.with_suffix('.stdout.log').open('ab'); err=a.output.with_suffix('.stderr.log').open('ab')
    receipt=dict(port=18850,oldIdentity=q['oldIdentity'],newCommand=q['newCommand'],browserNotRefreshedOrMutated=True)
    launch_record=None; observed=None
    def launch(cmd):
        start=time.time()
        proc=subprocess.Popen(cmd,cwd=q['cwd'],stdout=out,stderr=err,creationflags=subprocess.CREATE_NO_WINDOW)
        return proc,identity(psutil.Process(proc.pid)),start
    def stop_exact(snapshot):
        try:
            process=psutil.Process(snapshot['pid'])
            if not exact(process,snapshot):return False
            process.terminate()
            try:process.wait(10)
            except psutil.TimeoutExpired:
                if exact(process,snapshot):process.kill();process.wait(10)
            return True
        except psutil.NoSuchProcess:return True
    def wait_ready(proc, launcher, start, rollback=False):
        nonlocal observed
        expected=q['oldIdentity'] if rollback else q['newListenerExpected']
        for _ in range(80):
            found=listeners()
            if len(found)==1 and found[0].laddr.ip=='127.0.0.1':
                owner=psutil.Process(found[0].pid)
                if owned_listener(owner,launcher,expected,start):
                    snapshot=identity(owner)
                    if not rollback: observed=snapshot
                    try:
                        bodies(q['rollbackHTTPBodies'] if rollback else q['httpBodies'])
                        if not rollback:
                            html=read(q['httpBodies'][0]['url'])
                            assert html.count(b'<script')==q['scripts'] and b'qa-isolated-readonly-diag.js' not in html
                        return snapshot
                    except (OSError,AssertionError,ValueError): pass
            time.sleep(.2)
        raise RuntimeError('Exact owned source readiness was not reached')
    try:
        previous.terminate(); previous.wait(10)
        proc,launcher,start=launch(q['newCommand']); launch_record=(proc,launcher,start)
        receipt['newListener']=wait_ready(proc,launcher,start); receipt['passed']=True
    except Exception as failure:
        receipt.update(passed=False,error=str(failure))
        if launch_record:
            proc,launcher,start=launch_record
            # A wrapper can own the port through a child; only this exact launch tree is stoppable.
            for c in listeners():
                owner=psutil.Process(c.pid)
                is_observed=observed is not None and exact(owner,observed)
                if is_observed or owned_listener(owner,launcher,q['newListenerExpected'],start):
                    receipt['stoppedOwnedFailedListener']=identity(owner)
                    try:stop_exact(receipt['stoppedOwnedFailedListener'])
                    except psutil.Error as stop_failure:receipt['ownedListenerStopError']=str(stop_failure)
            try:
                wrapper=psutil.Process(launcher['pid'])
                if exact(wrapper,launcher):stop_exact(launcher)
            except psutil.NoSuchProcess:pass
            except psutil.Error as stop_failure:receipt['launcherStopError']=str(stop_failure)
        # Never terminate an unrelated or unverifiable listener, and never start over an occupied port.
        if listeners(): receipt['rollbackError']='Port occupied by an unowned listener; no process terminated'
        else:
            try:
                assert H(current)==pointer['expectedNewSHA256'],'Concurrent CURRENT drift: refuse rollback overwrite'
                restore=current.with_suffix('.rollback.tmp');assert not restore.exists()
                restore.write_bytes(old_pointer.read_bytes());os.replace(restore,current)
                assert H(current)==pointer['previousSHA256'];receipt['releasePointerRestored']=True
                oldproc,oldlaunch,oldstart=launch(q['oldIdentity']['cmdline'])
                receipt['rollbackListener']=wait_ready(oldproc,oldlaunch,oldstart,True)
                receipt['rollbackVersionAndBodiesVerified']=True
            except Exception as rollback_failure: receipt['rollbackError']=str(rollback_failure)
        a.output.write_bytes((json.dumps(receipt,ensure_ascii=False,indent=2)+'\n').encode())
        raise
    a.output.write_bytes((json.dumps(receipt,ensure_ascii=False,indent=2)+'\n').encode())
    print(json.dumps(dict(passed=True,port=18850,newListenerPID=receipt['newListener']['pid'],receiptPath=str(a.output),receiptSHA256=H(a.output),browserNotRefreshed=True),ensure_ascii=False))

if __name__=='__main__': main()
