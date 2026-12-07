const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

function device(box){
  const data=new Map(),elements=new Map();
  const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size}};
  const $=id=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:''});return elements.get(id)};
  const context=vm.createContext({Galaxy,localStorage,crypto:require('node:crypto').webcrypto,Event,structuredClone,$,run:null,savedMission:null,pilot:0,world:0,worlds:Galaxy.worlds,pilots:Galaxy.pilots,missionTime:String,select(){},setTimeout:()=>1,clearTimeout(){},window:{addEventListener(){}},location:{reload(){}},CoopSync:{pack:async s=>s,unpack:async s=>s}});
  vm.runInContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';globalThis.Campaign=Campaign;globalThis.profile=Campaign.profile()',context);
  context.FirebaseGame={init:async()=>({auth:{currentUser:{uid:'test-player',isAnonymous:false}},ref:p=>p,dbSdk:{get:async()=>({val:()=>structuredClone(box.remote)}),runTransaction:async(p,change)=>{const value=change(structuredClone(box.remote));if(value===undefined)return {committed:false};box.remote=structuredClone(value);return {committed:true}}}})};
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
  await a.context.cloudTest.sync();assert.equal(a.$('cloud-conflict').hidden,false);
  return {a,b,box};
}

test('keeping the browser campaign preserves its unpaid mission and pays it exactly once',async()=>{
  const {a,b,box}=await conflict();
  const balance=a.Campaign.bank().credits;
  a.$('cloud-local').onclick();await a.context.cloudTest.sync();
  const restored=a.Campaign.restore();assert.ok(restored);assert.equal(restored.credits,800);
  assert.equal(restored.missionId,'unfinished-run');assert.equal(box.remote.mission.id,restored.missionId);
  assert.equal(a.$('cloud-status').textContent,'Campaign synced.');
  assert.equal(a.Campaign.bank().credits,balance);
  a.Campaign.settle(restored);a.Campaign.settle(restored);
  assert.equal(a.Campaign.bank().credits,balance+800);
  a.Campaign.clear();await a.context.cloudTest.sync();await b.context.cloudTest.sync();
  assert.equal(box.remote.mission,undefined);assert.equal(b.Campaign.restore(),null);
  assert.equal(b.Campaign.bank().credits,balance+800);
});

test('explicitly keeping the cloud campaign uses its completed payout and clears the old checkpoint',async()=>{
  const {a,b}=await conflict();
  const cloudCredits=b.Campaign.bank().credits;
  a.$('cloud-remote').onclick();await a.context.cloudTest.sync();
  assert.equal(a.Campaign.restore(),null);
  assert.equal(a.Campaign.bank().credits,cloudCredits);
  assert.equal(a.$('cloud-status').textContent,'Campaign synced.');
});
