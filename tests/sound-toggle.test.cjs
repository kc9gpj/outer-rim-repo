const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");

test("sound off stops existing media clips and silences Web Audio without undoing seismic quiet",()=>{
  const players=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true;this.muted=false;players.push(this)}
    pause(){this.paused=true}
    play(){this.paused=false;return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  const audio={currentTime:1,destination:{},createGain:()=>({gain:{value:1},connect(){}})},run={events:new Set()};
  const master=api.output(audio);
  api.play(audio,"vaderBreath",run);api.play(audio,"atatFire",run);
  const voice=players.find(p=>p.src.includes("vader-breath")),map=players.find(p=>p.src.includes("atat-fire"));
  assert.equal(voice.paused,false);
  assert.equal(map.paused,false);
  api.setQuiet(true);
  assert.equal(map.muted,true);
  api.setMuted(true);
  assert.equal(master.gain.value,0);
  assert.ok(players.every(p=>p.paused&&p.muted));
  api.setQuiet(false);
  assert.ok(players.every(p=>p.muted));
  const count=players.length;
  api.play(audio,"sidiousCackle",run);
  assert.equal(players.length,count);
  api.setQuiet(true);api.setMuted(false);
  assert.equal(master.gain.value,1);
  assert.equal(voice.paused,true);
  assert.equal(voice.muted,false);
  assert.equal(map.muted,true);
});

test("the sound control updates the combat audio mute state in both directions",()=>{
  const states=[];
  const context=vm.createContext({sound:true,profile:{sound:true},SectorMusic:{stop(){}},MenuMusic:{stop(){}},CombatAudio:{setMuted:value=>states.push(value)},Campaign:{saveProfile(){}},stopInquisitorOutro(){},unlockAudio(){},menuCue(){}});
  const app=fs.readFileSync(require.resolve("../app.js"),"utf8");
  vm.runInContext(app.match(/function toggleSound\(\)\{[^\n]+/)[0]+";toggleSound();toggleSound()",context);
  assert.deepEqual(states,[true,false]);
});

test("changing pause preferences keeps the current zoom, details and focus",()=>{
  const app=fs.readFileSync(require.resolve("../app.js"),"utf8"),modal={};
  const context={run:{mode:"paused"},$:()=>modal,profile:{music:true},sound:true,choiceLocked:()=>false,Campaign:{saveProfile(){}},MenuMusic:{stop(){}},toggleSound(){context.sound=false},dialog(){assert.fail("replacing the dialog resets the map and details")}};
  vm.runInNewContext(app.slice(app.indexOf('$("modal").onclick='),app.indexOf('function showPauseIconTip')),context);
  for(const [act,label] of [["audio","Sound off"],["music","Music off"]]){
    const b={dataset:{act},closest(){return this},hasAttribute:()=>false,setAttribute(k,v){this[k]=String(v)}};
    modal.onclick({target:b});
    assert.equal(b.textContent,label);
    assert.equal(b["aria-pressed"],"false");
  }
});

test("the pause resolution picker applies the selected mode",()=>{
  const app=fs.readFileSync(require.resolve("../app.js"),"utf8"),modal={};
  let mode=null;
  const context={run:{mode:"paused"},$:()=>modal,profile:{music:true},sound:true,choiceLocked:()=>false,Campaign:{saveProfile(){}},MenuMusic:{stop(){}},toggleSound(){},setResolutionMode:value=>{mode=value},dialog(){}};
  vm.runInNewContext(app.slice(app.indexOf('$("modal").onchange='),app.indexOf('function showPauseIconTip')),context);
  modal.onchange({target:{value:"low",closest:selector=>selector==="#pause-resolution"?{}:null}});
  assert.equal(mode,"low");
  modal.onchange({target:{value:"high",closest:()=>null}});
  assert.equal(mode,"low");
});

test("item guides have no hide control and follow the atlas unlock",()=>{
  const app=fs.readFileSync(require.resolve("../app.js"),"utf8");
  assert.ok(!app.includes('data-act="guides"'));
  assert.ok(app.includes("showItems=hasItemAtlas()"));
});
