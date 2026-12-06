const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");
const data=require("../survivor-data.js");

const fresh=armor=>{const run=new Survivor();run.stats.armor=armor;run.hp=run.maxHp;return run};

test("armor subtracts with a floor of 1 only while armor is positive",()=>{
  for(const [armor,amount,taken] of [[0,.5,.5],[0,0,0],[0,10,10],[2,0,0],[2,1,1],[2,10,8],[60,70,10]]){
    const run=fresh(armor),hp=run.hp;
    run.hurt(amount);
    if(!amount)assert.equal(run.inv,0);
    assert.equal(hp-run.hp,taken,`armor ${armor} amount ${amount}`);
  }
});

test("contact uses raw enemy power and skips frozen or defanged enemies",()=>{
  const run=fresh(0);run.stats.curse=3;
  const touch=patch=>{const e=Object.assign(run.spawnUnit("BAT1"),{x:run.x,y:run.y,bodyX:0,bodyY:0},patch);run.inv=0;const hp=run.hp;run.touchEnemy(e);return hp-run.hp};
  assert.equal(touch({}),data.enemies.BAT1.power);
  assert.equal(touch({frozen:run.t+1}),0);
  assert.equal(touch({harmless:true}),0);
});

test("overlapping contact lands once per 120 ms recovery window",()=>{
  const run=fresh(0),e=Object.assign(run.spawnUnit("BAT1"),{bodyX:0,bodyY:0});
  let hits=0;
  for(let i=0;i<60;i++){
    Object.assign(e,{x:run.x,y:run.y});
    const hp=run.hp;run.touchEnemy(e);if(run.hp<hp)hits++;
    run.inv=Math.max(0,run.inv-1/60);
  }
  assert.equal(hits,8);
});

test("revival restores half HP with 2 s invulnerability and no enemy knockback",()=>{
  const run=fresh(0);run.stats.revivals=1;
  const e=Object.assign(run.spawnUnit("BAT1"),{x:run.x+40,y:run.y});
  run.hurt(1e6);
  assert.equal(run.hp,run.maxHp*.5);assert.equal(run.inv,2);assert.equal(run.revived,1);
  assert.equal(e.kx,0);
  run.hurt(10);assert.equal(run.hp,run.maxHp*.5);
});

test("bacta, level-up choices and skips protect the player for their reference durations",()=>{
  const run=fresh(0);
  assert.equal(run.collectBacta(),false);assert.equal(run.inv,0);
  run.hp-=30;run.collectBacta();assert.equal(run.inv,.3);
  run.roll();run.choose(0);assert.equal(run.inv,.5);
  run.inv=0;run.skips=1;run.roll();run.draftAction("skip");assert.equal(run.inv,.5);
  run.inv=2;run.collectBacta();assert.equal(run.inv,2);
});
