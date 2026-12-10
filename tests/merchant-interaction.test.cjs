const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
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

function campaign(){
  const store=new Map();
  const context=vm.createContext({Galaxy,localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)}});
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
