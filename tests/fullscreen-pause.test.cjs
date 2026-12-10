const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../app.js'),'utf8');

function fullscreenHarness(initiallyFull=false,supported=true){
  let requests=0,exits=0,resizes=0;
  const button={disabled:false,textContent:'',attributes:{},setAttribute(key,value){this.attributes[key]=value}};
  const root={};
  const document={documentElement:root,fullscreenElement:initiallyFull?root:null};
  if(supported){
    root.requestFullscreen=async()=>{requests++;document.fullscreenElement=root};
    document.exitFullscreen=async()=>{exits++;document.fullscreenElement=null};
  }
  const context=vm.createContext({document,$:id=>id==='modal'?{querySelector:()=>button}:null,resize:()=>resizes++});
  const start=source.indexOf('function fullscreenActive()');
  const end=source.indexOf('\nfunction start(',start);
  const functions=vm.runInContext(source.slice(start,end)+';({fullscreenActive,fullscreenSupported,fullscreenButton,syncFullscreenButton,toggleFullscreen})',context);
  return {button,document,functions,counts:()=>({requests,exits,resizes})};
}

test('pause fullscreen control reflects current state and works in both directions',async()=>{
  const h=fullscreenHarness(),f=h.functions;
  assert.match(f.fullscreenButton(),/Enter full screen/);
  await f.toggleFullscreen();
  assert.equal(h.counts().requests,1);
  assert.equal(h.document.fullscreenElement,h.document.documentElement);
  assert.equal(h.button.textContent,'Exit full screen');
  assert.equal(h.button.attributes['aria-pressed'],'true');
  await f.toggleFullscreen();
  assert.equal(h.counts().exits,1);
  assert.equal(h.document.fullscreenElement,null);
  assert.equal(h.button.textContent,'Enter full screen');
  assert.equal(h.button.attributes['aria-pressed'],'false');
});

test('fullscreen control is available in host and guest pause menus at every size',()=>{
  const pause=source.slice(source.indexOf('}else if(mode==="paused"){'),source.indexOf('\n  }else{',source.indexOf('}else if(mode==="paused"){')));
  assert.equal((pause.match(/fullscreenButton\(\)/g)||[]).length,2);
  assert.doesNotMatch(source,/function phoneLandscape|pointerup",phoneLandscape|keydown",phoneLandscape/);
  assert.equal(fullscreenHarness(false,false).functions.fullscreenSupported(),false);
  assert.match(fullscreenHarness(false,false).functions.fullscreenButton(),/disabled[^>]*>Full screen unavailable/);
  const missingExit=fullscreenHarness();
  delete missingExit.document.exitFullscreen;
  assert.equal(missingExit.functions.fullscreenSupported(),false);
});

test('solo window blur pauses play without a stale fullscreen flag',()=>{
  const registration=source.match(/window\.addEventListener\("blur",\(\)=>\{[\s\S]*?\}\);/)?.[0];
  assert.ok(registration);
  let handler,pauses=0,clears=0;
  const context=vm.createContext({
    window:{addEventListener:(name,callback)=>{if(name==="blur")handler=callback}},
    keys:{clear:()=>clears++},stick:null,Coop:{other:()=>false},run:{mode:"play"},pause:()=>pauses++
  });
  vm.runInContext(registration,context);
  handler();
  assert.equal(pauses,1);
  assert.equal(clears,1);
  assert.doesNotMatch(source,/phoneFullscreenPending/);
});
