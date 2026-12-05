const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

function setup(remote,fail=false){
  const storage=new Map(),elements=new Map();
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k),key:i=>[...storage.keys()][i],get length(){return storage.size}};
  const context=vm.createContext({Galaxy,localStorage,console,JSON,crypto:require('node:crypto').webcrypto,Event,location:{reload(){}},navigator:{onLine:true},setTimeout:()=>1,clearTimeout(){},window:{addEventListener(){},confirm:()=>true},$:id=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:'',inert:false});return elements.get(id)},CoopSync:{pack:async x=>x,unpack:async x=>x},run:null,activeSince:null,sessionMs:0,lastTimeSave:0,select(){},savedMission:null,pilot:0,world:0});
  vm.runInContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';globalThis.Campaign=Campaign;globalThis.profile=Campaign.profile()',context);
  const p=context.Campaign.profile();p.journal.totals[0]=100;context.Campaign.saveProfile(p);
  const records=[];
  const cloud={auth:{currentUser:{uid:'one',email:'one@example.com',isAnonymous:false}},ref:x=>x,dbSdk:{get:async()=>({val:()=>remote}),runTransaction:async(path,change)=>{if(fail)throw Error('offline');const value=change(remote);records.push(value);remote=value;return {committed:true,snapshot:{val:()=>value}}}}};
  context.FirebaseGame={init:async()=>cloud};
  vm.runInContext(fs.readFileSync(require.resolve('../cloud-save.js'),'utf8').replace(/\}\)\(\);\s*$/,'globalThis.cloudTest={sync,load};})();'),context);
  return {context,storage,elements,records};
}

test('cloud reset creates a complete campaign that another browser can restore',async()=>{
  const h=setup(null);await h.context.cloudTest.load();await h.elements.get('clear-progress').onclick();
  const data=JSON.parse(h.records[0].data);
  h.context.Campaign.restoreProgress(data);
  assert.deepEqual([...h.context.Campaign.profile().journal.owned],[0]);
  assert.equal(h.context.Campaign.profile().journal.totals[0],0);
});

test('an older cloud reset without a journal replaces stale local progress',async()=>{
  const remote={revision:2,reset:'new',data:JSON.stringify({sector:0,recruits:[],wins:[],legacySidious:false,bank:{credits:0,ranks:{},spent:{},paid:{}}})};
  const h=setup(remote);h.storage.set('outerrim.cloud.v2',JSON.stringify({uid:'one',reset:'old',data:'old',mission:''}));
  await h.context.cloudTest.load();await h.context.cloudTest.sync();
  assert.equal(h.context.Campaign.profile().journal.totals[0],0);
  assert.equal(h.elements.get('cloud-status').textContent,'Campaign synced.');
  assert.ok(JSON.parse(h.records[0].data).journal);
});

test('a failed cloud reset preserves the local campaign',async()=>{
  const h=setup(null,true);await h.context.cloudTest.load();await h.elements.get('clear-progress').onclick();
  assert.equal(h.context.Campaign.profile().journal.totals[0],100);
  assert.match(h.elements.get('cloud-status').textContent,/Could not finish clearing/);
});
