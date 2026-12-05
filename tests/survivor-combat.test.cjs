const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

test("ordinary damage gates another hit for 120 ms",()=>{
  const run=new Survivor();
  run.hurt(8);
  assert.equal(run.inv,.12);
  const hp=run.hp;
  run.hurt(8);
  assert.equal(run.hp,hp);
  run.step(.13);
  const recovered=run.hp;run.hurt(8);
  assert.equal(run.hp,recovered-Math.max(1,8-run.stats.armor));
});

test("Reckoning crits heal and burst once per half second",()=>{
  const run=new Survivor(12,0,()=>0);
  run.gear={sundering:9};run.hp=35;
  const target=run.spawnUnit("BAT1"),nearby=run.spawnUnit("BAT1");
  Object.assign(target,{x:20,y:0,bodyX:0,bodyY:0,bodyR:2,hp:100});
  Object.assign(nearby,{x:20,y:60,bodyX:0,bodyY:0,bodyR:2,hp:100});
  run.attack({id:"sundering",i:0,count:8});
  assert.equal(run.hp,43);
  assert.equal(target.hp,92);assert.equal(nearby.hp,96);
  run.t=.49;run.attack({id:"sundering",i:0,count:8});
  assert.equal(run.hp,43);assert.equal(nearby.hp,96);
  run.t=.5;run.attack({id:"sundering",i:0,count:8});
  assert.equal(run.hp,51);assert.equal(nearby.hp,92);
  assert.equal(run.fx.filter(f=>f.k==="blast").length,2);
});

test("Shatterpoint rolls each enemy separately and drains only on a critical hit",()=>{
  const run=new Survivor(0,0,()=>.5);
  run.gear={saber:9};run.hp=35;
  const enemies=[run.spawnUnit("BAT1"),run.spawnUnit("BAT1")];
  for(const e of enemies)Object.assign(e,{x:20,y:0,bodyX:0,bodyY:0,hp:30});
  run.damage=(enemy,power)=>{enemy.hp-=power};
  const rolls=[.95,.02];
  run.random=()=>rolls.shift();
  run.blast("saber",0,0,60,4,"cut");
  assert.deepEqual(enemies.map(e=>e.hp),[26,22]);assert.equal(run.hp,43);
  run.random=()=>0;run.t=.99;run.blast("saber",0,0,60,4,"cut");
  assert.equal(run.hp,43);
});

test("Returning Star reverses half a second after launch regardless of volley position",()=>{
  const run=new Survivor(1,0,()=>.5);run.gear={throw:9};run.timer.throw=99;
  run.attack({id:"throw",i:2,count:3});
  const star=run.shots[0];
  assert.equal(star.launchFactor,2);
  run.advanceWeapons(.25);
  assert.ok(Math.abs(star.vx-star.aimX)<1e-8);
  run.advanceWeapons(.25);
  assert.equal(star.vx,0);assert.equal(star.reversed,true);
  run.advanceWeapons(.5);
  assert.ok(Math.abs(star.vx+2*star.aimX)<1e-8);
});

test("source enemies separate from either operative without displacing them",()=>{
  const host=new Survivor(),guest=new Survivor();guest.x=400;host.wingmate=guest;
  for(const player of [host,guest]){
    const enemy=host.spawnUnit("BAT1");
    Object.assign(enemy,{x:player.x+player.bodyOffsetX+5,y:player.y+player.bodyOffsetY,contact:7});
    const hp=player.hp;
    host.resolveSurvivorContacts();
    assert.ok(Math.abs(enemy.x-player.x-player.bodyOffsetX-enemy.bodyR-player.playerRadius)<.001);
    assert.equal(player.hp,hp-(7-player.stats.armor));assert.equal(player.kx,0);
    player.inv=0;host.resolveSurvivorContacts();
    assert.equal(player.hp,hp-(7-player.stats.armor));
  }
  assert.equal(host.x,0);assert.equal(guest.x,400);
});

test("crowds separate by their body radii and wall-passing enemies ignore the crowd",()=>{
  const run=new Survivor();
  const first=run.spawnUnit("BAT1"),other=run.spawnUnit("BAT1"),ghost=run.spawnUnit("MEDUSA1");
  Object.assign(first,{x:100,y:100});Object.assign(other,{x:102,y:100});
  Object.assign(ghost,{x:101,y:100});
  run.spaceEnemies();
  assert.ok(Math.abs(other.x-first.x-first.bodyR-other.bodyR)<.001);
  assert.equal((first.x+other.x)/2,101);assert.equal(ghost.x,101);
});

test("Rex evolves with armor and his disc bursts when a fast shot reaches a wall",()=>{
  const run=new Survivor(16,0,()=>.5);
  run.gear={disc:8,plating:1};
  assert.equal(run.chest(true,true),"disc");
  assert.equal(run.gear.disc,9);
  run.timer.disc=99;
  run.wallAt=col=>col===run.tileColumn(0)+1?1:0;
  run.attack({id:"disc",i:0,count:1});
  const s=run.shots[0];s.vx=2000;s.vy=0;
  const bursts=[];run.blast=(...args)=>bursts.push(args);
  run.advanceWeapons(.1);
  assert.ok(s.vx<0);assert.ok(s.x<run.tileSize);
  assert.equal(bursts.length,1);
});

test("a blaster hits the nearest target first even if registered last",()=>{
  const run=new Survivor(3,0,()=>.5);run.timer.bolt=99;
  const targets=[80,25].map(x=>{
    const enemy=run.spawnUnit("BAT1");
    return Object.assign(enemy,{x,y:0,bodyX:0,bodyY:0,r:2,bodyR:2,hp:50});
  });
  run.wallAt=()=>0;run.attack({id:"bolt",i:0,count:1});
  Object.assign(run.shots[0],{vx:1000,vy:0,pierce:1});
  run.advanceWeapons(.1);
  assert.equal(targets[0].hp,50);assert.ok(targets[1].hp<50);
});

test("beacon and blaster unions consume both max weapons and preserve the free slot",()=>{
  const r=new Survivor();r.gear={goldWing:8,redWing:8};r.random=()=>0;
  assert.equal(r.chest(true,true),"goldWing");assert.equal(r.gear.redWing,undefined);
  for(let rank=2;rank<=8;rank++){
    assert.equal(r.nextRank("goldWing"),rank);r.upgrade("goldWing");assert.equal(r.airWingRank,rank);
  }
  assert.equal(r.canUpgrade("goldWing"),false);assert.equal(r.canUpgrade("redWing"),false);
  r.gear={dl44:8,holdout:8};assert.equal(r.chest(true,true),"credits");
  r.gear.rescue=1;assert.equal(r.chest(true,true),"dl44");assert.equal(r.gear.holdout,undefined);
});

test("a purge prevents another life and partial freeze resistance rolls per enemy",()=>{
  const r=new Survivor();const e=r.spawnUnit("BAT1");
  e.freezeRes=.5;r.random=()=>.3;r.takeSupply("stun");assert.ok(!e.frozen);
  r.random=()=>.8;r.takeSupply("stun");assert.equal(e.frozen,10);
  e.remainingLives=3;r.takeCommon("purge");assert.equal(e.hp<=0,true);assert.ok(!r.returningEnemies?.length);
});

test("orbiting bolts use Bible projectile size independently of orbit radius",()=>{
  const run=new Survivor(8,0),units=150/.825;
  for(const [rank,area] of [[1,1],[8,1.5],[9,1.75]]){
    run.gear={choke:rank};
    for(const bonus of [1,4]){
      run.stats.area=bonus;run.attack({id:"choke",i:0,count:1});
      const shot=run.shots.pop();
      assert.equal(shot.radius,8*units/100);
      assert.equal(shot.size,1+.3*area*bonus);
      assert.equal(shot.orbit,.5*units*Math.min(4.5,area*bonus));
    }
  }
});

test("Jango evolves six-rank gauntlets twice from ordinary chests and leaves damaging plasma",()=>{
  const {Survivor}=require("../engine.js"),r=new Survivor(18,11);
  assert.equal(r.maxHp,300);assert.equal(r.stats.revivals,2);assert.equal(r.stats.power,1.3);
  r.level=11;r.refreshStats();assert.equal(r.threat,1.1);
  for(const [key,next] of [["darts","flechettes"],["flechettes","plasmaDarts"]]){
    for(let i=1;i<6;i++)r.upgrade(key);
    assert.equal(r.gear[key],6);
    assert.equal(r.chest(false,false),next);
    assert.deepEqual(r.gear,{[next]:1});
    assert.equal(r.slotCount(true),1);
  }
  for(let i=1;i<6;i++)r.upgrade("plasmaDarts");
  assert.equal(r.canUpgrade("plasmaDarts"),false);
  assert.equal(r.canUpgrade("darts"),false);
  r.advanceWeapons(0);assert.ok(r.shots.length);
  const first=r.shots[0];first.life=.001;r.advanceWeapons(.01);
  assert.ok(r.zones.some(z=>z.id==="plasmaDarts"));
  const e=r.spawnUnit("SKELETON",false,0,r.zones[0]);const hp=e.hp;
  r.t+=.26;r.advanceWeapons(.01);assert.ok(e.hp<hp);
});

test("Mace's visible slash bounds agree with contact at the tip, flanks and rear",()=>{
  for(const rank of [1,8,9])for(const left of [false,true])for(const i of [0,1]){
    const r=new Survivor(0,0,()=>.9);r.gear={saber:rank};r.walkLeft=left;
    const unit=150/.825,dir=(left?-1:1)*(i?-1:1);
    const area=r.weaponStats("saber").area*r.stats.area;
    const reach=1.47*unit*area,h=.11*unit*area,origin=dir*(.64*unit-reach/2),cy=-.16*unit*(1+i);
    const probes=[[reach+1,0,true],[reach+3,0,false],[-1,0,true],[-3,0,false],
      [reach/2,h+1,true],[reach/2,h+3,false],[reach/2,-h-1,true],[reach/2,-h-3,false],
      [reach+1.8,h+1.8,false]];
    const targets=probes.map(([x,y])=>{
      const e=r.spawnUnit("BAT1");Object.assign(e,{x:origin+dir*x,y:cy+y,bodyR:2,bodyX:0,bodyY:0,hp:100});return e;
    });
    r.attack({id:"saber",i,count:2});
    const f=r.fx.find(effect=>effect.k==="saber");
    assert.ok(Math.abs(f.halfHeight-h)<1e-8&&Math.abs(f.r-reach)<1e-8);
    assert.deepEqual(targets.map(e=>e.hp<100),probes.map(p=>p[2]));
  }
});
