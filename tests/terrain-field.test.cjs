const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

function blocker(run,col,row){
  for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++)if(run.wallAt(i,j))return true;
  return false;
}

test("legacy collision maps match their source rows",()=>{
  for(const world of [0,3,4,14]){
    const run=new Survivor(0,world,()=>.5);
    for(let col=-70;col<=70;col++)for(let row=-70;row<=70;row++)
      assert.equal(run.wallAt(col,row),run.terrainMap.rows[row&63].charCodeAt(col&63)-48,`world ${world} tile ${col},${row}`);
  }
});

test("precomputed wall neighborhoods match a full three-by-three scan",()=>{
  for(const world of [0,4,7,8,9,10,14]){
    const run=new Survivor(0,world,()=>.5);
    for(let col=-70;col<=70;col++)for(let row=-70;row<=70;row++)
      assert.equal(run.nearWall(col,row),blocker(run,col,row),`world ${world} tile ${col},${row}`);
  }
});

test("near-wall early exit leaves terrain pushes unchanged",()=>{
  for(const world of [4,7,10,14]){
    const fast=new Survivor(0,world,()=>.5),slow=new Survivor(0,world,()=>.5);
    const camp={pilot:8,x:0,y:0,state:"hidden"};
    fast.rescue=slow.rescue={...camp};
    slow.wallField=null;
    for(let x=-32;x<=32;x+=4)for(let y=-32;y<=32;y+=4)for(const radius of [8,30])for(const refID of [null,"BAT1"]){
      const a=refID?{x,y,refID}:{x,y},b=refID?{x,y,refID}:{x,y};
      assert.equal(fast.resolveTerrain(a,radius),slow.resolveTerrain(b,radius),`world ${world} actor ${x},${y} radius ${radius} ref ${refID}`);
      assert.deepEqual([a.x,a.y],[b.x,b.y],`world ${world} actor ${x},${y} radius ${radius} ref ${refID}`);
    }
  }
});

test("wall masks skip empty neighbors without changing ordered terrain pushes",()=>{
  const fast=new Survivor(0,4,()=>.5),slow=new Survivor(0,4,()=>.5);
  slow.wallField=null;
  let fastCalls=0,slowCalls=0,occupiedLookups=0;
  const fastWall=fast.wallAt.bind(fast),slowWall=slow.wallAt.bind(slow);
  fast.wallAt=(...args)=>{fastCalls++;return fastWall(...args)};
  slow.wallAt=(...args)=>{slowCalls++;return slowWall(...args)};
  for(let col=-65;col<=65;col+=5)for(let row=-65;row<=65;row+=5){
    for(const refID of [null,"BAT1"])for(const radius of [4,20,45]){
      const a={x:fast.tileX(col)+13.7,y:fast.tileY(row)+29.3,refID},b={...a};
      if(fast.nearWall(fast.tileColumn(a.x),fast.tileRow(a.y)))occupiedLookups+=9;
      assert.equal(fast.resolveTerrain(a,radius),slow.resolveTerrain(b,radius));
      assert.deepEqual(a,b);
    }
  }
  assert.ok(fastCalls<slowCalls/2,`${fastCalls} vs ${slowCalls} wall lookups`);
  assert.ok(fastCalls<occupiedLookups*.9,`${fastCalls} vs ${occupiedLookups} occupied-neighborhood lookups`);
});
