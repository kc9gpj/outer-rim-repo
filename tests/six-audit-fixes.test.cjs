const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const {Survivor,data}=Galaxy;
const seeded=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

test('repeated multi-reward credit chests keep messages bounded and missions saveable',()=>{
  const run=new Survivor(0,0,()=>.5);run.gear={saber:9,core:5};run.refreshStats();
  for(let i=0;i<100;i++){
    const credits=run.credits;run.openChest(5,true,[false,false,false,false,false]);
    assert.ok(run.notice.length<256);assert.ok(run.credits>credits);
    const prizes=run.chestReveals.shift();assert.equal(prizes.length,5);
    assert.ok(prizes.every(p=>p.id==='credits'&&p.credits>0));
  }
  const store=new Map();
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>{assert.ok(v.length<5000000);store.set(k,v)}}});
  run.mode='paused';assert.ok(campaign.checkpoint(run));assert.ok(campaign.restore());
});

test('wave bosses remain harmful at maximum defang while ordinary enemies can be defanged',()=>{
  for(let world=0;world<14;world++){
    const run=new Survivor(0,world,()=>0);run.stats.defang=1;
    const bosses=new Set(run.stage.waves.flatMap(w=>w.bosses||[]));
    for(const id of bosses){run.enemies=[];assert.equal(run.spawnUnit(id,true).harmless,false,id)}
    const normal=run.spawnUnit('BAT1');assert.equal(normal.harmless,true);
  }
  const run=new Survivor(0,0,()=>0);run.stats.defang=1;
  const boss=run.spawnUnit('BAT4',true,0,{x:run.x,y:run.y});const hp=run.hp;
  run.touchEnemy(boss);assert.ok(run.hp<hp);
});

test('Skip grants a fifth of remaining XP, spends one charge, and protects without upgrading gear',()=>{
  for(const fast of [false,true])for(const xp of [0,5,19]){
    const run=new Survivor(0,0,()=>.5);run.fast=fast;run.need=20;run.xp=xp;run.skips=1;
    run.roll();const gear=JSON.stringify(run.gear);run.draftAction('skip');
    assert.equal(run.xp,xp+(20-xp)*.2);assert.equal(run.skips,0);
    assert.equal(run.inv,.5);assert.equal(JSON.stringify(run.gear),gear);
    assert.ok(run.mode==='play'||run.mode==='choice');
  }
  const none=new Survivor();none.skips=0;none.roll();const xp=none.xp;
  none.draftAction('skip');assert.equal(none.xp,xp);assert.equal(none.mode,'choice');
});

test('Arena retries each boss until one chest succeeds and keeps only one carrier per wave',()=>{
  for(const fast of [false,true]){
    const run=new Survivor(0,11,seeded(9));run.fast=fast;run.t=60/(fast?2:1);run.lightAt=Infinity;
    const wave=run.stage.waves.find(w=>w.minute===1);let attempts=0;
    run.rollChest=()=>++attempts===2?3:0;run.director();
    const bosses=run.enemies.filter(e=>e.rank===1&&wave.bosses.includes(e.refID));
    assert.equal(attempts,2);assert.equal(bosses.filter(e=>e.prize).length,1);
    assert.equal(bosses[0].prize.rewards,3);run.stats.luck=.01;run.rollChest=()=>{throw Error('already rolled at spawn')};
    for(const boss of bosses)run.rewardChest(boss);
    assert.equal(run.drops.filter(d=>d.v<0).length,1);assert.equal(run.drops.find(d=>d.v<0).rewards,3);
    const fail=new Survivor(0,11,seeded(9));fail.t=60;fail.lightAt=Infinity;let rolls=0;
    fail.rollChest=()=>{rolls++;return 0};fail.director();
    assert.equal(rolls,wave.bosses.length);assert.equal(fail.enemies.filter(e=>e.prize).length,0);
  }
});

test('unevolved Anakin blade crits use luck and multiplier without evolved healing or explosions',()=>{
  for(const [roll,luck,critical] of [[0,1,true],[.06,1,false],[.06,2,true]]){
    const run=new Survivor(12,0,()=>roll);run.gear={sundering:1};run.refreshStats();run.stats.luck=luck;
    const enemy=run.spawnUnit('BAT1',false,0,{x:10,y:0});Object.assign(enemy,{hp:100,maxHp:100,bodyX:0,bodyY:0,bodyR:2});
    run.hp=35;run.blast('sundering',0,0,60,10,'cut');
    assert.equal(enemy.hp,critical?80:90);assert.equal(run.hp,35);
    assert.equal(run.reckoningBurstAt,undefined);assert.equal(run.reckoningHealAt,undefined);
    assert.ok(!run.fx.some(f=>f.k==='blast'));
  }
});

test('blast and beam knockback uses each equipped weapon value',()=>{
  for(const [id,rank,push] of [['sundering',1,.1],['sundering',9,.2],['goldWing',1,2],['redWing',1,2],['goldWing',9,2],['remote',1,0],['pulse',1,0]]){
    const run=new Survivor(0,0,()=>.99);run.gear={[id]:rank};run.refreshStats();
    const enemy=run.spawnUnit('BAT1',false,0,{x:10,y:0});Object.assign(enemy,{hp:100,maxHp:100,bodyX:0,bodyY:0,bodyR:2,knockback:1});
    run.blast(id,0,0,60,1,'circle');assert.ok(Math.abs(enemy.kx-push*8)<1e-9,id+' '+rank);
  }
  const beam=new Survivor(0,0,()=>.99);beam.setViewport(800,500);beam.gear={dl44:9};beam.refreshStats();beam.timer.dl44=100;beam.advanceWeapons(0);
  const enemy=beam.spawnUnit('BAT1',false,0,{x:10,y:0});Object.assign(enemy,{hp:100,maxHp:100,bodyX:0,bodyY:0,bodyR:2,knockback:1});
  beam.attack({id:'dl44',i:0,count:1});beam.advanceWeapons(0);
  assert.ok(Math.abs(Math.hypot(enemy.kx,enemy.ky)-beam.weaponStats('dl44').knockback*8)<1e-9);
});
