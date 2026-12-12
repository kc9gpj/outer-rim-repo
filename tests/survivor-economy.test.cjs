const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor,data}=require("../engine.js");

function rolls(run,values){
  run.random=()=>values.length?values.shift():.9999;
  run.roll();
  return run.cards;
}

test("draft favors weapons in the opening levels and can offer a fourth option with Luck",()=>{
  const run=new Survivor();
  run.level=2;
  const cards=rolls(run,[.9,.9,.9,.8,.8,.8]);
  assert.equal(cards.length,3);
  assert.ok(cards.every(k=>data.weaponIDs[k]));
  run.stats.luck=2;
  assert.equal(rolls(run,[]).length,4);
});

test("two independent owned-item rolls respect rank gates, parity and banishes",()=>{
  const run=new Survivor();
  run.draftUnlocks=Object.keys({...data.weaponIDs,...data.passiveIDs}).filter(id=>id!=="vault");
  run.gear={saber:2,throw:1,lens:1};
  run.level=6;
  assert.deepEqual(rolls(run,[.5,.9,.9,.5,.1,.99,.9]).slice(-2),["lens","throw"]);
  run.level=7;
  assert.ok(rolls(run,[.5,.5,.9]).every(id=>!run.gear[id]));
  run.level=8;
  assert.equal(rolls(run,[.5,.9,.5,.9,.9]).at(-1),"saber");
  assert.equal(new Set(run.cards).size,3);
  run.banned.add("saber");
  assert.equal(rolls(run,[.5,.9,.9,.9]).at(-1),"throw");
});

test("Credit Rush enemies release homing coins and extend the rush on collection",()=>{
  const run=new Survivor();
  run.t=10;run.drops=[{x:999,y:0,v:0,kind:"credits",coinValue:10}];
  run.takeCommon("creditRush");
  assert.equal(run.creditUntil,20);
  assert.equal(run.drops[0].pull,true);
  run.random=()=>.7;
  run.rewardKill({x:10,y:10,gemXP:0});
  const bonus=run.drops[1];
  assert.equal(bonus.coinValue,.5);
  assert.equal(bonus.pull,true);
  assert.equal(run.credits,0);
  run.t=13;run.collectCoin(bonus);
  assert.equal(run.credits,.5);
  assert.equal(run.creditUntil,20.01);
  run.collectCoin(run.drops[0]);assert.equal(run.creditUntil,23);
  run.t=30;run.random=()=>0;
  const count=run.drops.length;
  run.rewardKill({x:10,y:10,gemXP:0});
  assert.equal(run.drops.length,count);
});

test("Credit Rush clock slows during a freeze and drains faster at high earnings",()=>{
  const run=new Survivor();
  run.takeCommon("creditRush");run.takeSupply("stun");
  run.t=3;run.tickCreditRush(3);
  assert.equal(run.creditUntil,11.5);
  run.rushTotal=25000;run.t=12;run.tickCreditRush(3);
  assert.equal(run.creditUntil,11.25);
});

test("every sector starts with a reachable credit and cache loot collects immediately on contact",()=>{
  for(let world=0;world<7;world++)for(const fast of [false,true]){
    const r=new Survivor(0,world,()=>.1);r.fast=fast;r.seedFieldUpgrades();
    const near=r.drops.filter(d=>d.kind==="credits"&&Math.hypot(d.x-r.x,d.y-r.y)<300);
    assert.equal(near.length,1);assert.equal(r.wallAt(r.tileColumn(near[0].x),r.tileRow(near[0].y)),0);
    r.x=near[0].x;r.y=near[0].y;r.step(.01);
    assert.ok(r.credits>0);assert.ok(!r.drops.includes(near[0]));
    const before=r.credits;
    r.breakCache({x:r.x+20,y:r.y,r:10});const item=r.drops.at(-1);
    r.step(1/60);assert.ok(r.credits>before);
    assert.ok(!r.drops.includes(item));
  }
});

test("a successful supply roll puts a visible cache within walking distance on every sector",()=>{
  for(let w=0;w<7;w++){
    const r=new Survivor(0,w,()=>0);
    r.inv=10;r.setViewport(740,420);r.addLight();const crate=r.crates[0];assert.ok(crate);
    assert.ok(Math.abs(crate.x-r.x)<370&&Math.abs(crate.y-r.y)<210);
    const before=r.credits;
    for(let i=0;i<300&&crate.hp>0;i++){
      const dx=crate.x-r.x,dy=crate.y-r.y,d=Math.hypot(dx,dy)||1;
      r.step(1/60,dx/d,dy/d);
    }
    assert.ok(crate.hp<=0);
    assert.ok(r.credits>before||r.drops.some(drop=>drop.kind==="credits"));
  }
});

test("the Ilum signet reveals four guarded mission passives with nine ranks",()=>{
  const ids=["silverFocus","goldFocus","wardShard","wrathShard"];
  for(let world=0;world<14;world++){
    const fresh=new Survivor(0,world);
    fresh.seedFieldUpgrades();
    assert.ok(fresh.drops.every(d=>!ids.includes(d.id)));
    const run=new Survivor(0,world);
    run.knownRelics=[7];run.seedFieldUpgrades();
    const items=run.drops.filter(d=>ids.includes(d.id));
    assert.equal(items.length,world<12?4:0);
    if(world===11){
      assert.ok(items.every(d=>run.wallAt(run.tileColumn(d.x),run.tileRow(d.y))));
      run.forceRecall=true;run.director();
      assert.ok(run.sentinelSites.every(site=>!site.awake));
    }
    for(const d of items){
      assert.equal(run.canUpgrade(d.id),false);
      assert.equal(run.wallAt(run.tileColumn(d.x),run.tileRow(d.y)),0);
      run.takeFieldItem(d.id);
      assert.equal(run.gear[d.id],1);
      for(let i=1;i<9;i++)run.upgrade(d.id);
      assert.equal(run.gear[d.id],9);
      assert.equal(run.canUpgrade(d.id),false);
    }
    if(items.length){
      assert.ok(Math.abs(run.threat-1.8)<1e-8);
      Object.assign(run,{x:items[0].x,y:items[0].y});
      run.director();run.director();
      assert.equal(run.enemies.filter(e=>e.refID==="MASK_SILVER").length,1);
    }
  }
});

test("six evolved weapons unlock the vault and a field shard can exceed six passive slots",()=>{
  const run=new Survivor();
  assert.equal(run.canUpgrade("vault"),false);
  run.gear={saber:9,throw:9,bolt:9,twins:9,remote:9,lightning:8,splitter:1};
  assert.equal(run.chest(false,true),"lightning");
  assert.ok(run.canUpgrade("vault"));
  for(let i=0;i<8;i++)run.upgrade("vault");
  assert.ok(Math.abs(run.stats.area-1.25)<1e-8);
  assert.equal(run.threat,1);
  run.upgrade("vault");assert.equal(run.threat,2);
  Object.assign(run.gear,{lens:1,cell:1,boots:1,emitter:1});
  run.takeFieldItem("wardShard");
  assert.equal(run.gear.wardShard,1);
  assert.equal(run.slotCount(false),6);
  assert.ok(run.canUpgrade("wardShard"));
});

test("redraws consume one mission charge and leave rejected cards out of the weighted draw",()=>{
  const run=new Survivor();
  run.equip({redraw:5});
  const pool=["saber","throw","caster","cell"];
  run.canUpgrade=id=>pool.includes(id);
  run.roll();
  const first=[...run.cards];
  assert.equal(first.length,3);
  assert.equal(run.redrawsLeft,10);
  for(let n=9;n>=0;n--){
    const discarded=[...run.cards];
    run.draftAction("redraw");
    assert.equal(run.redrawsLeft,n);
    assert.equal(run.credits,0);
    assert.equal(run.cards.length,pool.length-discarded.length);
    assert.equal(new Set(run.cards).size,run.cards.length);
    assert.ok(run.cards.every(id=>!discarded.includes(id)));
  }
  const final=[...run.cards];
  run.draftAction("redraw");
  assert.deepEqual(run.cards,final);
});

test("original planets start with two distinct reachable caches and resuming does not reseed them",()=>{
  for(let w=0;w<7;w++){
    const r=new Survivor(0,w);
    r.seedFieldUpgrades();
    r.seedFieldUpgrades();
    assert.equal(r.crates.length,2);
    for(const c of r.crates){
      assert.ok(Math.abs(c.x)<370&&Math.abs(c.y)<210);
      assert.equal(r.wallAt(r.tileColumn(c.x),r.tileRow(c.y)),0);
    }
    assert.ok(Math.hypot(r.crates[0].x-r.crates[1].x,r.crates[0].y-r.crates[1].y)>24);
  }
});

test("group boss waves roll one standard chest from the carrier's final life",()=>{
  for(const [world,minute,count] of [[10,12,2],[11,5,4]]){
    const r=new Survivor(0,world,()=>.51);
    r.t=minute*60;r.director();
    const bosses=r.enemies.filter(e=>e.rank);
    assert.equal(bosses.length,count);
    assert.equal(bosses.filter(e=>e.prize).length,1);
    const carrier=bosses.find(e=>e.prize);
    carrier.remainingLives=2;
    for(const e of bosses)r.damage(e,e.hp);
    assert.equal(r.drops.filter(d=>d.v<0).length,0);
    r.t+=1;r.director();
    const returned=r.enemies.find(e=>e.hp>0&&e.prize);
    r.damage(returned,returned.hp);
    assert.equal(r.scorecard[r.scoreOwner].bosses,count);
    assert.equal(r.drops.filter(d=>d.v<0).length,1);
  }
});

test("Mara's fractional credit pickups bank a whole credit on every fifth coin",()=>{
  const run=new Survivor(19,0);
  for(let i=1;i<=10;i++){
    run.collectCoin({coinValue:1});
    assert.equal(Math.floor(run.credits),Math.floor(i/5));
  }
  assert.equal(run.credits,2);
});

test("a Library weapon slot upgrades an owned weapon on collection",()=>{
  const prize=data.stages.LIBRARY.waves.find(w=>w.treasure?.prizeTypes[0]==="EXISTING_WEAPON").treasure;
  for(let seed=1;seed<=200;seed++){
    let state=seed;
    const run=new Survivor(0,1,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32));
    run.gear={saber:1,plating:1};run.setViewport(960,600);
    run.rewardChest({x:run.x,y:run.y,prize:{...prize,chances:[0,0,100]}});
    run.step(1/60);
    assert.equal(run.chestReveals[0][0].id,"saber");
  }
});

test("crowded XP piles conserve their value without merging pickups or losing chest rewards",()=>{
  for(const count of [399,400,401])for(const offscreen of [false,true]){
    const run=new Survivor(0,0,()=>.5);run.halfW=300;run.halfH=200;
    run.drops=Array.from({length:count},(_,i)=>({x:offscreen?500+i:i%20,y:0,v:1+i%3}));
    const pickups=[{x:10000,y:0,v:10,kind:"xp"},{x:20000,y:0,v:0,kind:"bacta"},{x:30000,y:0,v:0,kind:"credits",coinValue:10}];
    run.drops.push(...pickups);
    const total=()=>run.drops.reduce((sum,d)=>sum+(!d.kind&&d.v>0?d.v:0),0),before=total();
    run.rewardKill({x:0,y:0,gemXP:3,prize:{rewards:1,prizeTypes:["EVOLUTION"]}});
    assert.equal(total(),before+3);
    for(const item of pickups)assert.ok(run.drops.includes(item));
    assert.equal(run.drops.filter(d=>d.v===-1).length,1);
    assert.ok(run.drops.filter(d=>!d.kind&&d.v>0).length<=Math.max(401,count));
  }
});

test("wingmate pickup range follows the collector's magnet",()=>{
  for(const upgraded of [true,false]){
    const run=new Survivor(),mate=run.wingmate=new Survivor();
    mate.x=run.x+400;
    const owner=upgraded?mate:run;
    owner.gear.magnet=3;owner.refreshStats();
    const drop={x:mate.x+80,y:mate.y,v:1};
    run.drops.push(drop);
    run.step(1/60);
    assert.equal(!!drop.pull,upgraded);
  }
});
