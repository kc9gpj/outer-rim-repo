const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const {Survivor}=Galaxy;

function campaign(){
  const storage=new Map();
  return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{
    Galaxy,
    localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  });
}

function maxedPulseRun(unlocked){
  const run=new Survivor(2,0,()=>.5);
  run.gear={pulse:8,saber:9,bolt:9,twins:9,rotors:9,choke:9,lens:5,plating:5,core:5,cell:5,emitter:5};
  run.banned.add('remote');run.draftUnlocks=unlocked?['bacta']:[];
  run.level=100;run.refreshStats();
  return run;
}

test('Bacta Pump unlocks after five minutes with Ahsoka and is available next mission',()=>{
  const c=campaign(),profile=c.profile(),ahsoka=new Survivor(4,0,()=>.5);
  ahsoka.t=299;c.record(profile,'ahsoka-before-unlock',0,c.evidence(ahsoka));
  assert.equal(profile.journal.draftUnlocks.includes('bacta'),false);
  ahsoka.t=300;c.record(profile,'ahsoka-bacta-unlock',0,c.evidence(ahsoka));
  assert.equal(profile.journal.draftUnlocks.includes('bacta'),true);
  const next=new Survivor(2,0,()=>.5);next.draftUnlocks=profile.journal.draftUnlocks;
  assert.equal(next.canUpgrade('bacta'),true);
});
test('Force Pulse synergy does not bypass the Bacta Pump unlock or an open passive slot',()=>{
  const locked=maxedPulseRun(false);
  assert.equal(locked.canUpgrade('bacta'),false);
  locked.drawCards([]);assert.ok(!locked.cards.includes('bacta'));
  const unlocked=maxedPulseRun(true);
  assert.equal(unlocked.slotCount(false),5);
  assert.equal(unlocked.canUpgrade('bacta'),true);
  unlocked.drawCards([]);assert.deepEqual(unlocked.cards,['bacta']);
});
