const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function tuner(extra={}){
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  let resizes=0;
  const context=vm.createContext({renderQuality:1,renderQualityAvg:0,renderQualityAt:0,resize:()=>resizes++,ultraHDScreen:()=>false,...extra});
  vm.runInContext(src.slice(src.indexOf("function renderQualityTarget("),src.indexOf("const soloRenderFrames=")),context);
  return {context,resizes:()=>resizes};
}

function ratio(){
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  const body=src.slice(src.indexOf("const renderPixelBudget="),src.indexOf("function resize("));
  return vm.runInContext(body+";({renderPixelBudget,internalRenderRatio,viewportRenderRatio})",vm.createContext({}));
}
const pixels=(context,w,h,dpr,coarse,quality)=>w*h*context.viewportRenderRatio(w,h,dpr,coarse,quality)**2;

test('every display renders into the same fixed internal pixel budget',()=>{
  const context=ratio(),budget=context.renderPixelBudget.desktop;
  for(const [w,h,dpr] of [[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1440,1],[3440,1440,1]]){
    const total=pixels(context,w,h,dpr,false,1);
    assert.ok(total<=budget*1.002,`${w}x${h}@${dpr} rendered ${Math.round(total)} pixels`);
    assert.ok(total>budget*.75,`${w}x${h}@${dpr} under-used the budget at ${Math.round(total)} pixels`);
  }
});

test('4K and 5K screens render at full device resolution',()=>{
  const context=ratio();
  for(const [w,h,dpr] of [[3840,2160,1],[1920,1080,2],[2560,1440,2]]){
    assert.equal(context.viewportRenderRatio(w,h,dpr,false,1),Math.min(2,dpr),`${w}x${h}@${dpr}`);
  }
  assert.ok(pixels(context,1920,1080,1,false,1)<=context.renderPixelBudget.desktop*1.002);
  const scaled=context.viewportRenderRatio(1920,1080,1,false,.6);
  assert.ok(Math.abs(scaled-context.internalRenderRatio(1920,1080,1,false)*.6)<1e-9);
});

test('coarse pointers keep a smaller budget but may exceed one CSS pixel',()=>{
  const context=ratio();
  assert.ok(pixels(context,390,844,3,true,1)<=context.renderPixelBudget.coarse*1.002);
  assert.ok(context.viewportRenderRatio(390,844,3,true,1)>1);
  assert.ok(context.viewportRenderRatio(320,480,2,true,1)<=2);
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

test('4K screens keep full render scale',()=>{
  const t=tuner({ultraHDScreen:()=>true});
  for(let i=0;i<30;i++)t.context.tuneRenderQuality(40,10000+i*500);
  assert.equal(t.context.renderQuality,1);
  assert.equal(t.resizes(),0);
});

test('4K viewports keep full render scale without screen detection',()=>{
  const t=tuner({ultraHDScreen:()=>false,viewWidth:3840,viewHeight:2160,window:{devicePixelRatio:1},ultraHDRender:()=>true});
  for(let i=0;i<30;i++)t.context.tuneRenderQuality(40,10000+i*500);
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

test('lowering canvas resolution keeps the active drag until the viewport changes',()=>{
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8"),stick={dx:45,dy:0};
  const context=vm.createContext({stick,viewWidth:1,viewHeight:1,run:null,arena:{},window:{innerWidth:844,innerHeight:390},document:{documentElement:{style:{setProperty(){}}}},rotatedPhone:()=>false,touchScreen:{matches:true},renderQuality:1,syncViewport(){}});
  vm.runInContext(src.slice(src.indexOf('const renderPixelBudget='),src.indexOf('window.addEventListener("resize",resize)')),context);
  context.resize();
  context.stick=stick;context.renderQuality=.6;context.resize();
  assert.equal(context.stick,stick);
  context.window.innerWidth=720;context.resize();
  assert.equal(context.stick,null);
});
