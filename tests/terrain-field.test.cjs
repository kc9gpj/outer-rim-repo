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
