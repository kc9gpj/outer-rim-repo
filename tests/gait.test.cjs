const test=require("node:test");
const assert=require("node:assert/strict");
const Galaxy=require("../engine.js");

test("accepted eight-pose walks retain their proposal stride and advance by distance",()=>{
  for(const [id,stride] of [[0,105],[6,1494/13],[7,980/11],[8,1162/11],[12,98],[14,1120/11],[15,102],[16,1120/11],[20,1162/11]]){
    assert.equal(Galaxy.strideLength(id),stride);
    const actor={walking:true,walkCycle:.125,walkWeight:1};
    Galaxy.advanceGait(actor,.02,stride/8,stride);
    assert.equal(actor.walkCycle,.25);
    Galaxy.advanceGait(actor,.01,0,stride);
    assert.equal(actor.walkCycle,.25);
    actor.walking=false;
    Galaxy.advanceGait(actor,1,0,stride);
    assert.equal(actor.walkCycle,0);
  }
  for(const id of [1,2,3,4,5,9,10,11,13,17,18,19])assert.equal(Galaxy.strideLength(id),id===2?48:70);
});
