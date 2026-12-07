const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor,data,sheet,recipe,operativeIntel}=require("../engine.js");

test("each operative starts with the matching weapon and character modifiers",()=>{
  const starts=data.pilotIDs.map((_,i)=>require("../engine.js").starter(i));
  for(let i=0;i<starts.length;i++){
    const r=new Survivor(i);
    assert.equal(r.character[0].startingWeapon,data.weaponIDs[starts[i]]);
    assert.deepEqual(r.gear,i===14?{dl44:1,holdout:1}:{[starts[i]]:1});
    assert.equal(r.maxHp,r.character[0].maxHp);
    const intel=operativeIntel(i);
    assert.deepEqual(intel.weapons,Object.keys(r.gear));
    assert.equal(intel.hp,r.maxHp);
    assert.equal(intel.move,Math.round(100*r.stats.moveSpeed));
    for(let rank=1;rank<=sheet(starts[i]).length+Number(!!sheet(starts[i])[0].evoInto);rank++){
      r.gear[starts[i]]=rank;
      const w=r.weaponStats(starts[i]);
      assert.ok(w.interval>0&&w.power>=0&&w.amount>=1);
    }
  }
  const vader=new Survivor(8);
  assert.equal(vader.stats.moveSpeed,.6);
  const kit=new Survivor(9);kit.level=21;kit.refreshStats();assert.equal(kit.stats.duration,1.2);
});

test("XP rounding, a downed host, and the Hurry XP bonus",()=>{
  const r=new Survivor();r.random=()=>.49;r.rewardKill({gemXP:1});assert.equal(r.drops.length,0);
  r.random=()=>.51;r.rewardKill({gemXP:1});assert.equal(r.drops.pop().v,1);
  r.fast=true;r.collectXP(4);r.downed=true;r.checkLevel();
  assert.equal(r.level,2);assert.equal(r.xp,0);assert.equal(r.need,15);assert.equal(r.mode,"play");
  r.hp=1;r.collectBacta();assert.equal(r.hp,31);
});

test("chests obey evolution slots, banishes and the two-weapon union",()=>{
  const r=new Survivor(12);r.random=()=>0;r.gear={sundering:8,saber:9,core:5};
  assert.deepEqual(recipe("sundering"),["saber"]);
  r.openChest(1,true,[false]);assert.equal(r.gear.sundering,8);
  r.openChest(1,true,[true]);assert.equal(r.gear.sundering,9);assert.equal(r.gear.saber,undefined);
  assert.ok(r.credits>=200);
  r.gear={saber:8,core:5};r.banned.add("saber");assert.equal(r.chest(true,true),"credits");
});

test("field items survive a full inventory and library floor XP uses its map value",()=>{
  const r=new Survivor(0,1,()=>0);r.seedFieldUpgrades();
  const xp=r.drops.find(d=>d.kind==="xp");assert.equal(xp.v,5);assert.ok(xp.x<0);
  const count=r.drops.length;r.seedFieldUpgrades();assert.equal(r.drops.length,count);
  for(const id of ["lens","core","plating","accelerator","stasis","boots"])r.gear[id]=1;
  r.takeFieldItem("cell");assert.equal(r.slotCount(false),6);assert.deepEqual(r.fieldBonuses,["cell"]);
  assert.equal(r.gear.cell,1);
});

test("collected map passives return next mission while recovered relics stay collected",()=>{
  const first=new Survivor(0,1,()=>0);
  first.seedFieldUpgrades();
  for(const drop of [first.drops.find(d=>d.id==="ration"),first.drops.find(d=>d.kind==="relic")]){
    first.x=drop.x;first.y=drop.y;first.step(.01);
    assert.ok(!first.drops.includes(drop));
  }
  first.seedFieldUpgrades();
  assert.equal(first.gear.ration,1);
  assert.ok(!first.drops.some(d=>d.kind==="relic"));
  const next=new Survivor(0,1,()=>0);
  next.knownRelics=first.foundRelics;next.draftUnlocks=["ration"];next.seedFieldUpgrades();
  assert.ok(next.drops.some(d=>d.id==="ration"));
  assert.ok(!next.drops.some(d=>d.kind==="relic"));
});

test("stage tables drive every minute, preserve the Naboo duel, and send pursuit at the time limit",()=>{
  for(let w=0;w<7;w++)for(const fast of [false,true]){
    const r=new Survivor(0,w,()=>.51);r.fast=fast;r.setViewport(720,400);
    for(let minute=0;minute<30;minute++){
      r.enemies=[];r.t=(minute*60+.01)/(fast?2:1);r.director();
      assert.equal(r.stageMinute,minute);
      const wave=r.stage.waves.findLast(row=>row.minute<=minute);
      for(const id of wave.bosses||[])assert.ok(r.enemies.some(e=>e.refID===id));
      for(const e of r.enemies)assert.ok(e.hp>0&&Number.isFinite(e.speed)&&e.species);
    }
    r.t=1800/(fast?2:1);r.director();
    if(w===6)assert.equal(r.reaperTime,undefined);
    else {assert.ok(r.enemies.some(e=>e.reaper));r.hp=0;r.checkSurvival();assert.equal(r.mode,"won")}
  }
});

test("seals exclude drafts, special supplies stay available, and a sealed roast becomes one credit",()=>{
  const r=new Survivor();
  r.equip({seal1:2},["bolt","ROAST"]);assert.equal(r.canUpgrade("bolt"),false);
  const rolls=[0,.98];r.random=()=>rolls.shift();r.breakCache({x:0,y:0});
  assert.equal(r.drops.at(-1).coinValue,1);
  r.random=()=>.968;r.breakCache({x:0,y:0});assert.equal(r.drops.at(-1).kind,"seismic");
  assert.equal(sheet("staff").length,8);
});

test("Maul remains a free-entry duel and the three launch rescue pods award their mapped operatives",()=>{
  const maul=new Survivor(0,6,()=>.51);maul.x=1920;maul.step(.01);
  const boss=maul.enemies.find(e=>e.rank===2);assert.equal(maul.boss,true);
  maul.damage(boss,boss.hp);assert.equal(maul.mode,"won");
  for(const world of [0,1,2,3,4]){
    const r=new Survivor(0,world,()=>.51);r.beginRescue([]);
    assert.equal(r.rescue?.pilot,[14,undefined,9,undefined,12][world]);
    if(world===4)assert.equal(r.secondRescue.pilot,8);
    for(const camp of [r.rescue,r.secondRescue].filter(Boolean)){
      r.x=camp.x;r.y=camp.y;r.updateRescue(camp);
      {
        const guards=r.enemies.filter(e=>e.hp>0&&e.guard);
        assert.ok(guards.length);for(const e of guards)r.damage(e,e.hp);
        r.updateRescue(camp);
      }
      assert.equal(camp.state,"rescued");
      if(camp.pilot===8){assert.equal(r.secondAlly.pilot,8);assert.equal(r.ally.pilot,12);assert.equal(r.mode,"play")}
    }
  }
});

test("stage walls repeat, resolve circle edges, and permit travel at each stage entrance",()=>{
  for(let world=0;world<7;world++){
    const r=new Survivor(0,world);
    assert.equal(r.wallAt(r.tileColumn(0),r.tileRow(0)),0);
    let samples=0;
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      if(!r.wallAt(x,y)||r.wallAt(x-1,y))continue;
      if(world!==6)assert.equal(r.wallAt(x+64,y-64),r.wallAt(x,y));
      const left=r.tileX(x),actor={x:left-2,y:r.tileY(y)+r.tileSize/2};
      assert.equal(r.resolveTerrain(actor,8),true);assert.ok(Math.abs(actor.x-left+8)<1e-8);samples++;
    }
    assert.ok(samples>0);
  }
});

test("Leia's first canister lands on the nearest enemy and only burns after its flight",()=>{
  const r=new Survivor(5),e=r.spawnUnit("BAT1");
  e.x=55;e.y=13;e.hp=100;
  r.attack({id:"remote",i:0,count:1});
  const f=r.fields[0];
  assert.deepEqual(f.patches,[{x:55,y:13}]);
  r.t=.74;r.updateFields(.74);assert.equal(e.hp,100);
  r.t=.76;r.updateFields(.02);assert.ok(e.hp<100);
  assert.ok(r.events.has("grenadeToss")&&r.events.has("grenadeBurst"));
});

test("Maul releases his double blade after stopping and fast shots hit between frames",()=>{
  const r=new Survivor(13);r.walking=true;r.facing=0;r.advanceWeapons(.01);
  const s=r.shots[0];assert.ok(s.planted);
  const e=r.spawnUnit("BAT1");e.x=s.x+70;e.y=s.y;e.hp=100;
  r.walking=false;r.t+=.02;r.advanceWeapons(.02);assert.ok(s.planted);
  r.t+=.05;r.advanceWeapons(.05);assert.equal(s.planted,false);
  assert.ok(r.events.has("staffPivot")&&e.hp<100);
});

test("contact uses the source sprite width, scale, and collider override independently of artwork",()=>{
  const r=new Survivor();
  const regular=r.spawnUnit("BAT1"),elite=r.spawnUnit("BOSS_COUNT1",true);
  const pixel=r.tileSize/32;
  assert.ok(Math.abs(regular.bodyR-data.enemies.BAT1.frameWidth*.4*pixel)<1e-8);
  assert.ok(Math.abs(elite.bodyR-data.enemies.BOSS_COUNT1.frameWidth*.3*1.5*pixel)<1e-8);
  assert.ok(Math.abs(elite.bodyY+16*1.5*pixel)<1e-8);
  assert.ok(Math.abs(r.playerRadius-9*pixel)<1e-8);
});

test("Returning Star has its own projectile pool and a spent slot can fire again",()=>{
  const r=new Survivor(1);
  r.attack({id:"throw",i:0,count:1});
  r.gear.throw=9;
  for(let i=0;i<50;i++)r.attack({id:"throw",i:0,count:1});
  assert.equal(r.shots.length,41);
  r.shots.pop();
  r.attack({id:"throw",i:0,count:1});
  assert.equal(r.shots.length,41);
});

test("Maul replaces his oldest planted saber when his projectile pool fills",()=>{
  const r=new Survivor(13);r.walking=true;
  for(let i=0;i<401;i++)r.attack({id:"staff",i,count:401});
  assert.equal(r.shots.length,400);
  assert.equal(r.shots[0].index,1);
  assert.equal(r.shots.at(-1).index,400);
});

test("co-op revival pods fit bounded arenas and stay in linear stage corridors",()=>{
  for(const world of [1,3,5,11,12,13])for(const angle of [0,1.5,3,4.5]){
    const host=new Survivor(0,world,()=>angle/(2*Math.PI)),mate=new Survivor(1,world);
    host.wingmate=mate;host.downed=true;host.updateCoopRevival();
    const pod=host.reviveChest;
    assert.equal(host.wallAt(host.tileColumn(pod.x),host.tileRow(pod.y)),0);
    assert.ok(Math.hypot(pod.x-mate.x,pod.y-mate.y)>200);
    Object.assign(mate,pod);host.updateCoopRevival();assert.equal(host.downed,false);
  }
});

test("Kamino lets a live eclipse sentinel finish its duel past the pursuit clock",()=>{
  for(const fast of [false,true]){
    const r=new Survivor(0,10,()=>.5);r.fast=fast;
    r.t=840/(fast?2:1);r.director();
    const sentinel=r.enemies.find(e=>e.eclipse);
    sentinel.hp=1;
    r.t=960/(fast?2:1);r.director();
    assert.ok(r.enemies.includes(sentinel));
    assert.ok(!r.reaperTime);
    r.damage(sentinel,100);
    assert.equal(r.eclipseCleared,true);
    assert.equal(r.mode,"won");
    const repeat=new Survivor(0,10,()=>.5);repeat.fast=fast;repeat.knownRelics=[7];
    repeat.t=r.t;repeat.director();
    assert.ok(repeat.enemies.some(e=>e.reaper));
  }
});

test("distant placement requests on bounded stages return usable floor",()=>{
  for(const world of [11,12,13]){
    const run=new Survivor(0,world);
    for(const x of [-12000,12000])for(const y of [-12000,12000]){
      const pos=run.openGround({x,y},18);
      assert.equal(run.wallAt(run.tileColumn(pos.x),run.tileRow(pos.y)),0);
      assert.equal(run.resolveTerrain({...pos},18),false);
      if(world===12)assert.equal(pos.x,x);
    }
  }
});

test("Mustafar gives the Testament Keeper its own finale until the relic is collected",()=>{
  for(const fast of [false,true]){
    const r=new Survivor(0,4);r.fast=fast;r.knownRelics=[7];r.t=1800/(fast?2:1);
    r.director();
    const keeper=r.enemies.find(e=>e.testamentKeeper);
    assert.ok(keeper);r.t+=61;r.director();assert.ok(!r.reaperTime);
    r.damage(keeper,keeper.hp);
    const prize=r.drops.find(d=>d.kind==="relic"&&d.relic===9);
    assert.ok(prize);r.x=prize.x;r.y=prize.y;r.step(1/60);
    assert.equal(r.mode,"won");assert.ok(r.foundRelics.includes(9));
  }
});

test("both dart evolution paths unlock the Vault when they complete six evolutions",()=>{
  for(const [id,next] of [["darts","flechettes"],["flechettes","plasmaDarts"]]){
    const run=new Survivor(18,0,()=>0);
    run.gear={saber:9,throw:9,bolt:9,twins:9,remote:9,[id]:6};run.refreshStats();
    assert.equal(run.chest(false,true),next);
    assert.equal(run.vaultUnlocked,true);assert.equal(run.canUpgrade("vault"),true);
    const notEnough=new Survivor(18,0,()=>0);notEnough.gear={[id]:6};
    notEnough.chest(false,true);assert.ok(!notEnough.vaultUnlocked);
  }
});

test("consumed Saber Sweep stays out of drafts and remains consumed after restoring",()=>{
  const run=new Survivor(12,0,()=>.4);run.gear={sundering:8,saber:9,core:1};
  assert.equal(run.chest(false,true),"sundering");
  assert.equal(run.canUpgrade("saber"),false);
  for(let i=0;i<100;i++){run.drawCards([]);assert.ok(!run.cards.includes("saber"))}
  const fs=require('node:fs'),vm=require('node:vm'),storage=new Map();
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy:require('../engine.js'),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  run.mode="paused";assert.ok(campaign.checkpoint(run));
  const restored=campaign.restore();assert.ok(restored);assert.equal(restored.canUpgrade("saber"),false);
  assert.equal(restored.gear.sundering,9);
});
