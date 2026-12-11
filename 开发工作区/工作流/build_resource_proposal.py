"""Merge only next-batch metadata; no model, media-body reads, compile or publication."""
from pathlib import Path
import json, hashlib

P = Path(__file__).resolve().parent
ROOT = P.parents[1]
OUT = P / '集成'
def load(p): return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def pin(p):
    p = Path(p)
    return dict(path=str(p), sha256=hashlib.sha256(p.read_bytes()).hexdigest())

def main():
    current = load(ROOT / '发行版本/CURRENT.json')
    assert current['transportSHA256'] == 'f260397e8421ddba4ab6e6c561140b8e45b59a0ddb3b087b0ee1fc74a72abe23', 'rebase explicitly first'
    transport = load(current['transportPath'])
    base = load(transport['files']['packs/dwl/manifest.json']['path'])
    artpath = P / '导演/ART-001/source-layer.spec.json'
    audiopath = ROOT / '开发工作区/任务运行/Museum131原混合体逐角色片段复用候选-v1/11原片段精确新增tuple-未入包.json'
    art, audio = load(artpath), load(audiopath)
    artmanifest = load(next(e['source']['path'] for e in art['sourceEdits'] if e['alias'] == 'packs/dwl/manifest.json'))
    assert base['version'] == '0.1.19' and len(base['files']) == 854
    assert artmanifest['version'] == '0.1.20' and artmanifest['files'][:854] == base['files']
    assert len(artmanifest['files']) == 857 and audio['count'] == 11
    proposed = json.loads(json.dumps(artmanifest))
    seen = {e['path'] for e in proposed['files']}
    for row in audio['proposedAdditions']:
        assert row['path'] not in seen, 'duplicate resource alias'
        assert Path(row['actualPath']).is_file() and Path(row['actualPath']).stat().st_size == row['size']
        proposed['files'].append({k: row[k] for k in ['path', 'sha256', 'size', 'mime']})
        seen.add(row['path'])
    assert len(proposed['files']) == 868
    assert all(proposed[k] == base[k] for k in base if k not in ['version', 'files'])
    added = proposed['files'][854:]
    assert sum(e['size'] for e in added) == 11551136
    changed_art_aliases = {r['alias'] for r in art['sourceEdits']}
    proposal = dict(status='metadata-proposal-only-not-compiled-or-installed', baseline=current,
                    inputs=[pin(artpath), pin(audiopath)], candidateResourceVersion='0.1.20',
                    oldTuplesPreserved=854, proposedFiles=868, proposedNewFiles=14,
                    proposedNewBytes=11551136, newFiles=added,
                    sharedFilesRequiringExplicitIntegration=sorted(changed_art_aliases),
                    remaining=['Museum actual entry/GEN ownership fix and QA',
                               'combine native-entry capability and template script insertion',
                               'fresh body SHA of 11 original WAVs before packaging',
                               'full candidate integration and original policy/consumer tests',
                               'same candidate iab GUI when gaming ended',
                               'remote upload/readback and local/public atomic update'],
                    compiled=False, GUIAccepted=False, published=False,
                    mediaBodyReads=0, mediaCopies=0, networkRequests=0)
    OUT.mkdir(exist_ok=True)
    (OUT/'DWL020资源清单提案.json').write_text(json.dumps(proposed, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    (OUT/'132合并进度.json').write_text(json.dumps(proposal, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    voice_proposal = audiopath.parent / '132-museum-integration.proposal.json'
    if voice_proposal.is_file():
        voice = load(voice_proposal)
        assert voice['parentTransportSHA256'] == current['transportSHA256']
        for f in voice['files']:
            raw = Path(f['path']).read_bytes()
            assert len(raw) == f['size'] and hashlib.sha256(raw).hexdigest() == f['sha256'], 'voice proposal moved'
        edits = json.loads(json.dumps(art['sourceEdits']))
        additions = json.loads(json.dumps(art['sourceAdditions']))
        for edit in edits:
            alias = edit['alias']
            assert edit['parent'] == transport['files'][alias], 'ART parent moved'
            if alias == 'packs/dwl/manifest.json':
                edit['source'] = {**pin(OUT/'DWL020资源清单提案.json'), 'size': (OUT/'DWL020资源清单提案.json').stat().st_size, 'mime': 'application/json'}
            elif alias in ['packs/catalog.json', 'release-config.json']:
                obj = load(edit['source']['path'])
                row = next(x for x in obj['packs'] if x['id'] == 'dwl')
                assert row['version'] == '0.1.20'
                row['bytes'] += audio['totalBytes']
                dest = OUT / alias.replace('/', '_')
                dest.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
                edit['source'] = {**pin(dest), 'size': dest.stat().st_size, 'mime': 'application/json'}
            elif alias == 'native-player-template.html':
                html = Path(edit['source']['path']).read_text(encoding='utf-8')
                anchor = '<script src="dwl-blood-resolution-art-install.js"></script>'
                assert html.count(anchor) == 1, 'use the actual inherited script boundary, not a guessed body tag'
                tags = ''.join('<script src="'+n+'"></script>\n' for n in ['museum-original-actor-partitions.data.js', 'museum-original-actor-partitions.adapter.js', 'museum-original-actor-partitions.entry.js'])
                html = html.replace(anchor, anchor+'\n'+tags)
                dest = OUT/'native-player-template.html'
                dest.write_text(html, encoding='utf-8')
                edit['source'] = {**pin(dest), 'size': dest.stat().st_size, 'mime': 'text/html'}
        new_runtime = list(art['newRuntimeAliases'])
        for f in voice['files'][:3]:
            alias = Path(f['path']).name.replace('.adapter.cjs', '.adapter.js')
            assert alias not in transport['files']
            additions.append(dict(alias=alias, source={**f, 'mime': 'text/javascript'}))
            new_runtime.append(alias)
        for a in audio['proposedAdditions']:
            additions.append(dict(alias=a['path'], source=dict(path=a['actualPath'], size=a['size'], sha256=a['sha256'], mime=a['mime'])))
        assert len(edits) == 8 and len(additions) == 19 and len(new_runtime) == 5
        assert len({r['alias'] for r in additions}) == 19
        merged = dict(status='source-merge-proposal-not-compiled', parentTransport=pin(current['transportPath']),
                      inputs=[pin(artpath), pin(voice_proposal), pin(audiopath)], sourceEdits=edits,
                      sourceAdditions=additions, newRuntimeAliases=new_runtime,
                      expectedTransportFiles=len(transport['files'])+19, expectedRuntimeFiles=436,
                      resourceVersion='0.1.20', resourceFiles=868, mediaBytesAdded=11551136,
                      actualFullPageTested=False, GUIAccepted=False, published=False,
                      note='Only shared metadata/template changes resolved here; original policy, full-page consumer, media SHA and UI still required. No identity/build generated.')
        (OUT/'132统一源码合并提案.json').write_text(json.dumps(merged, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({k: proposal[k] for k in ['status', 'oldTuplesPreserved', 'proposedFiles', 'proposedNewFiles', 'proposedNewBytes', 'mediaBodyReads', 'networkRequests']}, ensure_ascii=False))

if __name__ == '__main__': main()
