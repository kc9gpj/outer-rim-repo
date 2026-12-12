const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function renderer(){
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');let calls=0,connected=false;
  const context=vm.createContext({run:{mode:'play',t:1},viewWidth:1440,viewHeight:900,renderRatio:1,reducedMotion:false,Coop:{other:()=>connected},draw:()=>calls++});
  vm.runInContext(src.slice(src.indexOf('const soloRenderFrames='),src.indexOf('let lastDraftAt=')),context);
  return {context,draw:()=>context.drawSoloFrame(),calls:()=>calls,connect:v=>connected=v};
}

test('unchanged solo frames are drawn once while each simulation step is drawn',()=>{
  const r=renderer();for(let i=0;i<4;i++)r.draw();assert.equal(r.calls(),1);
  r.context.run.t+=1/60;r.draw();assert.equal(r.calls(),2);
  r.context.run={mode:'play',t:r.context.run.t};r.draw();assert.equal(r.calls(),3);
});

test('pause, upgrade return, resizing and motion preferences invalidate the scene',()=>{
  const r=renderer();r.draw();
  for(const mode of ['choice','play','paused','play']){r.context.run.mode=mode;r.draw()}
  assert.equal(r.calls(),5);
  r.context.viewWidth++;r.draw();r.context.viewHeight++;r.draw();r.context.renderRatio=2;r.draw();r.context.reducedMotion=true;r.draw();assert.equal(r.calls(),9);
});

test('connected co-op keeps every render callback for interpolation',()=>{
  const r=renderer();r.connect(true);for(let i=0;i<4;i++)r.draw();assert.equal(r.calls(),4);
});

test('settled mission results are drawn once and redraw while a rupture plays',()=>{
  const r=renderer();r.context.run={mode:'lost',t:30};for(let i=0;i<3;i++)r.draw();assert.equal(r.calls(),1);
  r.context.run={mode:'won',t:31};r.draw();r.draw();assert.equal(r.calls(),2);
  r.context.run.fx=[{k:'rupture',life:1}];r.draw();r.draw();assert.equal(r.calls(),4);
  r.context.run.fx[0].life=0;r.draw();r.draw();assert.equal(r.calls(),5);
});

test('returning to the menu releases the cached paused mission as well as the active run',()=>{
  const paused={mode:'paused',enemies:[{}]},elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)};
  const context=vm.createContext({run:paused,frozenDraft:paused,choiceRun:paused,profile:{pilot:0,world:0},pauseMapObserver:null,audio:null,sound:false,Coop:{disconnect(){}},CombatAudio:{syncLightning(){},syncSabers(){}},SectorMusic:{stop(){}},Campaign:{playableSector:id=>id},$,stopInquisitorOutro(){},setSeismicQuiet(){},trackPlayTime(){},syncCampaign(){},select(){},menuView(){}});
  const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(source.match(/^function home\(\)\{[^\n]+/m)[0]+';home()',context);
  assert.equal(context.run,null);
  assert.equal(context.choiceRun,null);
  assert.equal(context.frozenDraft,null);
});
