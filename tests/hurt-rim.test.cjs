const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {Survivor}=require("../engine.js");
const appSource=fs.readFileSync(require.resolve("../app.js"),"utf8");
const art=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatArt",{});

// Run the real rim-drawing block from app.js against a recording canvas and report the alpha it composites.
const block=appSource.slice(appSource.indexOf("drawSidePanels(g,cw,ch,side);"),appSource.indexOf("const vader=camps.some"));
function screen(){
  let alpha=1,drawn=0;
  const hurtRim={getContext:()=>({setTransform(){},fillRect(){},createRadialGradient:()=>({addColorStop(){}})})};
  const g={save(){},restore(){alpha=1},set globalAlpha(v){alpha=v},get globalAlpha(){return alpha},drawImage(image){if(image===hurtRim)drawn=alpha}};
  const context=vm.createContext({g,hurtRim,CombatArt:art,hurtRimStates:new WeakMap(),drawSidePanels(){},cw:844,ch:390,side:110,reducedMotion:true});
  const script=new vm.Script("{"+block+"}");
  return run=>{context.run=run;drawn=0;script.runInContext(context);return drawn};
}
// Real engine hits (Run.hurt) and real hurtGlow decay (Run.step), one rendered frame per fixed step.
function play(hitFrames,frames,amount=5){
  const run=new Survivor(0,0,()=>.5),render=screen(),alpha=[],hits=new Set(hitFrames);
  run.spawnAt=run.nextElite=Infinity;run.gear={};run.refreshStats();run.hp=run.maxHp=1e9;
  let taken=0;
  for(let i=0;i<frames;i++){
    run.enemies.length=0;run.step(1/60,0,0);
    if(hits.has(i)){const hp=run.hp;run.hurt(amount);assert.ok(run.hp<hp,"hit "+i+" must land");taken++}
    alpha.push(render(run));
  }
  assert.equal(taken,hits.size);
  return alpha;
}
// A flash is a rise of more than .04 alpha after a fall.
function rises(alpha){
  const at=[];let low=0,high=0,up=false;
  alpha.forEach((a,i)=>{
    if(!up&&a>low+.04){up=true;high=a;at.push(i)}
    else if(up){high=Math.max(high,a);if(a<high-.04){up=false;low=a}}
    else low=Math.min(low,a);
  });
  return at;
}
const perSecond=at=>Math.max(0,...at.map(start=>at.filter(i=>i>=start&&i<start+60).length));
const every=(step,from,to)=>Array.from({length:Math.ceil((to-from)/step)},(_,i)=>from+i*step);

test("a lone hit keeps its immediate flash and original linear fade",()=>{
  const alpha=play([10],60);
  assert.equal(alpha[9],0);
  assert.equal(alpha[10],.3);
  for(let i=11;i<40;i++)assert.ok(Math.abs(alpha[i]-Math.min(.3,Math.max(0,.32-(i-10)/60)*1.1))<1e-9,"frame "+i);
  assert.equal(alpha.at(-1),0);
});
test("sustained contact damage holds one steady edge rim instead of strobing",()=>{
  const alpha=play(every(8,10,250),300);
  assert.equal(rises(alpha).length,1);
  const steady=alpha.slice(30,250);
  assert.ok(Math.max(...steady)-Math.min(...steady)<.005,"steady rim");
  assert.ok(steady[0]>=.2,"damage stays clearly visible");
  assert.equal(alpha.at(-1),0,"rim clears after the hits stop");
});
test("rapid but separated hits do not pulse the screen edges",()=>{
  for(const gap of [9,14,20,25,29]){
    const at=rises(play(every(gap,10,400),460));
    assert.ok(at.length<=2,"gap "+gap+" rose "+at.length+" times");
    assert.ok(at.every(i=>i<60),"gap "+gap);
  }
});
test("no hit cadence or render cadence exceeds three edge flashes per second",()=>{
  let seed=7;const random=()=>(seed=(seed*48271)%2147483647)/2147483647;
  for(let round=0;round<60;round++){
    const frames=[];for(let i=5;i<900;i+=8+Math.floor(random()*(round%3?40:90)))frames.push(i);
    const alpha=play(frames,960);
    for(const skip of [1,2,4]){
      const at=rises(alpha.filter((_,i)=>i%skip===0)).map(i=>i*skip);
      assert.ok(perSecond(at)<=3,`round ${round} skip ${skip}: ${perSecond(at)}`);
    }
  }
});
test("redrawing a paused frame and restarting a mission leave no rim state behind",()=>{
  const run=new Survivor(0,0,()=>.5),render=screen();
  run.hp=run.maxHp=1e9;run.step(1/60,0,0);run.hurt(5);
  const first=render(run);for(let i=0;i<10;i++)assert.equal(render(run),first);
  const fresh=new Survivor(0,0,()=>.5);assert.equal(render(fresh),0);
});
// A co-op guest does not decay hurtGlow locally: it holds each snapshot value for about 105ms.
test("snapshot-stepped glow on a co-op guest stays within the flash limit and clears",()=>{
  for(let gap=8;gap<=60;gap++)for(const interval of [7,8,11]){
    const state={},alpha=[];let glow=0,seen=0;
    for(let i=0;i<900;i++){
      glow=Math.max(0,glow-1/60);
      if(i>=5&&i<600&&(i-5)%gap===0)glow=.32;
      if(i%interval===0)seen=glow;
      alpha.push(art.hurtRimAlpha(state,seen,i/60));
    }
    assert.ok(perSecond(rises(alpha))<=3,`gap ${gap} interval ${interval}: ${perSecond(rises(alpha))}`);
    assert.equal(alpha.at(-1),0);
  }
});
