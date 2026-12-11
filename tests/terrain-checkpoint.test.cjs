const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const Galaxy=require("../engine.js");

function campaign(){
  const storage=new Map();
  const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k),key:i=>[...storage.keys()][i]??null};
  localStorage.length=0;
  const Campaign=vm.runInNewContext(fs.readFileSync(require.resolve("../campaign.js"),"utf8")+";Campaign",{Galaxy,localStorage});
  return {Campaign,storage};
}

const derived=["terrainValues","wallNear","wallField","wallTable","nearOriginX","nearOriginY","nearMask","nearShift","sinkingNear"];

test("checkpoints omit derived collision caches and restore the fast path",()=>{
  for(const world of [4,7,10,14]){
    const {Campaign}=campaign();
    const run=new Galaxy.Survivor(0,world);
    run.missionId="terrain-checkpoint";
    run.mode="paused";
    assert.ok(Campaign.checkpoint(run));
    const saved=Campaign.missionSave();
    const text=JSON.stringify(saved);
    assert.ok(text.length<4096,`world ${world} checkpoint is ${text.length} bytes`);
    for(const key of derived)assert.ok(!(key in saved.state),`world ${world} checkpoint contains ${key}`);
    const restored=Campaign.restore();
    assert.ok(restored,`world ${world} restore failed`);
    assert.equal(Object.prototype.propertyIsEnumerable.call(restored,"wallField"),false);
    if(restored.wallField.values)assert.ok(ArrayBuffer.isView(restored.wallField.values));
    if(restored.wallField.near)assert.ok(ArrayBuffer.isView(restored.wallField.near));
    if(world===14)continue;
    let calls=0,open=null;
    const original=restored.wallAt;
    restored.wallAt=function(col,row){calls++;return original.call(this,col,row)};
    for(let col=-40;col<=40&&!open;col++)for(let row=-40;row<=40;row++)
      if(!restored.nearWall(col,row)){open={x:restored.tileX(col)+restored.tileSize/2,y:restored.tileY(row)+restored.tileSize/2};break}
    assert.ok(open,`world ${world} has no open tile`);
    assert.equal(restored.resolveTerrain({...open},4),false);
    assert.equal(calls,0,`world ${world} restored run scanned walls in open ground`);
    const field=restored.wallField;
    for(let x=open.x-24;x<=open.x+24;x+=3)for(let y=open.y-24;y<=open.y+24;y+=3){
      const a={x,y},b={x,y};
      const fast=restored.resolveTerrain(a,12);
      restored.wallField=null;
      const slow=restored.resolveTerrain(b,12);
      restored.wallField=field;
      assert.equal(fast,slow,`world ${world} actor ${x},${y}`);
      assert.deepEqual([a.x,a.y],[b.x,b.y],`world ${world} actor ${x},${y}`);
    }
  }
});

test("co-op checkpoints normalize active and returning enemies for solo restoration",()=>{
  const {Campaign}=campaign(),run=new Galaxy.Survivor(0,10,()=>.5);
  run.missionId="coop-respawn";
  Object.defineProperty(run,"coopActive",{value:true,configurable:true});
  const enemy=run.spawnUnit("SKELANGUE",true),base=enemy.maxHp;
  run.damage(enemy,base*10);
  const active=run.spawnUnit("BAT1"),activeHp=active.hp;
  run.scaleEnemy(active,true);active.hp*=.4;
  run.enemies=run.enemies.filter(e=>e.hp>0);run.mode="paused";
  assert.ok(Campaign.checkpoint(run));
  const restored=Campaign.restore();
  assert.ok(restored);
  assert.equal(restored.coopActive,undefined);
  const pending=restored.returningEnemies[0].enemy;
  assert.equal(pending.hp,base);
  assert.equal(pending.maxHp,base);
  assert.equal(pending.coopScaled,false);
  assert.equal(restored.enemies[0].maxHp,activeHp);
  assert.equal(restored.enemies[0].hp,activeHp*.4);
  assert.equal(run.returningEnemies[0].enemy.maxHp,base*2);
  restored.t=1;restored.director();
  assert.equal(restored.enemies.find(e=>e.refID==="SKELANGUE").maxHp,base);
  const legacy=Campaign.missionSave();
  run.scaleEnemy(legacy.state.returningEnemies[0].enemy,true);
  const migrated=Campaign.restore(legacy);
  assert.ok(migrated);
  assert.equal(migrated.returningEnemies[0].enemy.maxHp,base);
  assert.equal(migrated.returningEnemies[0].enemy.coopScaled,false);
});
