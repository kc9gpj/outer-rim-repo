const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
globalThis.Doctrine=require('../doctrines.js');
const Galaxy=require('../engine.js');
const Doctrine=globalThis.Doctrine;
function campaign(){
  const store=new Map();
  return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,Doctrine,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
}

test('18 doctrines with unique ids and effects',()=>{
  assert.equal(Doctrine.list.length,18);
  assert.equal(new Set(Doctrine.list.map(d=>d.id)).size,18);
  assert.equal(new Set(Doctrine.list.map(d=>d.effect)).size,18);
  for(const d of Doctrine.list){
    assert.ok(d.world>=0&&d.world<7);
    assert.ok(Math.hypot(d.x,d.y)>1500,`${d.id} sits far from spawn`);
    assert.ok(d.text.length>20);
  }
});

test('slots grow with the collected set and chosen respects them',()=>{
  assert.equal(Doctrine.slots({doctrines:[]}),1);
  assert.equal(Doctrine.slots({doctrines:Doctrine.list.slice(0,5).map(d=>d.id)}),1);
  assert.equal(Doctrine.slots({doctrines:Doctrine.list.slice(0,6).map(d=>d.id)}),2);
  assert.equal(Doctrine.slots({doctrines:Doctrine.list.map(d=>d.id)}),3);
  const j={doctrines:Doctrine.list.map(d=>d.id)};
  const profile={journal:j,doctrines:Doctrine.list.map(d=>d.id)};
  assert.equal(Doctrine.chosen(profile).length,3);
  const one={journal:{doctrines:["shiiCho"]},doctrines:["shiiCho","niman"]};
  assert.deepEqual(Doctrine.chosen(one),["shiiCho"]);
});

test('uncollected doctrines spawn far away in their own sector',()=>{
  const run=new Galaxy.Survivor(0,0);
  run.knownDoctrines=[];
  run.seedFieldUpgrades();
  const placed=run.drops.filter(d=>d.kind==="doctrine").map(d=>d.doctrine).sort();
  const expected=Doctrine.list.filter(d=>d.world===0).map(d=>d.id).sort();
  assert.deepEqual(placed,expected);
  for(const drop of run.drops.filter(d=>d.kind==="doctrine"))assert.ok(Math.hypot(drop.x,drop.y)>1500);
  const owned=new Galaxy.Survivor(0,0);
  owned.knownDoctrines=[expected[0]];
  owned.seedFieldUpgrades();
  assert.ok(!owned.drops.some(d=>d.kind==="doctrine"&&d.doctrine===expected[0]));
});

test('taking a doctrine records it once',()=>{
  const run=new Galaxy.Survivor(0,0);
  run.takeDoctrine("shiiCho");
  run.takeDoctrine("shiiCho");
  run.takeDoctrine("missing");
  assert.deepEqual(run.foundDoctrines,["shiiCho"]);
  assert.match(run.notice,/Shii-Cho/);
});

test('doctrine effects reach the stat sheet',()=>{
  const plain=new Galaxy.Survivor(0,0);
  const empty=new Galaxy.Survivor(0,0);
  empty.setDoctrines(["niman"]);
  assert.ok(empty.stats.power>plain.stats.power);
  assert.ok(empty.stats.cooldown<plain.stats.cooldown);
  const amount=new Galaxy.Survivor(0,0);
  amount.setDoctrines(["shatterpoint"]);
  const w=Galaxy.sheet("saber")[0];
  assert.equal(amount.volleyCopies("saber",w),plain.volleyCopies("saber",w)+3);
});

test('inverse triples enemy health and credits',()=>{
  const plain=new Galaxy.Survivor(0,0),inverse=new Galaxy.Survivor(0,0);
  inverse.inverse=true;
  const id=Object.keys(Galaxy.data.enemies)[0];
  const a=plain.spawnUnit(id),b=inverse.spawnUnit(id);
  assert.ok(b.maxHp>=a.maxHp*2.9);
  plain.collectCoin({coinValue:10});inverse.collectCoin({coinValue:10});
  assert.ok(inverse.credits>=plain.credits*2.9);
});

test('campaign records recovered doctrines and filters the selection',()=>{
  const c=campaign(),p=c.profile();
  c.record(p,'mission',0,{fast:false,cleared:false,counts:[0,0,0,0],gear:{},finds:{},time:0,level:1,credits:0,doctrines:["shiiCho","missing"]});
  assert.equal(p.journal.doctrines.length,1);
  assert.ok(p.journal.doctrines.includes("shiiCho"));
  assert.ok(c.saveProfile(p));
  const saved=c.profile();
  assert.equal(saved.journal.doctrines.length,1);
  assert.ok(saved.journal.doctrines.includes("shiiCho"));
  assert.equal(saved.doctrines.length,0);
});
test('inverse adds a fourth doctrine slot',()=>{
  const j={doctrines:Doctrine.list.map(d=>d.id)};
  assert.equal(Doctrine.slots(j,false),3);
  assert.equal(Doctrine.slots(j,true),4);
  const profile={journal:j,doctrines:Doctrine.list.map(d=>d.id)};
  assert.equal(Doctrine.chosen(profile,false).length,3);
  assert.equal(Doctrine.chosen(profile,true).length,4);
});

test('inverse clears pay once and endless records the best cycle',()=>{
  const c=campaign(),p=c.profile();
  const evidence={fast:false,cleared:true,inverse:true,cycle:3,counts:[0,0,0,0],gear:{},finds:{},time:1800,level:40,credits:0,doctrines:[]};
  c.record(p,'inv-1',0,evidence);
  c.saveProfile(p);
  assert.ok(c.profile().journal.inverseClears.includes(0));
  assert.equal(c.bank().credits,1000);
  assert.equal(c.profile().journal.cycles[0],3);
  const again=c.profile();
  c.record(again,'inv-2',0,{...evidence,cycle:2});
  c.saveProfile(again);
  assert.equal(c.bank().credits,1000,'bounty is paid once per sector');
  assert.equal(c.profile().journal.cycles[0],3,'best cycle is kept');
});

test('sector rewards collapse doctrines into one expandable row',()=>{
  const c=campaign(),p=c.profile();
  const rows=c.sectorRewards(0,p).filter(entry=>entry.kind==='doctrine');
  assert.equal(rows.length,1);
  assert.match(rows[0].name,/Doctrines · 3 to find/);
  assert.equal(rows[0].steps.length,3);
  p.journal.doctrines=Doctrine.list.filter(d=>d.world===0).map(d=>d.id);
  const done=c.sectorRewards(0,p).filter(entry=>entry.kind==='doctrine');
  assert.equal(done.length,1);
  assert.equal(done[0].done,true);
});

test('sector completion shows the inverse victory once earned',()=>{
  const c=campaign(),p=c.profile();
  assert.ok(!c.sectorCompletion(0,p).some(entry=>entry.name==='Inverse victory'));
  p.inverse=true;
  const pending=c.sectorCompletion(0,p).find(entry=>entry.name==='Inverse victory');
  assert.equal(pending.done,false);
  p.journal.inverseClears=[0];
  const done=c.sectorCompletion(0,p).find(entry=>entry.name==='Inverse victory');
  assert.equal(done.done,true);
});
test('doctrine recovery heals, pays and pairs weapons',()=>{
  const heal=new Galaxy.Survivor(0,0);
  heal.setDoctrines(["soresu"]);
  heal.hp=40;
  const enemy=heal.spawnUnit(Object.keys(Galaxy.data.enemies)[0],false,0,{x:heal.x+40,y:heal.y});
  const hp=enemy.hp;
  heal.recover(10);
  assert.equal(heal.hp,60);
  assert.ok(enemy.hp<hp,'Soresu punishes enemies when healing');
  const gold=new Galaxy.Survivor(0,0);
  gold.setDoctrines(["creed"]);gold.hp=40;
  gold.collectCoin({coinValue:5});
  assert.ok(gold.hp>40,'Mandalorian Creed turns credits into health');
  const pairs=new Galaxy.Survivor(0,0);
  pairs.training=true;pairs.setDoctrines(["twins"]);
  pairs.upgrade("dl44");
  assert.equal(pairs.gear.dl44,1);
  assert.equal(pairs.gear.holdout,1);
});

test('valor improves the character after a revival',()=>{
  const run=new Galaxy.Survivor(0,0);
  run.setDoctrines(["valor"]);
  run.stats.revivals=1;run.hp=0;
  const before=run.maxHp;
  run.checkSurvival();
  assert.equal(run.revived,1);
  assert.equal(run.reviveBonus,1);
  assert.ok(run.maxHp>before);
});

test('checkpoints keep doctrines, inverse, endless and the cycle',()=>{
  const c=campaign();
  const run=new Galaxy.Survivor(0,0);
  run.missionId='doctrine-checkpoint';
  run.setDoctrines(["shiiCho","niman"]);
  run.inverse=true;run.endless=true;run.cycle=2;run.t=100;
  assert.ok(c.checkpoint(run));
  const restored=c.restore();
  assert.ok(restored);
  assert.deepEqual(Array.from(restored.doctrineSelection),["shiiCho","niman"]);
  assert.ok(restored.doctrineEffects.has("crit"));
  assert.equal(restored.inverse,true);
  assert.equal(restored.endless,true);
  assert.equal(restored.cycle,2);
});

test('endless restarts waves instead of spawning a reaper',()=>{
  const endless=new Galaxy.Survivor(0,0);
  endless.endless=true;endless.t=endless.stage.mods.TimeLimit+1;endless.stageMinute=-1;
  endless.director();
  assert.equal(endless.cycle,2);
  assert.equal(endless.reaperTime,true);
  assert.ok(!endless.enemies.some(e=>e.reaper));
  const normal=new Galaxy.Survivor(0,0);
  normal.t=normal.stage.mods.TimeLimit+1;normal.stageMinute=-1;
  normal.director();
  assert.ok(normal.enemies.some(e=>e.reaper));
});

test('Sith Alchemy keeps curse finite',()=>{
  const run=new Galaxy.Survivor(0,0);
  run.setDoctrines(["alchemy"]);
  run.seasonOn=true;
  run.refreshStats();
  for(const key of ["growth","luck","greed","curse"])assert.ok(Number.isFinite(run.stats[key]),key+" is finite");
});

test('restoring a mission keeps spent skips and banishes',()=>{
  const c=campaign();
  const run=new Galaxy.Survivor(0,0);
  run.missionId='resource-checkpoint';
  run.setDoctrines(["niman"]);
  run.skips=1;run.banishes=2;run.redrawsLeft=0;
  assert.ok(c.checkpoint(run));
  const restored=c.restore();
  assert.equal(restored.skips,1);
  assert.equal(restored.banishes,2);
  assert.equal(restored.redrawsLeft,0);
});

test('Djem So adds armor to hits and reflects damage while Juyo applies its bonus once',()=>{
  const id=Object.keys(Galaxy.data.enemies)[0];
  const hit=ids=>{
    const run=new Galaxy.Survivor(0,0);run.setDoctrines(ids);run.stats.armor=5;
    const e=run.spawnUnit(id,false,0,{x:run.x+40,y:run.y});e.hp=e.maxHp=1e6;
    run.damage(e,10,0,0,"test");return {dealt:1e6-e.hp,power:run.stats.power};
  };
  assert.equal(hit(["djemSo"]).dealt,15);
  assert.deepEqual(hit(["juyo"]),{dealt:10,power:1.25});
  const run=new Galaxy.Survivor(0,0);run.setDoctrines(["djemSo"]);
  const e=run.spawnUnit(id,false,0,{x:run.x+40,y:run.y}),hp=e.hp;
  run.hurt(20);
  assert.ok(e.hp<hp,'Djem So reflects damage taken');
});

test('duplicate doctrine picks do not consume slots',()=>{
  const profile={journal:{doctrines:Doctrine.list.slice(0,6).map(d=>d.id)},doctrines:["shiiCho","shiiCho","niman"]};
  assert.deepEqual(Doctrine.chosen(profile),["shiiCho","niman"]);
});

test('the inverse bounty receipt survives stale profiles and pruned mission payments',()=>{
  const c=campaign(),stale=c.profile(),p=c.profile();
  const evidence={fast:false,cleared:true,inverse:true,counts:[0,0,0,0],gear:{},finds:{},time:1800,level:40,credits:0,doctrines:[]};
  c.record(p,'inv-1',0,evidence);c.saveProfile(p);
  for(let i=0;i<30;i++)c.settle({missionId:'m'+i,credits:1});
  assert.ok(Object.hasOwn(c.bank().paid,'inverse/0'));
  c.record(stale,'inv-2',0,evidence);c.saveProfile(stale);
  assert.equal(c.bank().credits,1030);
  assert.ok(c.profile().journal.inverseClears.includes(0));
});

test('checkpoints saved before doctrines and endless still restore',()=>{
  const store=new Map();
  const c=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,Doctrine,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
  const run=new Galaxy.Survivor(0,0);
  run.missionId='legacy-doctrine';run.t=100;
  assert.ok(c.checkpoint(run));
  const data=JSON.parse(store.get('outerrim.mission.v2'));
  for(const key of ["doctrineSelection","doctrineEffects","doctrineAt","cycle","oscPhase","inverse","endless","doctrineSites"])delete data.state[key];
  const restored=c.restore(data);
  assert.ok(restored);
  assert.equal(restored.cycle,1);
  assert.equal(restored.doctrineEffects.size,0);
  restored.knownDoctrines=[];restored.seedFieldUpgrades();
  assert.equal(restored.doctrineSites.length,Doctrine.list.filter(d=>d.world===0).length);
});

test('the doctrine picker enforces its limit, updates aria state in place and returns focus on close',()=>{
  const el=()=>{const node={hidden:true,children:[],attrs:{},textContent:'',classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=v},append(...kids){this.children.push(...kids)},replaceChildren(...kids){this.children=kids},focus(){document.activeElement=node}};node.setAttribute=node.setAttribute.bind(node);return node};
  const nodes=new Map(),document={activeElement:null,createElement:el,documentElement:{classList:{add(){},remove(){}}}};
  const $=id=>{if(!nodes.has(id))nodes.set(id,el());return nodes.get(id)};
  let saves=0;
  const profile={journal:{doctrines:Doctrine.list.slice(0,6).map(d=>d.id)},doctrines:[],inverse:false};
  const context=vm.createContext({$,document,Doctrine,DoctrineArt:{icon:()=>el()},profile,Coop:{guest:false},Campaign:{saveProfile:()=>saves++}});
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(src.slice(src.indexOf('function doctrineLimit('),src.indexOf('function updateModeSummary(')),context);
  $('doctrine-button').hidden=false;
  context.openDoctrinePicker();
  const cards=$('doctrine-picker-list').children;
  assert.equal(cards.length,6);assert.equal(document.activeElement,$('doctrine-picker-close'));
  for(const i of [0,1,2])cards[i].onclick();
  assert.deepEqual([...profile.doctrines],[Doctrine.list[0].id,Doctrine.list[1].id]);
  assert.equal($('doctrine-picker-list').children,cards,'cards are not re-rendered');
  assert.deepEqual(cards.map(c=>c.attrs['aria-pressed']),['true','true','false','false','false','false']);
  cards[0].onclick();
  assert.deepEqual(cards.map(c=>c.attrs['aria-pressed']),['false','true','false','false','false','false']);
  assert.equal(saves,3);
  context.closeDoctrinePicker();
  assert.equal($('doctrine-picker').hidden,true);assert.equal(document.activeElement,$('doctrine-button'));
});

test('endless waits for the eclipse sentinel before starting a cycle',()=>{
  const run=new Galaxy.Survivor(0,10);
  run.endless=true;run.t=run.stage.mods.TimeLimit+1;run.stageMinute=-1;
  run.eclipseSpawned=true;
  const eclipse=run.spawnUnit("MOON_TRINACRIA",true);
  eclipse.eclipse=true;eclipse.hp=eclipse.maxHp=500;
  run.director();
  assert.equal(run.cycle,1,'cycle waits while the eclipse lives');
  eclipse.hp=0;run.stageMinute=-1;
  run.director();
  assert.equal(run.cycle,2,'cycle starts once the eclipse is gone');
});
