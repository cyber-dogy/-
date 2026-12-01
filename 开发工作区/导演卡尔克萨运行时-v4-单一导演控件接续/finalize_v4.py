from pathlib import Path
import json,hashlib
H=Path(__file__).resolve().parent;D=H.parent
J=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
SHA=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
V=D/'PTC同画布地点停留-v2-迟到帧回退'/'ptc-material-preview.hold.js'
assert SHA(V)=='74cbb121530130e97865342a2dbd33fe8d0257193c3e1dab5394111fd5221c1d'
p=H/'静态别名白名单.json';a=J(p);a['ptc-material-preview.js']={'path':str(V),'sha256':SHA(V),'bytes':V.stat().st_size,'kind':'single-media-hold-rollback-v2'};p.write_text(json.dumps(a,ensure_ascii=False,indent=2),encoding='utf-8')
p=H/'接入模块输入.json';m=J(p);m.update(uniqueViewer=a['ptc-material-preview.js'],actualMapPortNotInstalled=False,actualMapPortCandidateInstalled=True,formalAPPInstalled=False,holdFreezePath=str(V.parent/'候选冻结.json'),holdFreezeSHA256=SHA(V.parent/'候选冻结.json'));p.write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf-8')
p=H/'app/material-preview.html';s=p.read_text(encoding='utf-8');tag='<script src="ptc-chapter-controls.js"></script>';flag='<script>window.PTC_CHAPTER_PREVIEW_MODE=true;</script>';boot='<script src="ptc-map-bootstrap.js"></script>';s=s.replace(flag,'').replace(boot,'');assert s.count(tag)==1;s=s.replace(tag,flag+tag+boot);s=s.replace('独立试听：不登记路线、抽牌、胜负或纸面事实。','素材试听不登记纸面事实；下方导演控件可由你明确建立本页临时局，再按实牌核图。临时局只在本页内存，不改正式存档。');p.write_text(s,encoding='utf-8')
print('single viewer; explicit memory-only preview; no media copied')
