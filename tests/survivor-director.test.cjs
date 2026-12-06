const test = require("node:test");
const assert = require("node:assert/strict");
const { Survivor, data } = require("../engine.js");

test("corridor spawns replenish losses while open stages keep sending groups", () => {
  for (const world of [0, 1, 3]) {
    const run = new Survivor(0, world, () => .5);
    run.director();
    const permanent = () => run.enemies.filter(e => !e.departAt).length;
    const first = permanent();
    const wave = run.stage.waves[0];
    run.t = wave.frequency / 1000;
    run.director();
    assert.equal(permanent(), first + (world === 0 ? wave.enemies.length : 0));
    run.enemies = [];
    run.t += wave.frequency / 1000;
    run.director();
    assert.ok(run.enemies.length >= wave.minimum);
  }
});

test("Charm raises the permanent enemy limit and enters the minimum before Curse", () => {
  const run = new Survivor(0, 0, () => .5);
  run.stats.charm = 100;
  run.stats.curse = 2;
  run.director();
  assert.equal(run.enemies.length, 239);
  run.t = 29 * 60;
  run.director();
  assert.equal(run.enemies.filter(e => !e.departAt).length, 400);
  assert.deepEqual(data.stages.FOREST.waves[1].treasure.fixedPrizes, ["AMOUNT"]);
});

test("Geonosis emits 45 alternating five-enemy formations across the minute", () => {
  const run = new Survivor(0, 3, () => .5);
  run.setViewport(720, 400);
  run.t = 370;
  run.director();
  const dragons = () => run.enemies.filter(e => e.stayOnCourse);
  assert.equal(dragons().length, 0);
  const first = 370 + 1.333;
  run.t = first - .001;
  run.director();
  assert.equal(dragons().length, 0);
  run.t = first;
  run.director();
  assert.equal(dragons().length, 5);
  assert.ok(dragons().every(e => e.x < 0 && e.pathAngle === 0 && e.departAt === 430));
  const lane = dragons().map(e => e.y);
  run.y += 100;
  run.t = 370 + 2 * 1.333;
  run.director();
  assert.equal(dragons().length, 10);
  assert.ok(dragons().slice(5).every(e => e.x > 0 && e.pathAngle === Math.PI));
  assert.deepEqual(dragons().slice(5).map(e => e.y), lane);
  run.t = 429.99;
  run.director();
  assert.equal(dragons().length, 225);
  assert.ok(run.dragonStreams.every(stream => stream.start > 370));
  run.t = 430;
  for (const e of dragons()) run.advanceEnemy(e, 0, 1, 1, .01);
  assert.ok(dragons().every(e => e.hp === 0));
});

test("regular enemies enter through the native rectangular band and fixed corridor lanes", () => {
  const { survivorViewScale } = require("../engine.js");
  const units = 150 / .825;
  const scale = survivorViewScale(740, 420);
  const run = new Survivor();
  run.setViewport(740 / scale, 420 / scale);
  assert.ok(Math.abs(run.halfH / units - 2.28) < 1e-9);
  assert.ok(Math.abs(600 / survivorViewScale(800, 600) / units - 5.48) < 1e-9);
  const h = run.spawnHalfH, w = h * 1.6;
  for (let side = 0; side < 4; side++) {
    for (const a of [0, .5, .999]) for (const b of [0, .5, .999]) {
      const draws = [(side + .5) / 4, a, b];
      run.random = () => draws.shift();
      const { x, y } = run.regularEntry();
      assert.ok(Math.abs(x) <= w + .75 * units && Math.abs(y) <= h + .75 * units);
      assert.ok(Math.abs(x) >= w + .375 * units || Math.abs(y) >= h + .375 * units);
    }
  }
  for (const world of [1, 3]) {
    const corridor = new Survivor(0, world, () => .5);
    corridor.setViewport(740 / scale, 420 / scale);
    corridor.x = 100;
    corridor.y = -100;
    const { x, y } = corridor.regularEntry();
    if (world === 1) {
      assert.equal(corridor.stage.spawnLanes.length, 15);
      assert.equal(x, 100 + w + .75 * units);
      assert.equal(y, .32 * units);
    } else {
      assert.equal(corridor.stage.spawnLanes.length, 36);
      assert.equal(x, -1.60 * units);
      assert.ok(Math.abs(y - (-100 + h + .75 * units)) < 1e-9);
    }
  }
});

test("distant ordinary enemies despawn without a reward while bosses and event formations persist", () => {
  const run = new Survivor(0, 0, () => .5);
  run.setViewport(1280, 800);
  const inside = run.spawnUnit("BAT1");
  inside.x = 895; inside.y = 639;
  const outside = run.spawnUnit("BAT1");
  outside.x = 897; outside.y = 0;
  const event = run.spawnUnit("BAT1");
  event.x = 1000; event.departAt = 60;
  const boss = run.spawnUnit("BOSS_XLMANTIS", true);
  boss.y = 900;
  run.cullRegularEnemies();
  assert.equal(outside.hp, 0);
  assert.ok(inside.hp > 0 && event.hp > 0 && boss.hp > 0);
  assert.equal(run.kills, 0);
  assert.deepEqual(run.drops, []);
});

test("native opening passes fill the minimum first and then add open-stage groups", () => {
  for (const [world, expected] of [[0,24],[1,50],[2,59],[3,50],[4,59],[5,50],[6,24]]) {
    let seed = 423833;
    const run = new Survivor(0, world, () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296));
    run.wallAt = () => 0;
    run.setViewport(1440, 824);
    run.director();
    assert.equal(run.enemies.filter(e => !e.departAt).length, expected);
    run.t = .01;
    run.director();
    assert.equal(run.enemies.filter(e => !e.departAt).length, expected);
  }
});

test("Hoth and Death Star use open lanes and reject blocked spawn points", () => {
  for (const world of [1, 5]) {
    const run = new Survivor(0, world);
    for (const side of [0, .9]) for (let i = 0; i < 15; i++) {
      const draws = [side, (i + .5) / 15];
      run.random = () => draws.shift() ?? .5;
      const e = run.spawnRegular("MUD");
      assert.ok(e);
      assert.equal(run.wallAt(run.tileColumn(e.x), run.tileRow(e.y)) & 1, 0);
    }
    run.regularEntry = () => ({x: 617.5, y: 459.2});
    assert.equal(run.spawnRegular("MUD"), undefined);
  }
});

test("Ilum fills its wave from both ends of the corridor and respects the population target", () => {
  for (const fast of [false, true]) {
    const run = new Survivor(0, 12);
    run.fast = fast;
    run.setViewport(960, 600);
    run.x = 1900;
    for (const side of [0, .9]) for (let i = 0; i < 5; i++) {
      const draws = [side, (i + .5) / 5];
      run.random = () => draws.shift() ?? .5;
      const p = run.regularEntry();
      assert.equal(Math.sign(p.x - run.x), side ? 1 : -1);
      assert.ok(Math.abs(p.x - run.x) > run.halfW);
      assert.equal(run.tileRow(p.y), run.tileRow(0) + i - 2);
      assert.equal(run.wallAt(run.tileColumn(p.x), run.tileRow(p.y)), 0);
    }
    run.director();
    const target = Math.ceil(run.stage.waves[0].minimum * run.threat);
    assert.ok(run.enemies.length > 0 && run.enemies.length < target);
    while (run.enemies.length < target - 1) run.spawnRegular("MOON_BAT");
    run.t = run.spawnAt;
    run.director();
    assert.equal(run.enemies.length, target);
    run.t = run.spawnAt;
    run.director();
    assert.equal(run.enemies.length, target);
  }
});

test("Dathomir uses the skeleton stream count and builds timed firing columns in both modes", () => {
  for (const fast of [false, true]) {
    const run = new Survivor(0, 9, () => .5);
    run.fast = fast;
    run.setViewport(720, 400);
    const events = run.stage.waves.flatMap(w => w.events || []);
    const streams = events.filter(e => e.eventType === "SKELESTREAM");
    assert.equal(streams.length, 18);
    for (const event of streams) {
      run.enemies=[];run.waveEvent(event);
      assert.equal(run.enemies.length,event.moreZ);
      assert.ok(run.enemies.every(e=>Math.abs(e.y-run.y)<run.halfH));
    }
    run.enemies=[];
    run.waveEvent({...streams[0], moreX: 4});
    assert.equal(run.enemies.length, 4);
    assert.ok(run.enemies.every(e => e.refID === "XLDRAGON3_FLAG" && Math.cos(e.pathAngle) * e.x < 0));
    for (const minute of [22, 24, 26]) {
      run.enemies = [];
      run.t = minute * 60 / (fast ? 2 : 1);
      run.director();
      const walls = () => run.enemies.filter(e => e.refID === "PILE4_SCALED" && e.stayOnCourse);
      const pairs = (minute - 20) / 2;
      const wall = run.pileWalls[0];
      assert.equal(walls().length, 0);
      run.t += .061;
      run.director();
      assert.equal(walls().length, pairs * 2);
      assert.ok(walls()[0].x < walls()[pairs].x);
      run.t += 5;
      run.director();
      assert.equal(walls().length, wall.rows * pairs);
      const pile = walls()[0], {x, y} = pile;
      run.advanceEnemy(pile, 1, 0, 1, .1);
      assert.deepEqual([pile.x, pile.y], [x, y]);
      assert.ok(run.hazards.some(h => h.shooter === pile.id));
      run.t = wall.end;
      run.advanceEnemy(pile, 1, 0, 1, .1);
      assert.equal(pile.hp, 0);
    }
  }
});

test("Dathomir water rises, hits submerged players, syncs to guests and rewards a dismissal once", () => {
  const {encoder, decoder} = require("../coop-sync.js");
  for (const fast of [false, true]) {
    const run = new Survivor(0, 9, () => .5);
    run.fast = fast;
    run.setViewport(720, 400);
    run.t = 1200 / (fast ? 2 : 1);
    run.director();
    const boss = run.enemies.find(e => e.drowner);
    const initialY = boss.y, hp = boss.hp;
    run.advanceEnemy(boss, 1, 0, 1, .1);
    assert.ok(boss.y < initialY && boss.x < run.x);
    const guest = decoder()(encoder()({t: run.t, enemies: [boss], fx: []}));
    assert.equal(guest.enemies[0].drowner, true);
    run.damage(boss, hp);
    run.damage(boss, hp, 0, 0, "mind");
    assert.equal(boss.hp, hp);
    assert.ok(!boss.retreating);
    const playerHp = run.hp;
    run.t += 1.01;
    run.advanceEnemy(boss, 1, 0, 1, .1);
    assert.equal(run.hp, playerHp);
    run.y = boss.y + 4;
    run.advanceEnemy(boss, 1, 0, 1, .1);
    assert.equal(run.hp, playerHp - (10 - run.stats.armor));
    run.gear.mind = 9; run.attack({id: "mind", i: 0, count: 1});
    assert.ok(boss.retreating);
    const chests = () => run.drops.filter(d => d.v === -1).length;
    const first = chests();
    assert.ok(first > 0);
    run.damage(boss, hp, 0, 0, "purge");
    assert.equal(chests(), first);
    run.t += 1;
    run.advanceEnemy(boss, 1, 0, 1, .1);
    assert.equal(boss.hp, 0);
  }
});

test("Dathomir scales newly spawned enemies on whole mission minutes in both modes",()=>{
  for(const fast of [false,true]){
    const run=new Survivor(0,9,()=>.5);run.fast=fast;
    const initial=run.spawnUnit("SKELETON",false,0);
    for(const seconds of [59,60,600,1200,1740]){
      run.t=seconds/(fast?2:1);
      const next=run.spawnUnit("SKELETON",false,0),minute=Math.floor(seconds/60);
      assert.equal(next.maxHp,initial.maxHp*(1+.15*minute));
      assert.equal(next.speed,initial.speed*(1+.025*minute));
    }
  }
});

test("Petranaki attack formations enter from reachable floor at desktop zoom",()=>{
  const run=new Survivor(0,11,()=>.51);
  run.setViewport(1474,829);
  for(const wave of run.stage.waves)for(const event of wave.events||[]){
    if(!["BAT_SWARM","GHOST_SWARM","JELLY_SWARM","DRAGON_SWARM"].includes(event.eventType))continue;
    run.enemies=[];run.waveEvent(event,wave);
    assert.ok(run.enemies.length);
    assert.ok(run.enemies.every(e=>!run.wallAt(run.tileColumn(e.x),run.tileRow(e.y))));
  }
});
