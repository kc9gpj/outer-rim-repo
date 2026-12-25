const test=require("node:test");
const fs=require("node:fs");
const vm=require("node:vm");
const Galaxy=require("../engine.js");

test("landed jet particles keep their original angle without computing a flight heading",()=>{
  const assert=require("node:assert/strict"),ellipses=[];
  let headings=0;
  const math=Object.create(Math);math.atan2=(...args)=>{headings++;return Math.atan2(...args)};
  const g=new Proxy({ellipse:(...args)=>ellipses.push(args),createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>({}),enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const effects=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,Math:math,document:{createElement:()=>({getContext:()=>g})}});
  const run=new Galaxy.Survivor();
  effects.hit(run,{id:1,role:0,hp:0,x:0,y:0,phase:0},.4,"bolt");
  run.t=1;effects.draw(g,run,-500,-500,1000,1000,false);
  assert.equal(headings,0);
  const particles=ellipses.filter(args=>args[2]===2.55*1.7);
  assert.equal(particles.length,5);
  assert.ok(particles.every(args=>args[4]===.4));
  run.t=.1;effects.draw(g,run,-500,-500,1000,1000,true);
  assert.equal(headings,18);
});

test("the Mortis boss renders hit particles and reduced-motion remains",()=>{
  const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>({}),enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const document={createElement:()=>({getContext:()=>g})};
  const fx=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document});
  const run=new Galaxy.Survivor(0,13);
  run.director();
  const boss=run.enemies.find(e=>e.rank===2);
  for(const dead of [false,true]){
    run.damage(boss,dead?boss.hp:1,0,0,"bolt");
    fx.hit(run,boss,0,"bolt");
    fx.draw(g,run,boss.x-200,boss.y-200,400,400,!dead,dead);
  }
});

test("lightning kills use x-ray for humans and ash for other species without blood decals",()=>{
  const assert=require("node:assert/strict"),{encoder,decoder}=require("../coop-sync.js");
  let decals=0;
  const g=new Proxy({createRadialGradient(){decals++;return {addColorStop(){}}}},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>({}),enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const document={createElement:()=>({getContext:()=>g})};
  const fx=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document});
  const run=new Galaxy.Survivor(10,2);
  for(const [species,human] of [["scout trooper",true],["dark acolyte",true],["mercenary",true],["boar-wolf",false],["Tusken raider",false],["Gungan warrior",false],["dark trooper",false],["Geonosian guard",false]]){
    const enemy=run.spawnUnit("BAT1");Object.assign(enemy,{hp:0,species});
    fx.hit(run,enemy,0,"lightning");
    assert.equal(run.fx.at(-1).k,"electricDeath");assert.equal(run.fx.at(-1).human,human,species);
  }
  const enemy=run.spawnUnit("BAT1");fx.hit(run,enemy,0,"choke");
  assert.equal(run.fx.length,8);
  const encode=encoder(),decode=decoder();
  const view=decode(JSON.parse(JSON.stringify(encode({t:run.t,enemies:[],fx:run.fx}))));
  assert.equal(view.fx.length,8);assert.equal(view.fx[0].human,true);
  for(const still of [false,true])for(const life of [.88,.76,.5,.1]){
    for(const death of run.fx)death.life=life;
    fx.draw(g,run,-10000,-10000,20000,20000,false,still);
    if(!still)fx.draw(g,run,-10000,-10000,20000,20000,true,still);
  }
  assert.equal(decals,0);
});

test("saber deaths vary five cuts, preserve both sprite pieces, and synchronize to guests",()=>{
  const assert=require("node:assert/strict"),{encoder,decoder}=require("../coop-sync.js");
  const draws=[],clears=[],data=new Uint8ClampedArray(160*128*4);
  for(let y=22;y<105;y++)for(let x=48;x<111;x++)data[(y*160+x)*4+3]=255;
  const g=new Proxy({getImageData:()=>({data}),drawImage:(...args)=>draws.push(args),clearRect:(...args)=>clears.push(args),
    createRadialGradient(){throw Error("saber kill created a blood decal")}},
    {get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>({}),enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const document={createElement:()=>({getContext:()=>g})};
  const effects=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document});
  const run=new Galaxy.Survivor();
  for(let id=0;id<5;id++)effects.hit(run,{id,role:0,hp:0,species:"stormtrooper",x:id*20,y:0,phase:0},0,"saber");
  assert.deepEqual([...new Set(run.fx.map(f=>f.cut))],[0,1,2,3,4]);
  const view=decoder()(JSON.parse(JSON.stringify(encoder()({t:0,enemies:[],fx:run.fx}))));
  assert.ok(view.fx.every(f=>f.k==="saberDeath"));
  for(const still of [false,true])for(const life of [1.15,.8,.2]){
    run.fx=view.fx.map(f=>({...f,life}));
    effects.draw(g,run,-500,-500,1000,1000,still?false:true,still);
  }
  assert.ok(clears.length>=5);
  assert.ok(clears.every(rect=>rect.every(Number.isFinite)&&rect[2]>0&&rect[3]>0));
  assert.ok(draws.length>=10);
});

test("five dismemberment variants share one alpha-bounds readback per sprite",()=>{
  const assert=require("node:assert/strict"),body={},data=new Uint8ClampedArray(160*128*4);
  let reads=0;
  for(let y=22;y<105;y++)for(let x=48;x<111;x++)data[(y*160+x)*4+3]=255;
  const g=new Proxy({getImageData(){reads++;return {data}}},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>body,enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const effects=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document:{createElement:()=>({getContext:()=>g})}});
  const run=new Galaxy.Survivor();
  for(let id=0;id<5;id++)effects.hit(run,{id,role:0,hp:0,species:"stormtrooper",x:0,y:0,phase:0},0,"saber");
  effects.draw(g,run,-500,-500,1000,1000,true);
  effects.draw(g,run,-500,-500,1000,1000,true);
  assert.equal(reads,1);
});

test("known sprite bounds avoid readbacks for every cut variant",()=>{
  const assert=require("node:assert/strict"),body={};let boundsCalls=0;
  const g=new Proxy({getImageData(){throw Error('known sprite performed a pixel readback')}},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>body,bodyBounds(){boundsCalls++;return {left:48,right:111,top:22,bottom:105}},enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const effects=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document:{createElement:()=>({getContext:()=>g})}});
  const run=new Galaxy.Survivor();for(let id=0;id<5;id++)effects.hit(run,{id,role:0,hp:0,species:'trooper',x:0,y:0,phase:0},0,'saber');
  effects.draw(g,run,-500,-500,1000,1000,true);assert.equal(boundsCalls,1);
});
