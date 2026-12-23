const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
globalThis.Doctrine=require('../doctrines.js');
const Galaxy=require('../engine.js');
const Doctrine=globalThis.Doctrine;
const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');

function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
function makeRun({pilot=0,world=0,seed=1,gear={},doctrines=[],fast=false,inverse=false,endless=false,level=1,knownRelics=[]}={}){
  const run=new Galaxy.Survivor(pilot,world,rng(seed));
  run.setViewport(960,600);
  run.gear={...gear};run.level=level;run.need=1e9;run.fast=fast;run.inverse=inverse;run.endless=endless;
  run.knownRelics=[...knownRelics];
  run.setDoctrines(doctrines);
  run.refreshStats();run.hp=run.maxHp;run.stageOffset=0;
  return run;
}

function weaponDps(weapon,level,doctrines,seed=5){
  const run=makeRun({pilot:0,world:0,seed,gear:{[weapon]:level},doctrines});
  run.training=true;run.level=30;run.refreshStats();run.hp=run.maxHp;run.need=1e9;
  run.enemies=[];run.drops=[];run.director=()=>{};
  const g=rng(seed*991+17);
  for(let i=0;i<30;i++){
    const a=g()*Math.PI*2,d=50+g()*220;
    const e=run.spawnUnit('BAT1',false,0,{x:run.x+Math.cos(a)*d,y:run.y+Math.sin(a)*d});
    if(e)Object.assign(e,{hp:e.maxHp=1e7,speed:0,contact:0,knockback:0,homeX:e.x,homeY:e.y});
  }
  let total=0;
  const original=run.damage.bind(run);
  run.damage=(e,n,...args)=>{const before=e.hp;original(e,n,...args);if(!e.crate)total+=Math.max(0,before-e.hp)};
  for(let i=0;i<8*60;i++){
    if(run.mode!=='play')run.mode='play';
    run.cards=[];run.xp=0;run.hp=run.maxHp;run.inv=0;
    for(const e of run.enemies)if(e.homeX!==undefined){e.x=e.homeX;e.y=e.homeY;e.kx=e.ky=0;e.hp=1e7}
    run.step(1/60,0,0);run.events.clear();
  }
  return total/8;
}

test('Mara Jade with Divided Blades keeps a positive reach and does not freeze drawing',()=>{
  const run=makeRun({pilot:19,gear:{sundering:8},level:30});
  assert.ok(run.stats.speed<0);
  run.attack({id:'sundering',i:0,count:1});
  const effect=run.fx.find(f=>f.k==='sundering');
  assert.ok(effect&&effect.r>0);
  const cut=run.zones.find(z=>z.id==='sundering');
  assert.ok(cut&&cut.r>0);
});

test('Soresu healing uses weapon damage scale and regeneration does not knock enemies back',()=>{
  const heal=makeRun({pilot:1,doctrines:['soresu']});
  heal.hp=40;
  const target=heal.spawnUnit('BAT1',false,0,{x:heal.x+40,y:heal.y});
  target.hp=target.maxHp=1e6;target.speed=0;target.contact=0;
  heal.recover(5);
  assert.equal(heal.hp,50);
  assert.ok(Math.abs((1e6-target.hp)-1)<1e-9);

  const regen=makeRun({pilot:1,gear:{bacta:5},doctrines:['soresu']});
  regen.hp=regen.maxHp-20;
  const foe=regen.spawnUnit('BAT1',false,0,{x:regen.x+40,y:regen.y});
  foe.hp=foe.maxHp=1e6;foe.speed=0;foe.contact=0;
  const pushes=[];let calls=0;
  const original=regen.damage.bind(regen);
  regen.damage=(e,n,a,push,weapon,...rest)=>{if(weapon==='soresu'){calls++;pushes.push(push)}return original(e,n,a,push,weapon,...rest)};
  for(let i=0;i<120;i++)regen.recover(regen.stats.regen/60);
  assert.ok(calls>0&&calls<30);
  assert.ok(pushes.every(push=>push===0));
  assert.equal(foe.kx,0);assert.equal(foe.ky,0);
});

test('Djem So reflects a tenth of taken health in weapon damage units',()=>{
  const run=makeRun({pilot:1,doctrines:['djemSo']});
  const foe=run.spawnUnit('BAT1',false,0,{x:run.x+40,y:run.y});
  foe.hp=foe.maxHp=1e6;foe.speed=0;foe.contact=0;
  const hp=run.hp;run.inv=0;run.hurt(20);
  const taken=hp-run.hp;
  assert.ok(taken>0);
  assert.ok(Math.abs((1e6-foe.hp)-taken*.025)<1e-9);
});

test('Djem So reflects projectiles at their shooter instead of nearby bystanders',()=>{
  const run=makeRun({pilot:1,doctrines:['djemSo']});
  run.director=()=>{};
  const mk=(x,y)=>{const e=run.spawnUnit('BAT1',false,0,{x:run.x+x,y:run.y+y});Object.assign(e,{hp:e.maxHp=1e6,speed:0,contact:0,kx:0,ky:0});return e};
  const shooter=mk(260,0),bystander=mk(-60,0);
  run.hazards.push({k:'bolt',shooter:shooter.id,deflectable:true,x:run.x+40,y:run.y,vx:-130,vy:0,age:0,limit:4,damage:12});
  const hp=run.hp;
  for(let i=0;i<60&&run.hp===hp;i++){run.step(1/60,0,0);run.events.clear()}
  assert.ok(shooter.hp<1e6);
  assert.equal(bystander.hp,1e6);
});

test('Shien keeps piercing weapon damage instead of deflecting the first hit',()=>{
  for(const [weapon,level] of [['darts',8],['flechettes',8],['rotors',8]]){
    const plain=weaponDps(weapon,level,[]),shien=weaponDps(weapon,level,['shien']);
    assert.ok(shien>plain*.95,`${weapon} shien ${shien} plain ${plain}`);
  }
});

test('Jango Fett keeps the Shatterpoint starting weapon bonus after dart evolutions',()=>{
  for(const id of ['darts','flechettes','plasmaDarts']){
    const count=doctrines=>{const run=makeRun({pilot:18,gear:{[id]:1},doctrines});return run.volleyCopies(id,run.weaponStats(id))};
    assert.equal(count(['shatterpoint'])-count([]),3,id);
  }
});

test('Endless special finales continue into the next cycle',()=>{
  const naboo=makeRun({world:6,endless:true});
  naboo.stageOffset=1801;naboo.director();
  assert.equal(naboo.cycle,2);assert.equal(naboo.cycleStart,1800);assert.equal(naboo.stageMinute,0);

  const maulRun=makeRun({world:6,endless:true});
  maulRun.x=1920;maulRun.step(1/60,0,0);
  const maul=maulRun.enemies.find(e=>e.rank===2);
  assert.ok(maul);
  maulRun.hp=maulRun.maxHp;maulRun.damage(maul,maul.hp+1,0,0,'saber');
  assert.equal(maulRun.mode,'play');assert.equal(maulRun.cycle,2);assert.equal(maulRun.maulDefeated,true);assert.equal(maulRun.boss,false);
  maulRun.step(1/60,0,0);
  assert.ok(!maulRun.enemies.some(e=>e.rank===2));

  const mortis=makeRun({world:13,endless:true});
  mortis.step(1/60,0,0);
  const son=mortis.enemies.find(e=>e.rank===2);
  assert.ok(son);const sonHp=son.maxHp;
  mortis.damage(son,son.hp+1,0,0,'saber');
  assert.equal(mortis.mode,'play');assert.equal(mortis.cycle,2);assert.equal(mortis.boss,false);
  mortis.step(1/60,0,0);
  const nextSon=mortis.enemies.find(e=>e.rank===2);
  assert.ok(nextSon);assert.ok(nextSon.maxHp>sonHp);

  const kamino=makeRun({world:10,endless:true});
  kamino.stageOffset=841;kamino.director();
  const eclipse=kamino.enemies.find(e=>e.eclipse);assert.ok(eclipse);
  eclipse.remainingLives=1;eclipse.hp=1;
  kamino.damage(eclipse,10,0,0,'saber');
  assert.equal(kamino.mode,'play');assert.equal(kamino.eclipseCleared,true);
  kamino.stageOffset=901;kamino.director();
  assert.equal(kamino.cycle,2);

  const mustafar=makeRun({world:4,endless:true,knownRelics:[7]});
  mustafar.stageOffset=1800;mustafar.director();
  const keeper=mustafar.enemies.find(e=>e.testamentKeeper);assert.ok(keeper);
  keeper.hp=1;mustafar.damage(keeper,10,0,0,'saber');
  assert.equal(mustafar.mode,'play');
  const relic=mustafar.drops.find(d=>d.kind==='relic'&&d.relic===9);assert.ok(relic);
  mustafar.takeRelic(9);
  assert.equal(mustafar.mode,'play');assert.ok(mustafar.foundRelics.includes(9));

  const ilum=makeRun({world:12,endless:true});
  ilum.takeRelic(7);
  assert.equal(ilum.mode,'play');assert.ok(ilum.foundRelics.includes(7));
  const normalIlum=makeRun({world:12});
  normalIlum.takeRelic(7);
  assert.equal(normalIlum.mode,'won');
});

test('mission results label doctrine damage instead of Other',()=>{
  const source=appSource.match(/function missionResults\(\)\{[^]*?\n\}/)?.[0];
  assert.ok(source);
  const run=Object.assign({pilot:14,world:4,mode:'won',stageTime:1800,level:35,kills:1200,credits:250,scorecard:{'P1/14':{kills:1200,damage:175,bosses:2,weapons:{resonance:100,soresu:50,djemSo:25}}},partialScore:false,fast:false,inverse:false,endless:false,cycle:1});
  const html=vm.runInNewContext(source+';missionResults()',{run,pilots:Galaxy.pilots,Galaxy,gear:Galaxy.gear,Doctrine,Coop:{guest:false,other:()=>null},Leaderboard:require('../leaderboard.js'),missionTime:()=> '30:00'});
  for(const name of ['Kyber Resonance','Soresu','Djem So'])assert.ok(html.includes('<dt>'+name+'</dt>'),name);
  assert.ok(!html.includes('<dt>Other</dt>'));
});

test('pending score submission retries after a failed attempt',async()=>{
  const source=appSource.slice(appSource.indexOf('const pendingScores=[];'),appSource.indexOf('function restartPausedMission'));
  assert.ok(source.includes('function queueLeaderboardSubmit'));
  const calls=[],scheduled=[];
  const context={window:{addEventListener(){},Leaderboard:{submit:target=>{calls.push(target.mode);if(calls.length>1)return Promise.resolve(true);target.leaderboardFailed=true;return Promise.resolve(false)}}},Coop:{guest:false,other:()=>null},setTimeout:(fn,ms)=>{scheduled.push({fn,ms});return scheduled.length},clearTimeout(){},Promise};
  vm.createContext(context);
  vm.runInContext(source+';globalThis.queueLeaderboardSubmit=queueLeaderboardSubmit;',context);
  const run={mode:'won',pilot:0,world:0,kills:1,level:1,stageTime:10,scorecard:{},partialScore:false};
  context.queueLeaderboardSubmit(run);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,1);assert.equal(run.leaderboardSubmitted,undefined);assert.equal(scheduled.length,1);
  scheduled.shift().fn();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,2);assert.equal(run.leaderboardSubmitted,undefined);
  assert.match(source,/target\.leaderboardSubmitted\)\{pendingScores\.shift\(\)/);
});

test('abandoned cleared missions are queued for leaderboard scoring',()=>{
  const restart=appSource.match(/function restartPausedMission\(\)\{[\s\S]*?\n\}/)?.[0];
  assert.ok(restart);
  const calls=[];
  const context=vm.createContext({
    run:{mode:'paused',gear:{},banned:new Set(),sealed:[],stageTime:1803,reaperTime:true,world:0},
    testing:false,Coop:{guest:false,redeploy(){calls.push('redeploy')}},
    syncCampaign(){},Campaign:{settle:()=>true,clear:()=>true,restore:()=>null,evidence:()=>({cleared:true})},
    queueLeaderboardSubmit:(target,cleared)=>{if(cleared)target.cleared=true;calls.push(['score',cleared,target.cleared])},
    savedMission:{},window:{dispatchEvent(){}},Event
  });
  vm.runInContext(restart+';restartPausedMission()',context);
  assert.deepEqual(calls,[['score',true,true],'redeploy']);
  assert.match(appSource,/\$\("launch"\)\.onclick=\(\)=>\{const old=Campaign\.restore\(\);[\s\S]*queueLeaderboardSubmit\(old,cleared\)/);
});

test('the hurt vignette gradient is cached instead of rebuilt every frame',()=>{
  assert.match(appSource,/const hurtRim=document\.createElement\("canvas"\)/);
  assert.match(appSource,/if\(hurtRim\.key!==key\)\{[\s\S]*?hurtRim\.getContext\("2d"\)[\s\S]*?g\.drawImage\(hurtRim,0,0,cw,ch\)/);
  const block=appSource.slice(appSource.indexOf('if(run.hurtGlow>0){',appSource.indexOf('drawSidePanels(g,cw,ch,side)')),appSource.indexOf('const vader=camps.some'));
  assert.equal((block.match(/createRadialGradient/g)||[]).length,1);
  assert.match(block,/if\(hurtRim\.key!==key\)\{[\s\S]*createRadialGradient[\s\S]*?\n    \}/);
});
