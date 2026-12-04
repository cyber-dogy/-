"""Verify program bytes and the explicitly staged code snapshot; never mutates Git."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

P = Path(__file__).resolve().parent
ROOT = P.parent.parent
manifest = json.loads((P / 'current-code-sources.json').read_text(encoding='utf-8-sig'))
H = lambda body: hashlib.sha256(body).hexdigest()


def git(*args):
    result = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, check=True)
    return result.stdout


for row in manifest['programFiles']:
    path = (ROOT / row['path']).resolve()
    assert path.is_relative_to(ROOT.resolve()), row['path']
    assert H(path.read_bytes()) == row['sha256'], row['path']

tracked = {x.decode('utf-8') for x in git('ls-files', '-z').split(b'\0') if x}
expected_new = set(manifest['newlyTrackedProgramPaths'])
removed = set(manifest.get('expectedRemovedTrackedPaths', []))
assert not (removed & tracked), 'External data still tracked'
assert not (removed & expected_new), 'Removed data still expected as program'
for row in manifest.get('externalLocalAdvanceSources', []):
    assert row['path'] in removed
    local = ROOT / row['path']
    assert local.is_file() and H(local.read_bytes()) == row['sha256'], 'Local external source changed/deleted'

assert expected_new <= tracked, 'Some program paths have not been staged/tracked'
staged = {x.decode('utf-8') for x in git('diff', '--cached', '--name-only', '-z').split(b'\0') if x}
expected = set(manifest.get('expectedStagedPaths', manifest['firstCommitExactPaths']))
if '--staged' in sys.argv:
    assert staged == expected, {'missing': sorted(expected-staged), 'unexpected': sorted(staged-expected)}
else:
    assert staged <= expected, {'unexpectedStaged': sorted(staged-expected)}

for relative in expected_new | ((staged & expected) - removed):
    working = (ROOT / relative).read_bytes()
    index = git('show', ':' + relative)
    assert H(index) == H(working), relative + ': index differs from working bytes'

assert not (expected_new & set(manifest['excludedCurrentPaths'])), 'Content entered the code snapshot'
report = {
    'programFilesVerified': len(manifest['programFiles']),
    'newlyTrackedProgramsVerified': len(expected_new), 'stagedFiles': len(staged),
    'stagedExactExpected': staged == expected, 'noMutation': True,
    'nativeAcceptanceOrPublicationClaimed': False,
}
print(json.dumps(report, ensure_ascii=False))
