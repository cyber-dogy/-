/* Actual release modules with fixture cache/DOM. Never writes parent frozen reports. */
const fs=require('fs'),path=require('path'),Module=require('module');
const O=__dirname,D=path.dirname(O),dir=path.join(D,'框架章节导演桥接-v1-DWLHouse');
const entry=path.join(dir,'test_release_bridge.cjs');let s=fs.readFileSync(entry,'utf8');
s=s.replace("Bridge=require('./framework/house-release-bridge.js')","Bridge=require("+JSON.stringify(path.join(D,'框架章节导演桥接-v2-持续owner守卫/framework/house-release-bridge.js'))+")");
const extra=`
await test('portable soundscape data passes actual policy and manager',async()=>{
const e=await env(),p=clone(payload),m=clone(e.m),d=JSON.parse(fs.readFileSync(${JSON.stringify(path.join(O,'house-soundscape.delta.json'))},'utf8'));
p.data.director.chapters.dwl[0].runtimeContract.soundscape=d.soundscape;Object.assign(p.data.voices,d.additionalVoices);m.files.push(...d.additionalFiles);
e.world.AHPacks.validateManifest(e.realm(m));const r=e.world.ReleasePackRuntime.validatePayload(e.realm(p),e.realm(m));assert.equal(r.ok,true,JSON.stringify(r.errors));
assert.equal(d.soundscape.music.length,2);assert.equal(d.soundscape.sfx.length,9);assert.equal(d.additionalFiles.length,12);assert.equal(d.soundscape.publicationAllowed,false);assert.equal(d.soundscape.automaticAudioOwnerCreated,false);
for(const a of d.soundscape.automaticFXAlignments){assert.equal(a.currentPortableBindingVerified,true);assert.equal(a.boundSourceChainId,p.data.director.chapters.dwl[0].runtimeContract.sourceChainId);assert.equal(a.enabledByDefault,false);}
});`;
s=s.replace('const report={passed',extra+'\nconst report={passed');
s=s.replace('console.log(JSON.stringify(report,null,2));','console.log(JSON.stringify({actualGroups:passed,soundDataPolicyPassed:true,nativeAudio:false}));');
const write=fs.writeFileSync;fs.writeFileSync=(p,t)=>{if(path.resolve(p)!==path.join(dir,'真实包模块与宿主桥接回归.json'))throw Error('unexpected write');write(path.join(O,'实际正式包策略与声景数据兼容验证.json'),t)};
const m=new Module(entry,module);m.filename=entry;m.paths=Module._nodeModulePaths(dir);m._compile(s,entry);