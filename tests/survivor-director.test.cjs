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
