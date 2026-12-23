const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
globalThis.Doctrine=require('../doctrines.js');
const Galaxy=require('../engine.js');
const Leaderboard=require('../leaderboard.js');
const Doctrine=globalThis.Doctrine;
const source=name=>fs.readFileSync(require.resolve('../'+name),'utf8');

function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
function campaign(store=new Map()){
  return vm.runInNewContext(source('campaign.js')+';Campaign',{Galaxy,Doctrine,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
}
function makeRun({pilot=0,world=0,seed=1,gear,doctrines=[],knownRelics=[],level=1,...modes}={}){
  const run=new Galaxy.Survivor(pilot,world,rng(seed));
  run.setViewport(960,600);
  Object.assign(run,{knownRelics:[...knownRelics],level,need:1e9},modes);
  if(gear)run.gear={...gear};
  run.setDoctrines(doctrines);run.hp=run.maxHp;run.stageOffset=0;
  return run;
}
function dummy(run,x,y,extra={}){
  const e=run.spawnUnit('BAT1',false,0,{x:run.x+x,y:run.y+y});
  return Object.assign(e,{hp:1e6,maxHp:1e6,speed:0,contact:0,knockback:1,bodyX:0,bodyY:0},extra);
}
function die(run){run.stats.revivals=0;run.inv=0;run.hurt(1e6)}
function enterDuel(run){
  run.x=1920;run.step(1/60);
  return run.enemies.find(e=>e.rank===2);
}

test('Maul only joins after his duel, not after an Endless cycle on Naboo',()=>{
  const finish=(endless,fight)=>{
    const c=campaign(),p=c.profile(),run=makeRun({world:6,endless});
    if(endless){run.stageOffset=1801;run.director();assert.equal(run.cycle,2)}
    if(fight){const maul=enterDuel(run);run.damage(maul,maul.hp+1,0,0,'saber')}
    if(run.mode==='play')die(run);
    c.record(p,'naboo',6,c.evidence(run));
    return {mode:run.mode,maul:p.journal.owned.includes(13),clears:[...(p.journal.stageClears||[])]};
  };
  assert.deepEqual(finish(true,false),{mode:'lost',maul:false,clears:[]});
  assert.deepEqual(finish(true,true),{mode:'won',maul:true,clears:['6/normal']});
  assert.deepEqual(finish(false,true),{mode:'won',maul:true,clears:['6/normal']});
});

test('Ilum is only cleared and paid with the Kyber Signet in every mode',()=>{
  for(const modes of [{},{fast:true},{inverse:true},{endless:true},{endless:true,inverse:true}])for(const signet of [false,true]){
    const c=campaign(),p=c.profile(),run=makeRun({world:12,...modes});
    if(signet)run.takeRelic(7);
    if(run.mode==='play'){run.stageOffset=121;run.director();assert.equal(run.reaperTime,true);die(run)}
    const label=JSON.stringify({...modes,signet}),evidence=c.evidence(run);
    c.record(p,'ilum',12,evidence);
    assert.equal(run.mode,signet?'won':'lost',label);
    assert.equal(evidence.cleared,signet,label);
    assert.equal(p.journal.stageClears?.length||0,Number(signet),label);
    assert.equal(c.bank().credits,signet&&modes.inverse?1000:0,label);
    assert.equal(Leaderboard.entry(run).cleared,signet,label);
  }
});

test('running out the Ilum clock does not announce a cleared sector',()=>{
  const notice=world=>{const run=makeRun({world});run.stageOffset=run.stage.mods.TimeLimit;run.director();return run.notice};
  assert.equal(notice(0),'Sector cleared · Imperial Inquisitors inbound');
  assert.equal(notice(12),'Time limit reached · Imperial Inquisitors inbound');
});

test('mission results show damage on the combat number scale without changing the score',()=>{
  const run=makeRun(),e=dummy(run,90,0);
  run.damage(e,7,0,0,'saber');
  const shown=String(run.fx.find(f=>f.k==='damage').amount*10),before=JSON.stringify(run.scorecard);
  run.mode='lost';
  const html=vm.runInNewContext(source('app.js').match(/function missionResults\(\)\{[^]*?\n\}/)[0]+';missionResults()',{run,pilots:Galaxy.pilots,Galaxy,gear:Galaxy.gear,Coop:{guest:false,other:()=>null},Leaderboard,Doctrine,missionTime:()=>'01:00'});
  assert.equal(shown,'70');
  assert.ok(html.includes('<th scope="row">Mace Windu</th><td>0</td><td>70</td>'),html);
  assert.ok(html.includes('<dt>'+Galaxy.gear.saber[0]+'</dt><dd>70</dd>'),html);
  assert.equal(JSON.stringify(run.scorecard),before);
  assert.equal(Leaderboard.entry(run).damage,7);
});

test('doctrine and flamethrower damage scales on Maul and rescue guards exactly like a weapon',()=>{
  const taken=(run,e,id)=>{const hp=e.hp;run.damage(e,1,0,0,id);return +(hp-e.hp).toFixed(6)};
  const naboo=makeRun({world:6,gear:{saber:8}}),maul=enterDuel(naboo);maul.hp=maul.maxHp=1e6;maul.action=null;
  const guard=Object.assign(dummy(naboo,300,0),{guard:true,refID:undefined}),trooper=dummy(naboo,400,0);
  for(const id of ['saber','resonance','soresu','djemSo','flame']){
    assert.equal(taken(naboo,maul,id),20,id+' on Maul');
    assert.equal(taken(naboo,guard,id),20,id+' on a guard');
    assert.equal(taken(naboo,trooper,id),1,id+' on a regular enemy');
  }
});

test('the evolved Saberstaff trail is credited to the Saberstaff and reaches bosses',()=>{
  const run=makeRun({pilot:13,world:6,gear:{staff:9}}),maul=enterDuel(run);
  run.enemies=[maul];Object.assign(maul,{hp:1e6,maxHp:1e6,action:null,kx:0,ky:0});
  run.walking=true;run.attack({id:'staff',i:0,count:1});run.walking=false;
  for(let i=0;i<12;i++){run.t+=1/60;run.advanceWeapons(1/60)}
  const trail=run.zones.find(z=>z.trail);
  assert.equal(trail.id,'staff');
  run.shots=[];Object.assign(maul,{x:trail.x,y:trail.y,hp:1e6,kx:0,ky:0});run.zones=[{...trail,tick:run.t}];run.scorecard={};run.fx=[];
  run.advanceWeapons(1/60);
  assert.ok(Math.abs(1e6-maul.hp-trail.damage*20)<1e-6);
  assert.deepEqual(Object.keys(run.scorecard[run.scoreOwner].weapons),['staff']);
  assert.deepEqual([maul.kx,maul.ky],[0,0]);
  assert.equal(run.fx.some(f=>f.k==='blast'),true);
});

test('an ion charge never shortens Force Stasis and the ice look lasts as long as the freeze',()=>{
  for(const [stasis,ion] of [[11.7,10],[2,10]]){
    const run=makeRun({gear:{stasisBeam:7}}),e=dummy(run,0,-90);
    run.weaponStats=()=>({duration:stasis*1000});run.stats.duration=1;
    run.stasisTick=8;
    run.castStasis(false,run.weaponStats());
    assert.equal(e.frozen,stasis);assert.equal(e.stasisUntil,stasis);
    run.takeSupply('stun');
    assert.equal(e.frozen,Math.max(stasis,ion));
    assert.equal(e.frozenAt,0);
    run.t=e.frozen-.01;const before=[e.x,e.y];e.speed=60;run.step(1/240);
    assert.deepEqual([e.x,e.y],before);
  }
});

test('enemies spawned on the same point separate the same way every time',()=>{
  const spread=()=>{
    const run=makeRun({world:12});
    run.enemies=[0,1,2,3].map(()=>dummy(run,100,100));
    for(let i=0;i<90;i++)run.spaceEnemies();
    return run.enemies.map(e=>[e.x,e.y]);
  };
  const first=spread(),r=makeRun().spawnUnit('BAT1').bodyR;
  assert.deepEqual(spread(),first);
  for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(first[i][0]-first[j][0],first[i][1]-first[j][1])>r*1.8);
});

test('Inquisitor damage stays in the results but not in the leaderboard score',()=>{
  const run=makeRun({gear:{stasisBeam:9}}),boss=dummy(run,100,0),reaper=dummy(run,-100,0,{hp:6e6,maxHp:6e6,reaper:true});
  run.damage(boss,250,0,0,'stasisBeam');
  const before=Leaderboard.entry(run);
  run.damage(reaper,1,0,0,'stasisBeam');
  const row=run.scorecard[run.scoreOwner],after=Leaderboard.entry(run);
  assert.equal(before.damage,5e5);
  assert.equal(row.damage,35e5);
  assert.equal(row.weapons.stasisBeam,35e5);
  assert.deepEqual([after.score,after.damage],[before.score,before.damage]);
});

test('Shatterpoint adds its extra beams to an evolved Crossfire',()=>{
  const beams=(pilot,doctrines)=>{
    const run=makeRun({pilot,gear:{dl44:9},doctrines});
    run.advanceWeapons(1/60);
    return run.zones.filter(z=>z.beam).length;
  };
  assert.equal(beams(14,['shatterpoint'])-beams(14,[]),3);
  assert.equal(beams(0,['shatterpoint'])-beams(0,[]),1);
});

test('Endless Mustafar resumes its waves after the Keeper and credits one cycle at a time',()=>{
  const run=makeRun({world:4,endless:true,knownRelics:[7]}),later=()=>{run.stageOffset+=5*1800;run.director()};
  run.stageOffset=1800;run.director();
  const keeper=run.enemies.find(e=>e.testamentKeeper);
  later();
  assert.deepEqual([run.cycle,run.enemies.length],[1,1]);
  run.damage(keeper,keeper.hp+1,0,0,'saber');run.enemies=[];
  run.director();
  assert.ok(run.drops.some(d=>d.relic===9));
  assert.deepEqual([run.cycle,run.cycleStart,run.stageMinute],[2,run.stageTime,0]);
  assert.ok(run.enemies.some(e=>e.hp>0));
  later();
  assert.equal(run.cycle,3);
  run.takeRelic(9);run.director();
  assert.deepEqual([run.mode,run.cycle],['play',3]);
});

test('waiting next to the Testament earns no time or score in the other modes',()=>{
  for(const modes of [{},{fast:true},{inverse:true}]){
    const run=makeRun({world:4,knownRelics:[7],...modes});
    run.stageOffset=1800;run.director();
    const keeper=run.enemies.find(e=>e.testamentKeeper);
    Object.assign(keeper,{x:run.x+400,y:run.y});
    run.damage(keeper,keeper.hp+1,0,0,'saber');run.enemies=[];
    const time=run.stageTime,score=Leaderboard.score(run);
    for(let i=0;i<600;i++)run.step(1/60);
    assert.ok(Math.abs(run.stageTime-time)<1e-6);
    assert.deepEqual([Leaderboard.score(run),run.enemies.length,run.mode],[score,0,'play']);
    run.takeRelic(9);
    assert.equal(run.mode,'won');
  }
});

test('Mustafar is cleared by the Keeper relic only while the Signet is owned and the Testament is missing',()=>{
  const outcome=(knownRelics,relic)=>{
    const run=makeRun({world:4,knownRelics});
    run.stageOffset=1800;run.director();run.stageOffset=1861;run.director();
    if(relic)run.takeRelic(9);else die(run);
    return [run.mode,campaign().evidence(run).cleared,run.enemies.some(e=>e.testamentKeeper)];
  };
  assert.deepEqual(outcome([7]),['lost',false,true]);
  assert.deepEqual(outcome([7],true),['won',true,true]);
  assert.deepEqual(outcome([]),['won',true,false]);
  assert.deepEqual(outcome([7,9]),['won',true,false]);
});

test('Mustafar wording names the Keeper as the finale',()=>{
  const app=source('app.js'),run=makeRun({world:4,knownRelics:[7]});
  const hint=vm.runInNewContext(app.slice(app.indexOf('function missionTime('),app.indexOf('let lastVitals='))+';waveHint',{run});
  run.stageOffset=1800;run.director();
  assert.equal(hint(),'Defeat the Testament Keeper and take the Imperial testament.');
  const c=campaign(),p=c.profile(),elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{dataset:{},replaceChildren(){}});return elements.get(id)};
  const render=vm.runInNewContext(app.slice(app.indexOf('function sectorTask('),app.indexOf('function doctrineLimit('))+';renderSectorIntel',{$,profile:p,Campaign:c,Galaxy,worlds:Galaxy.worlds,missionTime:s=>s/60+':00',document:{createElement:()=>({append(){},setAttribute(){}})}});
  const objective=relics=>{p.journal.relics=relics;render(4,{pending:[],completed:[]},false);return $('objective').textContent};
  assert.equal(objective([7]),'Survive 30:00, then defeat the Testament Keeper and take its relic.');
  assert.equal(objective([]),'Survive 30:00.');
  assert.equal(objective([7,9]),'Survive 30:00.');
});

const signets=['silverFocus','goldFocus','wardShard','wrathShard'];
test('Force Recall brings guarded upgrades close without collecting them or waking their sentinels',()=>{
  for(const world of [0,11]){
    const run=makeRun({world,knownRelics:[7],forceRecall:true});
    run.stats.magnet=6;run.seedFieldUpgrades();
    const near=d=>Math.hypot(d.x-run.x,d.y-run.y),guarded=()=>run.drops.filter(d=>signets.includes(d.id)),others=run.drops.filter(d=>d.kind==='fieldUpgrade'&&!signets.includes(d.id));
    for(let i=0;i<120;i++){run.enemies=[];run.spawnAt=1e9;run.stageEvents=[];run.step(1/60)}
    assert.equal(guarded().length,4);
    assert.ok(guarded().every(d=>near(d)>120&&near(d)<=151));
    assert.ok(run.sentinelSites.every(site=>!site.awake&&!site.collected));
    assert.ok(others.length&&others.every(d=>d.gone));
    const pick=guarded()[0],site=run.sentinelSites.find(s=>s.id===pick.id);
    Object.assign(run,{x:pick.x-30,y:pick.y,enemies:[]});
    for(let i=0;i<24;i++)run.step(1/60,1,0);
    assert.equal(site.collected,undefined);
    Object.assign(run,{x:pick.x,y:pick.y,enemies:[]});run.step(1/60);run.step(1/60);
    assert.equal(run.gear[pick.id],1);
    assert.equal(site.awake,true);
    assert.equal(run.enemies.filter(e=>e.species==='Ancient Sith sentinel').length,1);
    assert.equal(run.sentinelSites.filter(s=>s.awake).length,1);
  }
});

test('sentinels still wake when an operative walks up to an unrecalled site',()=>{
  const run=makeRun({knownRelics:[7]});run.seedFieldUpgrades();
  const site=run.sentinelSites[0];Object.assign(run,{x:site.x,y:site.y+200});
  run.step(1/60);
  assert.equal(site.awake,true);
  assert.equal(!!run.drops.find(d=>d.id===site.id).guarded,false);
});

test('Force Sense pulls XP and supplies but leaves objectives, guarded and walled-off items',()=>{
  const pulled=(world,knownRelics=[])=>{
    const run=makeRun({world,knownRelics,doctrines:['sense']});run.seedFieldUpgrades();
    run.drops.push({x:900,y:0,v:1},{x:-900,y:0,v:0,kind:'bacta'},{x:0,y:900,v:-1},{x:0,y:-900,v:0,kind:'codeCylinder'});
    run.t=120;run.tickDoctrines();
    return test=>run.drops.filter(test).map(d=>!!d.pull);
  };
  const all=(list,value)=>{assert.ok(list.length);assert.ok(list.every(v=>v===value))};
  const hoth=pulled(1),tatooine=pulled(0,[7]),deathStar=pulled(5),petranaki=pulled(11),ilum=pulled(12);
  all(hoth(d=>['relic','doctrine','codeCylinder'].includes(d.kind)),false);
  all(hoth(d=>d.v||d.kind==='bacta'||d.kind==='credits'||d.kind==='fieldUpgrade'),true);
  all(tatooine(d=>signets.includes(d.id)),false);
  all(tatooine(d=>d.kind==='fieldUpgrade'&&!signets.includes(d.id)),true);
  all(deathStar(d=>d.maraKey),false);
  all(petranaki(d=>d.kind==='fieldUpgrade'),false);
  all(petranaki(d=>d.v),true);
  all(ilum(d=>d.kind==='relic'),false);
});

test('Force Sense still gathers Petranaki upgrades that Force Recall brought inside the arena',()=>{
  const run=makeRun({world:11,doctrines:['sense'],forceRecall:true});run.seedFieldUpgrades();
  run.director();run.t=120;run.tickDoctrines();
  const items=run.drops.filter(d=>d.kind==='fieldUpgrade');
  assert.equal(items.length,16);
  assert.ok(items.every(d=>d.pull));
});

test('every evolved practice weapon uses the evolved rank and Force Stasis casts Force Dominion',()=>{
  const app=source('app.js'),nodes={};
  const code=app.match(/function trainingEvolves[^\n]*\nfunction trainingCap[^\n]*/)[0]+app.match(/\nfunction demo\(\)\{[^]*?\n\}/)[0];
  const lab=vm.createContext({Galaxy,worlds:Galaxy.worlds,pilot:20,world:0,testPower:'',testRank:1,practiceModifier:'',run:null,labTabs:[],$:id=>nodes[id]??={hidden:true,children:[]},syncViewport(){},markLab(){},showLabPanel(){},hud(){},dialog(){},draw(){}});
  vm.runInContext(code,lab);
  const evolve=id=>vm.runInContext(`testPower="${id}";testRank=trainingCap();demo();run`,lab);
  for(const id of Object.keys(Galaxy.data.weaponIDs))if(lab.trainingEvolves(id))assert.ok(Galaxy.evolvedWeapon(id,evolve(id).gear[id]),id);
  const run=evolve('stasisBeam'),target=dummy(run,30,0);
  run.enemies=[target];run.spawnAt=1e9;
  for(let i=0;i<600&&!run.fx.some(f=>f.k==='forceDominion');i++)run.step(1/60);
  for(let i=0;i<60;i++)run.step(1/60);
  assert.ok(target.hp<=target.maxHp/2);
});

test('cards show the real cadence of Saberstaff and Divided Blades on the move',()=>{
  for(const [pilot,id,standing] of [[13,'staff',null],[12,'sundering','2 s cooldown']])for(const doctrines of [[],['ataru']]){
    const run=makeRun({pilot,doctrines}),starts=[],attack=run.attack;
    run.director=()=>{};
    run.attack=function(v){if(v.id===id&&!v.i)starts.push(run.t);return attack.call(this,v)};
    const card=run.describeRank(id),shown=Number(card.match(/([\d.]+) s (?:cooldown )?while moving/)[1]);
    for(let i=0;i<1200;i++)run.step(1/60,1,0);
    const real=(starts.at(-1)-starts[0])/(starts.length-1);
    assert.ok(Math.abs(real-shown)<.025,`${id} card ${shown} real ${real}`);
    if(standing)assert.ok(card.includes(standing));
  }
});

test('every weapon rank card says what the rank changes',()=>{
  for(const id of Object.keys(Galaxy.data.weaponIDs)){
    const run=makeRun();run.gear={};run.refreshStats();
    let last=run.describeRank(id);
    for(let rank=1;rank<Math.min(8,Galaxy.sheet(id).length);rank++){
      run.gear={[id]:rank};run.refreshStats();
      const card=run.describeRank(id);
      assert.notEqual(card,last,id+' '+(rank+1));
      assert.match(card,/ → /,id+' '+(rank+1));
      last=card;
    }
  }
  const run=makeRun({gear:{rockets:1}});
  assert.match(run.describeRank('rockets'),/20 → 30 damage/);
  run.upgrade('rockets');run.advanceWeapons(0);
  assert.equal(run.shots[0].damage*10,30);
  assert.match(makeRun({pilot:9}).describeRank('fault'),/100 → 200% area/);
});

test('card counts match what one attack fires',()=>{
  const fired=(id,rank)=>{
    const run=makeRun({gear:{[id]:rank}});dummy(run,80,0);
    for(let i=0;i<60;i++){run.advanceWeapons(0);run.t+=.02;run.timer[id]=9}
    return id==='saber'?run.fx.filter(f=>f.k==='saber').length:run.shots.length;
  };
  const shown=(id,rank)=>{const run=makeRun();run.gear=rank>1?{[id]:rank-1}:{};run.refreshStats();return run.describeRank(id)};
  for(const id of ['saber','darts','dl44','holdout'])for(const rank of [1,2,4])assert.ok(shown(id,rank).endsWith(fired(id,rank)+' per attack.'),id+' '+rank);
  assert.doesNotMatch(shown('saber',1),/second/i);
  assert.doesNotMatch(shown('darts',4),/three/i);
  assert.match(shown('dl44',1),/diagonals/);assert.match(shown('holdout',1),/up, down, left and right/);
});

test('Rebel Air Wing rank cards and pause details describe both zones',()=>{
  for(const id of ['goldWing','redWing']){
    const run=makeRun({gear:{[id]:9}});run.airWingRank=2;
    const card=run.describeRank(id);
    assert.ok(card.startsWith(Galaxy.equipmentText.airWing));
    assert.match(card,/1 → 0\.75 s cooldown · 20 per zone/);
    run.zones=[];run.attack({id,i:0,count:1});
    assert.equal(run.fx.filter(f=>f.k==='strafe').length,2);
  }
  const effect=vm.runInNewContext(source('app.js').match(/function pauseGearEffect\([^]*?\n\}/)[0]+';pauseGearEffect',{run:{survivor:true},Galaxy,gear:Galaxy.gear});
  assert.equal(effect('redWing',true),Galaxy.equipmentText.airWing);
});

test('the Shatterpoint text names exactly the starting weapons it cannot help',()=>{
  const text=Doctrine.byId.get('shatterpoint').text;
  const helpless=Galaxy.pilots.map((_,pilot)=>pilot).filter(pilot=>{
    const id=Galaxy.starter(pilot),count=doctrines=>{const run=makeRun({pilot,doctrines});return run.volleyCopies(id,run.weaponStats(id))};
    const gain=count(['shatterpoint'])-count([]);
    assert.ok([0,3].includes(gain),Galaxy.pilots[pilot].name);
    assert.equal(text.includes(Galaxy.gear[id][0]),!gain,Galaxy.pilots[pilot].name);
    return !gain;
  });
  assert.deepEqual(helpless.map(id=>Galaxy.pilots[id].name),['Yoda','Kit Fisto','Obi-Wan Kenobi','Revan']);
});

test('Sith troopers on Star Forge do not count as Imperial troopers',()=>{
  const kills=(world,refID)=>{
    const run=makeRun({world}),e=run.spawnUnit(refID);
    run.damage(e,e.hp+1,0,0,'saber');
    return [e.species,run.trooperKills||0,run.kills];
  };
  assert.deepEqual(kills(14,'BRIDGE_TRAINEE'),['Sith trooper',0,1]);
  assert.deepEqual(kills(1,'BUER'),['snowtrooper',1,1]);
  assert.deepEqual(kills(5,'BUER'),['stormtrooper',1,1]);
});

test('the Bossk and Dioxis hints name the waves that really hold their targets',()=>{
  const waves=world=>Galaxy.data.stages[Galaxy.data.stageIDs[world]].waves.filter(w=>w.enemies.includes('BUER')).map(w=>w.minute+1);
  assert.deepEqual(waves(1),[12,19,21,22,23]);assert.deepEqual(waves(5),[12,19,21,22,23]);
  for(const world of [0,2,3,4,6,7,9,10,11,12,13,14])assert.deepEqual(waves(world),[]);
  const run=makeRun({world:1});run.spawnUnit('BUER');run.damage(run.enemies.at(-1),1e6,0,0,'saber');
  assert.equal(run.buerKills,1);
  const c=campaign(),named=/Hoth snowtroopers or Death Star stormtroopers.* in waves 12, 19 and 21–23/;
  assert.match(c.unlockHint(17,c.profile(),false),named);
  assert.match(source('unlocks.js').match(/const sentries="([^"]+)"/)[1],named);
  for(const file of ['campaign.js','unlocks.js','README.md'])assert.doesNotMatch(source(file),/horned/i);
});

test('shop text and README prices match what the shop charges',()=>{
  const c=campaign(),account=c.bank();
  assert.equal(c.upgrades.cell.effect,'-2.5% cooldown per rank.');
  const run=makeRun();run.equip({cell:1});
  assert.equal(run.stats.cooldown,.975);
  const prices=Object.fromEntries([...source('README.md').matchAll(/^\| ([^|]+) \| [^|]+ \| (?:\d+|Shop only) \| \d+ \| ([\d,]+) \|$/gm)].map(([,name,price])=>[name.toLowerCase(),Number(price.replace(/,/g,''))]));
  assert.equal(prices['tactical redraw'],500);
  for(const [id,item] of Object.entries(c.upgrades))if(prices[item.name.toLowerCase()]!==undefined)assert.equal(prices[item.name.toLowerCase()],c.cost(id,0,account),id);
});

test('pickup, Inverse and unlock wording matches the rules',()=>{
  const run=makeRun(),e=dummy(run,4000,0);run.takeSupply('stun');
  assert.equal(e.frozen,10);
  assert.match(source('app.js'),/stun:"Freezes every enemy on the field for 10 seconds\./);
  const inverse=makeRun({inverse:true}),scale=minute=>{inverse.stageOffset=minute*60;return Number(inverse.enemyHealthMultiplier.toFixed(2))};
  assert.deepEqual([scale(0),scale(29)],[3,4.45]);
  assert.match(source('README.md'),/\*\*Inverse\*\* starts enemies at triple health.*4\.45× health and 29% more speed in minute 29/);
  assert.ok(source('unlocks.js').includes('evolve '+Galaxy.gear.twins[0]));
  assert.doesNotMatch(source('README.md'),/cyan-marked/);
});

test('mode summaries describe Mortis and Ilum by their real goals',()=>{
  const app=source('app.js'),profile={},node={};
  const summary=(world,modes={})=>{
    vm.runInNewContext(app.match(/function updateModeSummary\(\)\{[^]*?\n\}/)[0]+';updateModeSummary()',{Galaxy,world,sectorPreview:null,profile:{...profile,...modes},$:()=>node});
    return node.textContent;
  };
  assert.equal(summary(0),'Normal · 30 min');
  assert.equal(summary(13),'Normal · boss duel, no time limit');
  assert.equal(summary(12),'Normal · recover the Signet, Inquisitors from 2 min');
  assert.equal(summary(12,{fast:true}),'Hurry · recover the Signet, Inquisitors from 1 min');
  assert.match(summary(1,{inverse:true}),/enemy HP from 3× and rising/);
});

test('the stats panel shows real caps, doctrine projectiles and the same HP as the HUD',()=>{
  const app=source('app.js');
  const panel=run=>{
    const html=vm.runInNewContext(app.match(/function characterStats\([^]*?\n\}/)[0]+';characterStats()',{run,pilots:Galaxy.pilots,Galaxy});
    return Object.fromEntries([...html.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(([,label,value])=>[label,value]));
  };
  const run=makeRun({pilot:3,doctrines:['shatterpoint']});
  run.hp=41.2;run.stats.cooldown=-.11;run.stats.curse=1.3;
  const stats=panel(run);
  assert.equal(stats.HP,Math.ceil(run.hp)+' / '+run.maxHp);
  assert.match(app,/const health=Math\.ceil\(run\.hp\)/);
  assert.equal(stats.Cooldown,'-90%');
  assert.equal(stats['Enemy strength'],'+30%');
  assert.equal(stats.Curse,undefined);
  assert.equal(stats['Extra projectiles'],'+1 · starter +3');
  assert.equal(run.volleyCopies('bolt',run.weaponStats('bolt')),1+3);
  assert.equal(panel(makeRun({pilot:2,doctrines:['shatterpoint']}))['Extra projectiles'],'+1');
  assert.equal(panel(makeRun({pilot:3,gear:{bolt:1,splitter:2}}))['Extra projectiles'],'+2');
});

test('draft tools count uses correctly and say what Skip gives',()=>{
  const app=source('app.js');
  const tools=n=>{
    const run=Object.assign(makeRun(),{mode:'choice',cards:['lens'],banishes:n,skips:n,redrawsLeft:n,canRedraw:true}),modal={querySelector:()=>null},elements={modal,hud:{},lab:{querySelectorAll:()=>[]}};
    vm.runInNewContext(app.match(/function characterStats\([^]*?\n\}/)[0]+'\n'+app.match(/function dialog\(\)\{[^]*?\n\}/)[0]+';dialog()',{run,Galaxy,pilots:Galaxy.pilots,gear:Galaxy.gear,$:id=>elements[id],inquisitorHold:()=>false,Coop:{watchedReward:()=>null,rewardSeconds:()=>0,other:()=>null},showingChest:()=>false,screen:'play',document:{hidden:false},trackPlayTime(){},pauseMapObserver:null,testing:true,banishMode:false,choiceRun:null,choiceLevel:0,performance:{now:()=>1000},powerIcon:()=>'',recipe:()=>'',loadout:()=>'',checkpointMission(){}});
    return modal.innerHTML.match(/<div class="drafttools">[^]*?<\/div>/)[0];
  };
  assert.equal(tools(1).match(/1 use left/g).length,3);
  assert.equal(tools(3).match(/3 uses left/g).length,3);
  assert.match(tools(1),/20% XP toward next level/);
  const run=makeRun();Object.assign(run,{mode:'choice',need:50,xp:0,skips:1,cards:['lens']});
  run.draftAction('skip');
  assert.equal(run.xp,10);
});

test('objective labels never cover each other, a marker, the HUD, a notice, the loadout or a boss bar',()=>{
  const app=source('app.js'),placer=app.slice(app.indexOf('function guidePlacer'),app.indexOf('function draw(){'));
  const from=app.indexOf('const vader=camps.some'),guides=app.slice(from,app.indexOf('  if(boss){',from));
  for(const world of [3,5])for(const [cw,ch,hud,kit,note] of [[1280,720,47,[126,636,256,68],108],[390,844,87,[10,760,256,68],127],[844,390,41,[684,326,150,56],62]])for(const boss of [false,true]){
    const run=makeRun({world}),texts=[],icons=[];let at=[0,0];
    run.seedFieldUpgrades();
    run.enemies=boss?[{hp:1,rank:1,x:run.x,y:run.y}]:[];
    const itemGuides=run.drops.filter(d=>['relic','doctrine'].includes(d.kind));
    assert.ok(itemGuides.length>2);
    const g=new Proxy({translate:(x,y)=>{at=[x,y]},measureText:t=>({width:t.length*7.2}),fillText:(t,x,y)=>texts.push([x-t.length*3.6,y-9,x+t.length*3.6,y+2])},{get:(o,k)=>o[k]||(()=>{}),set:()=>true});
    const boxes={hud:{offsetTop:0,offsetHeight:hud},alert:{offsetTop:note,offsetHeight:boss?20:0},kit:{offsetLeft:kit[0],offsetTop:kit[1],offsetWidth:kit[2]}};
    vm.runInNewContext(placer+'{'+guides+'}',{run,itemGuides,world,cw,ch,g,Galaxy,Doctrine,s:1,side:0,testing:false,camps:[],nearestChest:null,pilots:[],powerGlyphs:{},guidePaths:new Map(),$:id=>boxes[id],Art:{poly:(_,__,p)=>{if(p[0]===13)icons.push([at[0]-7,at[1]-7,at[0]+7,at[1]+7])}}});
    assert.ok(texts.length>1);
    const fixed=[[0,-ch,cw,hud],[kit[0],kit[1],kit[0]+kit[2],ch],...(boss?[[cw*.25,ch-64,cw*.75,ch-41],[0,note,cw,note+20]]:[])];
    const apart=(a,b)=>assert.ok(a[0]>=b[2]||a[2]<=b[0]||a[1]>=b[3]||a[3]<=b[1],JSON.stringify({world,cw,boss,a,b}));
    texts.forEach((a,i)=>{
      for(const b of [...texts.slice(i+1),...icons])apart(a,b);
      assert.ok(a[0]>=0&&a[2]<=cw&&a[3]<=ch);
    });
    for(const a of [...texts,...icons])for(const b of fixed)apart(a,b);
  }
});

test('narrow windows keep the results table, sector art, loadout and footer inside their boxes',()=>{
  const css=source('style.css'),block=(query,text)=>css.split('\n').some((line,i,all)=>line.includes('@media '+query)&&all.slice(i,i+80).join('\n').split('\n}')[0].includes(text));
  assert.match(css,/@media \(max-width:600px\) and \(orientation:portrait\) \{ \.result-scroll \{ grid-template-columns:minmax\(0,1fr\);/);
  assert.doesNotMatch(css,/@media \(pointer:coarse\) and \(orientation:portrait\) \{ \.result-scroll/);
  assert.ok(block('(max-width:740px)','#menu footer .control-hint { display:none; }'));
  const portrait=css.slice(css.indexOf('#menu #sectors .sector-group .sector { display:grid; grid-template-rows:23px'));
  assert.ok(Number(portrait.match(/#menu #sectors \.sector canvas \{ width:\d+px; height:(\d+)px/)[1])<=23);
  assert.match(css,/@media\(max-width:600px\)\{#kit\{left:max\(10px[^}]*max-width:calc\(100% - 20px\)\}#kit \.loadrow\{grid-template-columns:54px repeat\(var\(--slots,5\),minmax\(0,27px\)\)/);
});

test('a boss whose body reaches past its sprite shows the exact contact ring',()=>{
  let arcs=[];
  const g=new Proxy({arc:(...a)=>arcs.push(a)},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});
  class Image{set src(url){this.complete=true;this.naturalWidth=url.includes('/sector-')?640:1280;this.naturalHeight=4096}}
  const context=vm.createContext({Image,Art:{},Galaxy,document:{createElement:()=>({getContext:()=>g})}});
  for(const file of ['sprite-bounds.js','opus-art.js'])vm.runInContext(source(file),context);
  const ring=(world,id,boss=true)=>{
    const run=makeRun({world}),e=run.spawnUnit(id,boss,0,{x:0,y:0});assert.ok(e.contact<40);
    arcs=[];context.Art.enemy(g,world,e,0);
    return arcs.filter(a=>a[0]===(e.bodyX||0)&&a[1]===(e.bodyY||0)&&a[2]===e.bodyR).length;
  };
  for(const [world,id] of [[10,'MOON_TRINACRIA'],[4,'BOSS_TRINACRIA'],[2,'BOSS_XLARMOR']])assert.equal(ring(world,id),1,id);
  for(const [world,id] of [[0,'BOSS_XLFLOWER'],[6,'BOSS_XLFLOWER'],[3,'BOSS_XLCRAB']])assert.equal(ring(world,id),0,world+id);
  assert.equal(ring(5,'BUER',false),0);
});

test('ricochets turn the shot around but push the enemy away from the shooter',()=>{
  for(const [id,doctrines] of [['bolt',['shien']],['darts',['shien']],['disc',[]],['booma',[]]]){
    const run=makeRun({gear:{[id]:1},doctrines}),e=dummy(run,80,0,{bodyR:5});
    run.timer[id]=999;run.random=()=>0;run.attack({id,i:0,count:1});
    for(let i=0;i<40&&e.hp===e.maxHp;i++){run.t+=1/60;run.advanceWeapons(1/60)}
    assert.ok(run.shots[0].vx<0,id);
    assert.ok(e.kx>0&&Math.abs(e.ky)<.01,id);
  }
});

test('Returning Star turns back at a screen edge for one Shien bounce',()=>{
  const run=makeRun({pilot:6,world:1,gear:{throw:9},doctrines:['shien']});
  run.setViewport(1326,829);run.level=20;run.equip({accelerator:2,prism:5});run.timer.throw=999;run.enemies=[];
  run.attack({id:'throw',i:0,count:1});
  const star=run.shots[0],bounced=[];
  for(let i=0;i<150&&star.life>0;i++){run.t+=1/60;run.advanceWeapons(1/60);if(star.bounces&&bounced.push([Math.abs(star.x-run.x),star.vx])===12)break}
  assert.equal(bounced.length,12);
  assert.equal(star.bounces,1);
  assert.ok(bounced.every(([,vx])=>Math.sign(vx)===Math.sign(bounced[0][1])));
  assert.ok(bounced.at(-1)[0]<run.halfW-100);
});

test('Force Push and Force Repulse shove enemies about a body width out of the way',()=>{
  for(const rank of [1,8,9]){
    const run=makeRun({pilot:9,gear:{fault:rank}}),e=dummy(run,0,-70),y=e.y;
    Object.assign(run,{spawnAt:1e9,stageEvents:[]});run.enemies=[e];run.director=()=>{};
    for(let i=0;i<30;i++)run.step(1/60);
    assert.ok(e.hp<e.maxHp,rank);
    assert.ok(y-e.y>20&&y-e.y<40,rank+': '+(y-e.y));
  }
});

test('Returning Star keeps up with rank VIII Saber throw against a pack',()=>{
  const dps=rank=>{
    const run=makeRun({pilot:1,world:0,seed:6,gear:{throw:rank}}),g=rng(6*991+17);
    run.training=true;run.level=30;run.refreshStats();run.director=()=>{};run.enemies=[];
    for(let i=0;i<20;i++){
      const a=g()*Math.PI*2,d=60+g()*120,e=dummy(run,Math.cos(a)*d,Math.sin(a)*d,{hp:1e7,maxHp:1e7,knockback:0,homeX:run.x+Math.cos(a)*d,homeY:run.y+Math.sin(a)*d});
      e.x=e.homeX;e.y=e.homeY;
    }
    let total=0;const original=run.damage.bind(run);
    run.damage=(e,n,...args)=>{const before=e.hp;original(e,n,...args);if(!e.crate)total+=Math.max(0,before-e.hp)};
    for(let i=0;i<15*60;i++){
      if(run.mode!=='play')run.mode='play';
      run.cards=[];run.xp=0;run.hp=run.maxHp;run.inv=0;
      for(const e of run.enemies){e.x=e.homeX;e.y=e.homeY;e.kx=e.ky=0;e.hp=1e7}
      run.step(1/60,0,0);run.events.clear();
    }
    return total;
  };
  const base=dps(8),evolved=dps(9);
  assert.ok(evolved>=base*.95,`returning star ${evolved} vs rank VIII ${base}`);
});

test('malformed checkpoints and non-finite steps are rejected without losing valid saves',()=>{
  const store=new Map(),c=campaign(store),run=makeRun({pilot:3,world:0});
  run.missionId='guard-check';run.spawnUnit('BAT1');run.drops.push({x:0,y:0,v:1});
  assert.equal(c.checkpoint(run),true);
  const saved=store.get('outerrim.mission.v2');
  assert.ok(c.restore(JSON.parse(saved)));
  for(const mutate of [
    data=>{data.state.scorecard=null},
    data=>{data.state.rubble=null},
    data=>{data.state.stageEvents=[null]},
    data=>{data.state.cullIndex='x'},
    data=>{data.state.drops=[{x:0,y:0,kind:'fieldUpgrade',id:'retired'}]},
    data=>{data.state.drops=[{x:0,y:0}]},
  ]){
    const data=JSON.parse(saved);mutate(data);assert.equal(c.restore(data),null);
  }
  const before=c.bank().credits;
  const bad=Object.assign(makeRun(),{credits:NaN,missionId:'nan-credits'});
  assert.equal(c.settle(bad),true);assert.equal(c.bank().credits,before);
  const live=makeRun();live.t=10;live.x=20;
  live.step(Infinity,1,0);live.step(NaN,1,0);live.step(-1,1,0);
  assert.equal(live.t,10);assert.equal(live.x,20);assert.ok(Number.isFinite(live.hp));
});
