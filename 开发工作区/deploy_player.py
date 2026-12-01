"""Deploy known local modules and a reproducible build stamp, without launching
or controlling a browser. Pending files are omitted instead of broken links.
"""
import hashlib,json,re,time
from pathlib import Path
app=Path(r'G:\诡镇奇谈\自建过场\氛围伴侣');stage=Path(__file__).parent
modules=['selfmade-policy.js', 'player-updates.js', 'content-refresh.js', 'footer-layout.css', 'responsive-map.css', 'role-icons-runtime.css', 'presentation-controls.js', 'presentation-controls.css', 'title-screen.js', 'framework-version.js', 'title-credit.js', 'title-screen.css', 'title-credit.css', 'title-menu-frame.svg', 'home-guides.js', 'offline-rules.js', 'offline-rules.css', 'mobile-fullscreen.js', 'mobile-fullscreen.css', 'core-pronunciation-fix.js', 'dwl-prologue-choice-install.js', 'dwl-prologue-opening-bootstrap.js', 'dwl-prologue-opening-install.js', 'dwl-prologue-sound-bootstrap.js', 'dwl-prologue-sound-data.js', 'prologue-source-soundscape-v2.js', 'restart-game.js', 'source-opening-completion.js', 'source-opening-cursor.js', 'storyboard-runtime.js', 'dwl-prologue-next.js', 'dwl-prologue-next.css', 'scene-map.js', 'dwl-prologue-choice-source.js', 'dwl-prologue-opening-data.js', 'durable-session.js', 'director-runtime.js', 'chapter-entry-gates.js', 'chapter-entry-transport.js', 'core-progression.js', 'table-state-facts.js', 'chapter-preparation-view.js', 'chapter-preparation-view.css', 'core-chapter-preparation-data.js', 'core-chapter-preparation-adapter.js', 'core-current-configuration.js', 'core-chapter-preparation-bootstrap.js', 'core-next-chapter.js', 'progression-ui.js', 'dwl-campus-map-provider.js', 'dwl-house-map-provider.js', 'dwl-museum-map-provider.js', 'core-opening-navigation.js', 'study-quiet-policy.js', 'preparation-entry-visibility.js', 'preparation-entry-visibility.css', 'immersive-controls.js', 'storyboard-data.js', 'core-01105B-literal-clock-data.js', 'core-01105B-literal-clock-install.js', 'core-prologue-phone-barn-literal-data.js', 'core-prologue-phone-barn-literal-install.js', 'core-torch-opening-literal-data.js', 'core-torch-opening-literal-install.js', 'player-build.js', 'player-version.js']
for name in modules:
 if (stage/name).is_file():(app/name).write_bytes((stage/name).read_bytes())
# The offline reader is trusted local runtime, kept outside the content-pack manifests.
# Copy only staged original rule PDFs and the isolated reader subtree; no full deploy needed for reader updates.
import os,tempfile
def copy_reader_asset(source,target):
 data=source.read_bytes();target.parent.mkdir(parents=True,exist_ok=True)
 if target.is_file() and target.read_bytes()==data:return
 fd,tmp=tempfile.mkstemp(prefix='.'+target.name+'.reader-',dir=target.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
  os.replace(tmp,target)
 finally:
  if os.path.exists(tmp):os.unlink(tmp)
for subtree in ['rules-reader','rules','title-assets/fonts']:
 if not (stage/subtree).is_dir():continue
 for source in sorted((stage/subtree).rglob('*')):
  if not source.is_file() or (subtree=='rules' and source.suffix.lower()!='.pdf'):continue
  copy_reader_asset(source,app/source.relative_to(stage))
# Preserve the single reviewed runtime hotfix; never sweep an unreviewed media directory.
core_hotfix_assets={'core-hotfixes/01108-jia2-v1.wav':'6454a484a8861685df40ac205eb92c9675c2c8df8300e4c6f3175d18e6fa7c23'}
for name,expected in core_hotfix_assets.items():
 source=stage/name
 if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest()!=expected:raise ValueError('Missing/changed reviewed core hotfix: '+name)
 copy_reader_asset(source,app/name)
p=app/'companion.js';code=p.read_text(encoding='utf-8')
old="ready.units.every(u=>typeof u.text==='string'&&D.voices[u.audioPath])"
new="ready.units.every(u=>typeof u.text==='string'&&D.voices[u.audioPath]&&(!window.SELFMADE_ONLY||!String(D.voices[u.audioPath]).replaceAll('\\\\','/').includes('原始音频/')))"
if old in code:code=code.replace(old,new)
p.write_text(code,encoding='utf-8')
order=['durable-session.js', 'companion-data.js', 'director-data.js', 'campaign-scene-supplements.js', 'text-translations.js', 'selfmade-policy.js', 'generated-narration.js', 'role-narration.js', 'storyboard-data.js', 'scene-music-presets.js', 'campaign-music-policies.js', 'ambient-presets.js', 'core-rich-ambience-data.js', 'core-rich-ambience.js', 'ambient-native.js', 'semantic-effects-library.js', 'scene-effects-data.js', 'cinematic-motion.js', 'companion.js', 'scene-effects-runtime.js', 'director-blackout.js', 'cinematic-location-fog.js', 'source-opening-cursor.js', 'dwl-prologue-opening-data.js', 'dwl-prologue-opening-install.js', 'core-01105B-literal-clock-data.js', 'core-01105B-literal-clock-install.js', 'core-prologue-phone-barn-literal-data.js', 'core-prologue-phone-barn-literal-install.js', 'core-torch-opening-literal-data.js', 'core-torch-opening-literal-install.js', 'storyboard-runtime.js', 'core-attic-revealed-art.js', 'chapter-entry-gates.js', 'chapter-entry-transport.js', 'director-runtime.js', 'source-branch-guards.js', 'house-branch-source-data.js', 'house-source-branch-provider.js', 'core-linkage-rules.js', 'linkage-runtime.js', 'core-location-projections.js', 'core-progression.js', 'scene-decision.js', 'progression-ui.js', 'seamless-audio.js', 'core-card-hints.js', 'campaign-card-hints.js', 'role-icons.js', 'advance-conditions.js', 'advance-conditions-dwl.js', 'dwl-extra-progression.js', 'immersive-controls.js', 'voice-timing.js', 'effect-fades.js', 'campus-map-data.js', 'map-direction-hints.js', 'dwl-campus-map-provider.js', 'house-map-data.js', 'house-map-state.js', 'dwl-house-map-provider.js', 'museum-map-data.js', 'museum-map-state.js', 'dwl-museum-map-provider.js', 'scene-map.js', 'core-setup-facts.js', 'table-state-facts.js', 'arrival-lines.js', 'entity-sfx-data.js', 'entity-event-sfx.js', 'entity-sfx-integration.js', 'dwl-audio-director-data.js', 'dwl-audio-director.js', 'scene-audio-details-data.js', 'scene-audio-details.js', 'core-sound-enrichment-data.js', 'core-sound-enrichment.js', 'core-foley-v6-data.js', 'core-foley-v6.js', 'core-foley-v7-data.js', 'core-foley-v7.js', 'core-prologue-sound-windows-data.js', 'core-prologue-sound-windows.js', 'core-attic-blood-data.js', 'core-attic-blood.js', 'restart-game.js', 'presentation-controls.js', 'cinematic-map-focus.js', 'core-opening-navigation.js', 'core-parlor-reveal-policy.js', 'core-music-phase.js', 'core-bgm-candidates-data.js', 'core-bgm-candidates.js', 'core-auto-music-data.js', 'core-auto-music.js', 'eerie-chant-revision.js', 'core-next-chapter-data.js', 'core-next-chapter.js', 'cinematic-control-layout.js', 'cinematic-map-proportions.js', 'story-graph-entry.js', 'home-guides.js', 'offline-rules.js', 'title-screen.js', 'framework-version.js', 'title-credit.js', 'mobile-fullscreen.js', 'content-refresh.js', 'player-build.js', 'player-updates.js', 'core-pronunciation-fix.js', 'source-opening-completion.js', 'dwl-prologue-choice-source.js', 'dwl-prologue-next.js', 'dwl-prologue-opening-bootstrap.js', 'dwl-prologue-sound-data.js', 'prologue-source-soundscape-v2.js', 'dwl-prologue-sound-bootstrap.js', 'dwl-prologue-choice-install.js', 'chapter-preparation-view.js', 'core-chapter-preparation-data.js', 'core-chapter-preparation-adapter.js', 'core-current-configuration.js', 'core-chapter-preparation-bootstrap.js', 'study-quiet-policy.js', 'preparation-entry-visibility.js']
features=json.loads((app/'player-features.json').read_text(encoding='utf-8-sig')) if (app/'player-features.json').exists() else {'version':1,'castManagement':True}
(app/'player-features.js').write_text('window.PLAYER_FEATURES='+json.dumps(features,ensure_ascii=False)+';',encoding='utf-8')
disabled=set() if features.get('castManagement',True) else {'session-cast.js','cast-rule-linkage.js','role-icons-runtime.js','arrival-lines-runtime.js'}
order=['player-features.js']+[name for name in order if name not in disabled and name!='player-features.js']
html=app/'诡镇氛围伴侣.html';text=html.read_text(encoding='utf-8')
# The optional manual pad is independent of narrative Foley and its volume controls.
manual_pad='<div class="quick-effects">'
hidden_pad='<div class="quick-effects" hidden data-hidden-by-feature="manualQuickEffects" style="display:none">'
if not features.get('manualQuickEffects',False):
 text=text.replace(manual_pad,hidden_pad)
else:
 text=text.replace(hidden_pad,manual_pad)
text=re.sub(r'<script\b[^>]*src="[^"]+"[^>]*></script>','',text)
for name in ['companion.css','immersive-controls.css','scene-map.css','session-cast.css','footer-layout.css','responsive-map.css','role-icons-runtime.css','dwl-campus-map.css','dwl-campus-parchment.css','dwl-house-map.css','dwl-museum-map.css','presentation-controls.css','core-opening-navigation.css','scene-decision.css','core-next-chapter.css','cinematic-control-layout.css','cinematic-map-proportions.css','restart-title.css','title-screen.css','title-credit.css','mobile-fullscreen.css','dwl-prologue-next.css','chapter-preparation-view.css','preparation-entry-visibility.css']:
 if (app/name).is_file() and 'href="'+name+'"' not in text:text=text.replace('</html>','<link rel="stylesheet" href="'+name+'"></html>')
scripts=''.join('<script src="'+name+'"></script>' for name in order if (app/name).is_file() or name=='player-build.js')
text=text.replace('</html>',scripts+'</html>')
html.write_text(text,encoding='utf-8')
digest=hashlib.sha256()
for name in order+['companion.css','immersive-controls.css','scene-map.css','session-cast.css','footer-layout.css','responsive-map.css','role-icons-runtime.css','dwl-campus-map.css','dwl-campus-parchment.css','dwl-house-map.css','dwl-museum-map.css','presentation-controls.css','core-opening-navigation.css','scene-decision.css','core-next-chapter.css','cinematic-control-layout.css','cinematic-map-proportions.css','restart-title.css','title-screen.css','title-credit.css','mobile-fullscreen.css','dwl-prologue-next.css','chapter-preparation-view.css','preparation-entry-visibility.css']:
 if name not in ['role-narration.js','generated-narration.js','player-build.js'] and (app/name).is_file():digest.update(name.encode());digest.update((app/name).read_bytes())
for name in sorted(core_hotfix_assets):digest.update(name.encode());digest.update((app/name).read_bytes())
build={'id':digest.hexdigest()[:16],'builtAt':time.strftime('%Y-%m-%d %H:%M:%S'),'note':'按最新导演与声线要求整合的本地播放器'}
(app/'player-build.js').write_text('window.PLAYER_BUILD='+json.dumps(build,ensure_ascii=False)+';',encoding='utf-8')
(app/'player-version.js').write_text('window.PLAYER_AVAILABLE_BUILD='+json.dumps(build,ensure_ascii=False)+';',encoding='utf-8')
print(json.dumps({'build':build,'loadedModules':[x for x in order if (app/x).is_file()]},ensure_ascii=False))
