const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const campaignSource=fs.readFileSync(require.resolve('../campaign.js'),'utf8');
const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');

function campaign(){
  const storage=new Map();
  const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key),key:i=>[...storage.keys()][i],get length(){return storage.size}};
  return vm.runInNewContext(campaignSource+';Campaign',{Galaxy,localStorage,Event});
}

function appFunction(name){
  const start=appSource.indexOf(`function ${name}(`);
  assert.notEqual(start,-1,name+' exists');
  const lineEnd=appSource.indexOf('\n',start),firstClose=appSource.indexOf('}',start);
  if(firstClose<lineEnd)return appSource.slice(start,firstClose+1);
  const end=appSource.indexOf('\n}',start);
  assert.notEqual(end,-1,name+' closes');
  return appSource.slice(start,end+2);
}

test('unlock snapshots identify new gear, operatives, sectors, relics and shop ranks',()=>{
  const Campaign=campaign(),snapshot=vm.runInNewContext(appFunction('unlockSnapshot')+';unlockSnapshot',{
    Campaign,gear:Galaxy.gear,pilots:Galaxy.pilots,worlds:Galaxy.worlds
  });
  const p=Campaign.freshProgress(),before=snapshot(p);
  p.journal.draftUnlocks=['bacta'];
  p.journal.eligible.push(11);
  p.journal.maps.push(1);
  p.journal.relics.push(0);
  p.journal.shopHonors=['redraw'];
  p.journal.vaultUnlocked=true;
  const current=snapshot(p),diff=vm.runInNewContext(appFunction('newUnlocks')+';newUnlocks'),added=diff(before,current);
  assert.ok(added.includes(Galaxy.gear.bacta[0]));
  assert.ok(added.includes(Galaxy.pilots[11].name+' available'));
  assert.ok(added.includes(Galaxy.worlds[1][0]+' sector'));
  assert.ok(added.includes(Campaign.relicNames[0]+' recovered'));
  assert.ok(added.includes('Tactical redraw unlocked'));
  assert.ok(added.includes('Sith Vault unlocked'));
  assert.equal(diff(current,current).length,0);
});

test('the mission campaign sync persists a newly earned Ahsoka unlock locally',()=>{
  const Campaign=campaign(),profile=Campaign.profile(),run=new Galaxy.Survivor(4,0,()=>.5);
  run.missionId='ahsoka-bacta';run.mode='play';run.t=300;run.stageTime=300;run.level=10;
  const context=vm.createContext({Campaign,profile,run,testing:false,finished:false,Coop:{guest:false},world:0,window:{dispatchEvent(){}},Event});
  const sync=vm.runInContext(appFunction('syncCampaign')+';syncCampaign',context);
  sync(true);
  assert.ok(Campaign.profile().journal.draftUnlocks.includes('bacta'));
});

test('achievement toast announces a saved unlock in the accessible corner notice',()=>{
  const attrs={},classes=new Set(),node={id:'',className:'',textContent:'',hidden:true,setAttribute:(key,value)=>attrs[key]=value,classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)}};
  let attached=false;
  const document={createElement:()=>node,body:{append(){attached=true}}};
  const context=vm.createContext({document,$:id=>id==='achievement-toast'&&attached?node:null,setTimeout:()=>1,clearTimeout(){}});
  const show=vm.runInContext('let unlockToastTimer=0,unlockToastHideTimer=0;'+appFunction('showUnlockToast')+';showUnlockToast',context);
  show(['Bacta Pump']);
  assert.equal(node.textContent,'UNLOCKED · Bacta Pump');
  assert.equal(attrs.role,'status');assert.equal(attrs['aria-live'],'polite');
  assert.equal(classes.has('visible'),true);assert.equal(node.hidden,false);
});

test('a successfully saved unlock change drives the corner notification',async()=>{
  const storage=new Map(),listeners=new Map(),node={id:'',className:'',textContent:'',hidden:true,attributes:{},classList:{add(){},remove(){}},setAttribute(key,value){this.attributes[key]=value}};
  let attached=false;
  const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key),key:i=>[...storage.keys()][i],get length(){return storage.size}};
  const Campaign=vm.runInNewContext(campaignSource+';Campaign',{Galaxy,localStorage,Event,dispatchEvent:event=>listeners.get(event.type)?.(event)});
  const profile=Campaign.profile(),document={createElement:()=>node,body:{append(){attached=true}}};
  const context=vm.createContext({Campaign,profile,pilots:Galaxy.pilots,worlds:Galaxy.worlds,gear:Galaxy.gear,document,$:id=>id==='achievement-toast'&&attached?node:null,window:{addEventListener:(type,handler)=>listeners.set(type,handler)},setTimeout:()=>1,clearTimeout(){}});
  const appStart=appSource.slice(appSource.indexOf('function unlockSnapshot('),appSource.indexOf('let sessionMs='));
  vm.runInContext(appStart,context);
  Campaign.record(profile,'ahsoka-five-minutes',0,{pilot:4,time:300,level:10,gear:{},counts:[0,0,0,0,0,0]});
  assert.equal(Campaign.saveProfile(profile),true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(node.textContent,/NEW UNLOCKS/);
  assert.ok(node.textContent.toLowerCase().includes(Galaxy.gear.bacta[0].toLowerCase()));
  assert.ok(Campaign.profile().journal.draftUnlocks.includes('bacta'));
});
