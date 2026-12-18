const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
globalThis.Doctrine=require('../doctrines.js');
const Galaxy=require('../engine.js');

function appMerchant(){
  let pauses=0;
  const context=vm.createContext({run:null,Coop:{guest:false,watchedReward:()=>false},showingChest:()=>false,pause:()=>pauses++});
  const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const start=source.indexOf('function merchantLocation(');
  const end=source.indexOf('\nfunction drawMerchant(',start);
  const functions=vm.runInContext(source.slice(start,end)+';({merchantLocation,merchantInReach,openMerchantOnContact})',context);
  return {context,functions,pauses:()=>pauses};
}

function campaign(block=()=>false){
  const store=new Map();
  const context=vm.createContext({Galaxy,document:{getElementById:()=>({textContent:''})},localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>{if(block(key))throw Error('quota');store.set(key,value)}}});
  return vm.runInContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',context);
}

test('Kamino merchant is placed near spawn and opens when approached',()=>{
  const app=appMerchant(),run={survivor:true,world:10,openGround:position=>position,x:0,y:-65,mode:'play'};
  run.merchantPosition=app.functions.merchantLocation(run);
  assert.deepEqual(JSON.parse(JSON.stringify(run.merchantPosition)),{x:0,y:-96});
  app.context.run=run;
  assert.equal(app.functions.merchantInReach(run),true);
  assert.equal(app.functions.openMerchantOnContact(),true);
  assert.equal(run.merchantVisited,true);
  assert.equal(app.pauses(),1);
  assert.equal(app.functions.openMerchantOnContact(),false);
});

test('merchant contact is once per run and does not interrupt other play',()=>{
  const {functions}=appMerchant();
  const near={survivor:true,world:10,mode:'play',x:0,y:0,merchantPosition:{x:0,y:0}};
  assert.equal(functions.merchantInReach(near,true),false);
  assert.equal(functions.merchantInReach({...near,mode:'paused'},false),false);
  assert.equal(functions.merchantInReach({...near,merchantVisited:true},false),false);
  assert.equal(functions.merchantInReach({...near,merchantClosed:true},false),false);
  assert.equal(functions.merchantLocation({...near,world:2}),null);
  assert.deepEqual(JSON.parse(JSON.stringify(functions.merchantLocation({...near,world:2,openGround:position=>position},true))),{x:0,y:-96});
});

test('transponder merchant is not inside Star Forge spawn contact range',()=>{
  const {functions}=appMerchant(),run=new Galaxy.Survivor(0,14,()=>.5);
  const position=functions.merchantLocation(run,true);
  assert.ok(Math.hypot(position.x-run.x,position.y-run.y)>=38);
  assert.equal(functions.merchantInReach({...run,merchantPosition:position,mode:'play'}),false);
});

test('blocked merchant contact does not consume the once-per-run visit',()=>{
  const app=appMerchant(),run={survivor:true,world:10,mode:'play',x:0,y:-96,merchantPosition:{x:0,y:-96}};
  app.context.run=run;app.context.showingChest=()=>true;
  assert.equal(app.functions.openMerchantOnContact(),false);
  assert.equal(run.merchantVisited,undefined);
  assert.equal(app.pauses(),0);
});

test('merchant purchases require opening the Kamino vendor, while the transponder still enables other sectors',()=>{
  const c=campaign(),run={survivor:true,mode:'paused',world:10,x:0,y:-96,merchantPosition:{x:0,y:-96}};
  assert.equal(c.merchantOpen(run,{transponder:false}),false);
  run.merchantVisited=true;assert.equal(c.merchantOpen(run,{transponder:false}),true);
  run.merchantClosed=true;assert.equal(c.merchantOpen(run,{transponder:false}),false);
  Object.assign(run,{world:2,x:0,y:0,merchantPosition:{x:0,y:0},merchantVisited:false,merchantClosed:false});
  assert.equal(c.merchantOpen(run,{transponder:false}),false);
  assert.equal(c.merchantOpen(run,{transponder:true}),false);
  run.merchantVisited=true;
  assert.equal(c.merchantOpen(run,{transponder:true}),true);
});

test('the paid transponder receipt recovers its relic and final route after a failed profile write',()=>{
  for(let attempt=0;attempt<2;attempt++){
    let blocked=false;
    const c=campaign(key=>blocked&&key==='outerrim.campaign.v2'),p=c.profile();
    p.journal.relics=[0,1,2,3,4,5,7,8,9,10];
    assert.equal(c.saveProfile(p),true);
    assert.equal(c.settle({missionId:'transponder-funds',credits:10000}),true);
    blocked=true;
    c.buyTransponder(p);
    blocked=false;
    assert.equal(c.bank().transponder,true);
    assert.equal(c.bank().credits,0);
    const restored=c.profile();
    assert.ok(restored.journal.relics.includes(6));
    assert.ok(restored.journal.maps.includes(13));
    assert.equal(c.buyTransponder(restored),false);
    assert.equal(c.bank().credits,0);
  }
});

test('buying a merchant weapon refreshes Niman stats without restoring spent draft resources',()=>{
  const c=campaign(),run=new Galaxy.Survivor(0,10);
  c.settle({missionId:'merchant-funds',credits:1000});
  Object.assign(run,{mode:'paused',missionId:'merchant-mission',merchantVisited:true,x:0,y:-96,merchantPosition:{x:0,y:-96}});
  run.setDoctrines(['niman']);
  run.skips=1;run.banishes=0;run.redrawsLeft=0;run.hp=57;
  assert.equal(run.stats.power,2);
  assert.equal(c.merchantWeapon(run,'disc'),true);
  assert.equal(run.stats.power,1.8);
  assert.ok(Math.abs(run.stats.cooldown-.68)<1e-12);
  assert.equal(run.hp,57);
  assert.deepEqual([run.skips,run.banishes,run.redrawsLeft],[1,0,0]);
});

test('recovering a paid merchant weapon into an older checkpoint refreshes its derived stats before play',()=>{
  const c=campaign(),run=new Galaxy.Survivor(0,10),elements=new Map();
  c.settle({missionId:'merchant-funds',credits:1000});
  Object.assign(run,{mode:'paused',missionId:'merchant-mission',merchantVisited:true,x:0,y:-96,merchantPosition:{x:0,y:-96}});
  run.setDoctrines(['niman']);run.skips=1;
  assert.ok(c.checkpoint(run));
  assert.ok(c.merchantWeapon(run,'disc'));
  const restored=c.restore();
  assert.equal(restored.gear.disc,undefined);
  const $=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)};
  const context=vm.createContext({Galaxy,worlds:Galaxy.worlds,Campaign:c,profile:c.profile(),testing:false,world:10,pilot:0,performance:{now:()=>0},resolutionMode:"auto",LOW_QUALITY_START:.5,MenuMusic:{stop(){}},SectorMusic:{stop(){}},TerrainArt:{prepare(){}},document:{},keys:new Set(),$,stopInquisitorOutro(){},unlockAudio(){},merchantLocation:()=>({x:0,y:-96}),resize(){},hud(){},dialog(){},menuCue(){},syncCampaign(){},restored});
  const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(source.slice(source.indexOf('function start(restored='),source.indexOf('$("launch").onclick='))+';start(restored)',context);
  assert.equal(context.run.gear.disc,1);
  assert.equal(context.run.merchantClosed,true);
  assert.equal(context.run.stats.power,1.8);
  assert.equal(context.run.skips,1);
  assert.equal(c.bank().credits,0);
});
