const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {encoder,decoder}=require("../coop-sync.js");

test("guest reconstructs motion, removals, enemy tells and effect expiry over ordered frames",()=>{
  const encode=encoder(),decode=decoder();
  const boss={id:3,x:0,y:0,hp:300,maxHp:1000,rank:2,action:"charge",aim:.5,frozen:2,stasisUntil:2,reaper:true,species:"Imperial Inquisitor"};
  const spark={k:"spark",heavy:true,life:.4,x:3,y:4};
  const state={t:0,enemies:[boss],fx:[spark]};
  const frame=()=>decode(JSON.parse(JSON.stringify(encode(state))));
  const guestBoss=frame().enemies[0];
  assert.equal(guestBoss.hp,300);
  assert.equal(guestBoss.stasisUntil,2);
  assert.equal(guestBoss.reaper,true);
  assert.equal(guestBoss.species,"Imperial Inquisitor");
  state.t=.1;boss.x=10;spark.life=.3;frame();
  state.t=.2;boss.x=20;spark.life=.2;delete boss.action;
  const diff=encode(state);
  assert.equal(diff.m,undefined);
  assert.equal(diff.f,undefined);
  assert.equal(diff.u,undefined);
  const view=decode(diff);
  assert.equal(view.enemies[0].x,20);
  assert.equal(view.enemies[0].action,undefined);
  assert.ok(Math.abs(view.fx[0].life-.2)<.001);
  state.enemies=[];state.fx=[];
  const empty=frame();
  assert.equal(empty.enemies.length,0);
  assert.equal(empty.fx.length,0);
});

test("guest renders clustered impacts once and derives ordinary enemy facing from motion",()=>{
  const encode=encoder(),decode=decoder(),foe={id:1,x:0,y:0,facingLeft:false};
  const state={t:0,enemies:[foe],fx:[{k:"spark",x:10,y:10},{k:"spark",x:11,y:12}]};
  const first=encode(state);
  assert.equal(first.h.length,1);
  assert.equal(decode(first).fx.length,1);
  state.t=.1;foe.x=-30;foe.hit=.15;foe.facingLeft=true;
  const next=encode(state);
  assert.equal(next.h,undefined);
  assert.equal(next.c,undefined);
  assert.equal(decode(next).enemies[0].facingLeft,true);
  state.t=.3;
  assert.equal(decode(encode(state)).fx.length,0);
});

test("crystals send changes individually and linear shots move locally until the host removes them",()=>{
  const encode=encoder(),decode=decoder();
  const gem={x:12,y:27,v:.5},chest={x:5,y:8,v:-1};
  const shot={k:"caster",x:20,y:30,vx:100,vy:-20,size:1,life:1,evolved:true};
  const state={t:0,enemies:[],fx:[],drops:[gem,chest],shots:[shot]};
  let view=decode(encode(state));
  assert.equal(view.drops.length,2);
  state.t=.2;shot.x+=20;shot.y-=4;shot.life-=.2;
  const steady=encode(state);
  assert.deepEqual(Object.keys(steady.d),["t"]);
  assert.equal(steady.b,undefined);assert.equal(steady.g,undefined);
  view=decode(steady);
  assert.deepEqual([view.shots[0].x,view.shots[0].y],[40,26]);
  gem.x=30;gem.pull=true;state.drops=[gem];state.shots=[];
  view=decode(encode(state));
  assert.equal(view.drops.length,1);assert.equal(view.drops[0].x,30);assert.ok(view.drops[0].pull);
  assert.equal(view.shots.length,0);
  state.drops=[];assert.equal(decode(encode(state)).drops.length,0);
});

test("predicted projectiles correct their flight after a host-side bounce without duplicating the shot",()=>{
  const {Survivor}=require("../engine.js");
  for(const id of ["disc","booma","bolt"]){
    const run=new Survivor(3,0,()=>.5);run.gear={};run.wallAt=()=>0;run.setViewport(200,200);
    if(id==="bolt")run.doctrine=effect=>effect==="bounce";
    const shot={reference:true,id,k:"bolt",x:95,y:0,vx:100,vy:0,life:3,max:3,size:1,radius:1,pierce:999,damage:1,hit:new Set()};
    run.shots=[shot];
    const encode=encoder(),decode=decoder(),state=()=>({t:run.t,enemies:[],fx:[],shots:run.shots});
    const first=encode(state());decode(first);
    run.t=.1;run.advanceWeapons(.1);
    assert.equal(shot.vx,-100,id+" did not bounce");
    const bounced=encode(state()),view=decode(bounced);
    assert.equal(view.shots.length,1);
    assert.equal(view.shots[0].vx,shot.vx);
    assert.equal(view.shots[0].x,Math.round(shot.x));
    assert.equal(bounced.b[0][0],first.b[0][0]);
    run.t=.2;run.advanceWeapons(.1);
    const steady=encode(state()),next=decode(steady);
    assert.equal(steady.b,undefined);
    assert.equal(next.shots[0].x,Math.round(shot.x));
    run.shots=[];run.t=.3;
    assert.equal(decode(encode(state())).shots.length,0);
  }
});

test("co-op frame compression round trips large updates and leaves small updates readable",async()=>{
  const {pack,unpack}=require("../coop-sync.js");
  const small='{"type":"frame"}';
  assert.equal(await pack(small),small);
  assert.equal(await unpack(small),small);
  const text=JSON.stringify({type:"frame",world:{notice:"Co-op · 援軍",m:Array.from({length:5000},(_,i)=>i%17)}});
  const packed=await pack(text);
  assert.equal(packed[0],"~");
  assert.equal(await unpack(packed),text);
  const binary=await pack(text,true);
  assert.ok(binary instanceof ArrayBuffer);
  assert.ok(binary.byteLength<packed.length);
  assert.equal(await unpack(binary),text);
});

test("co-op frames carry the Inquisitor finale marker to the guest",()=>{
  const source=fs.readFileSync(require.resolve("../coop.js"),"utf8");
  assert.match(source,/state\.inquisitorCaught=run\.inquisitorCaught===true/);
  const encode=encoder(),decode=decoder();
  const state={t:0,enemies:[],fx:[],mode:"won",inquisitorCaught:true};
  assert.equal(decode(encode(state)).inquisitorCaught,true);
});

test("relative motion reproduces absolute updates through direction changes and enemy re-entry",()=>{
  const absolute=encoder(),relative=encoder(),oldView=decoder(),newView=decoder();
  const actors=[{id:19,x:1010,y:30},{id:4,x:-1140,y:503,rank:1}];
  for(let i=0;i<40;i++){
    for(const [n,actor] of actors.entries()){
      actor.x+=i%8<4?15+n:-20-n;
      actor.y+=i%5<2?-11:16;
    }
    const state={t:i/9,enemies:i%7===2?[actors[1]]:actors,fx:[]};
    const packet=relative(state,true);
    if(i===1)assert.ok(packet.v.length);
    assert.deepEqual(newView(packet),oldView(absolute(state)));
  }
});

test("a surviving troop flashes once on the guest even if the hit ended between snapshots",()=>{
  const encode=encoder(),decode=decoder();
  const e={id:4,x:0,y:0,rank:0,hp:20,maxHp:20};
  const state={t:0,enemies:[e],fx:[]};
  decode(encode(state));
  e.lastHitAt=.01;e.hp=15;state.t=.2;
  const packet=encode(state);
  assert.deepEqual(packet.struck,[4]);
  assert.equal(decode(packet).enemies[0].hit,.32-.2);
  state.t=.4;
  const next=encode(state);
  assert.equal(next.struck,undefined);
  assert.equal(decode(next).enemies[0].hit,0);
});

test("a guest joining or receiving a second ion freeze keeps the host's original freeze time",()=>{
  const {Survivor}=require("../engine.js"),run=new Survivor(8,1,()=>0);
  const walker=run.spawnUnit("BAT1");
  Object.assign(walker,{walker:"atat",freezeRes:0});
  const encode=encoder(),decode=decoder();
  const state=()=>({t:run.t,enemies:[walker],fx:[]});
  const frame=()=>decode(encode(state())).enemies[0];
  run.t=3.25;run.takeSupply("stun");assert.equal(frame().frozenAt,3.25);
  run.t=6;run.takeSupply("stun");
  const late=decoder()(encoder()(state())).enemies[0];
  assert.equal(late.walker,"atat");assert.equal(late.frozenAt,3.25);
  assert.equal(frame().frozen,16);
  run.t=17;run.takeSupply("stun");assert.equal(frame().frozenAt,17);
});

test("snapshot culling follows the guest camera while keeping distant loot, bosses and wing effects",()=>{
  const encode=encoder(),decode=decoder();
  const foe={id:3,x:600,y:0,rank:0},boss={id:4,x:610,y:0,rank:1};
  const gem={x:630,y:0,v:2},chest={x:650,y:0,v:-1},laser={k:"beam",x:900,y:0,life:1};
  const state={t:0,enemies:[foe,boss],drops:[gem,chest],fx:[],shots:[]};
  const wing={fx:[laser,{k:"spark",x:620,y:0,life:.4}],shots:[{k:"saber",x:622,y:3}]};
  let center=0;
  const frame=()=>decode(encode(state,true,e=>Math.abs(e.x-center)<100,wing));
  let view=frame();
  assert.deepEqual(view.enemies.map(e=>e.id),[4]);
  assert.deepEqual(view.drops,[chest]);
  assert.deepEqual(view.fx.map(f=>f.k),["beam"]);
  assert.equal(view.shots[0].k,"saber");
  center=615;state.t=.2;view=frame();
  assert.deepEqual(view.enemies.map(e=>e.id),[4,3]);
  assert.equal(view.drops.length,2);assert.ok(view.fx.some(f=>f.k==="spark"));
});

test("metadata deltas handle role changes and in-place mutation without changing an earlier frame",()=>{
  const encode=encoder(),decode=decoder(),foe={id:1,x:0,y:0,rank:0,species:"Wampa",hp:8};
  const s={t:0,enemies:[foe],fx:[],notice:"[]"};
  const first=encode(s);decode(first);
  foe.rank=1;foe.hp=5;foe.frozen=3.02;s.t=.2;s.notice=[];
  let actor=decode(encode(s)).enemies[0];
  assert.equal(actor.species,"Wampa");assert.equal(actor.hp,5);
  assert.equal(first.a[0][3].rank,0);assert.equal(first.a[0][3].hp,1);
  foe.rank=0;delete foe.frozen;s.t=.4;s.notice="[]";
  const frame=encode(s);actor=decode(frame).enemies[0];
  assert.equal(frame.d.notice,"[]");assert.equal(actor.species,undefined);
  assert.equal(actor.frozen,undefined);assert.equal(actor.hp,1);
});

test("final scorecards retain exact damage totals and weapon breakdowns across the wire",()=>{
  for(const damage of [50122.49999999999,999.499]){
    const encode=encoder(),decode=decoder(),row={kills:20,damage,bosses:1,revives:0,weapons:{saber:damage}};
    const state={t:10,enemies:[],fx:[],mode:'won',scorecard:{'P1/0':row}};
    const packet=JSON.parse(JSON.stringify(encode(state))),view=decode(packet).scorecard['P1/0'];
    assert.equal(view.damage,damage);
    assert.equal(view.weapons.saber,damage);
    assert.equal(Math.round(view.damage),Math.round(damage));
    row.damage+=.00001;row.weapons.saber+=.00001;state.t+=.1;
    const next=decode(JSON.parse(JSON.stringify(encode(state)))).scorecard['P1/0'];
    assert.equal(next.damage,row.damage);
    assert.equal(next.weapons.saber,row.weapons.saber);
  }
});

test("guests see the same red contact rings as the host",()=>{
  const {Survivor}=require("../engine.js");
  const run=new Survivor(),encode=encoder(),decode=decoder();
  for(const id of ["BOSS_XLDEATH","SKETAMARI","BAT1"])run.spawnUnit(id,true);
  const frame=()=>decode(JSON.parse(JSON.stringify(encode({t:run.t,enemies:run.enemies}))));
  const view=frame();
  for(const [i,enemy] of run.enemies.entries()){
    const guest=view.enemies[i];
    if(enemy.contact<40){assert.equal(guest.refID,undefined);continue}
    assert.equal(guest.refID,enemy.refID);
    assert.equal(guest.contact,enemy.contact);
    assert.ok(Math.abs(guest.bodyR-enemy.bodyR)<.01);
  }
  run.enemies[1].contact=18;
  assert.equal(frame().enemies[1].refID,undefined);
});
