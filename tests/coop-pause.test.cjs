const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const CoopSync=require('../coop-sync.js');
const crypto=require('node:crypto').webcrypto;

function peer(guest=false){
  let now=1000,serial=0,socket;
  const timers=new Map(),sent=[],elements=new Map();
  class Connection{
    constructor(){socket=this;this.bufferedAmount=0}
    send(value){sent.push(JSON.parse(value))}
    list(){return Promise.resolve()}
    close(){}
    fail(){this.failed=true}
  }
  const context=vm.createContext({FirebaseGame:{Connection},Galaxy,Run:Galaxy.Run,CoopSync,crypto,URL,URLSearchParams,Uint8Array,Uint32Array,Event,JSON,performance:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(++serial,{fn,end:now+ms});return serial},clearTimeout:id=>timers.delete(id),location:{hash:guest?'#join=test':'',href:'https://example.test/',protocol:'https:'},window:{addEventListener(){},dispatchEvent(){}},document:{getElementById:id=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:''});return elements.get(id)}},run:new Galaxy.Survivor(0,0),world:0,pilot:0,pilots:Galaxy.pilots,testing:false,profile:{publicGame:false,journal:{}},Campaign:{evidence:r=>({counts:[r.kills,0,0,0,0]}),guestRewards(){}},screen:'',keys:new Set(),stick:null,kitKey:'',lastVitals:'',setSeismicQuiet(){},showingChest(){return !!context.run.chestReveals?.length&&!['paused','won','lost'].includes(context.run.mode)},sound:false,audio:null,hud(){},dialog(){},TerrainArt:{prepare(){}},MenuMusic:{stop(){}},resize(){}});
  vm.runInContext(fs.readFileSync(require.resolve('../coop.js'),'utf8')+';globalThis.Coop=Coop',context);
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const chest=app.indexOf('function showingChest(){');
  vm.runInContext(app.slice(chest,app.indexOf('\n',chest)),context);
  context.Coop.invite();
  return {context,sent,timers,get socket(){return socket},tick(ms){now+=ms;for(const [id,timer] of [...timers])if(timer.end<=now){timers.delete(id);timer.fn()}},frame(){context.Coop.snapshot(now);return sent.at(-1)}};
}

async function deliver(peer,frame){
  peer.socket.onmessage({data:JSON.stringify(frame)});
  await new Promise(setImmediate);
  assert.ok(!peer.socket.failed,'guest rejected frame');
}

function host(){
  const h=peer();
  h.socket.onmessage({data:JSON.stringify({type:'join',pilot:1,id:'pause-guest',relativeMotion:true})});
  return h;
}

test('host pause overrides guest rewards, freezes input and timer, then restores the pending reward',async()=>{
  for(const chest of [false,true]){
    const h=host(),mate=h.context.Coop.other(),decode=CoopSync.decoder();
    if(!chest)mate.roll();
    if(chest)mate.chestReveals=[[{id:'saber',rank:2}]];
    const original=JSON.stringify({cards:mate.cards,gear:mate.gear,chest:mate.chestReveals});
    const g=peer(true);await deliver(g,h.frame());h.tick(4000);
    h.context.run.mode='paused';const paused=h.frame();
    const state=decode(paused.world);assert.equal(state.mode,'paused');
    assert.equal(paused.seconds,11);
    for(const type of ['pick','chest','redraw'])h.socket.onmessage({data:JSON.stringify({type,round:paused.round,mission:paused.mission,index:0})});
    assert.equal(JSON.stringify({cards:mate.cards,gear:mate.gear,chest:mate.chestReveals}),original);
    h.tick(30000);const stillPaused=h.frame();
    assert.equal(stillPaused.seconds,11);
    assert.equal(JSON.stringify({cards:mate.cards,gear:mate.gear,chest:mate.chestReveals}),original);
    await deliver(g,paused);
    assert.equal(g.context.run.mode,'paused');assert.equal(g.context.showingChest(),false);
    const before=[g.context.run.x,g.context.run.y,g.context.run.t];
    g.context.keys.add('d');g.context.Coop.guestInput(5000,null,.1);
    assert.deepEqual([g.context.run.x,g.context.run.y,g.context.run.t],before);
    h.context.run.mode='play';h.tick(110);const resumed=h.frame();
    await deliver(g,resumed);
    assert.equal(g.context.run.mode,chest?'play':'choice');assert.equal(g.context.showingChest(),chest);
    h.tick(10000);h.frame();
    if(chest)assert.equal(mate.chestReveals.length,1);
    else assert.equal(mate.mode,'choice');
    h.tick(1000);
    if(chest)assert.equal(mate.chestReveals.length,0);
    else assert.notEqual(mate.mode,'choice');
  }
});

test('ordinary host pause and resume sync to a moving guest',async()=>{
  const h=host(),g=peer(true);
  await deliver(g,h.frame());
  h.context.run.mode='paused';h.tick(110);
  await deliver(g,h.frame());
  assert.equal(g.context.run.mode,'paused');
  h.context.run.mode='play';h.tick(110);
  await deliver(g,h.frame());
  assert.equal(g.context.run.mode,'play');
  const x=g.context.run.x;g.context.keys.add('d');g.context.Coop.guestInput(1500,null,.1);
  assert.ok(g.context.run.x>x);
});
