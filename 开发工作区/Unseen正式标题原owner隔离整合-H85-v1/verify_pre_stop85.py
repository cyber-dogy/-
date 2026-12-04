import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
p=argparse.ArgumentParser();p.add_argument('--expected-freeze-sha256',required=True);args=p.parse_args()
f=P/'H85仅RAW18848候选冻结.json';assert H(f)==args.expected_freeze_sha256
z=json.loads(f.read_text('utf-8'))
for row in z['members']:assert H(row['path'])==row['sha256'] and Path(row['path']).stat().st_size==row['bytes'],row['path']
for row in z['inputs']:assert H(row['path'])==row['sha256']
sp=importlib.util.spec_from_file_location('h85_pre_stop_main_fixture',P/'test_real_main85_no_listener.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);r=m.verify_cases();assert r['passed']
print(json.dumps({'passed':True,'freezeSHA256':H(f),'members':len(z['members']),'trueMainControlledGroups':r['groups'],'actualListenerCreated':False,'saveOrPIDOrServicesTouched':False}))
