'use strict';
// Scene-level choices, separate from generated data. Existing user overrides remain authoritative.
(()=>{
 const data=window.COMPANION_DATA;if(!data)return;
 const tracks={unease:'46b0afe70197',grand:'404671b07eae',grief:'29527911e43b',chase:'16a5bf08bf17',archives:'fb2af1b4a3d0',power:'50849595d9d8',academy:'f3757d43abbd'};
 const music=data.music.find(x=>x.id==='investigation');
 if(music)music.src='扩展内容包/01-狂热之夜/声音/配乐/暗中的调查-去尾静音循环版.mp3';
 const policy=[];
 function choose(scene,id,reason){id=tracks[id]||id;if(!data.music.some(t=>t.id===id))return;scene.music=id;policy.push({sceneId:scene.id,title:scene.title,chapter:scene.chapter,kind:scene.kind,locationSide:scene.locationSide||null,cardId:scene.cardId||null,musicId:id,musicName:data.music.find(t=>t.id===id).name,reason,sourceText:scene.text||'',status:'configured-awaiting-listening'});}
 const locations={
  '01111':['investigation','investigation','调查员书房：线索与调查持续，保留已选克制调查配乐。'],
  '01112':['room','room','乾坤倒置、地板化为泥土的走廊；诡异空间，不预示敌人。'],
  '01113':['unease','omen','腐肉气味先铺不安；揭示吊挂兽尸后加深恶兆，不擅自触发战斗。'],
  '01114':['omen','omen','冰阶与地下隧道异常寒冷，压迫与不祥；地点揭示不等于交战。'],
  '01115':['power','room','未揭示为高温神秘屏障；已揭示房间只保留诡异基调，怪物冲突另按事件选择。'],
  '01124':['grief','grief','灾后仍在的自宅，损失、胆怯与余悸，不使用轻松小镇。'],
  '01125':['unease','omen','河岸夜间调查；揭示后水下异动加深不祥。'],
  '01126':['unease','archives','南区外部不预泄历史协会；揭示后按记录、地图与私人图书馆查档。'],
  '01127':['unease','unease','南区与来往复杂的老马旅社，维持夜间调查的不安，不变成轻快酒馆。'],
  '01128':['unease','room','紧张忙碌的医院；揭示后精神不安，避免提前战斗。'],
  '01129':['academy','academy','米斯卡塔尼克大学、神秘藏书与深夜校园。'],
  '01130':['unease','unease','繁忙商业区与隐晦贷款，夜间追查不等于战斗。'],
  '01131':['unease','room','商业区外部不提前暴露疯人院内景；揭示后心智牢笼的诡异。'],
  '01132':['unease','unease','东城区普通街巷中继续调查，维持克制不安。'],
  '01133':['omen','omen','古老墓地与地下威胁造成的警惕，不提前用战斗曲。'],
  '01134':['unease','unease','北区办公室、工厂、车站与获取消息的夜间调查。'],
  '01149':['omen','omen','过桥进入寒冷死寂的夜林，缓慢危险感而非追逐。'],
  '01150':['omen','power','未揭示只用共同夜林不祥，不泄变体；揭示后为长期黑暗仪式空地。'],
  '01151':['omen','omen','未揭示共同夜林；揭示扭曲如活物的道路。'],
  '01152':['omen','room','未揭示不泄林中屋；揭示废弃血污屋室的诡异空间。'],
  '01153':['omen','unease','未揭示共同夜林；揭示高地痕迹，准备攀爬仍是调查。'],
  '01154':['omen','omen','荒废古道、杂草夜林，不伪造战斗。'],
  '01155':['omen','omen','虽曾是野餐胜地，当前妖魔威胁仍在，不能播放轻松小镇。'],
  '01156':['power','power','地点原文已明确黑暗仪式、烛火与奥秘符文，不等同怪物已显现。']
 };
 const events={
  '01105:flavor':['room','书房传来异声，空间逐渐异常。'],'01105:back_flavor':['omen','房屋腐败、地板变土，现实崩坏。'],
  '01106:flavor':['omen','地下生物寻找上行路线，威胁将至。'],'01106:back_flavor':['omen','野兽撕开地面，隧道传出嚎叫，恐怖显现而非已在交战。'],
  '01107:flavor':['chase','怪物破门离屋的紧急奔逃。'],'01107:back_flavor':['chase','怪物包围，调查员明确夺路而逃。'],
  '01108:flavor':['room','门消失，被困书房。'],'01108:back_flavor':['room','发现地板上的门，落入异化走廊。'],
  '01109:flavor':['power','明确高温魔法屏障。'],'01109:back_flavor':['power','冰雪与屏障震动、闪光、消散。'],
  '01110:flavor':['combat','祭司破墙径直袭来，已发生直接对抗。'],'01110:back_flavor':['unease','怪物已倒下、喧嚣停歇，回落到丽塔的严肃警告。'],
  '01121a:flavor':['unease','搜寻中感到被追捕，无正面交战。'],'01122:flavor':['unease','调查与时间压力。'],'01122:back_flavor':['omen','午夜钟声、仪式将至。'],
  '01123:flavor':['archives','搜集和盘问信息。'],'01123:back_flavor':['grief','揭露成员受到胁迫、人生被毁的悲哀。'],
  '01143:flavor':['omen','死寂与反常寒冷的密林。'],'01143:back_flavor':['omen','林中非人嚎叫回应，并无可见战斗。'],
  '01144:flavor':['power','仪式吟唱渐强，星光被遮蔽。'],'01144:back_flavor':['power','黑暗力量侵入心智与灵魂。'],
  '01145:flavor':['omen','仪式临近尾声、森林白霜与扭曲。'],
  '01146:flavor':['omen','循线深入危险密林。'],'01146:back_flavor':['unease','循符号发现洞穴，鬼魅人影拦路；尚可选择如何处理。'],
  '01147:flavor':['unease','异教徒挡路，原文允许击败或潜遁，不提前强制交战曲。'],'01147:back_flavor':['power','步入冰冷仪式洞穴。'],
  '01148:flavor':['power','明确召唤阵、符文与仪式场所。'],'01148:back_flavor':['power','破坏召唤阵引发魔法响声与世界扭转。']
 };
 const narrative={
  'web:scenario:torch:step:prologue:text':['archives','在家中讨论报纸、失踪与调查线索，使用查档基调。'],
  'web:scenario:torch:resolution:no_resolution:text':['unease','逃出后的警告和撤离，余患未解。'],
  'web:scenario:torch:resolution:R1:text':['grief','目睹家园焚毁和失去一切，不作胜利颂扬。'],
  'web:scenario:torch:resolution:R2:text':['room','震惊与不信任的谈话，仍有未解威胁。'],
  'web:scenario:torch:resolution:R3:text':['grief','被困无处可逃的失败结局，强调绝望而非持续战斗。'],
  'web:scenario:arkham:step:intro_1:text':['unease','丽塔解释地下威胁，克制谈话。'],
  'web:scenario:arkham:step:intro_2:text':['unease','丽塔交代真相，承接灾后怀疑。'],
  'web:scenario:arkham:step:intro_3:text':['omen','揭示异教阴谋与午夜仪式，威胁升级但未交战。'],
  'web:scenario:arkham:resolution:R1:text':['archives','带着有限信息结束搜查，谨慎整理而非胜利。'],
  'web:scenario:arkham:resolution:R2:text':['omen','午夜已至，时间耗尽。'],
  'web:scenario:tentacles:step:intro:text':['omen','确认复仇仪式，带着恐惧踏入密林。'],
  'web:scenario:tentacles:resolution:no_resolution:text':['grief','丽塔逃亡，怪物持续搜寻杀戮的失败余波。'],
  'web:scenario:tentacles:resolution:R1:text':['title','阻止召唤后的战役收束，安全仍为暂时。'],
  'web:scenario:tentacles:resolution:R2:text':['grief','赶走怪物但身心严重损伤，余悸重于胜利。'],
  'web:scenario:tentacles:resolution:R3:text':['grief','牺牲丽塔换来退去，创伤与负罪的收尾。']
 };
 const generic={study:['investigation','通用书房调查。'],street:['unease','夜街调查，保持不安。'],forest:['omen','夜林低语与危险。'],crypt:['power','地下石室与仪式将至。'],theatre:['room','空剧院的诡异空间。'],museum:['archives','闭馆后研究藏品档案。'],train:['unease','风雨车厢里的悬疑，不擅自追逐。'],jungle:['omen','遗迹密林危险。'],polar:['omen','极地荒寒未知。'],sea:['unease','雾中码头悬疑。'],village:['unease','迷雾村落，避免轻快小镇破坏氛围。']};
 for(const s of data.scenes){
  if(s.campaign==='*'&&s.id.startsWith('room:')){const p=generic[s.id.slice(5)];if(p)choose(s,...p);continue;}
  if(s.campaign!=='core'||s.playMode==='arrival')continue;
  if(s.chapter==='core_prologue'){choose(s,'investigation','用户已选序章调查基调，保留去尾静音循环版。');continue;}
  const room=s.id.match(/^room:core:(\d{5}):(back_flavor|flavor)$/);
  if(room){const p=locations[room[1]];if(p)choose(s,p[room[2]==='back_flavor'?0:1],p[2]);continue;}
  if(narrative[s.id]){choose(s,...narrative[s.id]);continue;}
  const card=s.id.match(/^web:card:([^:]+):(flavor|back_flavor)$/);if(card&&events[card[1]+':'+card[2]])choose(s,...events[card[1]+':'+card[2]]);
 }
 window.SCENE_MUSIC_POLICY={version:2,updatedAt:'2026-11-30',scope:'Core exact scene/card/side choices plus generic environment gallery. Other campaigns untouched.',listeningStatus:'待用户实际试听复核',entries:policy,excludedAutomaticTracks:['a1d62b34307a','404671b07eae'],notes:['不以凑满曲数为目标；轻松小镇与宏大开场暂不自动用于当前核心恐怖段落。','怪物登场选项由导演沿用现场声底，不以提到怪物就提前改成战斗。','正反面相同配乐时保留播放进度；揭示不是强制换曲。','标题曲仅用于阻止召唤后的完整战役收束，效果仍需主观试听。']};
})();
