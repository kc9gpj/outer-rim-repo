const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
function tabs(){
  const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size}};
  const make=()=>vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage});
  return [make(),make()];
}
const evidence=kills=>({time:900,level:20,gear:{saber:1},counts:[kills,0,0,0,0,0]});
test('saving a stale preference preserves new unlocks and campaign totals',()=>{
  const [a,b]=tabs(),pa=a.profile(),pb=b.profile();
  a.record(pa,'one',0,evidence(5000));a.saveProfile(pa);
  pb.sound=false;b.saveProfile(pb);
  const saved=a.profile();
  assert.equal(saved.sound,false);assert.equal(saved.journal.totals[0],5000);
  assert.ok(saved.journal.maps.includes(1));assert.ok(saved.journal.draftUnlocks.includes('lightning'));
});
test('an Ahsoka Bacta unlock persists in the local profile',()=>{
  const [c]=tabs(),p=c.profile();
  const changed=c.record(p,'ahsoka-five-minutes',0,{pilot:4,time:300,level:10,gear:{},counts:[0,0,0,0,0,0]});
  assert.equal(changed,true);assert.equal(c.saveProfile(p),true);
  assert.ok(c.profile().journal.draftUnlocks.includes('bacta'));
});
test('concurrent missions add new counts while overlapping checkpoints count once',()=>{
  const [a,b]=tabs(),pa=a.profile(),pb=b.profile();
  a.record(pa,'shared',0,evidence(10));b.record(pb,'shared',0,evidence(15));
  a.saveProfile(pa);b.saveProfile(pb);assert.equal(a.profile().journal.totals[0],15);
  a.record(pa,'unique-a',0,evidence(7));b.record(pb,'unique-b',0,evidence(9));
  a.saveProfile(pa);b.saveProfile(pb);assert.equal(a.profile().journal.totals[0],31);
  b.saveProfile(pb);a.saveProfile(pa);assert.equal(a.profile().journal.totals[0],31);
});
test('stale tabs do not resurrect progress after a reset',()=>{
  const [a,b]=tabs(),pa=a.profile(),pb=b.profile();
  a.record(pa,'before',0,evidence(5000));a.saveProfile(pa);
  b.clearProgress();pb.music=false;b.saveProfile(pb);a.saveProfile(pa);
  assert.equal(a.profile().journal.totals[0],0);assert.deepEqual([...a.profile().journal.maps],[0,6]);
});
test('merged mission history stays capped without reintroducing stale entries',()=>{
  const [a,b]=tabs(),pa=a.profile();
  for(let i=0;i<48;i++)a.record(pa,'old-'+i,0,evidence(1));a.saveProfile(pa);
  const stale=b.profile();
  for(let i=0;i<48;i++)a.record(pa,'new-'+i,0,evidence(1));a.saveProfile(pa);
  b.saveProfile(stale);const j=a.profile().journal;
  assert.equal(Object.keys(j.missions).length,48);assert.ok(!Object.hasOwn(j.missions,'old-0'));assert.equal(j.totals[0],96);
});
test('a cloud-restored profile rebases its counters before earning more progress',()=>{
  const [a]=tabs(),p=a.profile(),remote=a.freshProgress();
  remote.journal.totals[0]=10000;remote.journal.missions.recent=[10,0,0,0,0,0];
  a.restoreProgress(remote);Object.assign(p,a.profile());
  a.record(p,'new',0,evidence(3));a.saveProfile(p);
  assert.equal(a.profile().journal.totals[0],10003);
});
test('a stale four-counter mission preserves newer supply counters',()=>{
  const [a,b]=tabs(),pa=a.profile();
  a.record(pa,'shared',0,{counts:[10,0,0,0]});a.saveProfile(pa);
  const pb=b.profile();
  a.record(pa,'shared',0,{counts:[10,0,0,0,20,5]});a.saveProfile(pa);b.saveProfile(pb);
  const current=a.profile();
  assert.deepEqual([...current.journal.missions.shared],[10,0,0,0,20,5]);
  a.record(current,'shared',0,{counts:[10,0,0,0,20,5]});a.saveProfile(current);
  assert.equal(a.profile().journal.totals[4],20);assert.equal(a.profile().journal.totals[5],5);
});

test("Luke's unlock shows saved campaign kills until he can be recruited",()=>{
  const [a,b]=tabs(),p=a.profile();
  assert.equal(a.unlockHint(1,p),"0 / 100,000 enemies defeated");
  a.record(p,"first",0,evidence(99999));a.saveProfile(p);
  const saved=b.profile();
  assert.equal(b.unlockHint(1,saved),"99,999 / 100,000 enemies defeated");
  b.record(saved,"second",0,evidence(1));
  assert.equal(b.unlockHint(1,saved),"Recruit · 500 credits");
});

test('play time totals across tabs and cloud restore replaces the local baseline',()=>{
  const [a,b]=tabs();
  a.savePlayTime(1000);b.savePlayTime(2000);
  assert.equal(a.progress().playTime,3000);assert.equal(b.playTime(),3000);
  const remote=a.freshProgress();remote.playTime=9000;
  a.restoreProgress(remote);
  assert.equal(a.playTime(0),9000);assert.equal(b.playTime(0),9000);
  b.savePlayTime(1000);assert.equal(a.progress().playTime,10000);
  a.clearProgress();assert.equal(a.playTime(),0);
});

test('a cloud restore resets the live app timer before more active time accrues',()=>{
  const target=new EventTarget(),elements=new Map(),data=new Map();let now=10000;
  const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size}};
  const context=vm.createContext({Galaxy,localStorage,Event,dispatchEvent:e=>target.dispatchEvent(e),window:{addEventListener:(...args)=>target.addEventListener(...args)},performance:{now:()=>now},document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}}});
  vm.runInContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8'),context);
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8').split('let savedMission=')[0];
  vm.runInContext(app+'sessionMs=5000;lastTimeSave=5000;activeSince=now=10000;',context);
  vm.runInContext('const cloudProgress=Campaign.freshProgress();cloudProgress.playTime=60000;Campaign.restoreProgress(cloudProgress)',context);
  assert.equal(elements.get('play-time').textContent,'1m 00s');
  now=12000;
  vm.runInContext('trackPlayTime(false);showPlayTime()',context);
  assert.equal(elements.get('play-time').textContent,'1m 02s');
  assert.equal(vm.runInContext('Campaign.progress().playTime',context),62000);
});

test('ending a mission preserves a different tab’s checkpoint',()=>{
  const [a,b]=tabs(),run=new Galaxy.Survivor(0,0);
  run.missionId='second';run.mode='paused';
  assert.ok(b.checkpoint(run));
  assert.ok(a.clear('first'));
  assert.equal(b.restore()?.missionId,'second');
  assert.ok(b.clear('second'));
  assert.equal(a.restore(),null);
});

test('an idle menu tracks checkpoint creation and removal in another tab',()=>{
  const [a,b]=tabs(),app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  let change,visible;
  const context=vm.createContext({Campaign:b,run:null,window:{addEventListener:(name,fn)=>{if(name==='storage')change=fn}}});
  context.select=()=>{visible=vm.runInContext('savedMission?.missionId',context)};
  vm.runInContext(app.slice(app.indexOf('let savedMission='),app.indexOf('let pilot=profile.pilot')),context);
  const run=new Galaxy.Survivor(0,0);run.missionId='shared';
  a.checkpoint(run);change({key:'outerrim.mission.v2'});
  assert.equal(visible,'shared');
  a.clear();change({key:'outerrim.mission.v2'});
  assert.equal(visible,undefined);
});
