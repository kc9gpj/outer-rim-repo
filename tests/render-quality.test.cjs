const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function tuner(extra={}){
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  let resizes=0;
  const context=vm.createContext({renderQuality:2,renderQualityMax:2,renderQualityAvg:0,renderQualityAt:0,resolutionMode:"auto",LOW_QUALITY_FLOOR:.4,LOW_QUALITY_START:.5,resize:()=>resizes++,ultraHDScreen:()=>false,...extra});
  vm.runInContext(src.slice(src.indexOf("function tuneRenderQuality("),src.indexOf("const soloRenderFrames=")),context);
  return {context,resizes:()=>resizes};
}

function ratio(){
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8");
  const body=src.slice(src.indexOf("const renderPixelBudget="),src.indexOf("function resize("));
  const context=vm.createContext({resolutionMode:"auto"});
  const api=vm.runInContext(body+";({renderPixelBudget,internalRenderRatio,renderQualityCeiling,viewportRenderRatio})",context);
  return Object.assign(context,api);
}
const pixels=(context,w,h,dpr,coarse,quality)=>w*h*context.viewportRenderRatio(w,h,dpr,coarse,quality)**2;

test('auto starts from the performance budget',()=>{
  const context=ratio(),budget=context.renderPixelBudget.desktop;
  for(const [w,h,dpr] of [[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1440,1],[3440,1440,1]]){
    const total=pixels(context,w,h,dpr,false,1);
    assert.ok(total<=budget*1.002,`${w}x${h}@${dpr} rendered ${Math.round(total)} pixels`);
    assert.ok(total>budget*.75,`${w}x${h}@${dpr} under-used the budget at ${Math.round(total)} pixels`);
  }
});

test('auto reaches native resolution without exceeding it',()=>{
  const context=ratio();
  for(const [w,h,dpr] of [[1280,720,1],[1920,1080,1],[2560,1440,1],[3440,1440,1]]){
    const ceiling=context.renderQualityCeiling(w,h,dpr,false);
    assert.ok(ceiling>=1);
    assert.ok(Math.abs(context.viewportRenderRatio(w,h,dpr,false,ceiling)-Math.min(2,dpr))<1e-9,`${w}x${h}@${dpr}`);
  }
});

test('4K and 5K screens render at full device resolution',()=>{
  const context=ratio();
  for(const [w,h,dpr] of [[3840,2160,1],[1920,1080,2],[2560,1440,2]]){
    assert.equal(context.viewportRenderRatio(w,h,dpr,false,1),Math.min(2,dpr),`${w}x${h}@${dpr}`);
  }
});

test('native forces full resolution and low keeps the performance budget',()=>{
  const context=ratio();
  context.resolutionMode="high";
  assert.equal(context.viewportRenderRatio(1920,1080,1,false,1),1);
  assert.equal(context.viewportRenderRatio(2560,1440,1,false,1),1);
  context.resolutionMode="low";
  assert.equal(context.viewportRenderRatio(1920,1080,1,false,1),context.internalRenderRatio(1920,1080,1,false));
  assert.equal(context.viewportRenderRatio(2560,1440,1,false,1),context.internalRenderRatio(2560,1440,1,false));
});

test('low caps small windows at 75% of native per axis',()=>{
  const context=ratio();
  context.resolutionMode="low";
  for(const [w,h,dpr] of [[1280,800,1],[1440,900,1],[800,600,1]]){
    assert.ok(Math.abs(context.viewportRenderRatio(w,h,dpr,false,1)-.75)<1e-9,`${w}x${h}@${dpr}`);
  }
  assert.equal(context.viewportRenderRatio(1280,800,1,false,1)*1280,960);
  assert.equal(context.viewportRenderRatio(1280,800,1,false,1)*800,600);
  context.resolutionMode="auto";
  assert.equal(context.viewportRenderRatio(1280,800,1,false,1),context.internalRenderRatio(1280,800,1,false));
});

test('coarse pointers keep a smaller budget but may exceed one CSS pixel',()=>{
  const context=ratio();
  assert.ok(pixels(context,390,844,3,true,1)<=context.renderPixelBudget.coarse*1.002);
  assert.ok(context.viewportRenderRatio(390,844,3,true,1)>1);
  assert.ok(context.viewportRenderRatio(320,480,2,true,1)<=2);
});

test('frames inside the budget keep full render resolution',()=>{
  const t=tuner();
  for(let i=0;i<20;i++)t.context.tuneRenderQuality(16.7,10000+i*500);
  assert.equal(t.context.renderQuality,2);
  assert.equal(t.resizes(),0);
});

test('auto raises the render scale toward native on fast frames',()=>{
  const t=tuner({renderQuality:1,renderQualityMax:2});
  t.context.tuneRenderQuality(12,20000);
  assert.equal(t.context.renderQuality,1.05);
  assert.equal(t.resizes(),1);
});

test('auto never raises above the native ceiling',()=>{
  const t=tuner({renderQuality:1.95,renderQualityMax:2});
  for(let i=0;i<5;i++)t.context.tuneRenderQuality(12,20000+i*5000);
  assert.equal(t.context.renderQuality,2);
});

test('auto lowers the render scale to the budget floor and respects the dwell',()=>{
  const t=tuner();
  t.context.tuneRenderQuality(40,10000);
  assert.equal(t.context.renderQuality,1.85);
  assert.equal(t.resizes(),1);
  t.context.renderQualityAt=9000;
  t.context.tuneRenderQuality(80,10000);
  assert.equal(t.context.renderQuality,1.85);
  assert.equal(t.resizes(),1);
  t.context.renderQuality=1.1;
  t.context.tuneRenderQuality(40,20000);
  assert.equal(t.context.renderQuality,1);
  t.context.tuneRenderQuality(40,30000);
  assert.equal(t.context.renderQuality,1);
});

test('low mode lowers toward the low performance floor but never raises',()=>{
  const t=tuner({resolutionMode:"low",renderQuality:.5,renderQualityMax:1});
  t.context.tuneRenderQuality(40,10000);
  assert.equal(t.context.renderQuality,.4);
  assert.equal(t.resizes(),1);
  t.context.renderQualityAt=9000;
  t.context.tuneRenderQuality(80,10000);
  assert.equal(t.context.renderQuality,.4);
  assert.equal(t.resizes(),1);
  for(let i=0;i<5;i++)t.context.tuneRenderQuality(12,20000+i*5000);
  assert.equal(t.context.renderQuality,.4);
});

test('low mode starts at a lower render scale than auto and never resets upward',()=>{
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8"),stick=null;
  const context=vm.createContext({stick,viewWidth:1,viewHeight:1,run:null,arena:{},window:{innerWidth:1920,innerHeight:1080,devicePixelRatio:1},document:{documentElement:{style:{setProperty(){}}}},rotatedPhone:()=>false,touchScreen:{matches:false},renderQuality:1,renderQualityMax:1,renderQualityInitialized:false,renderQualityAvg:0,renderQualityAt:0,resolutionMode:"low",syncViewport(){}});
  vm.runInContext(src.slice(src.indexOf('const renderPixelBudget='),src.indexOf('window.addEventListener("resize",resize)')),context);
  context.resize();
  assert.equal(context.renderQuality,.5);
  assert.ok(Math.abs(context.renderRatio-.333)<.01);
  context.renderQuality=.4;context.resize();
  assert.equal(context.renderQuality,.4);
});

test('high mode ignores frame times',()=>{
  const t=tuner({resolutionMode:"high",renderQuality:1,renderQualityMax:1});
  for(let i=0;i<10;i++)t.context.tuneRenderQuality(40,10000+i*5000);
  assert.equal(t.context.renderQuality,1);
  assert.equal(t.resizes(),0);
});

test('4K screens keep full render scale',()=>{
  const t=tuner({ultraHDScreen:()=>true,renderQuality:2});
  for(let i=0;i<30;i++)t.context.tuneRenderQuality(40,10000+i*5000);
  assert.equal(t.context.renderQuality,2);
  assert.equal(t.resizes(),0);
});

test('4K viewports keep full render scale without screen detection',()=>{
  const t=tuner({ultraHDScreen:()=>false,viewWidth:3840,viewHeight:2160,window:{devicePixelRatio:1},ultraHDRender:()=>true,renderQuality:2});
  for(let i=0;i<30;i++)t.context.tuneRenderQuality(40,10000+i*5000);
  assert.equal(t.context.renderQuality,2);
  assert.equal(t.resizes(),0);
});

test('outlier delays and idle frames are ignored',()=>{
  const t=tuner();
  t.context.tuneRenderQuality(0,20000);
  t.context.tuneRenderQuality(400,20000);
  assert.equal(t.context.renderQuality,2);
  assert.equal(t.resizes(),0);
});

test('lowering canvas resolution keeps the active drag until the viewport changes',()=>{
  const src=fs.readFileSync(require.resolve("../app.js"),"utf8"),stick={dx:45,dy:0};
  const context=vm.createContext({stick,viewWidth:1,viewHeight:1,run:null,arena:{},window:{innerWidth:844,innerHeight:390},document:{documentElement:{style:{setProperty(){}}}},rotatedPhone:()=>false,touchScreen:{matches:true},renderQuality:1,renderQualityMax:1,renderQualityInitialized:true,resolutionMode:"auto",syncViewport(){}});
  vm.runInContext(src.slice(src.indexOf('const renderPixelBudget='),src.indexOf('window.addEventListener("resize",resize)')),context);
  context.resize();
  context.stick=stick;context.renderQuality=.6;context.resize();
  assert.equal(context.stick,stick);
  context.window.innerWidth=720;context.resize();
  assert.equal(context.stick,null);
});
