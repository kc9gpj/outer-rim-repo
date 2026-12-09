const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const {Survivor}=require("../engine.js");

test("a nearby Jawa calls Utinni only after a successful roll and the Felucian rancor roars on approach",()=>{
  const heard=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){}
    play(){heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  const tatooine=new Survivor(0,0,()=>.5);
  const jawa=tatooine.spawnUnit("ZOMBIE",false,0,{x:120,y:0});
  assert.equal(jawa.species,"Jawa");
  const draws=[.9,.1];
  tatooine.random=()=>draws.shift();
  for(const t of [24,25,26,35,36,109]){
    tatooine.t=t;tatooine.advanceEnemy(jawa,-120,0,120,0);
    for(const id of tatooine.events)api.play({currentTime:t},id,tatooine);
    tatooine.events.clear();
  }
  assert.equal(draws.length,0);
  assert.deepEqual(heard,["audio/sfx/jawa-utinni.mp3"]);
  const felucia=new Survivor(0,7,()=>.5);
  const rancor=felucia.spawnUnit("MOLISANO_ANFORA",true,0,{x:300,y:0});
  const sith=felucia.spawnUnit("MOLISANO_VECCHIO",true,0,{x:300,y:20});
  assert.deepEqual([rancor.form,rancor.species,sith.form,sith.species],[2,"jungle rancor",5,"Ancient Sith"]);
  felucia.advanceEnemy(rancor,-400,0,400,0);
  assert.ok(!felucia.events.has("enemy-rancor"));
  for(const t of [3,8]){
    felucia.t=t;felucia.advanceEnemy(rancor,-300,0,300,0);
    for(const id of felucia.events)api.play({currentTime:t},id,felucia);
    felucia.events.clear();
  }
  assert.deepEqual(heard,["audio/sfx/jawa-utinni.mp3","audio/sfx/jka-rancor-roar.mp3"]);
});

test("Sidious uses the cleaned laugh and retains his second take",()=>{
  const heard=[],math=Object.create(Math);
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){this.paused=true}
    play(){heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio,Math:math});
  const run={events:new Set()},audio={currentTime:1};
  for(const value of [0,.99]){math.random=()=>value;api.play(audio,"sidiousCackle",run)}
  assert.deepEqual(heard,["audio/sfx/sidious-cackle-clean.mp3","audio/sfx/sidious-cackle-2.mp3"]);
  run.events.add("quote:unlimited");api.play(audio,"sidiousCackle",run);
  assert.equal(heard.length,2);
});

test("battle calls and Gungan hurt reactions share a cooldown without silencing Bossk's canister",()=>{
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
    for(const id of ["enemy-gungan","gunganCall","dioxisLaunch"])api.play(audio,id,run);
  }
  const voices=heard.filter(v=>v.src.includes("gungan-call"));
  assert.ok(voices.length>=3&&voices.length<=4);
  assert.ok(voices.slice(1).every((v,i)=>v.t-voices[i].t>=45));
  assert.ok(heard.some(v=>v.src.includes("jka-grenade-toss")));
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

test("deflections rotate, Kyle fires once per volley, and Air Wing alternates by pass",()=>{
  const heard=[];
  class Audio {
    constructor(src){this.src=src;this.paused=true}
    pause(){}
    play(){heard.push(this.src.split("/").pop());return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  const audio={currentTime:1};
  const luke=new Survivor(1,0);luke.walking=true;luke.facing=0;
  luke.gear.twins=1;luke.attack({id:"twins",i:0,count:1});luke.events.clear();
  for(let i=0;i<3;i++){
    luke.t=audio.currentTime++;
    assert.ok(luke.deflectBolt({x:luke.x+12,y:luke.y,vx:-100,vy:0,deflectable:true}));
    for(const event of luke.events)api.play(audio,event,luke);
    luke.events.clear();
  }
  assert.deepEqual(heard,["reflect-1.mp3","reflect-2.mp3","reflect-3.mp3"]);
  const kyle=new Survivor(16,0);
  for(let i=0;i<3;i++){
    kyle.attack({id:"disc",i,count:3});
    for(const event of kyle.events)api.play(audio,event,kyle);
    kyle.events.clear();
  }
  assert.equal(heard.filter(s=>s==="fc1-volley.mp3").length,1);
  kyle.gear={goldWing:9};kyle.airWingRank=1;
  let passes=0,start;
  for(let i=0;i<900;i++){
    kyle.t+=1/60;audio.currentTime+=1/60;kyle.advanceWeapons(1/60);
    if(start!==kyle.squadronStart.goldWing){passes++;start=kyle.squadronStart.goldWing}
    for(const event of kyle.events)api.play(audio,event,kyle);
    kyle.events.clear();
  }
  const flybys=heard.filter(s=>s.startsWith("air-wing-"));
  assert.ok(passes>=2);assert.equal(flybys.length,passes);
  assert.ok(flybys.every((s,i)=>i===0||s!==flybys[i-1]));

});

test("taking damage plays a hurt reaction for each operative without interrupting the run",()=>{
  const heard=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){}
    play(){heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  for(let pilot=0;pilot<20;pilot++){
    const run=new Survivor(pilot,0);
    run.hurt(4);
    const before=heard.length;
    for(const event of run.events)api.play({currentTime:1+pilot*3},event,run);
    assert.ok(heard.length>before);
  }
});

test("consecutive voiced boss kills across runs choose different clips and preserve the chest cue",()=>{
  const heard=[],storage=new Map(),audio={currentTime:10};
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){}
    play(){heard.push(this.src.split("/").pop());return Promise.resolve()}
  }
  for(let n=0;n<2;n++){
    const math=Object.create(Math);math.random=()=>0;
    const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio,Math:math,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
    const run=new Survivor();run.memeMap=true;
    api.play(audio,"minibossDefeated",run);api.play(audio,"r2d2-chest",run);
  }
  assert.deepEqual(heard,["quote-ground.mp3","r2d2-chest.mp3","quote-hello.mp3","r2d2-chest.mp3"]);
});

test("each operative selection plays an available short clip and stops the previous selection",()=>{
  const heard=[],elements=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true;elements.push(this)}
    pause(){this.paused=true}
    play(){this.paused=false;heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  for(let id=0;id<20;id++){
    const before=heard.length;
    api.play({currentTime:id},"operativeReady"+id);
    assert.equal(heard.length,before+1);
    assert.equal(elements.filter(el=>!el.paused).length,1);
    assert.ok(fs.existsSync(require("node:path").join(__dirname,"..",heard.at(-1))));
  }
  api.play({currentTime:21},"navigation");
  assert.ok(elements.filter(el=>!el.paused).every(el=>el.src.includes("jka-menu")));
});

test("walker steps track motion and walker guns and destruction select Steam clips",()=>{
  const heard=[];
  class Audio{
    constructor(src){this.src=src}
    pause(){}
    play(){heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  for(const [world,kind] of [[1,"atat"],[2,"atst"]]){
    const run=new Survivor(0,world,()=>.5);run.training=false;run.nextWalker=0;
    run.walkerPatrol();const e=run.enemies.find(e=>e.walker===kind);
    e.x=100;e.y=0;
    run.walkerStep(e,0);assert.ok(!run.events.has(kind+"Step"));
    run.walkerStep(e,80);assert.ok(run.events.has(kind+"Step"));
    e.nextAttack=0;run.encounterMove(e,100,0,100,2);
    assert.ok(run.events.has(kind+"Fire"));assert.ok(!run.events.has("enemyBolt"));
    run.damage(e,e.hp,0,0,"bolt");assert.ok(run.events.has(kind+"Destroy"));
    for(const event of run.events)if(event.startsWith(kind))api.play({currentTime:10+world*10},event,run);
    for(const suffix of ["step","fire","destroy"])assert.ok(heard.some(src=>src.includes(kind+"-"+suffix)));
    run.events.clear();e.x=10000;run.walkerStep(e,80);assert.equal(run.events.size,0);
  }
  for(const clip of heard)assert.ok(fs.existsSync(require("node:path").join(__dirname,"..",clip)));
});

test("walker steps alternate takes and share a cooldown across the swarm",()=>{
  const heard=[];
  class Audio{
    constructor(src){this.src=src}
    pause(){}
    play(){heard.push(this.src);return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  for(let i=0;i<100;i++)api.play({currentTime:i/60},"atatStep");
  assert.equal(heard.length,2);assert.notEqual(heard[0],heard[1]);
});


test("walker volleys and destruction leave space in the mix and suppress overlapping steps",()=>{
  const heard=[];
  class Audio{
    constructor(src){this.src=src}
    pause(){}
    play(){heard.push({src:this.src,volume:this.volume,rate:this.playbackRate});return Promise.resolve()}
  }
  const api=vm.runInNewContext(fs.readFileSync(require.resolve("../feedback.js"),"utf8")+";CombatAudio",{Audio});
  const play=(id,time)=>api.play({currentTime:time},id);
  play("atatFire",1);play("atatFire",1.26);play("atatStep",1.3);play("atstStep",1.3);
  assert.equal(heard.length,1);
  play("atatStep",1.8);assert.equal(heard.length,2);
  play("atstDestroy",3);play("atstDestroy",3.2);play("atatStep",3.5);play("atstStep",3.5);
  assert.equal(heard.length,3);
  play("atstStep",4.3);assert.equal(heard.length,4);
  assert.ok(heard.every(clip=>clip.rate>=.985&&clip.rate<=1.015));
  assert.ok(heard[1].volume<heard[0].volume);
});
