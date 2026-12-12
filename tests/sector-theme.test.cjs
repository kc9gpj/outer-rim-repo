const test=require("node:test"),assert=require("node:assert/strict");
const {sectorTheme}=require("../engine.js");

test("campaign sectors keep their own theme and extra sectors retain their mapped theme",()=>{
  const expected=[0,1,2,3,4,5,6,2,5,4,5,3,1,6,5];
  for(let id=0;id<expected.length;id++)assert.equal(sectorTheme(id),expected[id]);
  for(const id of [-1,5.5,7.5,15,99,undefined,null,NaN])assert.equal(sectorTheme(id),id);
});
