const test=require("node:test");
const assert=require("node:assert/strict");
const Galaxy=require("../engine.js");
const PauseMap=require("../pause-map.js");

function sampleRun(){
  return {
    x:0,y:0,world:0,facing:0,survivor:false,
    landmark:{claimed:true},
    drops:[
      {x:10,y:0,v:4},
      {x:20,y:0,kind:"xp",v:4},
      {x:30,y:0,v:-1,rewards:3},
      {x:40,y:0,kind:"fieldUpgrade",id:"core"},
      {x:50,y:0,kind:"credits",coinValue:10},
      {x:60,y:0,kind:"bacta"},
      {x:70,y:0,kind:"relic",relic:1}
    ],
    lightSources:[{x:80,y:0,hp:1},{x:81,y:0,hp:0}],
    supply:{x:90,y:0},
    reviveChest:{x:100,y:0},
    courier:{x:110,y:0},
    rescue:{x:120,y:0,pilot:4,state:"guarded"},
    secondRescue:{x:130,y:0,pilot:11,state:"clear"},
    ally:{x:140,y:0,pilot:4},
    secondAlly:{x:150,y:0,pilot:11},
    wingmate:{x:160,y:0,downed:false},
    enemies:[]
  };
}

test("pause overview separates chests, upgrades, pickups, credits and supplies without XP crystals",()=>{
  const points=PauseMap.collect(sampleRun(),{gear:{core:["Shield core"]},pilots:{4:{name:"Obi-Wan"},11:{name:"Grievous"}},rareSupplies:{}});
  const counts={};
  for(const point of points)counts[point.category]=(counts[point.category]||0)+1;
  assert.deepEqual(counts,{player:1,operative:3,chest:2,upgrade:1,item:2,credits:2,supply:2,rescue:2});
  assert.ok(!points.some(point=>point.category==="xp"));
  assert.equal(points.find(point=>point.category==="upgrade").label,"Shield core");
  assert.ok(!points.some(point=>point.x===10||point.x===20));
});

test("duel markers follow Vader and an unclaimed sector landmark still appears",()=>{
  const run=sampleRun();
  run.world=4;
  run.landmark={claimed:false};
  run.rescue={x:200,y:-100,pilot:8,state:"duel"};
  run.enemies=[{x:500,y:600,vader:true,hp:900}];
  const points=PauseMap.collect(run,{landmark:{name:"Foundry lockbox",x:320,y:0}});
  const vader=points.find(point=>point.category==="duel"&&point.label==="Darth Vader");
  const landmark=points.find(point=>point.category==="landmark");
  assert.deepEqual([vader.x,vader.y],[500,600]);
  assert.equal(landmark.label,"Foundry lockbox");
});

test("wide-area layout fits every actionable point, including very distant objectives",()=>{
  const run=sampleRun();
  run.drops.push({x:50000,y:-40000,kind:"fieldUpgrade",id:"core"});
  const points=PauseMap.collect(run,{});
  const map=PauseMap.layout(points,320,180,18);
  for(const point of map.points){
    assert.ok(point.screenX>=17.99&&point.screenX<=302.01,point.label+" x");
    assert.ok(point.screenY>=17.99&&point.screenY<=162.01,point.label+" y");
  }
  const first=map.points[0],last=map.points.find(point=>point.x===50000);
  const scaleX=(last.screenX-first.screenX)/last.x,scaleY=(last.screenY-first.screenY)/last.y;
  assert.ok(Math.abs(Math.abs(scaleX)-Math.abs(scaleY))<1e-9);
});

test("accessible summary counts objectives without describing XP crystals",()=>{
  const points=PauseMap.collect(sampleRun(),{gear:{core:["Shield core"]}});
  const text=PauseMap.summary(points);
  assert.match(text,/Sector overview/);
  assert.match(text,/2 chests/i);
  assert.match(text,/1 upgrade/i);
  assert.match(text,/2 item pickups/i);
  assert.match(text,/Nearest/i);
  assert.doesNotMatch(text,/xp|crystal/i);
  const legend=PauseMap.legend(points);
  assert.ok(legend.some(entry=>entry.key==="chest"&&entry.count===2));
  assert.ok(!legend.some(entry=>entry.key==="xp"));
});

test("pickup key groups duplicate icons and identifies each visible upgrade",()=>{
  const run=sampleRun();
  run.drops.push({x:61,y:0,kind:"bacta"},{x:50000,y:0,kind:"fieldUpgrade",id:"boots"});
  const points=PauseMap.collect(run,{gear:Galaxy.gear});
  const full=PauseMap.pickupKey(PauseMap.layout(points,320,180).points);
  assert.deepEqual(full.map(({kind,count})=>[kind,count]),[["boots",1],["core",1],["bacta",2],["relic",1]]);
  const nearby=PauseMap.pickupKey(PauseMap.layout(points,320,180,16,true).points);
  assert.ok(!nearby.some(entry=>entry.kind==="boots"));
});

test("all sectors render pickups on an aspect-correct overview and support a closer look",()=>{
  const gradient={addColorStop(){}};
  const context=new Proxy({createLinearGradient:()=>gradient},{get:(target,key)=>target[key]||(()=>{})});
  const canvas={getContext:()=>context};
  for(let world=0;world<Galaxy.worlds.length;world++){
    const run=new Galaxy.Survivor(0,world,()=>.5);
    run.beginRescue([]);run.seedFieldUpgrades();
    run.drops.push({x:20,y:40,v:0,kind:"bacta"},{x:55000,y:20,v:-1},{x:50,y:50,v:123});
    const wingmate={x:-50,y:50,pilot:1};
    const points=PauseMap.collect(run,{wingmate,pilots:Galaxy.pilots,gear:Galaxy.gear});
    assert.ok(points.find(p=>p.x===wingmate.x&&p.category==="operative"));
    for(const nearby of [false,true]){
      const map=PauseMap.draw(canvas,points,{width:450,height:220,dpr:2,nearby,terrain:run});
      assert.deepEqual([canvas.width,canvas.height],[900,440]);
      assert.equal(map.layout.points.some(p=>p.x===55000&&p.category==="chest"),!nearby);
      assert.ok(map.layout.points.some(p=>p.x===20&&p.category==="item"));
      assert.ok(map.layout.points.every(p=>p.screenX>=0&&p.screenX<450&&p.screenY>=0&&p.screenY<220));
      assert.ok(Math.abs(map.barWidth/map.layout.scale-map.unit)<1e-7);
    }
    run.drops=run.drops.filter(d=>d.kind!=="bacta");
    assert.ok(!PauseMap.collect(run).some(p=>p.x===20&&p.y===40&&p.category==="item"));
  }
});

test("the Bacta map tooltip matches healing with and without Soresu",()=>{
  const app=require("node:fs").readFileSync(require.resolve("../app.js"),"utf8");
  const run=new Galaxy.Survivor(0,0);
  const effect=require("node:vm").runInNewContext(app.slice(app.indexOf("const pausePickupEffects="),app.indexOf("function pausePickupIcon("))+";pausePickupEffect",{run});
  for(const active of [false,true]){
    run.doctrineEffects=active?new Set(["heal"]):new Set();
    run.hp=1;run.collectBacta();
    assert.ok(effect("bacta").includes((run.hp-1)+" HP"));
  }
});
