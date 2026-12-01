"""Read-only metadata reconciliation. No worker execution, media reads, network or GPU."""
from pathlib import Path
import json,hashlib,collections,datetime,sys
ROOT=Path('G:/诡镇奇谈/自建过场');APP=ROOT/'氛围伴侣';HERE=Path(__file__).resolve().parent
inputs=[]
def read(p):
 b=p.read_bytes();inputs.append({'path':str(p),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()});return json.loads(b.decode('utf-8-sig'))
def js(p):
 b=p.read_bytes();inputs.append({'path':str(p),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()});s=b.decode('utf-8-sig');return json.loads(s[s.index('=')+1:].strip().rstrip(';'))
def group(rows,key):return dict(collections.Counter(x.get(key,'unknown')for x in rows))
def brief(s,reason):return {'id':s['id'],'campaign':s.get('campaign'),'chapter':s.get('chapter'),'kind':s.get('kind'),'title':s.get('title'),'reason':reason}
base=js(APP/'companion-data.js');supp=read(APP/'campaign-scene-supplements.json');queue=read(APP/'扩展内容包/生成记录/全库自制旁白/情绪配音任务.json');stats=read(APP/'扩展内容包/生成记录/全库自制旁白/队列统计.json');progress=read(APP/'扩展内容包/生成记录/全库自制旁白/全库后台完成量.json')
ownership=read(ROOT/'交付版本/诡镇氛围伴侣-PWA-v0.1/app/release-base-ownership.json')
core_rooms=read(APP/'新增素材/规划/核心地点补充清单.json')
base_rows=base['scenes'];base_ids={s['id']for s in base_rows};merged=list(base_rows);merged_ids=set(base_ids);added=[];duplicates=[];unapproved=[]
for s in supp.get('scenes',[]):
 if not s.get('sourceApproved'):unapproved.append(brief(s,'supplement sourceApproved not true'));continue
 if s['id']in merged_ids:duplicates.append(brief(s,'source ID already present'));continue
 merged.append(s);added.append(s);merged_ids.add(s['id'])
qsc=queue['scenes'];qids=set(qsc);skips={s['sceneId']:s.get('reason')for s in queue.get('skipped',[])};runtime_ids=set(ownership['scenes']);unaccounted=[];classified=[]
for s in merged:
 sid=s['id']
 reason='queued'if sid in qids else 'explicit-queue-skip:'+skips[sid]if sid in skips else 'separate-core-owned-pipeline'if s.get('campaign')=='core'else 'generic-empty-environment'if s.get('campaign')=='*'and not s.get('text','').strip()else 'narration-remap-only'if s.get('narrationRemapOnly')else 'do-not-generate-source-flag'if s.get('doNotGenerateNewNarrationJobs')else 'empty-room'if s.get('kind')=='room'and not s.get('text','').strip()else 'NOT_ACCOUNTED_IN_FROZEN_QUEUE'
 classified.append(brief(s,reason))
 if reason=='NOT_ACCOUNTED_IN_FROZEN_QUEUE':unaccounted.append(brief(s,reason))
part_count=sum(len(s.get('parts',[]))for s in qsc.values());references=collections.Counter(p['jobId']for s in qsc.values()for p in s.get('parts',[]));job_ids={j['id']for j in queue['jobs']}
campaigns=[]
for c in base['campaigns']:
 cid=c['id'];rows=[s for s in base_rows if s.get('campaign')==cid];norm=[s for s in merged if s.get('campaign')==cid];qq=[s for s in qsc.values()if s.get('campaign')==cid]
 campaigns.append({'id':cid,'name':c['name'],'baseEntries':len(rows),'baseKinds':group(rows,'kind'),'sourceApprovedMergedEntries':len(norm),'frozenRuntimeBaselineEntries':sum(v==cid for v in ownership['scenes'].values()),'frozenTTSScenes':len(qq),'frozenTTSUniqueJobs':sum(j.get('campaign')==cid for j in queue['jobs']),'classifiedReasons':group([s for s in classified if s.get('campaign')==cid],'reason'),'unaccountedEntries':[s for s in unaccounted if s.get('campaign')==cid]})
empty=[brief(s,'empty generic environment, not omitted narrative text')for s in base_rows if s.get('campaign')=='*'and not s.get('text','').strip()]
report={'createdAt':datetime.datetime.now().astimezone().isoformat(),'scopeUnchanged':2474,'readOnly':True,'baseEntries':len(base_rows),'baseKinds':group(base_rows,'kind'),'baseNarrativeEntries':sum(s.get('kind')in('story','event','ending')for s in base_rows),'elevenDifference':empty,'supplements':{'declared':len(supp.get('scenes',[])),'approvedNew':len(added),'duplicateIDs':duplicates,'unapproved':unapproved},'sourceApprovedMergeTotal':len(merged),'frozenRuntimeBaseline':{'count':len(runtime_ids),'source':'delivery base-ownership ID index; excludes separately supplied Core room layer; NOT a full allScenes runtime census','extraIDsVsMerged':sorted(runtime_ids-merged_ids),'mergedIDsAbsentFromBaseline':sorted(merged_ids-runtime_ids)},'frozenQueue':{'scenes':len(qsc),'uniqueJobs':len(job_ids),'partReferences':part_count,'uniqueReferencedJobs':len(references),'sharedJobOccurrences':part_count-len(references),'referencedJobMissingFromManifest':sorted(set(references)-job_ids),'orphanManifestJobs':sorted(job_ids-set(references)),'queueScenesOutsideCurrentApprovedMerge':sorted(qids-merged_ids),'skipReasons':dict(collections.Counter(skips.values())),'recordedStats':stats},'separateCoreRoomLayer':{'sourceRows':len(core_rooms),'nonemptyTextRows':sum(bool(x.get('text','').strip())for x in core_rooms),'emptyTextRows':sum(not x.get('text','').strip()for x in core_rooms),'sourceIDs':[x['id']for x in core_rooms],'overlapWithBaseOwnership':sorted({x['id']for x in core_rooms}&runtime_ids),'notCountedInMergedBaseModel':True},'progressAtPause':progress,'unaccountedEntries':unaccounted,'campaigns':campaigns,'inputs':inputs,'allNarrationOrRolesComplete':False,'limits':['Runtime ownership is frozen baseline; no browser launched','Actor-specific completion requires separate role audit','Counts do not prove art, maps, audio quality or full project completion']}
(HERE/'2474原始与运行合成覆盖对账.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8');(HERE/'逐条合成归类.json').write_text(json.dumps(classified,ensure_ascii=False,indent=2),'utf-8');print(json.dumps({k:report[k]for k in ['baseEntries','baseNarrativeEntries','sourceApprovedMergeTotal']}|{'runtimeBaseline':len(runtime_ids),'queueScenes':len(qids),'queueJobs':len(job_ids),'unaccounted':len(unaccounted),'missingJobRefs':len(set(references)-job_ids)},ensure_ascii=False))
