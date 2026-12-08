const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const crypto=require('node:crypto');
const Galaxy=require('../engine.js');
const {Survivor,data}=Galaxy;
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

function campaign(){
  const store=new Map();
  return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,location:{hostname:'kc9gpj.github.io',protocol:'https:'},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
}

test('Star Forge imports the installed Tiny Bridge wave table and stage modifiers',()=>{
  assert.equal(Galaxy.worlds[14][0],'Star Forge');assert.equal(data.stageIDs[14],'TOWERBRIDGE');
  const stage=data.stages.TOWERBRIDGE;
  assert.equal(stage.waves.length,21);
  assert.equal(digest(stage.waves),'82b947600a3a13b68221de801c153380b22682695bf8e61119fb7ab3984be98f');
  assert.deepEqual(stage.mods,{TimeLimit:1200,ClockSpeed:1,PlayerPxSpeed:1.25,EnemySpeed:1.25,ProjectileSpeed:1,GoldMultiplier:1.3,EnemyHealthMultiplier:1,LuckBonus:0,XPBonus:1,TimeMods:{start:0,hpPerMinute:.1,speedPerMinute:.0125}});
  assert.deepEqual([stage.starting,stage.period,stage.baseChance,stage.maxChance,stage.cap],[50,1000,7.5,50,10]);
  for(const fast of [false,true]){
    const r=new Survivor(0,14,()=>.5);r.fast=fast;r.setViewport(1320,825);r.director();
    assert.equal(r.enemies.length,50);assert.ok(r.enemies.every(e=>e.species==='Sith trooper'&&!e.firePeriod));
    r.enemies=[];r.t=60/(fast?2:1);r.director();
    assert.equal(r.stageMinute,1);assert.equal(r.enemies.filter(e=>!e.rank).length,39);
    r.enemies=[];r.t=1200/(fast?2:1);r.director();assert.equal(r.reaperTime,true);
  }
});

test('Star Forge keeps Tiny Bridge enemy stats, resistances and sprite-width hitboxes',()=>{
  const ids='BAT3 BOSS_XLDEATH BOSS_XLSWORDIAN BOSS_XLSWORDIAN_2 BRIDGE_ARMOR BRIDGE_MINION BRIDGE_TETRA BRIDGE_TRAINEE GHOST2 HARPY IMP KALI1 MEDUSA2_AGGRO SKELEWING SKELEWING_INO SKULL2_EASY SKULLINO XLBAT XLCOCKATRICE_GOLD XLSWORDIAN_AGGRO XLSWORDIAN_V'.split(' ');
  const keys='frameWidth level maxHp speed maxSpeed power skills knockback xp scale bulletType fireDelay lives res_Freeze res_Rosary res_Knockback res_Defang res_Debuffs passThroughWalls colliderOverride maxKnockback'.split(' ');
  assert.equal(digest(ids.map(id=>[id,Object.fromEntries(keys.map(k=>[k,data.enemies[id][k]]))])),'82db13928f4dc8d99411291f1c0a49b9c9a62e015fe44300e5bd8d183be2d4c7');
  for(const fast of [false,true])for(const id of ids){
    const r=new Survivor(0,14,()=>.5);r.fast=fast;r.setViewport(1320,825);r.level=10;
    const early=r.spawnUnit(id,true,0,{x:200,y:-50});r.t=19*60/(fast?2:1);
    const late=r.spawnUnit(id,true,0,{x:200,y:-50});
    assert.ok(Math.abs(late.hp/early.hp-2.9)<1e-9,id);
    assert.ok(Math.abs(late.speed/early.speed-1.2375)<1e-9,id);
    assert.equal(late.bodyR,early.bodyR);assert.equal(late.contact,data.enemies[id].power);assert.ok(!late.firePeriod,id);
  }
});

test('the imported catwalk blocks players while allowing source wall-crossing enemies',()=>{
  const r=new Survivor(0,14,()=>.5);r.setViewport(1320,825);
  assert.equal(r.wallAt(r.tileColumn(r.x),r.tileRow(r.y)),0);
  r.seedFieldUpgrades();assert.ok(r.drops.some(d=>d.kind==='credits'&&Math.hypot(d.x-r.x,d.y-r.y)>150));
  assert.equal(digest(data.collisionMaps.TOWERBRIDGE),'27597edb7915f4eef198b8b623ce2f3f85cd71d1f015790bc9cdd21ae9a8802f');
  r.training=true;
  for(let i=0;i<120;i++)r.step(1/60,0,-1);
  const top=r.y;
  for(let i=0;i<240;i++)r.step(1/60,0,1);
  assert.ok(top<r.y);assert.ok(r.y<25);assert.ok(top>-130);
  const x=r.x;for(let i=0;i<120;i++)r.step(1/60,1,0);assert.ok(r.x>x+200);
  const e=r.spawnUnit('XLSWORDIAN_V',false,0,{x:r.x,y:-300});
  assert.equal(r.resolveTerrain(e,20),false);
});

test('rain formations retain native fixed horizontal direction and Medusa motion',()=>{
  const r=new Survivor(0,14,()=>.5);r.setViewport(1320,825);r.waveEvent({eventType:'MONSTER_RAIN',moreX:12,moreY:'XLSWORDIAN_V',duration:15000},{});
  assert.equal(r.enemies.length,12);assert.ok(r.enemies.every(e=>e.pathAngle===undefined&&e.stayOnCourse&&e.departAt===15&&e.medusaElapsed===1));
  const e=r.enemies[0],x=e.x,y=e.y,dx=r.x-x,dy=r.y-y,d=Math.hypot(dx,dy);
  for(let i=0;i<6;i++)r.advanceEnemy(e,dx,dy,d,1/60);
  assert.ok(Math.abs(e.x-x-dx/d*e.speed*.1)<1e-9);assert.ok(e.y<y);
  const locked=e.fixedDX;r.advanceEnemy(e,-dx,dy,d,1/60);assert.equal(e.fixedDX,locked);
  const high=e.y;for(let i=0;i<30;i++)r.advanceEnemy(e,-dx,dy,d,1/60);assert.ok(e.y>high);
  r.director=()=>{};r.gear={};r.inv=1000;
  for(let i=0;i<14*60;i++){
    const x=e.x,y=e.y;r.step(1/60,0,0);
    assert.ok(Math.hypot(e.x-x,e.y-y)<60,'rain unit recycled near the player');
  }
});

test('Star Forge impacts aim when each shot is emitted',()=>{
  const r=new Survivor(0,14,()=>.5);r.setViewport(1320,825);
  r.enemies=[];r.waveEvent({eventType:'SHOOTING_STAR',moreX:2,moreY:1000,moreZ:.1},{});
  assert.equal(r.hazards.length,0);assert.deepEqual(r.stageEvents.map(e=>e.realAt),[0,1]);
  r.waveEvent(r.stageEvents[0],{});assert.equal(r.hazards[0].damage,30);assert.equal(r.hazards[0].limit,2.15);
  const hp=r.hp;r.advanceHazards(1.99);assert.equal(r.hp,hp);r.advanceHazards(.02);assert.ok(r.hp<hp);
  const damaged=r.hp;r.advanceHazards(.02);assert.equal(r.hp,damaged);
  r.x=250;r.t=1;r.waveEvent(r.stageEvents[1],{});assert.equal(r.hazards.at(-1).x,250);
  r.enemies=[];r.stageEvents=[];r.t=300;r.director();assert.ok(r.enemies.some(e=>e.refID==='BOSS_XLSWORDIAN_2'&&e.prize));
});

test('Star Forge unlocks through Geonosis and survives mission save and restore',()=>{
  const c=campaign(),p=c.profile();assert.equal(c.sectorUnlocked(14,p),false);
  c.record(p,'geonosis-79',3,{level:79,gear:{},time:0});assert.equal(c.sectorUnlocked(14,p),false);
  c.record(p,'geonosis-80',3,{level:80,gear:{},time:0});assert.equal(c.sectorUnlocked(14,p),true);
  c.saveProfile(p);assert.equal(c.sectorUnlocked(14,c.profile()),true);
  const r=new Survivor(8,14,()=>.5);r.mode='paused';assert.equal(c.checkpoint(r),true);
  const resumed=c.restore();assert.equal(resumed.world,14);assert.equal(resumed.stage.mods.TimeLimit,1200);
});

test('public lobby validation accepts every sector including Star Forge',()=>{
  const rules=JSON.parse(fs.readFileSync(require.resolve('../database.rules.json'),'utf8'));
  const validate=new Function('newData','auth','now','return '+rules.rules.publicRooms.$room['.validate']);
  const node=value=>({val:()=>value,isNumber:()=>typeof value==='number',isString:()=>typeof value==='string',isBoolean:()=>typeof value==='boolean',hasChildren:keys=>keys.every(k=>Object.hasOwn(value,k)),child:key=>node(value[key])});
  const valid=world=>validate(node({owner:'host',ticket:'invite',world,fast:false,elapsed:0,updated:123}),{uid:'host'},123);
  for(let world=0;world<Galaxy.worlds.length;world++)assert.equal(valid(world),true);
  assert.equal(valid(-1),false);assert.equal(valid(Galaxy.worlds.length),false);
});
