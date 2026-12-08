const test=require('node:test');
const assert=require('node:assert/strict');
const {Survivor}=require('../engine.js');

test('rescued operatives use visible starter attacks and credit their own damage in both modes',()=>{
  for(const hurry of [false,true])for(const pilot of [14,9,12]){
    const run=new Survivor(0,0,()=>.5);run.fast=hurry;
    run.ally={pilot,x:-32,y:18,until:60,fireAt:0};
    const enemy=run.spawnUnit('BAT1',false,0,{x:pilot===9?-32:30,y:18});
    enemy.hp=enemy.maxHp=1000;
    const gear=JSON.stringify(run.gear);
    run.updateAlly('ally',0);
    if(pilot===14){
      assert.equal(run.shots.length,2);assert.ok(run.shots.every(s=>s.k==='dl44'&&s.allyPilot===14));
      assert.ok(run.fx.some(f=>f.k==='muzzle'));
      for(let i=0;i<16;i++)run.advanceShots(1/60);
    }else assert.ok(run.fx.some(f=>f.k===(pilot===9?'forceColumn':'sundering')&&f.ownerPilot===pilot));
    assert.ok(1000-enemy.hp>=43*1.45);
    assert.ok(run.scorecard['ally/'+pilot].damage>0);
    assert.equal(run.scorecard[run.scoreOwner],undefined);
    assert.equal(JSON.stringify(run.gear),gear);
    assert.ok(run.ally.fireAt<=1.35);
    run.t=60;run.updateAlly('ally',0);assert.equal(run.ally,null);
  }
});

test('rescue Force Push stays inside its visible column and waits for an eligible target',()=>{
  const run=new Survivor(0,0,()=>.5);run.ally={pilot:9,x:-32,y:18,until:60,fireAt:0};
  const outside=run.spawnUnit('BAT1',false,0,{x:100,y:18});outside.hp=outside.maxHp=1000;
  run.updateAlly('ally',0);assert.equal(run.fx.length,0);assert.equal(outside.hp,1000);
  run.ally.fireAt=0;
  const inside=run.spawnUnit('BAT1',false,0,{x:-32,y:100});inside.hp=inside.maxHp=1000;
  run.updateAlly('ally',0);assert.ok(inside.hp<1000);assert.equal(outside.hp,1000);
});

test('rescued Anakin cuts with both blades without damaging enemies behind his swing',()=>{
  const run=new Survivor(0,0,()=>.5);run.ally={pilot:12,x:-32,y:18,until:60,fireAt:0};
  const front=run.spawnUnit('BAT1',false,0,{x:20,y:18});front.hp=front.maxHp=1000;
  const rear=run.spawnUnit('BAT1',false,0,{x:-120,y:18});rear.hp=rear.maxHp=1000;
  const hits=[],damage=run.damage.bind(run);run.damage=(...args)=>{hits.push(args);return damage(...args)};
  run.updateAlly('ally',0);
  assert.equal(hits.filter(h=>h[0]===front).length,2);assert.equal(rear.hp,1000);
  assert.ok(run.events.has('sundering@12'));
});

 test('rescue attack effects do not hide the player weapon',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const expression=fs.readFileSync(require.resolve('../app.js'),'utf8').match(/const armed=([^;]+);\n  if\(run.hurtGlow/)[1];
  for(const pilot of [14,9,12]){
    const run=new Survivor(0,0,()=>.5);run.ally={pilot,x:-32,y:18,until:60,fireAt:0};
    run.spawnUnit('BAT1',false,0,{x:-32,y:30});run.updateAlly('ally',0);
    assert.ok(run.fx.filter(f=>['muzzle','forceColumn','sundering'].includes(f.k)).every(f=>f.ally));
    assert.equal(vm.runInNewContext(expression,{run,pilot:0}),true);
  }
 });
