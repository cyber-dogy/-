from pathlib import Path
import hashlib
import json

P = Path(__file__).resolve().parent
target = P / 'H62组合候选冻结.json'
assert not target.exists(), 'Refusing to overwrite an existing freeze'
H = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
proof = json.loads((P / 'H62逐URL父pin与端点闭包复核.json').read_text('utf-8-sig'))
case = P.parent / '任务运行/Museum-v3-ROOT独立轻复验-v1'
external = [case / 'verify_root.py', case / 'verify_composition62.py',
            case / 'ROOT双alias冻结与原owner独立复验.json',
            case / 'ROOT-H62集成实际导入与三JS逐SHA复核.json']
members = []
for path in sorted([p for p in P.rglob('*') if p.is_file()] + external, key=lambda p: str(p)):
    members.append({'path': str(path), 'bytes': path.stat().st_size, 'sha256': H(path)})
freeze = {
    'kind': 'H61 + Museum original-map direct entry and central fog, candidate only',
    'inputs': proof['inputs'], 'members': members,
    'endpoints': 1076, 'scriptTags': 397, 'aliases': 950,
    'changedExistingJS': 3, 'changedJSBytes': 72866, 'newTags': 0, 'mediaCopied': 0,
    'RootIndependentMuseumOwnerControlledGroups': 14,
    'RootServerImportVerified': True, 'actualHTTPVerified': False,
    'nativeAccepted': False, 'servicesChanged': False,
    'userPromoted': False, 'published': False,
    'Agenda3BObservationUnresolved': True,
}
target.write_text(json.dumps(freeze, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'members': len(members), 'sha256': H(target), 'published': False}))
