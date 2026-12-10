const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function tuner(){
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  let resizes=0;
  const context=vm.createContext({renderQuality:1,renderQualityAvg:0,renderQualityAt:0,resize:()=>resizes++});
  vm.runInContext(src.slice(src.indexOf("function renderQualityTarget("),src.indexOf("const soloRenderFrames=")),context);
  return {context,resizes:()=>resizes};
}

test('render ratio applies the quality scale after device and budget clamps',()=>{
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  const context=vm.createContext({});
  vm.runInContext(src.slice(src.indexOf("function viewportRenderRatio("),src.indexOf("function resize(")),context);
  assert.equal(context.viewportRenderRatio(1440,900,1,false,1),1);
  assert.equal(context.viewportRenderRatio(1440,900,1,false,.6),.6);
  assert.ok(Math.abs(context.viewportRenderRatio(1440,900,2,false,.6)-Math.min(2,Math.sqrt(2800000/(1440*900)))*.6)<1e-9);
  assert.ok(context.viewportRenderRatio(390,844,3,true,1)>1.8);
});

test('render scale targets the frame budget and never exceeds full resolution',()=>{
  const t=tuner();
  assert.equal(t.context.renderQualityTarget(16.7),1);
  assert.equal(t.context.renderQualityTarget(12),1);
  assert.ok(Math.abs(t.context.renderQualityTarget(66.8)-.6)<1e-9);
  assert.ok(Math.abs(t.context.renderQualityTarget(40)-Math.sqrt(16.7/40))<1e-9);
});

test('frames inside the budget keep full render resolution',()=>{
  const t=tuner();
  for(let i=0;i<20;i++)t.context.tuneRenderQuality(16.7,10000+i*500);
  assert.equal(t.context.renderQuality,1);
  assert.equal(t.resizes(),0);
});

test('sustained long frames lower the render scale and respect the dwell',()=>{
  const t=tuner();
  t.context.tuneRenderQuality(40,10000);
  assert.equal(t.context.renderQuality,.6);
  assert.equal(t.resizes(),1);
  t.context.renderQualityAt=9000;
  t.context.tuneRenderQuality(80,10000);
  assert.equal(t.resizes(),1);
});

test('outlier delays and idle frames are ignored',()=>{
  const t=tuner();
  t.context.tuneRenderQuality(0,20000);
  t.context.tuneRenderQuality(400,20000);
  assert.equal(t.context.renderQuality,1);
  assert.equal(t.resizes(),0);
});

test('a mission that has already reduced quality does not raise it again',()=>{
  const t=tuner();
  t.context.renderQuality=.65;
  for(let i=0;i<10;i++)t.context.tuneRenderQuality(12,20000+i*5000);
  assert.equal(t.context.renderQuality,.65);
});
