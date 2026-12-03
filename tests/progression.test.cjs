const test = require("node:test");
const assert = require("node:assert/strict");
const { Run } = require("../engine.js");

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

test("the final miniboss pair arrives with the sector bosses", () => {
  const run = new Run();
  run.t = 1499.99;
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
    run.fx.length = 0;
    place(inside, 85 + inside.r - 1, 0);
    place(outside, 85 + outside.r + 1, 0);
    run.takeSupply("orbital");
    for (let i = 0; i < 479; i++) run.updateFields((fast ? 2 : 1) / 60);
    assert.equal(run.fields.length, 1);
    run.updateFields((fast ? 2 : 1) / 60 + 1e-9);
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
      assert.equal(Math.hypot(d.x, d.y), Math.hypot(run.rescue.x, run.rescue.y));
      run.x = d.x; run.y = d.y;
      run.step(1 / 60);
      assert.equal(run.gear[d.id], 1);
    }
    run.seedFieldUpgrades();
    assert.ok(!run.drops.some(d => d.kind === "fieldUpgrade"));
  }
});

test("every Force Push rank increases damage and Kit shares the evolved damage cap", () => {
  const { forcePushDamage } = require("../engine.js");
  assert.ok(forcePushDamage(9, 1) > forcePushDamage(0, 1));
  for (const pilot of [0, 9]) {
    for (let rank = 2; rank <= 7; rank++) {
      assert.ok(forcePushDamage(pilot, rank) > forcePushDamage(pilot, rank - 1));
    }
  }
  assert.equal(forcePushDamage(9, 7), forcePushDamage(0, 7));
});
