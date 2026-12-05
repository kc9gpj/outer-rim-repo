const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const {Survivor}=require("../engine.js");

test("battle calls and Gungan hurt reactions share a cooldown without silencing Jar Jar's booma",()=>{
  const heard=[];
  const audio={currentTime:1};
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){this.paused=true}
    play(){this.paused=false;heard.push({src:this.src,t:audio.currentTime});return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  const run={world:6,events:new Set()};
  for(let i=1;i<=180;i++){
    audio.currentTime=i;
    for(const id of ["enemy-gungan","gunganCall","playerBoomaLaunch"])api.play(audio,id,run);
  }
  const voices=heard.filter(v=>v.src.includes("gungan-call"));
  assert.ok(voices.length>=3&&voices.length<=4);
  assert.ok(voices.slice(1).every((v,i)=>v.t-voices[i].t>=45));
  assert.ok(heard.some(v=>v.src.includes("booma-plasma")));
});

test("Sidious's evolution line waits for actual play after claiming the chest",()=>{
  const run=new Survivor(10,0);
  run.gear={lightning:8,splitter:1};run.openChest(1,true,true);
  assert.equal(run.gear.lightning,9);
  assert.ok(!run.events.has("quote:unlimited"));
  run.advanceWeapons(0);assert.ok(!run.events.has("quote:unlimited"));
  run.chestReveals.shift();run.advanceWeapons(0);assert.ok(run.events.has("quote:unlimited"));
  run.events.clear();run.advanceWeapons(0);assert.ok(!run.events.has("quote:unlimited"));
});
