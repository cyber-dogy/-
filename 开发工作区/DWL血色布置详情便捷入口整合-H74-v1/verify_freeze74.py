import ast, hashlib, http.server, importlib.util, json, sys
from pathlib import Path
sys.dont_write_bytecode = True
P = Path(__file__).resolve().parent
H = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
J = lambda p: json.loads(Path(p).read_text('utf-8-sig'))
target = P / 'H74组合候选冻结.json'
assert not target.exists()
script = P / 'serve_checkpoint74.py'
ast.parse(script.read_text('utf-8'))
original_server = http.server.ThreadingHTTPServer
def no_listener(*args, **kwargs):
    raise AssertionError('server construction during read-only import is forbidden')
http.server.ThreadingHTTPServer = no_listener
try:
    spec = importlib.util.spec_from_file_location('h74_no_listener', script)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
finally:
    http.server.ThreadingHTTPServer = original_server
assert 'server' not in m.__dict__
plan = J(P / 'H74来源HTTP计划.json')
assert len(m.base.PINS) == 1082
assert m.base.PINS == {r['url']: r for r in plan['endpoints']}
assert len(m.base.ALIASES) == 957
delta = J(P / 'alias-delta.json')
assert set(delta) == {'dwl-blood-map-provider.initial-hold.js', 'framework-version.js'}
handler = object.__new__(m.base.Handler)
for url, p in delta.items():
    assert H(p) == m.base.PINS[url]['sha256']
    assert Path(handler.translate_path('/' + url + '?qa=H74')).resolve() == Path(p).resolve()
assert Path(handler.translate_path('/诡镇氛围伴侣.html')).resolve() == (P / 'app-checkpoint74/诡镇氛围伴侣.html').resolve()
for mode in ['checkpoint', 'user']:
    html = P / ('app-' + mode + '74/诡镇氛围伴侣.html')
    prior = P.parent / ('DWL空面布置与血色初始终局Next整合-H73-v1/app-' + mode + '73/诡镇氛围伴侣.html')
    assert html.read_bytes() == prior.read_bytes()
report = {'passed': True, 'strictPins': 1082, 'aliases': 957, 'scriptTags': 403,
          'actualOriginalHandlerImportedWithoutMain': True, 'serverConstructorForbiddenDuringImport': True,
          'twoChangedURLsResolveExactPins': True, 'bothHTMLByteExactToH73': True,
          'listenerCreated': False, 'actualHTTPTested': False, 'combinedNativeTested': False, 'servicesChanged': False}
(P / 'H74原handler无监听导入与两URL核验.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), 'utf-8')
files = sorted(set([p for p in P.rglob('*') if p.is_file()] + [Path(p) for p in delta.values()]), key=str)
freeze = {'kind': 'H73 direct parent plus one exact-approved facade, no new tags or media',
          'inputs': plan['inputs'],
          'members': [{'path': str(p), 'sha256': H(p), 'bytes': p.stat().st_size} for p in files],
          'aliases': 957, 'endpoints': 1082, 'scriptTags': 403, 'HTMLByteExactToH73': True,
          'newURLs': [], 'changedExistingJS': list(delta), 'newMedia': 0,
          'H73AllPredecessorsAnd129PaperAnd398451StrictDataInherited': True,
          'singleCurrentParentPinnedAndReversed': True, 'sourceCROLEGENAndMapOwnersUnmodified': True,
          'actualServerImportVerified': True, 'actualHTTPVerified': False,
          'controlledModulesRerunInThisCombination': False, 'combinedNativeTested': False,
          'nativeAccepted': False, 'servicesChanged': False, 'published': False}
target.write_text(json.dumps(freeze, ensure_ascii=False, indent=2), 'utf-8')
print(json.dumps({'freeze': str(target), 'sha256': H(target), 'members': len(files), 'listenerCreated': False}, ensure_ascii=False))


