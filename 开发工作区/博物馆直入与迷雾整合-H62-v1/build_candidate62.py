"""Prepare H62 from pinned H61 + Museum owner delta; never starts a service."""
from pathlib import Path
import ast
import datetime
import hashlib
import json
import re

P = Path(__file__).resolve().parent
D = P.parent
PARENT = D / '首三章短确认整合-H61-v1'
PATCH = D / '博物馆中央迷雾与原抽屉身份窄接-v3'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def write(name, value):
    path = P / name
    assert not path.exists(), 'Refusing to overwrite: ' + str(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    body = value if isinstance(value, bytes) else (
        value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, indent=2)
    ).encode('utf-8')
    path.write_bytes(body)


def frozen(path, expected):
    assert sha(path) == expected, str(path)
    data = read(path)
    for row in data['members']:
        member = Path(row['path'])
        if not member.is_absolute():
            member = path.parent / member
        assert sha(member) == row['sha256'], str(member)
        assert member.stat().st_size == row['bytes'], str(member)
    return {'path': str(path), 'sha256': expected}


inputs = [
    frozen(PARENT / 'H61组合候选冻结.json',
           '21fa16b0ce99bb84c00ad6f956c73343fb26ebc1e4d94eda3a34e3c03b44a475'),
    frozen(PATCH / '中央迷雾与身份抽屉双alias候选冻结.json',
           '8d8e50d1a4fbf0d939babb6957194a5a0bb00c6910164b5e823e110ca1a89711'),
]
aliases = read(PARENT / 'aliases-checkpoint61.json')
parent_plan = read(PARENT / 'H61来源HTTP计划.json')
assert parent_plan['aliasesSHA256'] == sha(PARENT / 'aliases-checkpoint61.json')
rows = {r['url']: r for r in parent_plan['endpoints']}
delta = read(PATCH / 'alias-delta.json')
assert set(delta) == {'dwl-museum-map-provider.js', 'immersive-controls.js'}
controls_parent = read(PATCH / '准确接线与同alias碰撞.json')['controlsFileParent']
assert rows['immersive-controls.js']['sha256'] == controls_parent['sha256']
# The Museum map successor is derived from the exact H61 short-copy map.
direct = D / '博物馆地图直入保留H61短文案-v2'
direct_span = read(direct / 'parent-and-span.json')
direct_proof = read(direct / 'H61同alias碰撞与精确继承.json')
map_parent_path = Path(direct_span['parent'])
assert sha(map_parent_path) == rows['dwl-museum-map-provider.js']['sha256']
assert Path(aliases['dwl-museum-map-provider.js']).resolve() == map_parent_path.resolve()

parent_checks = []
for name, path in delta.items():
    assert name in rows and name in aliases
    old = rows[name]
    assert sha(Path(old['path'])) == old['sha256']
    target = Path(path)
    parent_checks.append({'url': name, 'parent': old, 'candidatePath': str(target),
                          'candidateSHA256': sha(target)})

version = Path(aliases['framework-version.js']).read_bytes()
assert b'20261203.61' in version and b'revision:61' in version
write('framework-version.preview.js', version.replace(b'20261203.61', b'20261203.62')
      .replace(b'revision:61', b'revision:62'))
delta['framework-version.js'] = str(P / 'framework-version.preview.js')
merged = {**aliases, **delta}
assert len(merged) == 950 and set(merged) == set(aliases)
write('alias-delta.json', delta)
write('aliases-checkpoint62.json', merged)
for mode in ['checkpoint', 'user']:
    html = (PARENT / f'app-{mode}61/诡镇氛围伴侣.html').read_bytes()
    assert len(re.findall(rb'<script\b[^>]*\bsrc="([^"]+)"', html)) == 397
    write(f'app-{mode}62/诡镇氛围伴侣.html', html)

new_rows = {url: dict(row) for url, row in rows.items()}
for url, path in delta.items():
    target = Path(path)
    new_rows[url] = {'url': url, 'path': str(target), 'size': target.stat().st_size,
                     'sha256': sha(target)}
for mode in ['checkpoint', 'user']:
    table = [dict(row) for row in new_rows.values()]
    html_path = P / f'app-{mode}62/诡镇氛围伴侣.html'
    for row in table:
        if row['url'] == '诡镇氛围伴侣.html':
            row.update(path=str(html_path), size=html_path.stat().st_size, sha256=sha(html_path))
    name = '用户' if mode == 'user' else '来源'
    write(f'H62{name}HTTP计划.json', {
        'createdAt': datetime.datetime.now().astimezone().isoformat(),
        'version': 'V.20261203.62', 'inputs': inputs,
        'aliasesSHA256': sha(P / 'aliases-checkpoint62.json'),
        'nativeAccepted': False, 'published': False, 'endpoints': table,
    })

server = '''import argparse,hashlib,importlib.util,json
from http.server import ThreadingHTTPServer
from pathlib import Path
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('frozen_h61',here.parent/'首三章短确认整合-H61-v1/serve_checkpoint61.py')
prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior);base=prior.base
base.OVER=here/'app-checkpoint62'
base.ALIASES=json.loads((here/'aliases-checkpoint62.json').read_text('utf-8'))
plan=json.loads((here/'H62来源HTTP计划.json').read_text('utf-8'))
assert hashlib.sha256((here/'aliases-checkpoint62.json').read_bytes()).hexdigest()==plan['aliasesSHA256']
base.PINS={r['url']:r for r in plan['endpoints']}
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);args=parser.parse_args()
 assert 1024<=args.port<=65535
 if args.port==18832:
  base.OVER=here/'app-user62'
  up=json.loads((here/'H62用户HTTP计划.json').read_text('utf-8'))
  assert up['aliasesSHA256']==plan['aliasesSHA256']
  base.PINS={r['url']:r for r in up['endpoints']}
 server=ThreadingHTTPServer(('127.0.0.1',args.port),base.Handler);server.daemon_threads=True
 print(f'H62 candidate on127.0.0.1:{args.port}; public unchanged',flush=True)
 try:server.serve_forever()
 finally:server.server_close()
'''
ast.parse(server)
write('serve_checkpoint62.py', server)
changed = [name for name in rows if rows[name]['sha256'] != new_rows[name]['sha256']]
assert set(changed) == set(delta) and len(rows) == 1076
assert all(merged[name] == aliases[name] for name in aliases if name not in delta)
assert all(Path(row['path']).is_file() for row in new_rows.values())
budget_path = D.parent / '语音工作室/资源预算.json'
budget = read(budget_path)
assert budget['paused'] and budget['gameMode'] and not budget['allowExclusiveGPU']
assert budget['cpuThreads'] == 2
write('H62逐URL父pin与端点闭包复核.json', {
    'passed': True, 'inputs': inputs, 'parentChecks': parent_checks,
    'MuseumDirectMapExactH61ParentProof': direct_proof,
    'endpoints': len(rows), 'scriptTags': 397, 'aliases': len(merged),
    'changedJS': changed, 'changedJSBytes': sum(new_rows[name]['size'] for name in changed),
    'inheritedExactEndpoints': len(rows) - len(changed),
    'newTags': 0, 'mediaCopied': 0, 'HTMLUnchanged': True,
    'sourceROLEGENCAndOtherH61OwnersUnchanged': True,
    'budgetSHA256': sha(budget_path), 'servicesChanged': False,
    'actualHTTPVerified': False, 'nativeAccepted': False,
    'Agenda3BObservationUnresolved': True, 'userPromoted': False, 'published': False,
})
print(json.dumps({'changedJS': len(changed), 'endpoints': len(rows),
                  'changedJSBytes': sum(new_rows[name]['size'] for name in changed),
                  'servicesChanged': False}, ensure_ascii=False))
