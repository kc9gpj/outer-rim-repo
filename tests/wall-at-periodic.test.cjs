const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

const stageBounds={
  11:{halfCols:9,halfRows:6},
  12:{halfCols:Infinity,halfRows:2},
  13:{halfCols:9,halfRows:6}
};

function generatedWall(run,col,row){
  if(run.world>=7&&run.world!==14){
    const x=col-Math.floor(run.terrainMap.start[0]),y=row-Math.floor(run.terrainMap.start[1]);
    const u=((x%16)+16)%16,v=((y%16)+16)%16;
    const bounds=stageBounds[run.world];
    if(bounds)return Math.abs(x)>bounds.halfCols||Math.abs(y)>bounds.halfRows?3:0;
    if(run.world===10)return Math.abs(x%18)>5&&Math.abs(y%18)>5?3:0;
    if(run.world===9)return u>=6&&u<=7&&v>=4&&v<=6?1:0;
    if(run.world===7)return u>=6&&u<=8&&v>=8&&v<=9?1:0;
    return u>=5&&u<=7&&v>=9&&v<=12?1:0;
  }
  return run.wallAt(col,row);
}

test("periodic sector wall lookup matches the generated masks across tile boundaries",()=>{
  for(const world of [7,8,9]){
    const run=new Survivor(0,world,()=>.5);
    for(let col=-160;col<=160;col++)for(let row=-160;row<=160;row++)
      assert.equal(run.wallAt(col,row),generatedWall(run,col,row),`world ${world} tile ${col},${row}`);
  }
});

test("periodic sector walls repeat and still push actors out of solid tiles",()=>{
  const run=new Survivor(0,7,()=>.5);
  const col=run.tileColumn(0)+6,row=run.tileRow(0)+8;
  assert.equal(run.wallAt(col,row),1);
  assert.equal(run.wallAt(col+16,row-16),1);
  assert.equal(run.wallAt(col,row-1),0);
  const left=run.tileX(col),actor={x:left-2,y:run.tileY(row)+run.tileSize/2};
  assert.equal(run.resolveTerrain(actor,8),true);
  assert.ok(Math.abs(actor.x-(left-8))<1e-6);
});
