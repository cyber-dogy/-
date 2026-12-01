from pathlib import Path
import json,hashlib
p=Path(__file__).parent
f=json.loads((p/'候选冻结.json').read_text(encoding='utf-8'))
for e in f['files']:
 q=p/e['path'];assert q.stat().st_size==e['bytes'] and hashlib.sha256(q.read_bytes()).hexdigest()==e['sha256'],str(q)
print('exact frozen',len(f['files']),'small files')
