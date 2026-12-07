const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

function mission(){
  const storage=new Map(),events=[];
  const Campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  const run=new Galaxy.Survivor(0,0);
  run.missionId='pause-checkpoint';
  const context=vm.createContext({Campaign,run,savedMission:null,testing:false,pilot:0,world:0,Coop:{guest:false,watchedReward:()=>false},window:{dispatchEvent:e=>events.push(e.type)},Event,keys:new Set(),SectorMusic:{pause(){}},syncCampaign(){},dialog(){},showingChest:()=>false,performance:{now:()=>10}});
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(app.slice(app.indexOf('function checkpointMission()'),app.indexOf('window.addEventListener("pagehide"')),context);
  vm.runInContext(app.slice(app.indexOf('function pause(){'),app.indexOf('$("pause").onclick')),context);
  return {context,Campaign,run,events};
}

test('pausing saves the latest mission at the same level and resuming does not save',()=>{
  const {context,Campaign,run,events}=mission();
  context.pause();
  let restored=Campaign.restore();
  assert.equal(Campaign.missionSave().state.mode,'paused');
  assert.equal(restored.mode,'play');
  assert.equal(restored.missionId,run.missionId);
  assert.deepEqual(events,['missionchange']);
  context.pause();
  assert.equal(run.mode,'play');
  assert.equal(events.length,1);
  run.x=123;run.hp=70;run.t=90;run.credits=17;run.gear.saber=2;
  context.pause();restored=Campaign.restore();
  assert.equal(restored.level,run.level);
  assert.equal(restored.x,123);assert.equal(restored.hp,70);assert.equal(restored.t,90);
  assert.equal(restored.credits,17);assert.equal(restored.gear.saber,2);
  assert.equal(events.length,2);
});

test('level-up saves still deduplicate and practice and guests cannot overwrite a mission',()=>{
  const {context,Campaign,run,events}=mission();
  run.mode='choice';context.checkpointMission();context.checkpointMission();
  assert.equal(events.length,1);
  run.level++;context.checkpointMission();assert.equal(events.length,2);
  assert.equal(Campaign.restore().level,run.level);
  run.mode='paused';context.testing=true;context.checkpointMission();
  context.testing=false;context.Coop.guest=true;context.checkpointMission();
  assert.equal(events.length,2);
});
