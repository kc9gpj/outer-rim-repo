const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
globalThis.Doctrine=require('../doctrines.js');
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
  context.Doctrine=globalThis.Doctrine;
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

test('inverse and endless settings follow the mission through guest rewards and cycle changes',async()=>{
  const h=peer(),run=h.context.run;
  Object.assign(run,{inverse:true,endless:true,cycle:2,t:1801,reaperTime:true,foundDoctrines:['niman']});
  const store=new Map();
  const campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,Doctrine:globalThis.Doctrine,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
  h.context.Campaign=campaign;
  h.socket.onmessage({data:JSON.stringify({type:'join',pilot:1,id:'mode-guest'})});
  const mate=h.context.Coop.other(),plain=new Galaxy.Survivor(1,0);
  assert.equal(mate.inverse,true);
  assert.equal(mate.endless,true);
  assert.equal(mate.cycle,2);
  assert.equal(mate.stats.luck,plain.stats.luck+.2);
  mate.earnCredits(10);
  assert.equal(mate.credits,30);
  const g=peer(true);
  await deliver(g,h.frame());
  assert.equal(g.context.run.inverse,true);
  assert.equal(g.context.run.endless,true);
  assert.equal(g.context.run.cycle,2);
  const reward=h.sent.at(-1).world.d.reward,p=campaign.profile();
  campaign.guestRewards(p,reward);
  assert.ok(campaign.profile().journal.inverseClears.includes(0));
  assert.ok(campaign.profile().journal.doctrines.includes('niman'));
  assert.equal(campaign.profile().journal.cycles[0],2);
  assert.equal(campaign.bank().credits,1030);
  run.cycle=3;run.t=3601;h.context.Coop.prepare(1/60);
  assert.equal(mate.cycle,3);
  const hp=mate.hp;mate.inv=0;mate.hurt(10);
  assert.equal(hp-mate.hp,15);
  h.tick(5100);await deliver(g,h.frame());
  assert.equal(g.context.run.cycle,3);
  campaign.guestRewards(p,h.sent.at(-1).world.d.reward);
  assert.equal(campaign.profile().journal.cycles[0],3);
  assert.equal(campaign.bank().credits,1030);
});

test('disconnecting unscales enemies waiting for their next life',()=>{
  const h=host(),run=h.context.run;
  const enemy=run.spawnUnit('SKELANGUE',true),base=enemy.maxHp;
  run.damage(enemy,base*10);
  assert.equal(run.returningEnemies.length,1);
  assert.equal(run.returningEnemies[0].enemy.maxHp,base*2);
  h.context.Coop.disconnect();
  const pending=run.returningEnemies[0].enemy;
  assert.equal(pending.hp,base);
  assert.equal(pending.maxHp,base);
  assert.equal(pending.coopScaled,false);
});

test('wingmate doctrines apply to their own equipment and damage without inheriting host doctrines',()=>{
  const h=peer(),run=h.context.run;
  run.setDoctrines(['shiiCho']);run.random=()=>0;
  h.socket.onmessage({data:JSON.stringify({type:'join',pilot:1,id:'doctrine-guest',doctrines:['niman','niman','missing']})});
  const mate=h.context.Coop.other();
  assert.deepEqual(Array.from(mate.doctrineSelection),['niman']);
  assert.ok(mate.stats.power>1);
  assert.equal(mate.skips,3);
  const enemy=run.spawnUnit('BAT1');
  enemy.hp=enemy.maxHp=1000;run.scaleEnemy(enemy,true);
  const hp=enemy.hp;
  mate.damage(enemy,10,0,0,'bolt');
  assert.equal(hp-enemy.hp,10);
  run.damage(enemy,10,0,0,'bolt');
  assert.equal(hp-enemy.hp,30);
  mate.redrawsLeft=1;mate.skips=1;
  h.socket.onleft();
  h.socket.onmessage({data:JSON.stringify({type:'join',pilot:1,id:'doctrine-guest',doctrines:['valor']})});
  assert.equal(h.context.Coop.other(),mate);
  assert.deepEqual(Array.from(mate.doctrineSelection),['niman']);
  assert.equal(mate.redrawsLeft,1);
  assert.equal(mate.skips,1);
});

test('joining sends owned doctrines and the guest reconstructs the host-approved selection',async()=>{
  const g=peer(true),context=g.context,store=new Map();
  const chosen=['niman','valor','twins','alchemy'];
  context.profile.journal.doctrines=globalThis.Doctrine.list.map(d=>d.id);
  context.profile.doctrines=[...chosen,'missing'];
  context.profile.recruits=[];
  context.Campaign.bank=()=>({ranks:{}});
  context.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  context.$=id=>context.document.getElementById(id);
  context.Coop.disconnect();context.Coop.join();g.socket.onopen();
  const request=g.sent.at(-1);
  assert.deepEqual(Array.from(request.doctrines),chosen);
  const h=peer();h.socket.onmessage({data:JSON.stringify(request)});
  assert.equal(h.context.Coop.other().doctrineSelection.length,3);
  await deliver(g,h.frame());
  assert.deepEqual(Array.from(context.run.doctrineSelection),chosen.slice(0,3));
  assert.equal(context.run.doctrine('pairs'),true);
  assert.equal(context.run.doctrine('season'),false);
  assert.equal(context.run.skips,3);
});

test('a guest with six doctrines carries the normal limit into a normal host',async()=>{
  const g=peer(true),context=g.context;
  context.profile.journal.doctrines=globalThis.Doctrine.list.slice(0,6).map(d=>d.id);
  context.profile.doctrines=context.profile.journal.doctrines.slice();
  context.profile.recruits=[];
  context.Campaign.bank=()=>({ranks:{}});
  context.sessionStorage={getItem:()=>null,setItem:()=>{}};
  context.$=id=>context.document.getElementById(id);
  context.Coop.disconnect();context.Coop.join();g.socket.onopen();
  const request=g.sent.at(-1);
  assert.deepEqual(Array.from(request.doctrineSlots),[2,3]);
  const h=peer();h.socket.onmessage({data:JSON.stringify(request)});
  assert.equal(h.context.Coop.other().doctrineSelection.length,2);
  const inverse=peer();inverse.context.run.inverse=true;inverse.socket.onmessage({data:JSON.stringify(request)});
  assert.equal(inverse.context.Coop.other().doctrineSelection.length,3);
});

test('the guest sees and records all credits earned since joining, not only personal reward credits',()=>{
  for(let attempt=0;attempt<2;attempt++){
    const h=host(),run=h.context.run,mate=h.context.Coop.other(),store=new Map();
    const campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,Doctrine:globalThis.Doctrine,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
    h.context.Campaign=campaign;
    run.earnCredits(2500);mate.earnCredits(2500);
    const view=CoopSync.decoder()(h.frame().world);
    assert.equal(view.reward.credits,5000);
    assert.equal(view.credits,5000);
    assert.equal(view.reward.evidence.credits,5000);
    const p=campaign.profile();
    campaign.guestRewards(p,view.reward);
    assert.equal(campaign.bank().credits,5000);
    assert.ok(campaign.profile().journal.eligible.includes(8));
  }
});

test('the guest HUD receives the shared XP pickup and level flash',async()=>{
  const h=host(),g=peer(true),run=h.context.run;
  run.t=12;run.collectXP(run.need);run.checkLevel();
  await deliver(g,h.frame());
  for(const key of ['pickupXP','lastPickup','levelAt'])assert.equal(g.context.run[key],run[key],key);
});

test('starting level choices arrive on join and stay ahead of shared levels',async()=>{
  for(const pilot of [15,20]){
    const h=peer(),g=peer(true),run=h.context.run;
    h.socket.onmessage({data:JSON.stringify({type:'join',pilot,id:'starter'})});
    const mate=h.context.Coop.other();
    for(const level of [2,3]){
      h.tick(110);await deliver(g,h.frame());
      assert.equal(g.context.run.mode,'choice');
      if(level===2)assert.equal(g.context.run.levelGoal,5);
      assert.equal(g.context.run.level,level);
      mate.choose(0);
      h.tick(110);await deliver(g,h.frame());
      assert.equal(g.context.run.mode,'play');
      assert.equal(g.context.run.level,level);
      run.level++;
    }
  }
});

test('a downed wingmate earns timed unlocks on the shared mission clock',()=>{
  const h=host(),run=h.context.run,mate=h.context.Coop.other();
  mate.downed=true;run.t=30;run.fast=true;
  h.context.Campaign.evidence=r=>({counts:[],time:r.stageTime});
  assert.equal(h.frame().world.d.reward.evidence.time,60);
});

test('a downed host keeps a completed sector if the wingmate leaves',()=>{
  for(const cleared of [false,true]){
    const h=host(),run=h.context.run;
    Object.assign(run,{endless:true,cycle:cleared?2:1,reaperTime:cleared});
    run.hurt(1000);
    assert.ok(run.downed);
    h.socket.onleft();
    assert.equal(run.mode,cleared?'won':'lost');
    assert.ok(!run.inquisitorCaught);
  }
});

test('final wing rewards include progress since the last periodic update',()=>{
  const h=host(),{run,Coop}=h.context;
  run.t=58;h.frame();
  run.t=61;run.kills=11;run.mode='paused';
  Coop.disconnect();
  const {evidence}=h.sent.at(-1).reward;
  assert.equal(evidence.time,61);
  assert.equal(evidence.counts[0],11);
});

test('co-op status clears on both result screens and returns during play',()=>{
  const {context:{run,Coop,document}}=host(),bar=document.getElementById('coop-status');
  for(const mode of ['won','lost']){
    run.mode='play';Coop.status('Spectating');
    assert.equal(bar.hidden,false);
    run.mode=mode;Coop.status('Spectating');
    assert.equal(bar.hidden,true);
    assert.equal(bar.textContent,'');
  }
});

test('pause hides the active crew label but keeps invitation feedback',()=>{
  const h=host(),{run,Coop,document}=h.context,bar=document.getElementById('coop-status');
  run.mode='paused';Coop.status('Crew');
  assert.equal(bar.hidden,true);
  Coop.disconnect();Coop.status('Invite ready');
  assert.equal(bar.hidden,false);
});

test('a successful room reconnect clears the closed room status',()=>{
  const h=peer(),{Coop,document,profile}=h.context,bar=document.getElementById('coop-status');
  profile.publicGame=true;
  Coop.disconnect();
  h.frame();
  const first=h.socket;
  first.onclose();
  assert.equal(bar.textContent,'Co-op room closed');
  assert.equal(bar.hidden,false);
  h.tick(15000);
  h.frame();
  assert.notEqual(h.socket,first);
  h.socket.onroom('a'.repeat(32)+'.'+'b'.repeat(32));
  assert.equal(bar.textContent,'');
  assert.equal(bar.hidden,true);
});

test('a successful room reconnect preserves a fresh status',()=>{
  const h=peer(),{Coop,document,profile}=h.context,bar=document.getElementById('coop-status');
  profile.publicGame=true;
  Coop.disconnect();
  h.frame();
  h.socket.onclose();
  Coop.status('Wingmate left · solo difficulty restored');
  h.tick(15000);
  h.frame();
  h.socket.onroom('a'.repeat(32)+'.'+'b'.repeat(32));
  assert.equal(bar.textContent,'Wingmate left · solo difficulty restored');
  assert.equal(bar.hidden,false);
});
