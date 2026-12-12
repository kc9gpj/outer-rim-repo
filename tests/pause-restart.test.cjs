const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');
const campaignSource=fs.readFileSync(require.resolve('../campaign.js'),'utf8');
const restartFunction=appSource.match(/function restartPausedMission\(\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(restartFunction);

function restartContext({mode='paused',testing=false,guest=false,settleResult=true,clearResult=true}={}){
  const calls=[],events=[];
  const context=vm.createContext({
    run:{mode},testing,finished:false,Coop:{guest,redeploy:()=>calls.push('redeploy')},
    syncCampaign:force=>calls.push('sync:'+force),
    Campaign:{restore:()=>null,settle:()=>{calls.push('settle');return settleResult},clear:()=>{calls.push('clear');return clearResult}},
    savedMission:{missionId:'old'},window:{dispatchEvent:event=>events.push(event.type)},Event
  });
  const restart=vm.runInContext(restartFunction+';restartPausedMission',context);
  return {context,restart,calls,events};
}

test('pause menu offers restart and excludes guests and practice runs',()=>{
  assert.match(appSource,/data-act="restart-pause">Restart mission/);
  const guest=appSource.match(/body="The host paused the mission\.";([\s\S]*?)\n    \}/)?.[0];
  assert.ok(guest);assert.doesNotMatch(guest,/restart-pause/);
  assert.match(appSource,/\(testing\?'':'<button class="secondary" data-act="restart-pause">Restart mission<\/button>'\)/);
});

test('restarting from pause saves progress, clears the checkpoint, then redeploys',()=>{
  const {context,restart,calls,events}=restartContext();
  restart();
  assert.deepEqual(calls,['sync:true','settle','clear','redeploy']);
  assert.deepEqual(events,['missionchange']);
  assert.equal(context.savedMission,null);
});

test('restart keeps the checkpoint when credit settlement fails',()=>{
  const {restart,calls}=restartContext({settleResult:false});
  restart();
  assert.deepEqual(calls,['sync:true','settle']);
});

test('restart stops if the mission checkpoint cannot be cleared',()=>{
  const {context,restart,calls,events}=restartContext({clearResult:false});
  const saved=context.savedMission;
  restart();
  assert.deepEqual(calls,['sync:true','settle','clear']);
  assert.deepEqual(events,[]);
  assert.equal(context.savedMission,saved);
});

test('restart removes the actual paused checkpoint and signals the cloud sync',()=>{
  const storage=new Map(),events=[],calls=[];
  const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
  const Campaign=vm.runInNewContext(campaignSource+';Campaign',{Galaxy,localStorage,Event});
  const run=new Galaxy.Survivor(0,0,()=>.5);run.missionId='paused-to-restart';run.credits=123.75;run.mode='paused';
  assert.equal(Campaign.checkpoint(run),true);
  const context=vm.createContext({Campaign,run,testing:false,Coop:{guest:false,redeploy:()=>calls.push('redeploy')},syncCampaign:()=>calls.push('sync'),savedMission:{missionId:run.missionId},window:{dispatchEvent:event=>events.push(event.type)},Event});
  const restart=vm.runInContext(restartFunction+';restartPausedMission',context);
  restart();
  assert.equal(Campaign.restore(),null);
  assert.equal(Campaign.bank().credits,123);
  assert.deepEqual(calls,['sync','redeploy']);assert.deepEqual(events,['missionchange']);
  assert.equal(context.savedMission,null);
});

test('restart is ignored outside a host paused mission',()=>{
  for(const options of [{mode:'play'},{testing:true},{guest:true}]){
    const {restart,calls,events}=restartContext(options);
    restart();
    assert.deepEqual(calls,[]);assert.deepEqual(events,[]);
  }
});
