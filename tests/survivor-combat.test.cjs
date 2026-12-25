const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

test("untargeted casts do not build a nearest-enemy list",()=>{
  for(const id of ["saber","pulse","fault","sundering","staff","twins","handBlades","rotors","disc","booma","dl44","holdout","goldWing","redWing"]){
    const run=new Survivor(3,0,()=>.5);
    run.gear={[id]:1};run.refreshStats();run.zones=[];run.walking=true;
    run.blast=()=>{};
    run.enemies=[{get hp(){assert.fail(id+" searched for a target")}}];
    run.attack({id,i:0,count:1});
  }
});

test("circular blast and burn broadphases preserve boundary hits and hit order",()=>{
  const run=new Survivor(3,0,()=>.5);run.gear={};
  const targets=[];
  for(const x of [-1000,-60,-50,-50+Number.EPSILON*50,0,50-Number.EPSILON*50,50,60,1000])
    for(const y of [-1000,-50,0,50,1000])targets.push({id:targets.length,x,y,r:10,hp:10});
  run.enemies=targets;
  const hits=[];run.damage=e=>hits.push(e.id);
  for(const shape of ["circle","shock","trail"]){
    hits.length=0;
    run.blast("test",0,0,40,1,shape);
    assert.deepEqual(hits,targets.filter(e=>Math.hypot(e.x,e.y)<50).map(e=>e.id));
  }
  hits.length=0;
  run.burnIncendiary({reference:true,max:2,life:1,flight:.5,nextTick:0,interval:.5,patches:[{x:0,y:0}],x:0,y:0,r:40,damage:1},targets);
  assert.deepEqual(hits,targets.filter(e=>Math.hypot(e.x,e.y)<=50).map(e=>e.id));
});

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
  const first=run.spawnUnit("BAT1"),other=run.spawnUnit("BAT1"),ghost=run.spawnUnit("MEDUSA1"),ghost2=run.spawnUnit("SKETAMARI");
  Object.assign(first,{x:100,y:100});Object.assign(other,{x:102,y:100});
  Object.assign(ghost,{x:101,y:100});Object.assign(ghost2,{x:100.5,y:100});
  run.spaceEnemies();
  assert.ok(Math.abs(other.x-first.x-first.bodyR-other.bodyR)<.001);
  assert.equal((first.x+other.x)/2,101);assert.equal(ghost.x,101);
  assert.deepEqual([ghost2.x,ghost2.y],[100.5,100]);
});

test("crowd spacing reuses its grid without keeping stale actors",async()=>{
  require("node:v8").setFlagsFromString("--expose-gc");
  const gc=require("node:vm").runInNewContext("gc"),run=new Survivor(),keys=Object.keys(run).join();
  const spread=[[-160,-80],[0,-80],[160,-80],[0,80]].map(([x,y])=>run.spawnUnit("BAT1",false,0,{x,y}));
  run.spaceEnemies();
  const settled=spread.map(e=>[e.x,e.y]);
  run.spaceEnemies();
  assert.deepEqual(spread.map(e=>[e.x,e.y]),settled);
  let crowd=Array.from({length:36},(_,i)=>run.spawnUnit("BAT1",false,0,{x:300+(i%6)*2,y:300+Math.floor(i/6)*2}));
  run.enemies=crowd;run.spaceEnemies();
  const stale=new WeakRef(crowd.at(-1)),probe=run.spawnUnit("BAT1",false,0,{x:crowd[0].x+3,y:crowd[0].y});
  crowd=null;run.enemies=[probe];
  const probeAt=[probe.x,probe.y];
  run.spaceEnemies();
  assert.deepEqual([probe.x,probe.y],probeAt);
  assert.equal(Object.keys(run).join(),keys);
  await new Promise(setImmediate);gc();
  assert.equal(stale.deref(),undefined);
});

test("crowd spacing keeps the pre-optimization positions and checksum",()=>{
  const run=new Survivor(0,0,()=>.5);
  let seed=20261210;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<300;i++){
    const enemy=run.spawnUnit(i%6===0?"MEDUSA1":"BAT1",false,0,{x:random()*360-180,y:random()*240-120});
    Object.assign(enemy,{bodyX:0,bodyY:0,hp:100});
  }
  const ghosts=run.enemies.filter(e=>e.refID==="MEDUSA1"),ghostPositions=ghosts.map(e=>[e.x,e.y]);
  for(let i=0;i<5;i++)run.spaceEnemies();
  assert.equal(run.enemies.length,300);
  assert.deepEqual(ghosts.map(e=>[e.x,e.y]),ghostPositions);
  assert.ok(Math.abs(run.enemies.reduce((sum,e)=>sum+e.x*3+e.y*7,0)-1763.7279892712909)<1e-9);
  assert.deepEqual(run.enemies.slice(0,3).map(e=>[e.x,e.y]),
    [[6.184807950630784,-45.04100404679775],[168.2849122607579,-144.02633401183752],[-105.6435673373148,8.399190526442977]]);
});

test("crowd spacing visits cells in insertion order across large bodies and wrapped grid slots",()=>{
  const build=()=>{
    const run=new Survivor(0,0,()=>.5);let seed=91;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<240;i++){
      const sx=i%12===0?5120:0,sy=i%12===6?-5120:0;
      const e=run.spawnUnit("BAT1",false,0,{x:random()*600-300+sx,y:random()*400-200+sy});
      Object.assign(e,{bodyX:random()*20-10,bodyY:random()*20-10,bodyR:i%40===0?90+random()*60:6+random()*20,hp:100});
    }
    return run;
  };
  const listed=enemies=>{
    const cells=new Map();let largest=0;
    for(const e of enemies){
      const range=e.bodyR+largest,cx=e.x+e.bodyX,cy=e.y+e.bodyY;let x0=e.x,y0=e.y;
      for(let y=Math.floor((cy-range)/80);y<=Math.floor((cy+range)/80);y++)for(let x=Math.floor((cx-range)/80);x<=Math.floor((cx+range)/80);x++)for(const other of cells.get(x+","+y)||[]){
        let dx=x0+e.bodyX-other.x-other.bodyX,dy=y0+e.bodyY-other.y-other.bodyY;
        const gap=e.bodyR+other.bodyR,d2=dx*dx+dy*dy;
        if(d2>=gap*gap)continue;
        const d=Math.sqrt(d2),delta=((gap-d)*.5+.00018)/(d||1);
        if(!d){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4)}
        e.x+=dx*delta;e.y+=dy*delta;other.x-=dx*delta;other.y-=dy*delta;x0=e.x;y0=e.y;
      }
      const key=Math.floor((x0+e.bodyX)/80)+","+Math.floor((y0+e.bodyY)/80);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(e);largest=Math.max(largest,e.bodyR);
    }
  };
  const grid=build(),expected=build();
  for(let i=0;i<4;i++){grid.spaceEnemies();listed(expected.enemies)}
  assert.deepEqual(grid.enemies.map(e=>[e.x,e.y]),expected.enemies.map(e=>[e.x,e.y]));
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
  const r=new Survivor(15);r.setViewport(800,450);const e=r.spawnUnit("BAT1",false,0,{x:10,y:0});
  e.freezeRes=.5;r.random=()=>.3;r.takeSupply("stun");assert.ok(!e.frozen);
  r.random=()=>.8;r.takeSupply("stun");assert.equal(e.frozen,10);
  e.remainingLives=3;r.setViewport(800,450);r.gear.mind=1;r.attack({id:"mind",i:0,count:1});assert.equal(e.hp<=0,true);assert.ok(!r.returningEnemies?.length);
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
    assert.equal(r.chest(false,key==="darts"?"EXISTING_WEAPON":false),next);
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

test("Area enlarges damage weapons while purge and Clock Lancet keep native fixed coverage",()=>{
  const G=require("../engine.js");
  function footprint(id,rank,source){
    const r=new Survivor(0,0,()=>.5);
    r.gear={[id]:rank};if(source==="passive")r.gear.emitter=1;
    r.equip(source==="shop"?{emitter:1}:{});
    r.setViewport(960,600);r.walking=true;r.zones=[];
    r.spawnUnit("BAT1",false,0,{x:20,y:0});
    const blasts=[];r.blast=(key,x,y,radius)=>blasts.push(radius);
    r.attack({id,i:0,count:1});
    return blasts[0]??r.fields[0]?.r??(r.zones[0]?.rMax??r.zones[0]?.r)??(r.shots.length?r.shots[0].size*r.shots[0].radius:r.fx.find(f=>f.k==="mindWave"||f.k==="stasisRay")?.r);
  }
  for(const id of Object.keys(G.data.weaponIDs)){
    const ranks=G.sheet(id)[0].evoInto&&!["darts","flechettes"].includes(id)?[1,9]:[1];
    for(const rank of ranks){
      const base=footprint(id,rank);
      assert.ok(base>0,id);
      for(const source of ["passive","shop"]){
        const boosted=footprint(id,rank,source);
        assert.ok(["mind","stasisBeam"].includes(id)?boosted===base:boosted>base,[id,rank,source].join(" "));
      }
    }
  }
});

test("an extended saber cut can hit a late arrival only once per slash",()=>{
  const r=new Survivor(12,0,()=>.5);r.gear={sundering:1,stasis:5,accelerator:5};r.refreshStats();r.timer.sundering=99;
  r.attack({id:"sundering",i:0,count:1});
  const cut=r.zones[0];
  assert.ok(cut.until>.4);assert.ok(cut.r>75*r.weaponStats("sundering").area);
  const e=r.spawnUnit("BAT1",false,0,{x:cut.r*.8,y:0});e.hp=e.maxHp=100;
  r.t=.45;r.advanceWeapons(.01);assert.ok(e.hp<100);
  const hp=e.hp;r.t=.51;r.advanceWeapons(.01);assert.equal(e.hp,hp);
});

test("projectile speed turns the squadron target, speeds released staffs and moves evolved fire pools",()=>{
  function observe(speed){
    const r=new Survivor(0,0,()=>0);r.stats.speed=speed;r.t=.5;
    r.gear={goldWing:1};r.attack({id:"goldWing",i:0,count:1});
    const strafe=r.fx.find(f=>f.k==="strafe");
    r.gear={staff:1};r.walking=true;r.attack({id:"staff",i:0,count:1});
    const staff=r.shots[0];r.walking=false;r.advanceWeapons(.05);
    r.gear={remote:9};r.attack({id:"remote",i:0,count:1});
    const f=r.fields[0];f.life=f.max-f.flight-.01;
    const patch=f.patches[0];patch.x=100;patch.y=0;r.t=f.nextTick;
    r.burnIncendiary(f,[]);
    return {angle:strafe.a,staffSpeed:Math.hypot(staff.vx,staff.vy),staffRange:staff.max*Math.hypot(staff.vx,staff.vy),patchDistance:patch.x,radius:f.r};
  }
  const base=observe(1),fast=observe(1.5);
  assert.ok(fast.angle>base.angle&&fast.staffSpeed>base.staffSpeed);
  assert.ok(Math.abs(fast.staffRange-base.staffRange)<1e-8);
  assert.ok(fast.patchDistance<base.patchDistance&&fast.radius>base.radius);
});

test("available revivals increase evolved blaster count and damage",()=>{
  const r=new Survivor(0);r.gear={dl44:9};r.zones=[];
  r.stats.revivals=0;r.attack({id:"dl44",i:0,count:1});
  const base=r.zones.length,power=r.zones[0].damage;
  r.zones=[];r.stats.revivals=3;r.revived=1;r.attack({id:"dl44",i:0,count:1});
  assert.equal(r.zones.length,base+2);assert.ok(Math.abs(r.zones[0].damage-power-.2*r.stats.power)<1e-8);
});

test("Siege Bowcaster pierces targets and bursts once per bounce at walls and screen corners",()=>{
  for(const obstacle of ["wall","corner"])for(const rank of [8,9]){
    const r=new Survivor(0,0,()=>.5);r.gear={caster:rank};
    r.halfW=r.halfH=60;r.timer.caster=100;
    const enemy=r.spawnUnit("BAT1",false,0,{x:r.x+5,y:r.y});
    Object.assign(enemy,{bodyX:0,bodyY:0,hp:100});
    r.attack({id:"caster",i:0,count:1});const shot=r.shots[0];
    shot.vx=shot.vy=100;r.shotWall=()=>null;
    r.advanceWeapons(.02);
    assert.ok(enemy.hp<100);assert.equal(r.fx.filter(f=>f.k==="ricochetBurst").length,0);
    const bystander=r.spawnUnit("BAT1",false,0,{x:r.x+20,y:r.y+82});
    Object.assign(bystander,{bodyX:0,bodyY:0,bodyR:2,hp:100});
    shot.x=r.x+58;shot.y=r.y+58;
    if(obstacle==="wall")r.shotWall=()=>({t:.5,crossX:true,crossY:true});
    r.advanceWeapons(.04);
    assert.ok(shot.vx<0&&shot.vy<0);
    assert.equal(r.fx.filter(f=>f.k==="ricochetBurst").length,rank===9?1:0);
    assert.equal(bystander.hp<100,rank===9);
  }
});

test("Siege Bowcaster retaliates at its owner on damage or shield consumption with a half-second cooldown",()=>{
  for(const shield of [false,true]){
    const r=new Survivor(0,0,()=>.5);r.gear={caster:9};r.inv=1;
    const enemy=r.spawnUnit("BAT1",false,0,{x:r.x+35,y:r.y});
    Object.assign(enemy,{bodyX:0,bodyY:0,hp:100});
    if(shield){r.guardCharges=1;r.guardUntil=5}
    r.hurt(5);assert.equal(enemy.hp,100);
    r.inv=0;r.hurt(5);const after=enemy.hp;assert.ok(after<100);
    r.t=.49;r.inv=0;r.hurt(5);assert.equal(enemy.hp,after);
    r.t=.5;r.inv=0;r.hurt(5);assert.ok(enemy.hp<after);
  }
});

test("Mara's staff releases backward at negative speed and expires in place at zero speed",()=>{
  for(const rank of [1,9])for(const accelerator of [0,1]){
    const r=new Survivor(19,0);r.gear={staff:rank,accelerator};r.refreshStats();
    r.walking=true;r.facing=0;r.attack({id:"staff",i:0,count:1});
    const s=r.shots[0];r.walking=false;r.advanceWeapons(.05);
    assert.equal(s.planted,false);assert.ok(s.life>0&&Number.isFinite(s.life));
    if(accelerator)assert.equal(s.vx,0);else assert.ok(s.vx<0);
    r.advanceWeapons(s.life+.01);assert.ok(!r.shots.includes(s));
  }
});

test("Bossk's Stasis Chamber evolves the canister into a guaranteed single gas burst",()=>{
  const run=new Survivor(17,0,()=>.999);
  run.gear={booma:8};
  assert.equal(run.chest(true,true),"credits");
  run.attack({id:"booma",i:0,count:1});
  assert.equal(run.shots.pop().detonates,false);
  run.gear.stasis=1;
  assert.equal(run.chest(true,true),"booma");
  assert.equal(run.gear.booma,9);
  run.attack({id:"booma",i:0,count:1});
  const shot=run.shots[0];
  assert.equal(shot.detonates,true);
  shot.life=.01;run.timer.booma=99;
  run.advanceWeapons(.02);run.advanceWeapons(.02);
  assert.equal(run.fx.filter(f=>f.k==="dioxisVent").length,1);
  assert.ok(run.events.has("dioxisVent"));
});

test("a sentinel resists purge and debuffs while ordinary enemies remain vulnerable",()=>{
  const r=new Survivor(0,1,()=>.5);
  const sentinel=r.spawnUnit("MASK_SILVER",true,0,{x:20,y:0});
  const trooper=r.spawnUnit("SKELENIN1",false,0,{x:24,y:0});
  r.gear.fault=9;
  const speed=sentinel.speed;
  r.blast("fault",0,0,100,.1,"circle");
  assert.equal(sentinel.speed,speed);
  assert.ok(trooper.slowFactor<1);
  r.setViewport(800,450);r.gear.mind=1;r.attack({id:"mind",i:0,count:1});
  assert.ok(sentinel.hp>0);
  assert.ok(trooper.hp<=0);
});

test("Geonosis pools rare support rolls into the gunship sweep",()=>{
  const {worlds,rareDrop,bomberLanes}=require("../engine.js");
  for(let world=0;world<worlds.length;world++){
    const run=new Survivor(0,world);
    for(const roll of [.967,.971,.979,.985,.993,.999]){
      run.random=()=>roll;
      run.breakCache({x:0,y:0});
      assert.equal(run.drops.pop().kind,world===3?"gunship":rareDrop(world,()=>roll,roll<.970));
    }
  }
  assert.equal(new Set(bomberLanes.ywing).size,4);
});

test("gunship beams sweep their drawn lanes in both modes and leave the operative unharmed",()=>{
  const {gunshipPass}=require("../engine.js");
  for(const fast of [false,true]){
    const run=new Survivor(0,3,()=>.5);
    run.fast=fast;run.setViewport(1280,720);run.takeSupply("gunship");
    const field=run.fields[0],hp=run.hp,at=3;
    const passes=Array.from({length:4},(_,i)=>gunshipPass(field,at,i));
    assert.ok(passes.every(p=>p.firing&&Math.abs(p.y)>75));
    assert.ok(passes.some(p=>p.y<0)&&passes.some(p=>p.y>0));
    const p=passes[0],enemy=run.spawnUnit(run.stage.waves[0].enemies[0],false,0,{x:p.tx,y:p.ty});
    const distant=run.spawnUnit(enemy.refID,false,0,{x:9999,y:9999});
    field.ticks=at*4;field.life=field.max-at;
    run.updateStrike(field,[enemy,distant]);
    assert.ok(enemy.hp<=0);assert.equal(distant.hp,distant.maxHp);
    assert.equal(run.hp,hp);
    assert.equal(field.max,14);
    const second=gunshipPass(field,10,0);
    assert.equal(second.dir,-p.dir);
    enemy.x=second.tx;enemy.y=second.ty;enemy.hp=enemy.maxHp=750;
    field.ticks=40;field.life=4;run.updateStrike(field,[enemy,distant]);
    assert.ok(enemy.hp<=0);assert.equal(distant.hp,distant.maxHp);
    run.updateFields(4.1);
    assert.equal(run.fields.includes(field),false);
  }
});

test("Stasis extends the evolved Bowcaster bolt without delaying the next volley",()=>{
  const intervals=[],lifetimes=[];
  for(const rank of [0,5]){
    const r=new Survivor(6,0);r.gear={caster:9,stasis:rank};r.refreshStats();
    r.timer.caster=0;r.advanceWeapons(0);
    intervals.push(r.timer.caster);lifetimes.push(r.shots[0].life);
  }
  assert.equal(intervals[1],intervals[0]);
  assert.ok(lifetimes[1]>lifetimes[0]);
});

test("upgrade cards show the operative's volley timing and projectile count",()=>{
  assert.match(new Survivor(10).describeRank("lightning"),/0\.45 s cooldown/);
  assert.match(new Survivor(4).describeRank("twins"),/3 per attack/);
  assert.match(new Survivor(0).describeRank("choke"),/6 s cooldown/);
});

test("pacified ranged enemies cannot fire and solid cover stops live bolts",()=>{
  const r=new Survivor(0,2,()=>.5);
  const e=r.spawnUnit("PILE1",false,0,{x:0,y:0});
  e.firePeriod=1;e.nextAttack=0;e.harmless=true;
  r.advanceEnemy(e,100,0,100,0);
  assert.equal(r.hazards.length,0);
  e.harmless=false;r.advanceEnemy(e,100,0,100,0);
  assert.equal(r.hazards.length,1);
  r.shotWall=()=>({t:.5});r.advanceHazards(.016);
  assert.equal(r.hazards.length,0);
});

test("a rescue companion's shot credits the companion even after extraction",()=>{
  const r=new Survivor(0,0,()=>.5);
  const e=r.spawnUnit("BAT1",false,0,{x:10,y:18});
  r.ally={pilot:14,x:-32,y:18,until:60,fireAt:0};
  r.updateAlly("ally",0);r.ally=null;
  for(let i=0;i<10;i++)r.advanceShots(1/60);
  assert.equal(r.scorecard["ally/14"].kills,1);
  assert.ok(r.scorecard["ally/14"].weapons.dl44>0);
  assert.equal(r.scorecard[r.scoreOwner],undefined);
});

test("Endor laser volleys come from scout troopers while boar-wolves stay melee",()=>{
  const run=new Survivor(0,2,()=>.5),shooters=new Set();
  for(const id of new Set(run.stage.waves.flatMap(w=>w.enemies))){
    const enemy=run.spawnUnit(id);
    enemy.nextAttack=0;run.advanceEnemy(enemy,100,0,100,1/60);
    if(run.hazards.some(h=>h.shooter===enemy.id))shooters.add(enemy.species);
  }
  assert.deepEqual(shooters,new Set(["scout trooper","scout trooper on speeder","scout trooper captain"]));
  assert.ok(run.enemies.some(e=>e.species==="boar-wolf"&&e.form===3&&!e.firePeriod));
});

test("both blasters use their own default directions for every operative and unevolved rank",()=>{
  for(let pilot=0;pilot<20;pilot++)for(let rank=1;rank<=8;rank++){
    const run=new Survivor(pilot,0,()=>.5);run.gear={dl44:rank,holdout:rank};run.refreshStats();
    const directions=id=>{run.shots=[];run.attack({id,i:0,count:1});return run.shots.map(s=>(Math.round(Math.atan2(s.vy,s.vx)*180/Math.PI)+360)%360).sort((a,b)=>a-b)};
    assert.deepEqual(directions("dl44"),[45,135,225,315]);
    assert.deepEqual(directions("holdout"),[0,90,180,270]);
  }
});

test("the Dathomir ossuary guardian pursues the operative while keeping its intended stats",()=>{
  for(const fast of [false,true]){
    const run=new Survivor(0,9,()=>.5);run.fast=fast;run.x=0;run.y=1400;run.director();
    const keeper=run.enemies.find(e=>e.archiveKeeper);assert.ok(keeper);
    assert.equal(keeper.pathAngle,undefined);assert.equal(keeper.speed,28);assert.equal(keeper.contact,40);
    for(const [x,y] of [[0,1400],[200,1600],[-200,1600],[0,1800]]){
      Object.assign(keeper,{x:0,y:1600,pathAngle:Math.PI});run.x=x;run.y=y;
      const dx=x-keeper.x,dy=y-keeper.y,d=Math.hypot(dx,dy);
      run.advanceEnemy(keeper,dx,dy,d,.5);
      assert.ok(Math.hypot(x-keeper.x,y-keeper.y)<d);
    }
  }
});

test("a chest distinguishes Rebel Air Wing evolution from subsequent ranks",()=>{
  for(const id of ["goldWing","redWing"]){
    const run=new Survivor();
    run.gear=id==="goldWing"?{goldWing:8,redWing:8}:{redWing:8,goldWing:8};
    run.openChest(3,true,true);
    assert.deepEqual(run.chestReveals[0].map(p=>p.airWingRank),[undefined,2,3]);
    assert.equal(run.notice,"Upgrade chest · Rebel Air Wing evolved / Rebel Air Wing upgraded / Rebel Air Wing upgraded");
  }
});

test("an exploding shade hits the wingmate who triggered it",()=>{
  for(const world of [1,5]){
    const run=new Survivor(0,world),mate=run.wingmate=new Survivor(1,world);
    mate.x=300;
    run.waveEvent({eventType:"SHADE_BOMB_RED",moreX:1},{});
    const shade=run.enemies.find(e=>e.explosive);
    Object.assign(shade,{x:mate.x+20,y:mate.y});
    run.step(1/60);
    assert.equal(shade.hp,0);
    assert.equal(run.hp,run.maxHp);
    assert.ok(mate.hp<mate.maxHp);
  }
});

test("the wingmate can encounter the ossuary guardian while the host is at spawn",()=>{
  const run=new Survivor(0,9),mate=run.wingmate=new Survivor(1,9);
  mate.y=1400;
  run.step(1/60);
  const keeper=run.enemies.find(e=>e.archiveKeeper);
  assert.ok(keeper);
  assert.ok(keeper.y<1600&&keeper.y>mate.y);
  run.y=1500;run.step(1/60);
  assert.equal(run.enemies.filter(e=>e.archiveKeeper).length,1);
});

test("Flamethrower pickup fires a long stream at its original width",()=>{
  const run=new Survivor(0,0,()=>.99);
  run.gear={};run.x=0;run.y=0;run.facing=0;run.t=1;
  run.takeCommon("flame");
  const spawn=(x,y)=>{const e=run.spawnUnit("BAT1",false,0,{x,y});Object.assign(e,{x,y,bodyX:0,bodyY:0,bodyR:2,hp:100,maxHp:100});return e};
  const old=spawn(90,0),far=spawn(320,0),side=spawn(240,100),past=spawn(370,0);
  run.advanceWeapons(0);
  assert.equal(old.hp,95);assert.equal(far.hp,95);assert.equal(side.hp,100);assert.equal(past.hp,100);
  const fx=run.fx.find(f=>f.k==="flame");
  assert.deepEqual([fx.r,fx.width,fx.a,fx.x,fx.y],[364,52,0,0,0]);
});

test("a blast resolves against the enemies and crates present when it starts",()=>{
  const run=new Survivor(),hits=[];
  const first=run.spawnUnit("BAT1",false,0,{x:20,y:0});
  run.crates.push({id:"light/test",crate:true,x:30,y:0,r:10,hp:5,maxHp:5});
  run.damage=e=>{
    hits.push(e.id);
    if(hits.length===1)run.enemies.push({...first,id:-1});
  };
  run.blast("thermal",0,0,100,1,"circle");
  assert.deepEqual(hits,[first.id,"light/test"]);
});
