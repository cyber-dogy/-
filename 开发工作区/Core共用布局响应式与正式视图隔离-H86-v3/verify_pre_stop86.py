import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
a=argparse.ArgumentParser();a.add_argument('--expected-freeze-sha256',required=True);v=a.parse_args();f=P/'H86-v3仅18850响应式正式视图候选冻结.json';assert H(f)==v.expected_freeze_sha256
z=json.loads(f.read_text('utf-8'))
for r in z['members']:assert H(r['path'])==r['sha256'] and Path(r['path']).stat().st_size==r['bytes']
for r in z['inputs']:assert H(r['path'])==r['sha256']
s=importlib.util.spec_from_file_location('h86v3_no_listener_main',P/'test_true_main86.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);result=m.verify_cases();assert result['passed']
print(json.dumps({'passed':True,'freezeSHA256':H(f),'members':len(z['members']),'trueMainGroups':result['groups'],'actualListenerCreated':False,'defaultView':'formal','noServiceOrSaveChanges':True}))
