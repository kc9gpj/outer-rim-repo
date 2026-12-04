const test=require("node:test");
const assert=require("node:assert/strict");
const {encoder,decoder}=require("../coop-sync.js");

test("guest reconstructs motion, removals, enemy tells and effect expiry over ordered frames",()=>{
  const encode=encoder(),decode=decoder();
  const boss={id:3,x:0,y:0,hp:300,maxHp:1000,rank:2,action:"charge",aim:.5};
  const spark={k:"spark",heavy:true,life:.4,x:3,y:4};
  const state={t:0,enemies:[boss],fx:[spark]};
  const frame=()=>decode(JSON.parse(JSON.stringify(encode(state))));
  assert.equal(frame().enemies[0].hp,300);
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
