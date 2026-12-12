const test=require("node:test"),assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

function encounter(kind,inverse=false,cycle=1){
  const world={mara:5,mortis:13,archive:9,testament:4,maul:6}[kind],run=new Survivor(0,world,()=>.5);
  Object.assign(run,{inverse,cycle,endless:cycle>1,inv:1000});
  if(kind==="mara"){run.maraSite={x:0,y:0};run.updateLandmark()}
  else if(kind==="archive"){run.y=1600;run.director()}
  else if(kind==="testament"){run.knownRelics=[7];run.t=1800;run.director()}
  else if(kind==="maul"){run.gear={};run.x=1920;run.step(1/60)}
  else run.director();
  const enemy=run.enemies.find(e=>kind==="mara"?e.mara:kind==="archive"?e.archiveKeeper:kind==="testament"?e.testamentKeeper:kind==="maul"?e.rank===2:e.refID==="DIRECTER");
  assert.ok(enemy,kind+" did not spawn");
  return {run,enemy};
}

test("custom encounters retain their normal HP and apply Inverse health scaling",()=>{
  for(const [kind,hp] of Object.entries({mara:900,mortis:1200,archive:800,testament:1200,maul:39000})){
    assert.equal(encounter(kind).enemy.maxHp,hp);
    const {run,enemy}=encounter(kind,true),multiplier=3+Math.floor(run.stageTime/60)*.05;
    assert.equal(enemy.maxHp,hp*multiplier,kind+" ignored Inverse");
    assert.equal(enemy.hp,enemy.maxHp);
  }
});

test("late optional encounters apply the current Endless cycle once, including co-op joins",()=>{
  for(const kind of ["mara","archive"]){
    const plain=encounter(kind),{run,enemy}=encounter(kind,true,3);
    assert.equal(enemy.maxHp,plain.enemy.maxHp*9);
    enemy.hp*=.4;
    run.scaleEnemy(enemy,true);
    assert.equal(enemy.maxHp,plain.enemy.maxHp*18);
    run.scaleEnemy(enemy,false);
    assert.equal(enemy.maxHp,plain.enemy.maxHp*9);
    assert.equal(enemy.hp,enemy.maxHp*.4);
  }
});
