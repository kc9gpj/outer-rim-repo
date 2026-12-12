const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const {Survivor,data}=Galaxy;
function campaign(){const store=new Map();return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,location:{hostname:'kc9gpj.github.io'},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})}
function target(r,x,y,hp=100,id='BAT1'){const e=r.spawnUnit(id,false,0,{x,y});Object.assign(e,{hp,maxHp:hp,bodyX:0,bodyY:0,bodyR:1,r:1});return e}

test('Revan uses Gallo stats, progression and starter, with Vader visual gait only',()=>{
  const r=new Survivor(20,14,()=>.5);
  assert.equal(data.pilotIDs[20],'PINO');assert.equal(Galaxy.starter(20),'stasisBeam');
  assert.equal(r.hp,100);assert.equal(r.stats.moveSpeed,1);assert.equal(r.stats.cooldown,.85);assert.equal(r.stats.duration,1.15);assert.equal(r.stats.greed,.5);
  assert.equal(r.redrawsLeft,5);assert.equal(r.skips,5);assert.equal(r.xp,r.need);
  assert.equal(Galaxy.strideLength(20),Galaxy.strideLength(8));
  for(const [level,growth]of [[1,1],[5,1.1],[15,1.3],[20,2.4],[21,1.4],[25,1.5],[40,2.5],[41,1.5]]){r.level=level;r.refreshStats();assert.ok(Math.abs(r.stats.growth-growth)<1e-9,level)}
  const intel=Galaxy.operativeIntel(20);assert.ok(intel.traits.includes('+5 rerolls'));assert.ok(intel.traits.includes('+5 skips'));
});

test('Force Stasis uses native six fixed circles, twelve directions and freeze duration',()=>{
  const r=new Survivor(20,14,()=>.5);r.setViewport(1320,825);r.zones=[];
  const near=target(r,0,-90),far=target(r,0,-545),outside=target(r,90,-90),guard=target(r,0,-180);
  guard.refID='EX_CUBE_HITS_MEDUSA';
  const row=data.enemies[guard.refID],old=row.res_Freeze;row.res_Freeze=2;
  try{
    r.attack({id:'stasisBeam',i:0,count:1});
    assert.equal(near.hp,100);assert.equal(near.frozen,2*1.15);assert.equal(far.frozen,2*1.15);
    assert.ok(!outside.frozen);assert.ok(!guard.frozen);
    for(let i=1;i<12;i++)r.attack({id:'stasisBeam',i:0,count:1});
    assert.equal(new Set(r.fx.filter(f=>f.k==='stasisRay').map(f=>f.a.toFixed(6))).size,12);
  }finally{row.res_Freeze=old}
  const duration=near.frozen;r.stats.duration=5;r.stats.area=10;r.stats.speed=5;r.stats.amount=10;r.stats.power=10;
  r.stasisTick=8;r.attack({id:'stasisBeam',i:0,count:1});assert.equal(near.frozen,duration);
  assert.equal(r.volleyCopies('stasisBeam',r.weaponStats('stasisBeam')),1);assert.equal(r.fx.at(-1).r,3*150/.825);
});

test('Force Dominion requires both maxed Kyber Foci and unlocks Revan for recruitment',()=>{
  const r=new Survivor(0,0,()=>.5);r.gear={stasisBeam:7,silverFocus:9,goldFocus:8};r.refreshStats();
  r.chest(true,true);assert.equal(r.gear.stasisBeam,7);r.gear.goldFocus=9;
  assert.equal(r.chest(true,true),'stasisBeam');assert.equal(r.gear.stasisBeam,9);
  const c=campaign(),p=c.profile();assert.ok(c.unlockHint(20,p));
  c.record(p,'dominion-unlock',0,{level:10,time:10,gear:r.gear,finds:{stun:1}});
  assert.ok(p.journal.eligible.includes(20));assert.ok(p.journal.draftUnlocks.includes('stasisBeam'));
  c.settle({missionId:'fund-revan',credits:5000});assert.equal(c.recruit(p,20),true);assert.equal(c.unlockHint(20,p),'');
});

test('Force Dominion halves current health once per expanding and contracting cycle',()=>{
  const r=new Survivor(20,14,()=>.5);r.setViewport(1320,825);r.gear={stasisBeam:9};r.refreshStats();r.zones=[];
  const near=target(r,60,-20,1000),outside=target(r,900,0,1000),resistant=target(r,50,0,1000,'EX_CUBE_HITS_MEDUSA'),edge=target(r,680,0,1000);edge.bodyR=30;
  r.attack({id:'stasisBeam',i:0,count:1});assert.equal(r.zones.length,1);assert.equal(r.zones[0].rMax,660);
  r.t=1;r.advanceWeapons(0);
  assert.equal(near.hp,500);assert.equal(outside.hp,1000);assert.equal(resistant.hp,1000);assert.equal(edge.hp,500);
  r.x=20;r.t=1.5;r.advanceWeapons(0);assert.equal(near.hp,500);assert.equal(r.zones[0].x,20);
  r.t=2.01;r.advanceWeapons(0);assert.equal(r.zones.length,0);
  const c=campaign();r.mode='paused';assert.ok(c.checkpoint(r));const restored=c.restore();
  assert.equal(restored.pilot,20);assert.equal(restored.gear.stasisBeam,9);assert.equal(restored.stasisTick,r.stasisTick);
});

test('Force Dominion halves custom duel and walker health without legacy damage multipliers',()=>{
  for(const kind of ['maul','walker']){
    const r=new Survivor(20,kind==='maul'?6:1,()=>.5);
    r.setViewport(1320,825);r.gear={stasisBeam:9};r.refreshStats();r.enemies=[];
    if(kind==='maul')r.spawn(2,2);
    else{r.nextWalker=0;r.walkerPatrol()}
    const e=r.enemies.at(-1),before=e.hp;e.x=r.x+150;e.y=r.y+60;e.action='exposed';
    r.attack({id:'stasisBeam',i:0,count:1});r.t=1;r.advanceWeapons(0);
    assert.equal(e.hp,before*.5,kind);assert.equal(r.kills,0);
  }
});

test('the weapon tracker explains how to find Force Stasis before its first pickup',()=>{
  const source=fs.readFileSync(require.resolve('../unlocks.js'),'utf8');
  const rows=vm.runInNewContext(source.slice(source.indexOf('function rows('),source.indexOf('function render('))+';rows',{Galaxy,gear:Galaxy.gear,Campaign:campaign()});
  const weapons=rows('Weapons');
  assert.ok(weapons.every(([,done,hint])=>done||hint));
  assert.match(weapons.find(([name])=>name===Galaxy.gear.stasisBeam[0])[2],/ion charge/i);
});
