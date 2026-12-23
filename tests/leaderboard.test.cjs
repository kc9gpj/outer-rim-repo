const test=require("node:test"),assert=require("node:assert/strict");
const Leaderboard=require("../leaderboard.js");
const fresh=()=>{delete require.cache[require.resolve("../leaderboard.js")];return require("../leaderboard.js")};
const card=(damage=80000,bosses=2)=>({"P1/14":{kills:1200,damage,bosses}});
const run=extra=>Object.assign({kills:1200,level:35,stageTime:1800,scorecard:card(),mode:"won",pilot:14,world:4,fast:false,inverse:false,endless:false,cycle:1},extra);

test("score adds kills, bosses, level, damage, time and the clear bonus",()=>{
  assert.equal(Leaderboard.score(run()),29300);
  assert.equal(Leaderboard.score(run({mode:"lost"})),24300);
});

test("score applies the mode multipliers",()=>{
  assert.equal(Leaderboard.score(run({fast:true})),36625);
  assert.equal(Leaderboard.score(run({inverse:true})),58600);
  assert.equal(Leaderboard.score(run({endless:true,cycle:3,mode:"lost"})),48600);
});

test("inverse and endless multipliers stack",()=>{
  assert.equal(Leaderboard.score(run({inverse:true,endless:true,cycle:2,mode:"lost"})),72900);
});

test("mode uses the hardest active flag",()=>{
  assert.equal(Leaderboard.mode(run()),"normal");
  assert.equal(Leaderboard.mode(run({fast:true})),"hurry");
  assert.equal(Leaderboard.mode(run({fast:true,inverse:true})),"inverse");
  assert.equal(Leaderboard.mode(run({inverse:true,endless:true,fast:true})),"endless");
});

test("entry stores the leaderboard fields and combined flags",()=>{
  const entry=Leaderboard.entry(run({inverse:true,endless:true,cycle:2,mode:"lost"}));
  assert.equal(entry.mode,"endless");
  assert.equal(entry.pilot,14);
  assert.equal(entry.world,4);
  assert.equal(entry.bosses,2);
  assert.equal(entry.damage,80000);
  assert.equal(entry.cleared,false);
  assert.equal(entry.cycle,2);
  assert.equal(entry.inverse,true);
  assert.equal(entry.endless,true);
  assert.ok(entry.at>0);
});

test("damage and bosses combine across scorecard rows",()=>{
  const entry=Leaderboard.entry(run({scorecard:{"P1/14":{damage:1000,bosses:1},field:{damage:2400,bosses:0}}}));
  assert.equal(entry.damage,3400);
  assert.equal(entry.bosses,1);
});

test("submitting writes one best entry for a signed-in solo run",async()=>{
  let captured=null;
  globalThis.testing=false;
  globalThis.Coop={guest:false,other:()=>null};
  globalThis.window={dispatchEvent(){}};
  globalThis.localStorage={getItem:()=>"binding"};
  globalThis.FirebaseGame={init:async()=>({
    auth:{currentUser:{uid:"user-1",isAnonymous:false}},
    ref:path=>path,
    dbSdk:{runTransaction:async(path,update)=>{const entry=update(null);captured={path,entry};return {committed:!!entry}}}
  })};
  const LB=fresh(),value=run();
  assert.equal(await LB.submit(value),true);
  assert.equal(captured.path,"leaderboards/normal/user-1");
  assert.equal(captured.entry.score,29300);
  assert.equal(captured.entry.world,4);
  assert.equal(captured.entry.cleared,true);
  assert.equal(await LB.submit(value),false);
  delete globalThis.testing;delete globalThis.Coop;delete globalThis.window;delete globalThis.localStorage;delete globalThis.FirebaseGame;
});

test("submitting skips anonymous and co-op runs",async()=>{
  let writes=0;
  globalThis.testing=false;
  globalThis.window={dispatchEvent(){}};
  globalThis.localStorage={getItem:()=>"binding"};
  globalThis.Coop={guest:false,other:()=>null};
  globalThis.FirebaseGame={init:async()=>({
    auth:{currentUser:{uid:"anon",isAnonymous:true}},
    ref:path=>path,
    dbSdk:{runTransaction:async()=>{writes++;return {committed:true}}}
  })};
  const LB=fresh();
  assert.equal(await LB.submit(run()),false);
  globalThis.Coop.other=()=>({});
  assert.equal(await LB.submit(run()),false);
  assert.equal(writes,0);
  delete globalThis.testing;delete globalThis.Coop;delete globalThis.window;delete globalThis.localStorage;delete globalThis.FirebaseGame;
});

test("a failed submission stays eligible for retry",async()=>{
  let initFails=1,writes=0;
  globalThis.testing=false;
  globalThis.window={dispatchEvent(){}};
  globalThis.localStorage={getItem:()=>"binding"};
  globalThis.Coop={guest:false,other:()=>null};
  globalThis.FirebaseGame={init:async()=>{
    if(initFails-->0)throw Error("offline");
    return {
      auth:{currentUser:{uid:"user-1",isAnonymous:false}},
      ref:path=>path,
      dbSdk:{runTransaction:async()=>{writes++;return {committed:true}}}
    };
  }};
  const LB=fresh(),value=run();
  assert.equal(await LB.submit(value),false);
  assert.equal(value.leaderboardSubmitted,undefined);
  assert.equal(await LB.submit(value),true);
  assert.equal(value.leaderboardSubmitted,true);
  assert.equal(writes,1);
  assert.equal(await LB.submit(value),false);
  assert.equal(writes,1);
  delete globalThis.testing;delete globalThis.Coop;delete globalThis.window;delete globalThis.localStorage;delete globalThis.FirebaseGame;
});

test("abandoned cleared runs keep the clear bonus and label",()=>{
  const abandoned=run({mode:"paused",cleared:true});
  assert.equal(Leaderboard.score(abandoned),29300);
  assert.equal(Leaderboard.entry(abandoned).cleared,true);
});
