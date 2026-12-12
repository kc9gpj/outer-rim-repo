const test = require("node:test");
const assert = require("node:assert/strict");
const { Run, stationSpacing, stationDeck } = require("../engine.js");

test("a purchased passive grants all its ranks on draft and then enables evolution", () => {
  const run = new Run(3);
  run.equip({ core: 3 });
  const startingHp = run.maxHp;
  run.gear.bolt = 6;
  run.t = 480;

  run.chest(false, true);
  assert.equal(run.gear.bolt, 6);
  assert.equal(run.slotCount(false), 0);
  run.upgrade("core");
  assert.equal(run.gear.core, 4);
  assert.equal(run.maxHp, startingHp + 72);
  assert.equal(run.slotCount(false), 1);
  assert.equal(run.chest(false, true), "bolt");
  assert.equal(run.gear.bolt, 7);
});

test("the signature choice excludes the other two techniques from later drafts", () => {
  for (const pilot of [0, 8]) {
    const run = new Run(pilot);
    run.level = 2;
    run.roll();
    const [chosen, ...others] = run.cards;
    run.choose(0);
    assert.ok(run.draftPool().includes(chosen));
    assert.ok(others.every(k => !run.draftPool().includes(k)));
  }
});

test("a completed loadout can refresh a timed weapon boost without stacking it", () => {
  const run = new Run();
  run.gear = { saber: 7, bolt: 7, throw: 7, thermal: 7, pulse: 7, core: 4, cell: 4, lens: 4, boots: 4, bacta: 4 };
  const base = run.might;
  for (const time of [1270, 1280]) {
    run.t = time;
    run.roll(false);
    assert.deepEqual(run.cards, ["overcharge", "stun", "credits"]);
    run.choose(0);
    assert.equal(run.might, base * 1.2);
  }
  run.t = 1300;
  assert.equal(run.might, base);
});

test("the last miniboss pair arrives at 25 minutes and sector bosses at 30", () => {
  const run = new Run();
  run.t = 1499.99;
  run.step(.02);
  assert.equal(run.boss,false);
  run.t = 1799.99;
  run.step(.02);
  assert.equal(run.enemies.filter(e => e.mini === 4).length, 2);
  assert.equal(run.enemies.filter(e => e.rank === 2).length, 2);
});

test("heavy damage gets through armor and pauses passive regeneration", () => {
  const run = new Run(3);
  run.equip({ hull: 5 });
  run.gear.plating = 4;
  run.gear.bacta = 4;
  run.hurt(12, 0, true);
  const afterHit = run.hp;
  assert.ok(run.maxHp - afterHit >= run.maxHp * .13 - 1e-8);
  run.step(.1);
  assert.equal(run.hp, afterHit);
  run.t = 3;
  run.step(.1);
  assert.ok(run.hp > afterHit);
});

test("overlapping detonators from the same volley have diminishing damage", () => {
  const run = new Run();
  run.training = true;
  run.gear = {};
  run.spawnAt = Infinity;
  run.spawn(0);
  const target = run.enemies[0];
  Object.assign(target, { x: 65, y: 0, speed: 0, hp: 1000 });
  for (const blastGroup of [0, 0, 1]) {
    run.shots.push({ k: "thermal", blastGroup, x: 65, y: 0, life: .001, max: .001,
      speed: 1, vx: 0, vy: 0, blast: 50, travel: 0, damage: 100, pierce: 1, hit: new Set() });
  }
  run.step(.02);
  assert.equal(target.hp, 755);
});

test("sector victory requires every surviving boss and miniboss in either kill order", () => {
  for (const miniLast of [true, false]) {
    const run = new Run();
    run.t = 1499.99;
    run.step(.02);
    run.t = 1799.99;
    run.step(.02);
    const bosses = run.enemies.filter(e => e.rank === 2 || e.mini !== undefined);
    bosses.sort((a, b) => (Number(a.rank === 2) - Number(b.rank === 2)) * (miniLast ? -1 : 1));
    for (const enemy of bosses) {
      assert.equal(run.mode, "play");
      run.damage(enemy, enemy.hp + 1);
    }
    assert.equal(run.mode, "won");
  }
});

test("rare support hits inside its footprint and expires without harming the player", () => {
  for (const kind of ["seismic", "ywing", "superlaser", "tiebomber"]) {
    const run = new Run();
    run.setViewport(800, 420);
    run.spawn(0);
    run.spawn(0);
    const [inside, outside] = run.enemies;
    Object.assign(inside, { x: 0, y: 0, hp: 5000, maxHp: 5000 });
    Object.assign(outside, { x: 410, y: 250, hp: 5000, maxHp: 5000 });
    if (kind === "seismic") {
      inside.x = 1020 + inside.r - 1;
      outside.x = 1020 + outside.r + 1;
      outside.y = 0;
    }
    const hp = run.hp;
    run.takeSupply(kind);
    for (let i = 0; i < 185; i++) run.updateFields(1 / 60);
    assert.ok(inside.hp < 5000);
    assert.equal(outside.hp, 5000);
    assert.equal(run.hp, hp);
    assert.equal(run.fields.length, 0);
    assert.ok(run.events.has(kind));
  }
});

test("orbital support delivers 32 TIE-strength blasts in eight seconds in either mode", () => {
  const run = new Run(0, 0, () => .5);
  run.setViewport(800, 420);
  run.t = 600;
  run.spawn(0);
  run.spawn(0);
  const [inside, outside] = run.enemies;
  const place = (enemy, x, y) => Object.assign(enemy, { x, y, hp: 20000, maxHp: 20000 });
  run.takeSupply("tiebomber");
  const bomber = run.fields[0];
  const firstLaneY = bomber.r * -.6;
  place(inside, -138, firstLaneY);
  run.updateFields(.61);
  const bombDamage = 20000 - inside.hp;
  assert.equal(bombDamage, 320);
  run.fields.length = 0;

  for (const fast of [false, true]) {
    run.fast = fast;
    run.t = fast ? 300 : 600;
    run.fx.length = 0;
    place(inside, 85 + inside.r - 1, 0);
    place(outside, 85 + outside.r + 1, 0);
    run.takeSupply("orbital");
    for (let i = 0; i < 479; i++) run.updateFields(1 / 60);
    assert.equal(run.fields.length, 1);
    run.updateFields(1 / 60 + 1e-9);
    assert.equal(run.fields.length, 0);
    assert.equal(run.fx.filter(f => f.k === "blast").length, 32);
    assert.equal(inside.hp, 20000 - 32 * bombDamage);
    assert.equal(outside.hp, 20000);
    assert.equal(run.hp, run.maxHp);
  }
});

test("Force Push follows facing and evolved lanes hit overlapping targets once", () => {
  for (const rank of [1, 7]) {
    const run = new Run();
    run.gear = { fault: rank };
    run.facing = Math.PI / 2;
    for (const [x, y] of [[0, 30], [53, 90], [0, -40]]) {
      run.spawn(0);
      Object.assign(run.enemies.at(-1), { x, y, hp: 1000 });
    }
    run.fire("fault", rank);
    const [center, flank, behind] = run.enemies;
    assert.ok(center.hp < 1000 && center.ky > 0);
    assert.equal(flank.hp, rank === 7 ? center.hp : 1000);
    assert.equal(behind.hp, 1000);
    assert.equal(run.fx.filter(f => f.k === "forcePush").length, rank === 7 ? 3 : 1);
  }
});

test("Kit can draft and evolve his starting push and gains reach while moving", () => {
  const run = new Run(9);
  assert.deepEqual(run.gear, { fault: 1 });
  assert.ok(run.draftPool().includes("fault"));
  assert.ok(!run.draftPool().includes("well"));
  run.spawn(0);
  Object.assign(run.enemies[0], { x: 40, y: 0, hp: 1000 });
  run.fire("fault", 1);
  const standing = run.fx.find(f => f.k === "forcePush").r;
  run.walking = true;
  run.fire("fault", 1);
  assert.ok(run.fx.at(-1).r > standing);
  Object.assign(run.gear, { fault: 6, lens: 1 });
  run.t = 480;
  assert.equal(run.chest(false, true), "fault");
  assert.equal(run.gear.fault, 7);
});

test("each sector has two one-time field upgrades at rescue distance", () => {
  for (let world = 0; world < 5; world++) {
    const run = new Run(9, world);
    run.training = true;
    run.spawnAt = Infinity;
    run.beginRescue();
    run.seedFieldUpgrades();
    const drops = [...run.drops];
    assert.deepEqual(drops.map(d => d.id), ["boots", "core"]);
    for (const d of drops) {
      assert.equal(Math.hypot(d.x, d.y), run.rescue?Math.hypot(run.rescue.x, run.rescue.y):Math.hypot(drops[0].x,drops[0].y));
      run.x = d.x; run.y = d.y;
      run.step(1 / 60);
      assert.equal(run.gear[d.id], 1);
    }
    run.seedFieldUpgrades();
    assert.ok(!run.drops.some(d => d.kind === "fieldUpgrade"));
  }
});

test("Kit keeps his Force Push damage bonus through evolution and fires wider, faster waves", () => {
  const { forcePushDamage } = require("../engine.js");
  assert.ok(forcePushDamage(9, 1) > forcePushDamage(0, 1));
  for (const pilot of [0, 9]) {
    for (let rank = 2; rank <= 7; rank++) {
      assert.ok(forcePushDamage(pilot, rank) > forcePushDamage(pilot, rank - 1));
    }
  }
  assert.ok(forcePushDamage(9, 7) > forcePushDamage(0, 7));
  const waves = [0, 9].map(pilot => {
    const run = new Run(pilot);
    run.gear = { fault: 1 };
    run.spawn(0);
    Object.assign(run.enemies[0], { x: 70, y: 0, hp: 1000 });
    run.spawn(0);
    Object.assign(run.enemies[1], { x: 70, y: 44, hp: 1000 });
    run.fire("fault", 1);
    return { cooldown: run.timer.fault, flankHp: run.enemies[1].hp };
  });
  assert.ok(waves[1].cooldown < waves[0].cooldown);
  assert.equal(waves[0].flankHp, 1000);
  assert.ok(waves[1].flankHp < 1000);
});

test("Sidious channels ramping pulses and the evolution splits across separate targets", () => {
  const run = new Run(10);
  assert.ok(!new Run().canUpgrade("lightning"));
  for (const [x,y] of [[80,0],[90,10],[-110,0]]) {
    run.spawn(0);
    Object.assign(run.enemies.at(-1), { x, y, hp: 10000 });
  }
  run.fire("lightning", 1);
  const [first, second, rear] = run.enemies;
  const initial = 10000 - first.hp;
  run.fire("lightning", 1);
  assert.ok(10000 - first.hp > initial * 2);
  assert.equal(second.hp, 10000);
  assert.equal(first.kx, 0);
  run.facing = Math.PI;
  run.fire("lightning", 1);
  assert.equal(10000 - rear.hp, initial);
  run.lightningChannel = null;
  run.facing = 0;
  Object.assign(run.gear, { lightning: 6, cell: 1 });
  run.t = 480;
  assert.equal(run.chest(false, true), "lightning");
  run.fire("lightning", 7);
  assert.equal(run.lightningChannel.locks.length, 2);
  assert.ok(second.hp < 10000);
});

test("Grievous spins two front blades, then evolves to cover his rear without stacking overlaps", () => {
  const run = new Run(11);
  assert.equal(new Run(7).gear.rockets, 1);
  assert.ok(!new Run(7).canUpgrade("rotors"));
  assert.ok(run.draftPool().includes("rotors"));
  for (const x of [39,-66]) {
    run.spawn(0);
    Object.assign(run.enemies.at(-1), { x,y:0,hp:5000 });
  }
  run.fire("rotors",1);
  run.updateFields(.02);
  const [front,rear]=run.enemies;
  const first=5000-front.hp;
  assert.equal(first,25);
  run.updateFields(.28);
  assert.equal(5000-front.hp,first*2);
  assert.equal(rear.hp,5000);
  run.updateFields(.3);
  Object.assign(run.gear,{rotors:6,accelerator:1});
  run.t=480;
  assert.equal(run.chest(false,true),"rotors");
  run.fire("rotors",7);
  run.updateFields(.02);
  assert.ok(rear.hp<5000);
  assert.equal(5000-rear.hp,5000-front.hp-first*2);
});

test("both Geonosis camps can be rescued independently in either order", () => {
  for (const order of [[7,11],[11,7]]) {
    const run=new Run(0,3);
    run.beginRescue();
    const camps=[run.rescue,run.secondRescue];
    assert.equal(camps[0].x,-camps[1].x);
    assert.equal(camps[0].y,-camps[1].y);
    for(const camp of camps){
      run.x=camp.x;run.y=camp.y;run.updateRescue(camp);
      assert.equal(camp.state,"guarded");
    }
    for(const id of order){
      const camp=camps.find(c=>c.pilot===id);
      run.x=camp.x;run.y=camp.y;
      for(const e of run.enemies)if(e.guardPilot===id)e.hp=0;
      run.updateRescue(camp);
      assert.equal(camp.state,"rescued");
    }
    assert.equal(run.ally.pilot,7);
    assert.equal(run.secondAlly.pilot,11);
    run.spawn(0);
    Object.assign(run.enemies.at(-1),{x:run.secondAlly.x+35,y:run.secondAlly.y,hp:1000});
    run.updateAlly("secondAlly",0);run.updateFields(.02);
    assert.ok(run.enemies.at(-1).hp<1000);
    run.spawn(0);
    const target=run.enemies.at(-1);
    Object.assign(target,{x:run.ally.x+40,y:run.ally.y,hp:1000});
    run.updateAlly("ally",0);
    assert.ok(run.fields.some(f=>f.k==="wristRocket"&&f.x===run.ally.x&&f.tx===target.x));
    run.updateFields(.6);
    assert.ok(target.hp<1000);
  }
});

test("Unlimited Power triggers on Sidious's lightning evolution alone", () => {
  for(const [pilot,weapon,expected] of [[10,"lightning",true],[10,"arc",false],[7,"arc",false]]){
    const run=new Run(pilot);
    run.upgrade("overcharge");
    assert.ok(!run.events.has("quote:unlimited"));
    run.gear={[weapon]:6,cell:1,accelerator:1};run.t=480;
    assert.equal(run.chest(false,true),weapon);
    assert.equal(run.events.has("quote:unlimited"),expected);
  }
});

test("Anakin steers both blades with movement and keeps that heading when stopped", () => {
  const run = new Run(12, 5);
  run.training = true;
  run.spawnAt = Infinity;
  run.step(.02, 0, 1);
  run.step(.02);
  function target(angle) {
    run.spawn(0);
    const enemy = run.enemies.at(-1);
    Object.assign(enemy, { x: run.x + 64 * Math.cos(angle), y: run.y + 64 * Math.sin(angle), hp: 5000 });
    return enemy;
  }
  const front = target(Math.PI / 2), edge = target(Math.PI / 2 + .75), back = target(-Math.PI / 2);
  run.fire("sundering", 1);
  assert.ok(front.hp < edge.hp);
  assert.equal(5000 - front.hp, 2 * (5000 - edge.hp));
  assert.equal(back.hp, 5000);
  run.gear = { sundering: 6, boots: 1 };
  run.t = 480;
  assert.equal(run.chest(false, true), "sundering");
  assert.equal(run.gear.sundering, 7);
  assert.equal(new Run(0).canUpgrade("sundering"), false);
});

test("station decks admit four bridge crossings and keep patrols and pods on the floor", () => {
  const run = new Run(12, 5, () => .125);
  for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1]]) {
    const actor = { x: 0, y: 0 };
    for (let i = 0; i < stationSpacing; i++) {
      actor.x += dx;
      actor.y += dy;
      assert.equal(run.resolveTerrain(actor, 10), false);
    }
  }
  const corner = { x: stationDeck + 21, y: stationDeck - 40 };
  assert.equal(run.resolveTerrain(corner, 10), true);
  run.t = 155;
  run.updateSupport(.02);
  assert.equal(run.resolveTerrain({ ...run.supply }, 10), false);
  run.spawn(2, 2);
  const boss = run.enemies[0];
  Object.assign(boss, { x: -stationSpacing, y: -stationSpacing + 75 });
  for (let i = 0; i < 10000; i++) run.crossStationBridge(boss, Math.hypot(boss.x, boss.y), .02);
  assert.ok(Math.hypot(boss.x, boss.y) <= stationSpacing / 2 + 1);
});

test("station finale spawns Fyyar and Desann and requires both kills", () => {
  const run = new Run(12, 5);
  run.t = 1499.99;
  run.step(.02);
  assert.equal(run.boss,false);
  run.t = 1799.99;
  run.step(.02);
  const commanders = run.enemies.filter(e => e.rank === 2 || e.mini !== undefined);
  assert.deepEqual(commanders.map(e => e.mini ?? "final"), [4, "final"]);
  run.damage(commanders[0], commanders[0].hp + 1);
  assert.equal(run.mode, "play");
  run.damage(commanders[1], commanders[1].hp + 1);
  assert.equal(run.mode, "won");
});

test("station fireteams alternate rifle squads, pike guards and paired cannon fire", () => {
  const run = new Run(12, 5, () => .5);
  run.waveNumber = 3;
  run.swarm({ formation: "pincer", roles: [2,1], count: 2 });
  assert.deepEqual(run.enemies.slice(0, 8).map(e => e.role), [1,1,1,1,2,2,2,2]);
  const squad = run.enemies.slice(4, 8), guard = run.enemies[0];
  for (const e of squad) {
    e.nextAttack = 0;
    run.advanceEnemy(e, 150, 0, 150, .02);
  }
  assert.equal(squad.filter(e => e.gunner).length, 1);
  assert.equal(run.hazards.length, 2);
  assert.ok(run.hazards.every(h => h.heavy && h.wait >= .8));
  guard.nextAttack = 0;
  run.advanceEnemy(guard, 52, 0, 52, .02);
  assert.ok(guard.windup > .6);
  const hp = run.hp;
  run.advanceEnemy(guard, 0, 52, 52, .7);
  assert.equal(run.hp, hp);
  assert.ok(run.fx.some(f => f.k === "guardPike"));
});

test("roaming walkers telegraph paired shots, spawn singly and drop XP", () => {
  for (const world of [1, 2]) {
    const run = new Run(0, world, () => .5);
    run.walkerPatrol();
    assert.equal(run.enemies.length, 0);
    run.t = run.nextWalker;
    run.walkerPatrol();
    const walker = run.enemies[0];
    assert.equal(walker.walker, world === 1 ? "atat" : "atst");
    run.t = run.nextWalker;
    run.walkerPatrol();
    assert.equal(run.enemies.length, 1);
    run.spawn(0);
    run.spawnMiniboss(0);
    assert.ok(walker.hp > run.enemies[1].hp && walker.hp < run.enemies[2].hp);
    assert.ok(walker.speed < run.enemies[1].speed);
    run.encounterMove(walker, 180, 0, 180, .1);
    assert.equal(walker.action, "patrolVolley");
    assert.equal(run.hazards.length, 0);
    for (let i = 0; i < 130; i++) run.advanceEnemy(walker, 180, 0, 180, 1 / 60);
    assert.equal(run.hazards.length, 2);
    assert.ok(run.hazards.every(h => h.icebreaker === (world === 1)));
    run.damage(walker, walker.hp);
    assert.ok(run.drops.some(d => d.v === 3));
    assert.ok(!run.drops.some(d => d.v < 0));
  }
});

test("Endor replaces alternate regular seekers with flanking boar-wolves in both modes", () => {
  for (const fast of [false, true]) {
    const run = new Run(0, 2, () => .5);
    run.fast = fast;
    run.swarm({ formation: "pincer", roles: [1], count: 2 });
    const wolves = run.enemies.filter(e => e.boar);
    const seekers = run.enemies.filter(e => Number.isFinite(e.ringAngle));
    assert.equal(wolves.length, 12);
    assert.equal(wolves.length, seekers.length);
    assert.equal(wolves.length + seekers.length, run.enemies.length);
    const wolf = wolves[0], y = wolf.y;
    run.advanceEnemy(wolf, 200, 0, 200, .1);
    assert.notEqual(wolf.y, y);
    assert.equal(wolf.ringAngle, undefined);
  }
});

test("Death Star couriers cross open catwalks, escape or pay once on interception", () => {
  for(const horizontal of [false,true])for(const sign of [-1,1]){
    const run=new Run(0,5,()=>.5);
    run.t=20;
    run.updateSupport(0);
    assert.equal(run.courier,undefined);
    run.notice="Sector objective";run.messageUntil=50;
    run[horizontal?"x":"y"]=sign*stationDeck;
    run.updateSupport(0);
    assert.ok(run.events.has("mouseCourier"));
    assert.equal(run.courier.horizontal,horizontal);
    for(let i=0;i<60&&run.courier;i++){
      assert.equal(run.resolveTerrain({...run.courier},10),false);
      run.updateSupport(.1);
    }
    assert.equal(run.courier,null);
    assert.equal(run.credits,0);
    assert.equal(run.notice,"Sector objective");
    assert.equal(run.messageUntil,50);
    run.t=run.nextCourier;
    run.updateSupport(0);
    run.x=run.courier.x;run.y=run.courier.y;
    run.updateSupport(0);run.updateSupport(0);
    assert.equal(run.courier,null);
    assert.equal(run.credits,75);
    assert.equal(run.notice,"Sector objective");
    assert.ok(run.events.has("courierPaid"));
  }
});

test("Naboo boomas hit the operative while sparing nearby droids", () => {
  const run=new Run(0,6,()=>.5);
  run.spawn(0);run.spawn(1);
  const [warrior,droid]=run.enemies;
  Object.assign(warrior,{x:-100,y:0,nextAttack:0});
  Object.assign(droid,{x:2,y:0,hp:1});
  run.x=10;
  run.battleMove(warrior,0,110);
  assert.equal(run.hazards[0].k,"booma");
  assert.equal(run.hazards[0].tx,10);
  run.advanceHazards(1);
  assert.equal(droid.hp,1);
  assert.ok(run.hp<run.maxHp);
  assert.equal(warrior.hp,warrior.maxHp);
  assert.equal(run.kills,0);
  assert.equal(run.drops.length,0);
});

test("Maul waits in the generator and battlefield troops cannot join the duel", () => {
  const run=new Run(13,6,()=>.5);
  run.x=1700;run.resolveTerrain(run,10);
  assert.equal(run.x,1700);
  run.t=1;run.spawnAt=Infinity;run.nextElite=Infinity;run.x=1698;
  run.spawn(1);
  const soldier=run.enemies[0];
  Object.assign(soldier,{x:1710,y:0});
  run.resolveTerrain(soldier,10);
  assert.ok(soldier.x<1680);
  run.step(.016);
  const maul=run.enemies.find(e=>e.rank===2);
  assert.ok(maul&&run.boss);
  assert.equal(run.enemies.filter(e=>e.rank===2).length,1);
  run.x=1510;run.resolveTerrain(run,10);
  assert.equal(run.x,1685);
  run.damage(maul,maul.maxHp*2);
  assert.equal(run.mode,"won");
});

test("Saberstaff cashes a front brand from behind and an evolved reversal requires travel", () => {
  const run=new Run(13,6,()=>.5);
  run.spawn(1);const foe=run.enemies[0];
  Object.assign(foe,{x:35,y:0,hp:10000,maxHp:10000});
  run.staffStrike(1);
  const first=10000-foe.hp;
  assert.ok(first>0&&foe.brandUntil>0);
  foe.x=-35;run.staffStrike(1);
  assert.equal(10000-foe.hp,first*3);
  assert.equal(foe.brandUntil,0);
  run.gear.staff=7;run.spawnAt=Infinity;run.need=10000;run.inv=10;
  for(let i=0;i<25;i++)run.step(.016,1,0);
  run.step(.016,-1,0);
  assert.equal(run.fx.filter(f=>f.pivot).length,1);
  run.step(.016,1,0);
  assert.equal(run.fx.filter(f=>f.pivot).length,1);
});

test("Mustafar no longer creates a Vader duel or rescue site", () => {
  for(const recruits of [[],[8]]){
    const run=new Run(0,4);run.beginRescue(recruits);
    assert.equal(run.rescue,undefined);assert.equal(run.secondRescue,undefined);
    run.updateRescue({pilot:8,state:"hidden",x:run.x,y:run.y});
    assert.ok(!run.enemies.some(e=>e.vader));
  }
});

test("Endor hunting parties ambush scouts and both sides can win without player rewards", () => {
  for(const fast of [false,true]){
    const run=new Run(0,2,()=>.5);run.fast=fast;run.t=60;run.nextEwoks=0;
    run.x=1920;
    run.ewokAmbush();
    assert.equal(run.enemies.length,0);
    run.spawn(0);
    const scout=run.enemies[0];Object.assign(scout,{x:2040,y:20});
    run.t+=6;run.ewokAmbush();run.ewokAmbush();
    const party=run.enemies.filter(e=>e.ewok);
    assert.equal(party.length,5);
    assert.ok(scout.ambushUntil>run.t);
    const hunter=party[0];
    for(const [shooter,target,kind] of [[hunter,scout,"ewokSpear"],[scout,hunter,"crossbolt"]]){
      Object.assign(shooter,{hp:shooter.maxHp,x:2000,y:0,nextAttack:0});
      Object.assign(target,{hp:1,x:2060,y:0});
      run.battleMove(shooter,0,80);
      assert.equal(run.hazards[0].k,kind);
      assert.equal(run.hazards[0].tx,target.x);
      run.advanceHazards(1);
      assert.ok(target.hp<=0);
    }
    assert.equal(run.kills,0);assert.equal(run.credits,0);assert.equal(run.drops.length,0);
    run.hazards.push({k:"ewokSpear",x:run.x-8,y:run.y,vx:80,vy:0,age:0,limit:1,r:5});
    run.advanceHazards(.1);
    assert.ok(run.hp<run.maxHp);
  }
});

test("Naboo pincer fronts include AATs and fambaas and respect the crowd cap",()=>{
  for(const fast of [false,true])for(const shape of [0,1,2]){
    const run=new Run(0,6,()=>.5);
    Object.assign(run,{fast,t:100,waveNumber:shape,nextTankWave:0,nextFambaa:0});
    const cap=144;
    for(let i=0;i<cap-7;i++)run.spawn(0);
    const before=run.enemies.length;
    run.swarm({count:2,formation:"pincer",roles:[0,1]});
    const wave=run.enemies.slice(before);
    assert.equal(wave.length,7);
    assert.ok(Math.abs(wave.filter(e=>e.role===0).length-wave.length/2)<=.5);
    assert.ok(wave.some(e=>e.aat)&&wave.some(e=>e.fambaa));
    for(let i=0;i+1<wave.length;i+=2){
      const [g,d]=wave.slice(i,i+2);
      assert.ok(g.x*d.x+g.y*d.y<0);
    }
  }
});

test("Fambaa cover protects only nearby Gungans for ten play seconds in either mode",()=>{
  for(const fast of [false,true]){
    const run=new Run(0,6,()=>.5);
    Object.assign(run,{fast,t:100,nextTankWave:0,nextFambaa:0});
    run.swarm({count:2,formation:"pincer",roles:[0,1]});
    const carrier=run.enemies.find(e=>e.fambaa),tank=run.enemies.find(e=>e.aat);
    carrier.x=carrier.rallyX;carrier.y=carrier.rallyY;
    run.battleMove(carrier,0,0);
    assert.ok(run.events.has("fambaaShield"));
    const g=run.enemies.find(e=>!e.role&&!e.fambaa);
    Object.assign(g,{x:carrier.x,y:carrier.y,hp:1000,maxHp:1000});
    run.damage(g,100);assert.equal(g.hp,970);
    g.x+=80;run.damage(g,100);assert.equal(g.hp,870);
    tank.x=carrier.x;tank.y=carrier.y;
    const hp=tank.hp;run.damage(tank,100);assert.equal(tank.hp,hp-100);
    g.x=carrier.x;run.t+=10;
    run.damage(g,100);assert.equal(g.hp,770);
  }
});

test("touching a supply box opens it once, including after a partial weapon hit",()=>{
  for(const fast of [false,true]){
    const run=new Run(0,0,()=>.72);
    Object.assign(run,{fast,gear:{},spawnAt:Infinity,need:1000});
    const box=run.cell(0,0).crate;
    run.x=box.x-box.r-12;run.y=box.y;
    if(fast)run.damage(box,3);
    run.step(1/60);
    assert.ok(box.hp>0);
    run.step(1/60,1,0);
    assert.equal(box.hp,0);
    assert.ok(run.events.has("cache"));
    run.events.clear();run.damage(box,100);run.step(1/60);
    assert.ok(!run.events.has("cache"));
  }
});

test("Vader starts with Voltaic Orbit and keeps upgrading it after choosing another discipline",()=>{
  const run=new Run(8);
  assert.deepEqual(run.gear,{choke:1});
  run.level=2;run.roll();run.choose(run.cards.indexOf("cleave"));
  assert.ok(run.draftPool().includes("choke"));
  for(const [rank,count,damage] of [[1,3,66],[2,3,80.52],[3,4,114.8],[4,5,181.3],[5,5,205.8],[6,6,267.9],[7,10,390]]){
    run.enemies=[];run.gear.choke=rank;
    for(let i=0;i<12;i++){
      run.spawn(0);Object.assign(run.enemies.at(-1),{x:i*4,y:0,hp:1000,maxHp:1000});
    }
    const boss=run.enemies.at(-1);boss.rank=2;
    run.fire("choke",rank);
    const held=run.enemies.filter(e=>e.gripDamage);
    assert.equal(held.length,count);
    assert.ok(held.includes(boss));
    assert.ok(boss.gripUntil<held.find(e=>e!==boss).gripUntil);
    assert.ok(Math.abs(held[0].gripDamage-damage)<.01);
    if(rank===7)assert.ok(run.enemies.some(e=>Math.abs(1000-e.hp-273)<.01));
  }
});

test("incendiary volleys reward holding enemies in place at every rank", () => {
  for (let rank = 1; rank <= 7; rank++) {
    const run = new Run();
    run.crates = [];
    run.spawn(0);
    const enemy = run.enemies.at(-1);
    Object.assign(enemy, { x: 80, y: 0, hp: 10000, maxHp: 10000 });
    run.gear = { thermal: rank, remote: rank };
    run.fire("thermal", rank);
    const blast = run.shots[0].damage;
    run.fire("remote", rank);
    const field = run.fields[0];
    assert.equal(field.patches.length, rank < 3 ? 1 : 2);
    if (rank >= 3) assert.ok(field.patches[0].y * field.patches[1].y < 0);
    Object.assign(enemy, field.patches[0]);
    run.x = -200;
    let crossing;
    for (let frame = 1; run.fields.length; frame++) {
      run.t = frame / 60;
      run.updateFields(1 / 60);
      if (frame === 20) assert.equal(enemy.hp, 10000);
      if (frame === 65) crossing = 10000 - enemy.hp;
    }
    assert.ok(crossing > 0 && crossing < blast);
    assert.ok(10000 - enemy.hp > blast);
  }
});

test("only Firestorm connects the landings and overlapping burns tick once", () => {
  for (const rank of [6, 7]) {
    const run = new Run();
    run.crates = [];
    run.spawn(0);
    const enemy = run.enemies.at(-1);
    run.facing = Math.PI / 2;
    run.fire("remote", rank);
    const field = run.fields[0];
    assert.ok(field.patches.every(p => p.y > 90));
    Object.assign(enemy, { x: 0, y: 92, r: 4, hp: 10000 });
    run.fields.push(structuredClone(field));
    run.t = 1;
    run.updateFields(1);
    assert.equal(10000 - enemy.hp, rank === 7 ? field.damage : 0);
    const hp = enemy.hp;
    run.t = 3;
    run.updateFields(2);
    assert.equal(enemy.hp, hp);
    Object.assign(enemy, field.patches[0]);
    run.t = 3.5;
    run.updateFields(.5);
    assert.ok(Math.abs(hp - enemy.hp - field.damage) < 1e-8);
  }
});

test("Naboo troops and tanks target a living operative, then leave the Maul duel alone",()=>{
  for(const fast of [false,true])for(const role of [0,1,2]){
    const run=new Run(0,6,()=>.5);run.fast=fast;run.x=180;
    run.wingmate=new Run(1,6,()=>.5);run.wingmate.x=90;
    run.spawn(role);run.spawn(role===0?1:0);
    const [attacker,other]=run.enemies;
    Object.assign(attacker,{x:0,y:0,nextAttack:0,aat:role===2});
    Object.assign(other,{x:5,y:0});
    for(const target of [run.wingmate,run]){
      attacker.nextAttack=0;run.battleMove(attacker,0,180);
      const h=run.hazards.pop();
      assert.equal(h.k,["booma","crossbolt","aatShell"][role]);
      assert.equal(h.tx??h.x,target.x);
      run.wingmate.downed=true;
    }
    run.boss=true;attacker.nextAttack=0;run.battleMove(attacker,.1,180);
    assert.equal(attacker.x,0);assert.equal(run.hazards.length,0);
  }
});

test("Naboo blasters and cannon blasts pass friendly troops without damaging them",()=>{
  for(const k of ["crossbolt","aatShell"]){
    const run=new Run(0,6,()=>.5);run.spawn(0);
    Object.assign(run.enemies[0],{x:0,y:0});
    run.hazards.push({k,x:0,y:0,fromX:-100,fromY:0,vx:0,vy:0,r:27,age:0,limit:.82});
    run.advanceHazards(1);
    assert.equal(run.enemies[0].hp,run.enemies[0].maxHp);assert.ok(run.hp<run.maxHp);
  }
});

test("Choke keeps elite priority and finishes wounded troops in a fresh wave",()=>{
  const run=new Run(8);
  for(let i=0;i<6;i++){
    run.spawn(0);Object.assign(run.enemies.at(-1),{x:i*5,y:0,hp:100,maxHp:100});
  }
  const [weak,wounded,elite]=run.enemies;
  weak.hp=21;wounded.hp=42;elite.rank=1;
  run.fire("choke",1);
  assert.deepEqual(run.enemies.filter(e=>e.gripDamage),[weak,wounded,elite]);
});

test("Endor, Geonosis, Mustafar and Death Star finale reinforcements replace losses within their sector limit",()=>{
  for(const [world,limit] of [[2,216],[3,144],[4,144],[5,36]])for(const fast of [false,true]){
    const run=new Run(0,world,()=>.5);Object.assign(run,{boss:true,fast,t:1800/(fast?2:1)});
    const phase={count:12,formation:"scatter",roles:[0,1,2]};
    run.spawn(2,2);
    for(let i=0;i<6;i++)run.swarm(phase);
    assert.equal(run.enemies.filter(e=>!e.rank).length,limit);
    run.enemies.splice(1,3);run.swarm(phase);
    assert.equal(run.enemies.length,limit+1);
  }
});

test("a canister landing just before a half second cannot burn twice at ignition",()=>{
  const run=new Run();run.spawn(0);run.fire("remote",1);
  const field=run.fields[0],enemy=run.enemies[0];
  Object.assign(enemy,field.patches[0],{hp:100,maxHp:100});
  run.t=.49;run.updateFields(.49);assert.equal(enemy.hp,100-field.damage);
  run.t=.51;run.updateFields(.02);assert.equal(enemy.hp,100-field.damage);
  run.t=.99;run.updateFields(.48);assert.equal(enemy.hp,100-2*field.damage);
});

test("underleveled duelists take harder telegraphed hits from Maul",()=>{
  for(const [world,ready,base] of [[6,18,35]])for(const fast of [false,true]){
    for(const level of [1,5,ready,ready+5]){
      const run=new Run(0,world,()=>.5);run.fast=fast;run.level=level;run.equip({});
      run.t=1801;run.x=1700;run.spawnAt=run.nextElite=Infinity;run.step(.016)
      const boss=run.enemies.find(e=>e.vader||e.rank===2);
      run.x=boss.x+30;run.y=boss.y;run.t=boss.nextAttack+1;
      run.advanceEnemy(boss,30,0,30,.016);
      assert.equal(run.hp,run.maxHp);
      run.t=boss.strikeAt||boss.swingAt;
      run.advanceEnemy(boss,30,0,30,.016);
      assert.equal(run.maxHp-run.hp,Math.round(base*(1+Math.max(0,ready-level)/(ready-1))));
    }
  }
});

test("resuming a boss duel restores the sector's collision radius, including older Maul and Mortis saves", () => {
  const fs = require("node:fs");
  const vm = require("node:vm");
  const storage = new Map();
  const campaign = vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"), "utf8") + ";Campaign", {
    Galaxy: require("../engine.js"),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
  });
  for (const [world, radius] of [[5, 42], [6, 20], [13, 17]]) {
    const run = world===13 ? new (require("../engine.js").Survivor)(0,world) : new Run(0, world);
    run.fast=true;
    run.t = 1800;
    if (world === 6) run.x = 1710;
    run.step(1 / 60);
    const boss = run.enemies.find(e => e.rank === 2);
    assert.equal(boss.r, radius);
    boss.r = 42;
    assert.ok(campaign.checkpoint(run));
    const restored=campaign.restore().enemies.find(e=>e.rank===2);
    assert.equal(restored.r,radius);assert.equal(restored.speed,boss.speed);
    if(world===13)assert.equal(restored.bodyR,radius);
    const key="outerrim.mission.v2",older=JSON.parse(storage.get(key));
    delete older.enemyPace;
    older.state.enemies.find(e=>e.rank===2).speed=80;
    storage.set(key,JSON.stringify(older));
    const migrated=campaign.restore();
    const expectedSpeed=world===13?80:84;
    assert.equal(migrated.enemies.find(e=>e.rank===2).speed,expectedSpeed);
    campaign.checkpoint(migrated);
    assert.equal(campaign.restore().enemies.find(e=>e.rank===2).speed,expectedSpeed);
  }
});

test("a legacy checkpoint keeps one mission identity when imported on another browser",()=>{
  const fs=require("node:fs"),vm=require("node:vm");
  const source=fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign";
  function browser(){
    const storage=new Map();
    return vm.runInNewContext(source,{Galaxy:require("../engine.js"),localStorage:{
      getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
    }});
  }
  const a=browser(),b=browser(),run=new Run(1,2);
  run.t=63;run.credits=47;run.level=3;run.roll();
  a.checkpoint(run);
  const old=a.missionSave();delete old.stamp;delete old.state.missionId;a.replaceMission(old);
  const save=a.missionSave();assert.ok(save.stamp);assert.equal(a.missionSave().stamp,save.stamp);
  assert.equal(b.restore(),null);b.replaceMission(save);
  const resumed=b.restore();
  assert.equal(resumed.missionId,a.restore().missionId);assert.equal(resumed.mode,"choice");
  assert.deepEqual([...resumed.cards],[...run.cards]);
  b.settle(resumed);b.settle(resumed);assert.equal(b.bank().credits,47);
  for(let i=0;i<25;i++){
    const id="wing-"+i.toString(16).padStart(32,"0");
    b.guestRewards(b.profile(),{id,world:0,credits:1,recruits:[],won:false,route:false});
  }
  b.settle(resumed);assert.equal(b.bank().credits,72);
});

test("regular horde kills scale crystal rewards while elites retain their reward",()=>{
  for(const fast of [false,true]){
    const run=new Run(0,1,()=>.5);
    run.fast=fast;run.level=8;
    run.swarm({count:2,formation:"scatter",roles:[0]});
    const troops=run.enemies;
    assert.equal(troops.length,24);
    assert.equal(troops.filter(e=>!e.assaultTrooper).length,troops.length/3);
    run.damage(troops[0],troops[0].hp);
    assert.ok(run.drops.some(d=>d.v===.5*.54));
    run.level=2;
    run.damage(troops[1],troops[1].hp);
    assert.ok(run.drops.some(d=>d.v===.5));
    run.spawn(0,1);
    const elite=run.enemies.at(-1);
    run.damage(elite,elite.hp);
    assert.ok(run.drops.some(d=>d.v===12));
  }
});

test("the playable stormtrooper pierces one extra target with the E-11",()=>{
  for(const rank of [1,7]){
    const penetration=[1,3].map(pilot=>{
      const run=new Run(pilot);
      run.gear.bolt=rank;run.spawn(0);
      Object.assign(run.enemies[0],{x:60,y:5});
      run.fire("bolt",rank);
      return run.shots[0].pierce;
    });
    assert.equal(penetration[1],penetration[0]+1);
  }
});

test("Normal uses Hurry’s combat tempo and XP with a longer mission clock",()=>{
  const normal=new Run(0,0,()=>.5),hurry=new Run(0,0,()=>.5);
  hurry.fast=true;
  for(const run of [normal,hurry]){
    run.step(1/60,1,0);
    assert.equal(run.enemies.length,24);
    run.collectXP(8);
  }
  assert.equal(hurry.stageTime,2*normal.stageTime);
  assert.equal(hurry.x,normal.x);
  assert.equal(hurry.xp,normal.xp);
  normal.xp=hurry.xp=0;
  for(const seconds of [60,135,420,660]){
    for(const run of [normal,hurry]){
      run.t=seconds;run.step(1/60);run.spawn(1);
    }
    assert.equal(hurry.phaseIndex,normal.phaseIndex);
    assert.equal(hurry.enemies.at(-1).hp,normal.enemies.at(-1).hp);
    assert.ok(Math.abs(hurry.enemies.at(-1).speed-normal.enemies.at(-1).speed*1.05)<1e-9);
  }
  for(const seconds of [900,1140,1380,1620]){
    const previous=normal.phaseIndex;
    normal.t=seconds;normal.step(1/60);
    assert.ok(normal.phaseIndex>previous);assert.equal(normal.boss,false);
  }
  hurry.xp=0;hurry.t=899.98;hurry.step(.01);
  assert.equal(hurry.boss,false);
  hurry.step(.02);
  assert.equal(hurry.boss,true);
});

test("Endor pauses regular reinforcements at the finale boundary with a surviving crowd",()=>{
  for(const fast of [false,true]){
    const run=new Run(0,2,()=>.5);
    Object.assign(run,{fast,t:1800/(fast?2:1),nextElite:Infinity});
    for(let i=0;i<250;i++)run.spawn(0);
    run.step(1/60);
    assert.equal(run.enemies.filter(e=>e.rank===0).length,250);
    assert.equal(run.enemies.filter(e=>e.rank===2).length,2);
    run.enemies.splice(0,40);
    run.spawnAt=0;run.step(1/60);
    assert.equal(run.enemies.filter(e=>e.rank===0).length,216);
  }
});

test("Boba starts with exclusive rockets and can still draft Ion Chain", () => {
  const boba = new Run(7, 3);
  const leia = new Run(5, 3);
  assert.equal(boba.gear.rockets, 1);
  assert.ok(boba.draftPool().includes("arc"));
  assert.ok(leia.draftPool().includes("arc"));
  assert.ok(!leia.draftPool().includes("rockets"));
  boba.gear.rockets = 6;
  boba.gear.emitter = 1;
  boba.t = 480;
  assert.equal(boba.chest(false, true), "rockets");
  assert.equal(boba.gear.rockets, 7);
});

test("Bounty Barrage reserves one rocket for a boss and splits the rest between packs", () => {
  const run = new Run(7, 0, () => .5);
  const add = (x, y, rank) => {
    run.spawn(0, rank);
    const target = run.enemies.at(-1);
    Object.assign(target, {x, y, hp: 10000, maxHp: 10000});
    return target;
  };
  const boss = add(-220, 0, 2);
  run.fire("rockets", 7);
  assert.equal(run.fields.length, 1);
  run.fields = [];
  for (const [x, y] of [[170, 10], [10, 180], [10, -180]]) {
    for (let i = 0; i < 5; i++) add(x + i, y, 0);
  }
  run.fire("rockets", 7);
  assert.equal(run.fields.length, 3);
  assert.deepEqual([run.fields[0].tx, run.fields[0].ty], [boss.x, boss.y]);
  assert.equal(new Set(run.fields.map(f => f.ty)).size, 3);
  assert.ok(run.events.has("rocketLaunch"));
  run.updateFields(.2);
  assert.equal(boss.hp, 10000);
  run.updateFields(.8);
  assert.ok(boss.hp < 10000);
  assert.ok(run.events.has("rocketImpact"));
});

test("rocket splash tapers at the rim and stops beyond it", () => {
  const run = new Run(7);
  const targets = [0, 45, 65].map(x => {
    run.spawn(0);
    const target = run.enemies.at(-1);
    Object.assign(target, {x, y: 0, r: 5, hp: 500, maxHp: 500});
    return target;
  });
  run.launchRocket(run, targets[0], 50, 100, 0, false);
  run.updateFields(.6);
  assert.equal(targets[0].hp, 400);
  assert.ok(targets[1].hp > 400 && targets[1].hp < 500);
  assert.equal(targets[2].hp, 500);
});

test("co-op joins and departures preserve the boss health fraction",()=>{
  const run=new Run();
  run.spawn(2,2);
  const boss=run.enemies[0],base=boss.maxHp;
  boss.hp=base*.3;
  run.scaleEnemy(boss,true);
  run.scaleEnemy(boss,true);
  assert.equal(boss.maxHp,base*2);
  assert.equal(boss.hp,boss.maxHp*.3);
  run.damage(boss,100);
  run.scaleEnemy(boss,false);
  assert.equal(boss.maxHp,base);
  assert.equal(boss.hp,base*.3-50);
});

test("co-op modifies incoming damage on both operatives and awards individual chests",()=>{
  const solo=new Run(0),host=new Run(0),guest=new Run(1);
  host.wingmate=guest;
  for(const player of [host,guest])player.coopActive=true;
  for(const player of [solo,host,guest])player.hurt(12);
  assert.equal(host.maxHp-host.hp,(solo.maxHp-solo.hp)*1.25);
  assert.equal(guest.maxHp-guest.hp,15);
  host.openChest();
  assert.equal(host.chestReveals[0][0].id,"saber");
  assert.equal(guest.chestReveals[0][0].id,"throw");
});

test("either operative can recover a distant revive chest and a double knockout ends the run",()=>{
  for(const world of [0,5,6])for(const hostFalls of [false,true]){
    const host=new Run(0,world,()=>.4),mate=new Run(1,world);
    host.wingmate=mate;host.coopActive=mate.coopActive=true;
    const fallen=hostFalls?host:mate,survivor=hostFalls?mate:host;
    fallen.hurt(1e6);host.updateCoopRevival();
    const chest=host.reviveChest,d=Math.hypot(chest.x-survivor.x,chest.y-survivor.y);
    assert.ok(d>=10000&&d<=20000);
    assert.equal(host.mode,"play");
    host.updateCoopRevival();assert.equal(host.reviveChest,chest);
    Object.assign(survivor,chest);host.updateCoopRevival();
    assert.equal(host.reviveChest,null);assert.equal(fallen.hp,Math.ceil(fallen.maxHp/2));
    fallen.inv=0;fallen.hurt(1e6);survivor.hurt(1e6);host.updateCoopRevival();
    assert.equal(host.mode,"lost");
  }
});

test("a co-op Inquisitor double knockout marks the shared finale for both players",()=>{
  const host=new Run(0,0),mate=new Run(1,0);
  host.wingmate=mate;host.coopActive=mate.coopActive=true;host.reaperTime=true;
  host.downed=mate.downed=true;
  host.updateCoopRevival();
  assert.equal(host.mode,"won");
  assert.equal(host.inquisitorCaught,true);
});

test("an Endless co-op double knockout ends the run without inventing an Inquisitor catch",()=>{
  const host=new Run(0,0),mate=new Run(1,0);
  host.wingmate=mate;host.coopActive=mate.coopActive=true;
  host.endless=true;host.cycle=2;host.reaperTime=true;host.downed=mate.downed=true;
  host.updateCoopRevival();
  assert.equal(host.mode,"won");
  assert.notEqual(host.inquisitorCaught,true);
});

test("only the timed wave leader carries a chest, regardless of kill order",()=>{
  for(const fast of [false,true])for(const reverse of [false,true]){
    const run=new Run(0,0,()=>.5);
    Object.assign(run,{fast,t:299.99/(fast?2:1),nextElite:300,spawnAt:Infinity});
    run.step(.02);
    const leaders=run.enemies.filter(e=>e.chestLeader);
    assert.equal(leaders.length,1);
    const group=run.enemies.filter(e=>e.rank===1);
    assert.equal(group.length,4);
    for(const e of reverse?group.reverse():group){
      const before=run.drops.filter(d=>d.v<0).length;
      run.damage(e,e.maxHp*2);
      assert.equal(run.drops.filter(d=>d.v<0).length-before,Number(e===leaders[0]));
    }
    assert.equal(run.drops.filter(d=>d.v<0).length,1);
  }
});

test("a slow foreground frame reaches the finale at the active time limit in both modes",()=>{
  for(const fast of [false,true]){
    const run=new Run(0,0,()=>.5);
    Object.assign(run,{fast,t:(fast?900:1800)-.19});
    run.step(.02,0,0,.18);
    assert.ok(run.boss);
    assert.ok(run.stageTime>=1800);
  }
});

test("the scorecard counts enemy HP removed and credits delayed attacks to their owner",()=>{
  const run=new Run();
  run.spawn(0);
  const enemy=run.enemies[0];
  Object.assign(enemy,{hp:50,maxHp:50});
  run.damage(enemy,15,0,0,"bolt","echo");
  run.releaseGrip(enemy,100,true,"P2/8");
  run.damage(enemy,20,0,0,"bolt");
  run.damage(run.crates[0],1,0,0,"bolt");
  assert.deepEqual(run.scorecard["P1/0"],{kills:0,damage:15,bosses:0,revives:0,weapons:{echo:15}});
  assert.deepEqual(run.scorecard["P2/8"],{kills:1,damage:35,bosses:0,revives:0,weapons:{choke:35}});
  run.spawnMiniboss(0);const boss=run.enemies.at(-1);
  Object.assign(boss,{x:run.x,y:run.y,hp:10});
  run.takeSupply("seismic","P2/8");
  for(let i=0;i<100;i++)run.updateFields(1/60);
  assert.equal(run.scorecard["P2/8"].bosses,1);
  assert.equal(run.scorecard["P2/8"].weapons.seismic,10);
});

test("wingmate rewards apply cumulative credits once and unlock only earned routes and recruits",()=>{
  const fs=require("node:fs"),vm=require("node:vm"),storage=new Map();
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:require("../engine.js"),location:{hostname:"example.org"},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
  const p=campaign.profile(),id="wing-"+"a".repeat(32);
  const reward={world:4,id,credits:12,recruits:[8],won:false,route:false};
  campaign.guestRewards(p,reward);
  campaign.guestRewards(p,{...reward,credits:20,won:true,route:true});
  campaign.guestRewards(p,reward);
  assert.equal(campaign.bank().credits,20);
  const saved=campaign.profile();
  assert.deepEqual([...saved.wins],[4]);assert.deepEqual([...saved.recruits],[8]);
  assert.equal(campaign.sectorUnlocked(5,saved),false);
  assert.equal(campaign.sectorUnlocked(2,saved),false);
  assert.ok(campaign.unlockHint(12,saved));assert.ok(campaign.unlockHint(10,saved));
  assert.equal(campaign.restore(),null);
});

test("each sector rotates restricted regular rosters and deploys its own moving patrol in both modes",()=>{
  const {sectorPhases}=require("../engine.js");
  const routes=new Set();
  for(const [world,phases] of sectorPhases.entries()){
    routes.add(phases.map(p=>p.formation).join(","));
    for(const fast of [false,true]){
      const run=new Run(0,world,()=>.45);
      run.fast=fast;
      let patrol=false;
      for(const [i,phase] of phases.entries()){
        if(!Number.isFinite(run.phaseAt(i)))break;
        run.t=run.phaseAt(i)/(fast?2:1);
        run.enemies=[];run.waveNumber=0;
        run.nextEwoks=run.nextWalker=run.nextTankWave=run.nextFambaa=Infinity;
        run.swarm(phase);
        const types=new Set();
        let checkedPatrol=false;
        for(const e of run.enemies){
          if(e.walker||e.ewok)continue;
          types.add(e.specialist?"patrol":e.boar?"boar":e.role);
          if(!e.specialist||checkedPatrol)continue;
          const x=e.x,y=e.y;
          for(let j=0;j<40;j++){
            run.t+=.05;
            const dx=run.x-e.x,dy=run.y-e.y;
            run.advanceEnemy(e,dx,dy,Math.hypot(dx,dy)||1,.05);
          }
          assert.ok(Math.hypot(e.x-x,e.y-y)>5);
          patrol=checkedPatrol=true;
        }
        assert.ok(types.size>=1&&types.size<=3);
      }
      assert.ok(patrol);
    }
  }
  assert.equal(routes.size,7);
});

test("Tatooine and Hoth limit Hurry finale reinforcements while keeping the preceding swarm",()=>{
  const {sectorPhases,duration}=require("../engine.js");
  for(const world of [0,1]){
    const run=new Run(0,world,()=>.5);
    Object.assign(run,{fast:true,t:duration/2-1,nextWalker:Infinity});
    const phase=sectorPhases[world][9];
    run.swarm(phase);
    const before=run.enemies.length;
    assert.ok(before>36);
    run.t=duration/2;run.boss=true;
    run.swarm(phase);
    assert.ok(run.enemies.length>before&&run.enemies.length<=before+36);
  }
});

test("launch sector gates count unique stage bosses and preserve recruitment across reloads",()=>{
  const storage=new Map(),fs=require("node:fs"),vm=require("node:vm");
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:require("../engine.js"),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
  const p=campaign.profile();
  assert.equal(campaign.sectorUnlocked(1,p),false);
  const evidence={counts:[100,10,20,30],level:20,hyper:true,gear:{pulse:7}};
  campaign.record(p,"one",0,evidence);
  campaign.record(p,"one",0,evidence);
  assert.equal(p.journal.totals[0],100);
  assert.ok(campaign.sectorUnlocked(1,p)&&campaign.sectorUnlocked(7,p));
  campaign.record(p,"two",6,{hyper:true,maul:true});
  assert.equal(campaign.sectorUnlocked(8,p),false);
  assert.equal(campaign.unlockHint(13,p),"");
  for(let stage=1;stage<=4;stage++)campaign.record(p,"stage"+stage,stage,{level:80,hyper:true});
  assert.ok(campaign.sectorUnlocked(11,p));
  assert.equal(campaign.sectorUnlocked(12,p),false);
  campaign.record(p,"eclipse",10,{eclipse:true});
  assert.ok(campaign.sectorUnlocked(12,p));
  campaign.record(p,"passage",12,{relics:[7]});
  assert.equal(campaign.sectorUnlocked(12,p),false);
  campaign.saveProfile(p);
  assert.ok(campaign.profile().journal.eligible.includes(2));
  const run=new Run();
  run.missionId="launch-sector-check";
  run.credits=600;
  campaign.settle(run);
  assert.ok(campaign.recruit(p,2));
  assert.ok(campaign.recruit(p,2));
  assert.equal(campaign.bank().credits,100);
  assert.equal(campaign.crewPrice(3),11);
});

test("fresh and progressed drafts use pickup, time, rank and lifetime unlock criteria",()=>{
  const G=require("../engine.js"),vm=require("node:vm"),fs=require("node:fs"),storage=new Map();
  const c=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:G,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
  const p=c.profile(),r=new G.Survivor(),ids=Object.keys({...G.data.weaponIDs,...G.data.passiveIDs});
  assert.deepEqual(ids.filter(k=>r.canUpgrade(k)).sort(),[...G.startingDraft].sort());
  const solo=new G.Survivor(13);
  assert.ok(solo.canUpgrade("staff"));
  assert.equal(r.canUpgrade("staff"),false);
  solo.t=899;c.record(p,"maul",6,c.evidence(solo));
  assert.ok(!p.journal.draftUnlocks.includes("staff"));
  solo.t=900;c.record(p,"maul",6,c.evidence(solo));
  assert.ok(p.journal.draftUnlocks.includes("staff"));
  r.supplyFinds={bacta:4,seismic:1,magnet:1,clover:1};
  r.cachesOpened=19;r.level=10;r.gear.bolt=7;r.t=600;
  c.record(p,"one",0,c.evidence(r));c.record(p,"one",0,c.evidence(r));
  assert.equal(p.journal.totals[5],4);
  assert.ok(["throw","goldWing","core","boots","archive","magnet","luck","splitter"].every(k=>p.journal.draftUnlocks.includes(k)));
  assert.ok(["pulse","rockets","ration","dl44","redWing"].every(k=>!p.journal.draftUnlocks.includes(k)));
  const library=new G.Survivor(14,1);
  library.t=900;library.seedFieldUpgrades();
  const mask=library.drops.find(d=>d.id==="ration");assert.ok(mask);
  library.x=mask.x;library.y=mask.y;library.step(.01);
  assert.equal(library.gear.ration,1);
  library.cachesOpened=1;library.supplyFinds={bacta:1};
  c.record(p,"two",1,c.evidence(library));c.saveProfile(p);
  const next=new G.Survivor();next.draftUnlocks=c.profile().journal.draftUnlocks;
  assert.ok(["ration","dl44","holdout","rockets","pulse","staff"].every(k=>next.canUpgrade(k)));
  assert.equal(next.canUpgrade("silverFocus"),false);
  for(const id of ["seal1","seal2","lure","defang"])assert.equal(c.shopCap(id,p.journal),c.upgrades[id].max);
  c.record(p,"early",0,{pilot:0,level:79,time:1799,gear:{}});
  assert.equal(c.shopCap("redraw",p.journal),0);
  assert.equal(c.shopCap("skip",p.journal),0);
  c.record(p,"level",0,{pilot:0,level:80,time:1799,gear:{vault:9}});
  assert.equal(c.shopCap("redraw",p.journal),5);
  assert.equal(c.shopCap("skip",p.journal),0);
  r.fast=true;r.t=900;c.record(p,"hurry",0,c.evidence(r));c.saveProfile(p);
  assert.equal(c.shopCap("skip",c.profile().journal),5);
  assert.equal(c.shopCap("redraw",{shopHonors:["redraw16"]}),5);
  assert.equal(c.shopCap("skip",{shopHonors:["skip7"]}),5);
  assert.equal(c.shopCap("prism",p.journal),5);
  for(const [rank,goal] of [60,70,80,84,88].entries()){
    const journal={collection:Array.from({length:goal-4},(_,i)=>"entry"+i),relics:[0,1,2]};
    assert.equal(c.shopCap("banish",journal),rank);
    assert.equal(c.shopRequirement("banish",rank),"Collect "+goal+" entries, including relics");
    journal.relics.push(3);
    assert.equal(c.shopCap("banish",journal),rank+1);
  }
});

test("Jango's arena unlock requires one weapon for the full fifteen mission minutes",()=>{
  const G=require("../engine.js"),vm=require("node:vm"),fs=require("node:fs"),storage=new Map();
  const c=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:G,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
  const r=new G.Survivor(0,11),p=c.profile();
  r.fast=true;r.t=449.9;r.takeFieldItem("core");c.record(p,"arena",11,c.evidence(r));
  assert.ok(!p.journal.eligible.includes(18));
  r.t=450;c.record(p,"wrong-world",0,c.evidence(r));assert.ok(!p.journal.eligible.includes(18));
  const two=new G.Survivor(0,11);two.upgrade("bolt");delete two.gear.bolt;two.t=900;
  c.record(p,"two",11,c.evidence(two));assert.ok(!p.journal.eligible.includes(18));
  c.record(p,"arena",11,c.evidence(r));c.saveProfile(p);
  assert.ok(c.profile().journal.eligible.includes(18));assert.equal(c.crewPrice(18),5000);
});

test("a new campaign ignores all previous browser save keys",()=>{
  const storage=new Map(Object.entries({
    "outerrim.campaign.v1":JSON.stringify({sector:5,wins:[4],journal:{owned:[0,17]}}),
    "outerrim.held.4":"1","outerrim.playtime.old":"10000",
    "outerrim.quartermaster.v1":JSON.stringify({credits:5000,crew:[17]}),
    "outerrim.mission.v1":JSON.stringify({stamp:"old"})
  }));
  const fs=require("node:fs"),vm=require("node:vm");
  const c=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:require("../engine.js"),localStorage:{getItem:k=>storage.get(k),key:i=>[...storage.keys()][i],get length(){return storage.size}}
  });
  assert.deepEqual([...c.profile().journal.owned],[0]);
  assert.deepEqual([...c.profile().wins],[]);
  assert.equal(c.bank().credits,0);
  assert.equal(c.missionSave(),null);
  assert.equal(c.playTime(0),0);
});

test("Death Star cipher pickups survive a checkpoint and unlock Mara after her defeat",()=>{
  const fs=require("node:fs"),vm=require("node:vm"),G=require("../engine.js"),storage=new Map();
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{
    Galaxy:G,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  });
  let run=new G.Survivor(16,5,()=>.5);
  run.seedFieldUpgrades();
  const collect=drop=>{assert.ok(drop);run.x=drop.x;run.y=drop.y;run.step(.016,0,0);assert.ok(!run.drops.includes(drop))};
  collect(run.drops.find(d=>d.maraKey));
  assert.ok(!run.drops.some(d=>d.kind==="codeCylinder"));
  assert.ok(campaign.checkpoint(run));run=campaign.restore();assert.ok(run);
  collect(run.drops.find(d=>d.maraKey));
  for(let i=0;i<3;i++)collect(run.drops.find(d=>d.kind==="codeCylinder"));
  run.step(.016,0,0);
  const mara=run.enemies.find(e=>e.mara);assert.ok(mara);assert.equal(mara.pathAngle,undefined);
  const profile=campaign.profile();
  campaign.record(profile,"hunt",5,campaign.evidence(run));assert.ok(!profile.journal.eligible.includes(19));
  run.damage(mara,mara.hp,0,0,"disc");
  campaign.record(profile,"hunt",5,campaign.evidence(run));assert.ok(profile.journal.eligible.includes(19));
  assert.equal(campaign.crewPrice(19),666);assert.equal(G.starter(19),"handBlades");
  const operative=new G.Survivor(19,5);operative.attack({id:"handBlades",i:0,count:6});
  assert.ok(operative.shots[0].vx<0);assert.equal(operative.shots[0].pierce,3);
});

test("Kyle counts Imperial trooper species independently of the wave template",()=>{
  const run=new (require("../engine.js").Survivor)(16,5);
  for(const species of ["bantha","snowtrooper","heavy weapons stormtrooper","scout trooper","scout trooper captain","stormtrooper officer","clone trooper","snowtrooper recruit","Jawa"])
    run.rewardKill({refID:"SKELETON",species,x:0,y:0,gemXP:0});
  assert.equal(run.trooperKills,5);
});
