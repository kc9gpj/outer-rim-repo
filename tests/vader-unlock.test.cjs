const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
function campaign(){
  const store=new Map();
  return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
}

test('Vader requires 5000 credits in one run and Mustafar keeps only Anakin rescue',()=>{
  const c=campaign(),p=c.profile();
  assert.equal(c.unlockHint(8,p,false),'Earn 5,000 credits in one run');
  c.record(p,'under',0,{credits:4999,gear:{}});assert.ok(!p.journal.eligible.includes(8));
  c.record(p,'duel',4,{vader:true,credits:0,gear:{}});assert.ok(!p.journal.owned.includes(8));
  c.record(p,'earned',0,{credits:5000,gear:{}});assert.ok(p.journal.eligible.includes(8));
  for(const fast of [false,true]){
    const r=new Galaxy.Survivor(0,4);r.fast=fast;r.beginRescue([]);
    assert.equal(r.rescue.pilot,12);assert.equal(r.secondRescue,undefined);
  }
});

test('resuming an old Mustafar duel removes Vader without removing Anakin or player unlocks',()=>{
  const c=campaign(),p=c.profile();p.journal.owned.push(8);c.saveProfile(p);
  const r=new Galaxy.Survivor(0,4);r.mode='paused';r.missionId='old-vader-duel';r.beginRescue([]);
  r.secondRescue={pilot:8,state:'duel',x:0,y:0};
  const enemy=r.spawnUnit('BAT1');Object.assign(enemy,{vader:true,guard:true,guardPilot:8});
  r.returningEnemies=[{enemy:{...enemy}}];
  assert.ok(c.checkpoint(r));const restored=c.restore();assert.ok(restored);
  assert.equal(restored.rescue.pilot,12);assert.equal(restored.secondRescue,undefined);
  assert.ok(!restored.enemies.some(e=>e.vader));assert.equal(restored.returningEnemies.length,0);
  assert.ok(c.profile().journal.owned.includes(8));
});
