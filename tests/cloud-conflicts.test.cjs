const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

function device(box){
  const data=new Map(),elements=new Map();
  const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(k===box.failKey)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size}};
  const $=id=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:''});return elements.get(id)};
  const context=vm.createContext({Galaxy,localStorage,crypto:require('node:crypto').webcrypto,Event,structuredClone,$,run:null,savedMission:null,pilot:0,world:0,worlds:Galaxy.worlds,pilots:Galaxy.pilots,missionTime:String,select(){},setTimeout:()=>1,clearTimeout(){},window:{addEventListener(){}},location:{reload(){}},CoopSync:{pack:async s=>s,unpack:async s=>s}});
  vm.runInContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';globalThis.Campaign=Campaign;globalThis.profile=Campaign.profile()',context);
  context.document={getElementById:$};
  context.FirebaseGame={init:async()=>({auth:{currentUser:{uid:'test-player',isAnonymous:false}},ref:p=>p,dbSdk:{get:async()=>{if(box.offline)throw Error('offline');return {val:()=>structuredClone(box.remote)}},runTransaction:async(p,change)=>{const value=change(structuredClone(box.remote));if(value===undefined)return {committed:false};box.remote=structuredClone(value);return {committed:true}}}})};
  vm.runInContext(fs.readFileSync(require.resolve('../cloud-save.js'),'utf8').replace(/\}\)\(\);\s*$/,'globalThis.cloudTest={sync,load};})();'),context);
  return {context,Campaign:context.Campaign,$};
}

async function conflict(){
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  a.Campaign.settle({missionId:'starting-credits',credits:1000});
  const run=new Galaxy.Survivor(0,0);run.missionId='unfinished-run';run.mode='paused';run.credits=800;
  assert.ok(a.Campaign.checkpoint(run));
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  const other=b.Campaign.restore();assert.ok(other);
  assert.ok(b.Campaign.settle(other));b.Campaign.clear();await b.context.cloudTest.sync();
  assert.ok(a.Campaign.buy('defang'));
  await a.context.cloudTest.sync();assert.equal(a.$('cloud-conflict').hidden,true);
  return {a,b,box};
}

test('cloud wins a conflicting purchase and clears an already paid checkpoint without asking',async()=>{
  const {a,b,box}=await conflict();
  assert.equal(a.Campaign.restore(),null);
  assert.equal(a.Campaign.bank().credits,b.Campaign.bank().credits);
  assert.equal(a.Campaign.bank().ranks.defang,undefined);
  assert.equal(box.remote.mission,undefined);
  assert.equal(a.$('cloud-status').textContent,'Campaign synced.');
});

test('new local progress uploads when cloud has not changed and settlement pays once',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  a.Campaign.settle({missionId:'earned',credits:800});
  a.Campaign.settle({missionId:'earned',credits:800});
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  assert.equal(b.Campaign.bank().credits,800);
});

test('an earned Bacta unlock syncs from signed-in local progress to Firebase',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  const profile=a.Campaign.profile();
  const evidence={pilot:4,time:300,level:10,gear:{},counts:[0,0,0,0,0,0]};
  assert.equal(a.Campaign.record(profile,'ahsoka-five-minutes',0,evidence),true);
  assert.equal(a.Campaign.saveProfile(profile),true);
  assert.ok(a.Campaign.profile().journal.draftUnlocks.includes('bacta'));
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  assert.ok(b.Campaign.profile().journal.draftUnlocks.includes('bacta'));
  assert.ok(JSON.parse(box.remote.data).journal.draftUnlocks.includes('bacta'));
});

test('play time follows cloud between devices without counting imported time twice',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  a.Campaign.savePlayTime(60000);await a.context.cloudTest.sync();
  b.Campaign.savePlayTime(999000);await b.context.cloudTest.sync();
  assert.equal(b.Campaign.playTime(),60000);
  b.Campaign.savePlayTime(30000);await b.context.cloudTest.sync();await a.context.cloudTest.sync();
  assert.equal(a.Campaign.playTime(),90000);
  assert.equal(b.Campaign.playTime(),90000);
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  assert.equal(JSON.parse(box.remote.data).playTime,90000);
});

test('a cloud checkpoint deletion is authoritative even with unchanged campaign data',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  const run=new Galaxy.Survivor(0,0);run.mode='paused';
  a.Campaign.checkpoint(run);await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  b.Campaign.clear();await b.context.cloudTest.sync();await a.context.cloudTest.sync();
  assert.equal(a.Campaign.restore(),null);assert.equal(box.remote.mission,undefined);
});

test('switching to an empty account does not upload the previous account campaign',async()=>{
  const box={remote:null},a=device(box);
  const cloud=await a.context.cloudTest.load();
  a.Campaign.settle({missionId:'account-a',credits:800});a.Campaign.savePlayTime(60000);
  await a.context.cloudTest.sync();
  cloud.auth.currentUser.uid='another-player';box.remote=null;
  await a.context.cloudTest.sync();
  assert.equal(a.Campaign.bank().credits,0);assert.equal(a.Campaign.playTime(),0);
  assert.equal(JSON.parse(box.remote.data).bank.credits,0);
});

test('offline sync keeps browser progress and retries successfully',async()=>{
  const box={remote:null,offline:true},a=device(box);
  await a.context.cloudTest.load();
  a.Campaign.savePlayTime(12000);a.Campaign.settle({missionId:'offline',credits:100});
  await a.context.cloudTest.sync();
  assert.equal(a.Campaign.bank().credits,100);assert.equal(a.Campaign.playTime(),12000);
  assert.match(a.$('cloud-status').textContent,/unavailable/);
  box.offline=false;await a.context.cloudTest.sync();
  assert.equal(JSON.parse(box.remote.data).playTime,12000);
});

test('cloud replacement waits until an active mission ends',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  b.Campaign.settle({missionId:'elsewhere',credits:100});await b.context.cloudTest.sync();
  a.context.run={};await a.context.cloudTest.sync();
  assert.equal(a.Campaign.bank().credits,0);
  assert.match(a.$('cloud-status').textContent,/main menu/);
  a.context.run=null;await a.context.cloudTest.sync();assert.equal(a.Campaign.bank().credits,100);
});

test('sector boss and mode-specific clears survive the cloud sync path on another browser',async()=>{
  const box={remote:null},a=device(box),b=device(box);
  await a.context.cloudTest.load();await b.context.cloudTest.load();
  const p=a.Campaign.profile();
  a.Campaign.record(p,'normal-sector',0,{fast:false,hyper:true,cleared:true,gear:{}});
  a.Campaign.record(p,'hurry-sector',5,{fast:true,hyper:true,cleared:true,gear:{}});
  a.Campaign.saveProfile(p);await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  const restored=b.Campaign.profile();
  assert.equal(b.Campaign.sectorCompletion(0,restored).find(e=>e.name.startsWith('Normal clear')).done,true);
  assert.equal(b.Campaign.sectorCompletion(0,restored).find(e=>e.name.startsWith('Hurry clear')).done,false);
  assert.equal(b.Campaign.sectorCompletion(5,restored).find(e=>e.name.startsWith('Hurry 25-min')).done,true);
  assert.equal(b.Campaign.sectorCompletion(1,restored).find(e=>e.name.startsWith('Hurry 25-min')).done,false);
});

test('malformed cloud journals cannot replace a usable local campaign',async()=>{
  for(const key of ['maps','totals']){
    const box={remote:null},a=device(box);
    await a.context.cloudTest.load();
    a.Campaign.settle({missionId:'safe-local',credits:800});
    await a.context.cloudTest.sync();
    const before=JSON.stringify(a.Campaign.progress()),corrupt=JSON.parse(box.remote.data);
    corrupt.journal[key]=null;
    box.remote={revision:box.remote.revision+1,data:JSON.stringify(corrupt)};
    await a.context.cloudTest.sync();
    assert.equal(JSON.stringify(a.Campaign.progress()),before);
    assert.match(a.$('cloud-status').textContent,/unavailable/);
  }
});

test('restoring invalid campaign structure fails before changing local storage',()=>{
  for(const corrupt of [
    data=>data.journal.owned={},
    data=>data.journal.missions=[],
    data=>data.journal.draftUnlocks='saber',
    data=>data.journal.collection=[{}],
    data=>data.journal.totals=['invalid',0,0,0],
    data=>data.journal.missions={broken:'invalid'},
    data=>data.bank.credits='800',
    data=>data.bank.ranks=[],
    data=>data.bank.paid=null,
    data=>data.bank.spent={redraw:'800'},
    data=>data.bank.merchant={mission:'old',items:['missing']}
  ]){
    const a=device({remote:null});
    a.Campaign.settle({missionId:'safe-local',credits:800});
    const before=JSON.stringify(a.Campaign.progress()),data=JSON.parse(before);
    corrupt(data);
    assert.throws(()=>a.Campaign.restoreProgress(data),/Invalid campaign save/);
    assert.equal(JSON.stringify(a.Campaign.progress()),before);
  }
});

test('cloud restore accepts historical empty counter slots without counting old pickups again',()=>{
  const a=device({remote:null}),data=a.Campaign.freshProgress();
  data.journal.totals=[0,0,0,0,null,5];
  data.journal.missions.recent=[0,0,0,0,null,5];
  a.Campaign.restoreProgress(data);
  const p=a.Campaign.profile();
  a.Campaign.record(p,'recent',0,{counts:[0,0,0,0,0,6]});
  a.Campaign.saveProfile(p);
  assert.equal(a.Campaign.profile().journal.totals[5],6);
});

test('corrupt checkpoint containers cannot poison campaign cloud sync',async()=>{
  for(const [key,value] of [['timer','invalid'],['timer',[]],['gear',[]],['shots',{}]]){
    const box={remote:null},a=device(box);
    await a.context.cloudTest.load();
    a.Campaign.settle({missionId:'safe-local',credits:800});
    const run=new Galaxy.Survivor(0,0);run.missionId='bad-checkpoint';run.mode='paused';
    assert.ok(a.Campaign.checkpoint(run));
    const data=a.Campaign.missionSave();
    data.state[key]=value;
    assert.ok(a.Campaign.replaceMission(data));
    assert.equal(a.Campaign.restore(),null);
    assert.equal(a.Campaign.missionSave(),null);
    await a.context.cloudTest.sync();
    assert.equal(a.Campaign.bank().credits,800);
    assert.equal(JSON.parse(box.remote.data).bank.credits,800);
    assert.equal(box.remote.mission,undefined);
    assert.ok(a.context.localStorage.getItem('outerrim.mission.v2'));
  }
});

test('a failed cloud restore preserves the previous profile, bank and play-time records',()=>{
  for(const failKey of ['outerrim.quartermaster.v2','outerrim.v2.playtime.cloud']){
    const box={remote:null},a=device(box),p=a.Campaign.profile();
    p.journal.maps.push(1);p.journal.totals[0]=500;
    a.Campaign.saveProfile(p);a.Campaign.settle({missionId:'safe-local',credits:800});a.Campaign.savePlayTime(12000);
    const before=JSON.stringify(a.Campaign.progress()),remote=a.Campaign.freshProgress();remote.bank.credits=100;remote.playTime=60000;
    const changed=[];
    a.context.dispatchEvent=event=>{if(event.type==='campaignchange')changed.push(JSON.stringify(a.Campaign.progress()))};
    box.failKey=failKey;
    assert.throws(()=>a.Campaign.restoreProgress(remote),/Local saving unavailable/);
    box.failKey=null;
    assert.equal(JSON.stringify(a.Campaign.progress()),before);
    assert.deepEqual(changed,[]);
    a.Campaign.restoreProgress(remote);
    assert.equal(changed.length,1);
    assert.equal(JSON.parse(changed[0]).bank.credits,100);
  }
});
