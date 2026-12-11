'use strict';
// Default is metadata/source preflight. Compilation keeps the existing gaming gate.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),vm=require('vm');
const P=__dirname,R=path.resolve(P,'../../../..'),W=R+'/开发工作区/任务运行',CURRENT=R+'/发行版本/CURRENT.json',BUDGET=R+'/语音工作室/资源预算.json';
const SP=P+'/133统一源码合并提案.json',CORE=W+'/Root126两源统一编译入口准备-v1/compile-126.cjs',core=require(CORE),LABEL='V.20261211.133';
const H=b=>crypto.createHash('sha256').update(b).digest('hex'),E=v=>Buffer.from(JSON.stringify(v)+'\n'),J=p=>JSON.parse(fs.readFileSync(p)),F=p=>({path:p,size:fs.statSync(p).size,sha256:H(fs.readFileSync(p))});
function checked(d){const b=fs.readFileSync(d.path);assert.equal(b.length,d.size,d.path);assert.equal(H(b),d.sha256,d.path);return b;}
function preflight(){
 assert.equal(F(CORE).sha256,'ac93345a5aed29670113071363c75d6919e49aeb30eb04e42a6a5f9791cbec56');
 const spec=J(SP),current=F(CURRENT),c=J(CURRENT);assert.equal(c.version,'V.20261211.132');assert.equal(c.transportSHA256,'b6df95cbca4b6cb51a8b87db550463a60e4a0d6a0adf0e8b68ac75e1d2c7a950');
 assert.equal(spec.parentTransport.path,c.transportPath);assert.equal(F(c.transportPath).sha256,c.transportSHA256);
 const base=J(c.transportPath),rt=JSON.parse(checked(base.files['runtime-manifest.json'])),plan=JSON.parse(checked(base.files['native-framework-load-plan.json']));
 assert.equal(rt.buildId,'c0f7cb7e14caef235f4e');assert.equal(rt.files.length,436);assert.equal(Object.keys(base.files).length,1851);
 for(const f of spec.inputs)assert.equal(F(f.path).sha256,f.sha256,'component changed: regenerate and review merge first');
 assert.equal(spec.sourceEdits.length,12);assert.equal(spec.sourceAdditions.length,5);assert.equal(spec.newRuntimeAliases.length,3);
 const next=structuredClone(base),changed=new Set();
 for(const row of spec.sourceEdits){assert.deepEqual(base.files[row.alias],row.parent);assert(!changed.has(row.alias));checked(row.source);next.files[row.alias]={...row.parent,...row.source};changed.add(row.alias);}
 for(const row of spec.sourceAdditions){assert(!base.files[row.alias]);assert(!changed.has(row.alias));assert.equal(fs.statSync(row.source.path).size,row.source.size);if(row.alias.endsWith('.js'))checked(row.source);next.files[row.alias]={...row.source};changed.add(row.alias);}
 for(const a of [...changed].filter(x=>x.endsWith('.js')))new vm.Script(checked(next.files[a]).toString('utf8'),{filename:a});
 assert.equal(spec.unresolvedConflicts.length,0,'Root must resolve conflicts');
 const O=J(spec.inputs[0].path),ex=spec.explicitScopeException;assert.equal(ex.alias,'prologue-source-soundscape-v2.js');assert.equal(F(ex.QA.path).sha256,ex.QA.sha256);
 assert.equal(base.files[ex.alias].sha256,ex.beforeSHA256);assert.equal(next.files[ex.alias].sha256,ex.afterSHA256);const beforeGuard=checked(base.files[ex.alias]).toString('utf8');assert.equal(beforeGuard.split(ex.exactChange.before).length,2);assert.equal(beforeGuard.replace(ex.exactChange.before,ex.exactChange.after),checked(next.files[ex.alias]).toString('utf8'),'only approved source guard may change');
 for(const a of O.protectedAliases)if(a!==ex.alias)assert.deepEqual(next.files[a],base.files[a],a+' protected');for(const[a,d]of Object.entries(O.protected132Descriptors))assert.deepEqual(next.files[a],d,a+' 132 protected descriptor');
 let templateReplay=checked(base.files['native-player-template.html']).toString('utf8');for(const h of spec.templateMerge){assert.equal(templateReplay.split(h.before).length,2,h.component+' unique template anchor');templateReplay=templateReplay.replace(h.before,h.after);}assert.equal(templateReplay,checked(next.files['native-player-template.html']).toString('utf8'),'template exact narrow merge');
 const manifest=J(next.files['packs/dwl/manifest.json'].path),old=JSON.parse(checked(base.files['packs/dwl/manifest.json']));assert.equal(manifest.version,'0.1.21');assert.equal(manifest.files.length,870);assert.deepEqual(manifest.files.slice(0,868),old.files);
 for(const a of ['packs/core/manifest.json','packs/shared/manifest.json','director-runtime.js','storyboard-runtime.js','voice-timing.js','rules-offline-manifest.json'])assert.deepEqual(next.files[a],base.files[a],a);
 for(const a of ['packs/catalog.json','release-config.json']){const original=JSON.parse(checked(base.files[a])),after=J(next.files[a].path);const expected=structuredClone(original),p=expected.packs.find(x=>x.id==='dwl');p.version='0.1.21';p.bytes+=4184502;assert.deepEqual(after,expected,a);}
 for(const a of spec.newRuntimeAliases)assert(next.files[a]&&!rt.files.some(r=>r.path===a));
 const html=checked(next.files['native-player-template.html']).toString('utf8'),src=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(x=>x[1]);assert.equal(src.length,new Set(src).size);let last=-1;for(const a of spec.newRuntimeAliases){const i=src.indexOf(a);assert(i>last,a+' script order');last=i;}
 assert.equal(Object.keys(next.files).length,1856);assert.deepEqual(F(CURRENT),current);
 return {spec,current,base,rt,plan,next,changed,summary:{guardOnly:true,formalVersion:c.version,plannedLabel:LABEL,parentRuntime:rt.buildId,proposedTFiles:1856,proposedRuntimeFiles:439,DWL021Files:870,newMediaBytes:4184502,canCompile:!J(BUDGET).gameMode&&!J(BUDGET).paused,mediaBodyReads:0,servicesStarted:0,network:0}};
}
function extension(rows){
 const original=core.deriveRuntime.toString();let source=original;
 for(const [before,after]of [['oldrt.files.filter','[...oldrt.files,...ADDED_ROWS].filter'],['files:oldrt.files.map','files:[...oldrt.files,...ADDED_ROWS].map']]){assert.equal(source.split(before).length,2);source=source.replace(before,after);}
 return Function('H','E','identity','assert','ADDED_ROWS','return ('+source+');')(core.H,core.E,core.identity,assert,rows);
}
function compile(c){
 core.checkCompileBudget(J(BUDGET));const out=P+'/candidate-'+LABEL;assert(!fs.existsSync(out),'do not overwrite a previous attempt');
 // Actual new bodies are read once here, after the game gate, before any output is written.
 for(const row of c.spec.sourceAdditions){core.checkCompileBudget(J(BUDGET));checked(row.source);}
 for(const row of c.rt.files){core.checkCompileBudget(J(BUDGET));checked(c.base.files[row.path]);}
 assert.deepEqual(F(CURRENT),c.current);fs.mkdirSync(out);const T=c.next,changed=new Set(c.changed);
 function save(alias,body){core.checkCompileBudget(J(BUDGET));const p=out+'/'+alias;fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body,{flag:'wx'});T.files[alias]={...c.base.files[alias],path:p,size:body.length,sha256:H(body)};changed.add(alias);}
 save('framework-version.js',Buffer.from('window.AH_FRAMEWORK_VERSION='+JSON.stringify({label:LABEL,date:'2026-12-11',revision:133})+';\n'));
 const build=H(E({source:F(SP),parent:c.spec.parentTransport})).slice(0,16);for(const [a,key]of [['player-build.js','PLAYER_BUILD'],['player-version.js','PLAYER_AVAILABLE_BUILD']])save(a,Buffer.from('window.'+key+'='+JSON.stringify({id:build,builtAt:'2026-12-11',note:LABEL+' · 四章有序七镜与序章门声及Core提示候选'})+';\n'));
 const plan=structuredClone(c.plan);for(const row of plan.runtimeCode)if(T.files[row.alias])Object.assign(row,{path:T.files[row.alias].path,size:T.files[row.alias].size,sha256:T.files[row.alias].sha256});for(const a of c.spec.newRuntimeAliases)plan.runtimeCode.push({alias:a,kind:'shared-framework',...T.files[a]});plan.dwl021Unified133={sourceSpecSHA256:F(SP).sha256,newRuntimeAliases:c.spec.newRuntimeAliases,resourceFiles:870};save('native-framework-load-plan.json',E(plan));
 const derive=extension(c.spec.newRuntimeAliases.map(a=>({path:a,size:T.files[a].size,sha256:T.files[a].sha256}))),result=derive(c.rt,T.files,checked(c.base.files['sw.js']).toString('utf8'),LABEL);save('sw.js',result.sw);save('runtime-manifest.json',E(result.rt));T.runtimeBuildId=result.build;
 assert.equal(result.rt.previousRuntimeBuildId,c.rt.buildId);assert.equal(result.rt.files.length,439);assert.equal(Object.keys(T.files).length,1856);
 for(const [a,d]of Object.entries(c.base.files))if(!changed.has(a))assert.deepEqual(T.files[a],d,a);
 for(const row of result.rt.files){const d=T.files[row.path];assert.equal(d.sha256,row.sha256);assert.equal(d.size,row.size);}
 assert.deepEqual(F(CURRENT),c.current);core.checkCompileBudget(J(BUDGET));const tp=out+'/transport-reference.candidate.json';fs.writeFileSync(tp,E(T),{flag:'wx'});
 const receipt={status:'compiled-private-not-installed-not-GUI-tested-not-published',label:LABEL,transport:F(tp),runtimeBuildId:result.build,previousRuntimeBuildId:c.rt.buildId,sourceSpec:F(SP),currentUnchanged:c.current,newMediaBodyBytesVerified:4184502,mediaCopies:0,servicesStarted:0,network:0};fs.writeFileSync(out+'/编译回执.json',E(receipt),{flag:'wx'});return receipt;
}
module.exports={preflight,compile};if(require.main===module)try{assert(process.argv.length===2||(process.argv.length===3&&process.argv[2]==='--compile'));if(process.argv[2])core.checkCompileBudget(J(BUDGET));const c=preflight();console.log(JSON.stringify(process.argv[2]?compile(c):c.summary));}catch(e){console.error(e.stack);process.exitCode=1;}
