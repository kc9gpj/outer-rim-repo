const test=require("node:test");
const assert=require("node:assert/strict");
const {Survivor}=require("../engine.js");

function setup(brute){
  const run=new Survivor(3,0,()=>.5);run.gear={};run.wallAt=()=>0;
  if(brute)run.shotCandidates=grid=>grid.targets;
  let seed=47;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<500;i++){
    const e=run.spawnUnit("BAT1");
    Object.assign(e,{x:random()*2400-1200,y:random()*1800-900,bodyX:random()*40-20,bodyY:random()*40-20,bodyR:2+random()*70,hp:10000});
  }
  const e=run.spawnUnit("BAT1");
  Object.assign(e,{x:40,y:0,bodyX:0,bodyY:0,bodyR:10,hp:10000});
  run.crates.push({id:90001,x:40,y:0,r:10,hp:10000,crate:true});
  run.damage=(e,n)=>{run.hits.push(e.id);e.hp-=n};run.hits=[];
  for(let i=0;i<100;i++)run.shots.push({reference:true,id:"bolt",x:i<2?0:random()*1600-800,y:i<2?0:random()*1000-500,vx:i<2?1000:random()*4000-2000,vy:i<2?0:random()*4000-2000,radius:7,size:.5+random()*4,damage:1,life:3,pierce:1+i%5,hit:new Set(),rehit:i%3===0?.1:0});
  return run;
}

test("grid preserves swept hit order, piercing and rehit across moving targets and crates",()=>{
  const indexed=setup(false),brute=setup(true);
  for(let frame=0;frame<12;frame++){
    for(const run of [indexed,brute]){
      for(let i=0;i<run.enemies.length;i++){run.enemies[i].x+=i%2?35:-25;run.enemies[i].y+=i%3?13:-17}
      run.t+=.1;run.advanceWeapons(.1);
    }
    assert.deepEqual(indexed.hits,brute.hits);
    assert.deepEqual(indexed.enemies.map(e=>e.hp),brute.enemies.map(e=>e.hp));
    assert.deepEqual(indexed.shots.map(s=>[s.x,s.y,s.pierce,[...s.hit]]),brute.shots.map(s=>[s.x,s.y,s.pierce,[...s.hit]]));
  }
});

test("grid keeps equal-entry target order and eliminates distant narrowphase candidates",()=>{
  const run=new Survivor(),targets=[];
  for(let i=0;i<1000;i++)targets.push({id:i,x:(i%40)*96,y:Math.floor(i/40)*96,r:10,hp:1});
  targets.push({id:1000,x:0,y:0,r:140,hp:1});
  const grid=run.shotGrid(targets),shot={x:40,y:0,radius:7,size:1};
  const candidates=run.shotCandidates(grid,0,0,shot);
  assert.deepEqual(candidates.map(e=>e.id),[0,1,40,41,1000]);
  assert.ok(candidates.length<targets.length/100);
  assert.equal(run.shotCandidates(grid,-100000,-100000,{...shot,x:100000,y:100000}),targets);
});

test("grid preserves returning, orbiting and rebounding projectile state",()=>{
  const indexed=setup(false),brute=setup(true);
  for(const run of [indexed,brute])for(let i=0;i<run.shots.length;i++){
    const s=run.shots[i];
    Object.assign(s,{id:["throw","choke","caster","disc","booma","rotors"][i%6],max:3,orbit:80,angle:i,evolved:false});
  }
  for(let frame=0;frame<15;frame++){
    for(const run of [indexed,brute]){run.t+=.1;run.advanceWeapons(.1)}
    assert.deepEqual(indexed.hits,brute.hits);
    assert.deepEqual(indexed.shots.map(s=>[s.x,s.y,s.vx,s.vy,s.life,s.pierce,[...s.hit]]),brute.shots.map(s=>[s.x,s.y,s.vx,s.vy,s.life,s.pierce,[...s.hit]]));
  }
});

test("crowded-cell fallback retains the original list and exact ordered piercing hits",()=>{
  const run=new Survivor(3,0,()=>.5);run.gear={};run.wallAt=()=>0;
  const enemies=[];
  for(let i=0;i<90;i++)enemies.push(Object.assign(run.spawnUnit("BAT1"),{x:i<86?100+i:[32,31,31,30][i-86],y:0,bodyX:0,bodyY:0,bodyR:1,hp:100}));
  const targets=run.enemies.concat(run.crates),shot={x:200,y:0,radius:1,size:1};
  assert.equal(run.shotCandidates(run.shotGrid(targets),0,0,shot),targets);
  const hits=[];run.damage=e=>hits.push(e.id);
  for(let i=0;i<8;i++)run.shots.push({...shot,x:0,reference:true,id:"bolt",vx:1000,vy:0,damage:1,life:1,pierce:4,hit:new Set()});
  run.advanceWeapons(.2);
  const ordered=[enemies[89].id,enemies[87].id,enemies[88].id,enemies[86].id];
  assert.deepEqual(hits,Array.from({length:8},()=>ordered).flat());
});

test("successive candidate queries preserve order across word boundaries and a crowded fallback",()=>{
  const run=new Survivor(),targets=Array.from({length:101},(_,id)=>({id,x:600,y:0,r:1,hp:1}));
  const near=[0,31,32,63,64,100];
  for(const id of near)targets[id].x=id%2?-1:1;
  const grid=run.shotGrid(targets),query=x=>run.shotCandidates(grid,x,0,{x,y:0,radius:2,size:1});
  assert.deepEqual(query(0).map(e=>e.id),near);
  assert.equal(query(600),targets);
  assert.deepEqual(query(300),[]);
  assert.deepEqual(query(0).map(e=>e.id),near);
});

test("reused projectile grids reject wrapped slots and discard dead and removed targets",()=>{
  const run=new Survivor(),other=new Survivor();
  const targets=Array.from({length:1100},(_,id)=>({id,x:96*(id%2?64:-64),y:96*64,r:1,hp:1}));
  targets[31].x=targets[31].y=0;targets[1024].x=targets[1024].y=0;
  const query=grid=>run.shotCandidates(grid,0,0,{x:0,y:0,radius:2,size:1}).map(e=>e.id);
  const grid=run.shotGrid(targets),head=grid.head,next=grid.next,mask=grid.mask;
  assert.deepEqual(query(grid),[31,1024]);
  other.shotGrid([{id:9999,x:0,y:0,r:1,hp:1}]);
  assert.deepEqual(query(grid),[31,1024]);
  targets[31].hp=0;
  assert.deepEqual(query(run.shotGrid(targets.slice(0,40))),[]);
  assert.deepEqual(query(run.shotGrid([])),[]);
  targets[31].hp=1;
  assert.equal(run.shotGrid(targets),grid);
  assert.deepEqual(query(grid),[31,1024]);
  assert.equal(grid.head,head);assert.equal(grid.next,next);assert.equal(grid.mask,mask);
  assert.ok(!Object.values(run).includes(grid));
});

test("projectile buffers release their actor snapshot before rendering or pausing",()=>{
  const run=new Survivor(3,0,()=>.5);run.gear={};
  for(let i=0;i<64;i++)run.spawnUnit("BAT1");
  for(let i=0;i<8;i++)run.shots.push({reference:true,id:"bolt",x:1e6,y:1e6,vx:0,vy:0,life:0,pierce:1,size:1,hit:new Set()});
  let grid;const build=run.shotGrid.bind(run);
  run.shotGrid=targets=>(grid=build(targets));
  run.advanceWeapons(1/60);
  assert.equal(grid.targets,null);
  assert.ok(grid.head instanceof Int32Array);
});
