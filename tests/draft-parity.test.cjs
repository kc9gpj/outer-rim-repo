const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const {Survivor,data}=Galaxy;
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function fullWeapons(pool){
  const r=new Survivor(0,0,random(4729));
  r.gear={saber:8,throw:8,bolt:8,remote:8,pulse:8,choke:8};r.level=30;r.missionId="draft-parity";r.draftUnlocks=pool;
  r.banned=new Set(Object.keys(data.passiveIDs).filter(id=>!pool.includes(id)));r.refreshStats();
  return r;
}
function fraction(r,previous,n=10000){
  let found=0;
  for(let i=0;i<n;i++){r.drawCards(previous);if(r.cards.at(-1)==='core')found++}
  return found/n;
}

test('full weapon slots leave an unlocked evolution passive eligible and double its normal draw weight',()=>{
  const r=fullWeapons(['core','lens']);
  assert.equal(r.slotCount(true),6);assert.equal(r.slotCount(false),0);
  assert.ok(r.canUpgrade('core'));
  assert.ok(Math.abs(fraction(r,[])-9/14)<.02);
  r.gear.saber=9;
  assert.ok(Math.abs(fraction(r,[])-9/19)<.02);
  r.banned.add('core');assert.equal(r.canUpgrade('core'),false);
  r.banned.delete('core');r.draftUnlocks=['lens'];assert.equal(r.canUpgrade('core'),false);
});

test('successive rerolls boost evolution partners three, four then five times and reset next level',()=>{
  const r=fullWeapons(['core','lens','archive','boots','luck','plating']);
  for(const [count,expected] of [[1,27/44],[2,36/53],[3,45/62],[8,45/62]]){
    r.levelRerolls=count;
    assert.ok(Math.abs(fraction(r,['boots','luck','plating'])-expected)<.02);
  }
  r.redrawsLeft=5;r.roll();r.draftAction('redraw');assert.equal(r.levelRerolls,1);
  r.choose(0);r.xp=r.need;r.checkLevel();assert.equal(r.levelRerolls,0);
});

test('a reroll can repeat one owned upgrade but excludes rejected items from the weighted pool',()=>{
  const r=new Survivor(0,0);r.level=20;r.gear={saber:1};r.redrawsLeft=3;r.canRedraw=true;
  r.cards=['saber','lens','plating'];r.mode='choice';
  const values=[0,.9,.99,.5,.5,.5];r.random=()=>values.length?values.shift():.9999;
  r.draftAction('redraw');
  assert.ok(r.cards.includes('saber'));
  assert.ok(!r.cards.includes('lens'));assert.ok(!r.cards.includes('plating'));
  assert.equal(r.redrawsLeft,2);assert.equal(new Set(r.cards).size,r.cards.length);
});

test('Luck matches the fourth-choice formula and missing passive eligibility respects its own inventory',()=>{
  const r=new Survivor(0,0,random(991));r.level=30;r.training=true;
  for(const [luck,expected] of [[1,0],[1.3,1-1/1.3],[2,.5]]){
    r.stats.luck=luck;let fourth=0;
    for(let i=0;i<10000;i++){r.drawCards([]);fourth+=Number(r.cards.length===4)}
    assert.ok(Math.abs(fourth/10000-expected)<.02);
  }
  const full=fullWeapons(['core','lens']);
  full.gear={...full.gear,lens:1,plating:1,boots:1,stasis:1,cell:1,luck:1};
  assert.equal(full.canUpgrade('core'),false);assert.ok(full.canUpgrade('lens'));
  full.gear.lens=Galaxy.sheet('lens').length;assert.equal(full.canUpgrade('lens'),false);
  assert.equal(full.canUpgrade('silverFocus'),false);
  full.banned.delete('silverFocus');full.takeFieldItem('silverFocus');assert.ok(full.canUpgrade('silverFocus'));
});

test('redraw saves the current offer, spent charge and synergy bonus at the same level',()=>{
  const store=new Map(),Campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
  const run=fullWeapons(['core','lens','archive','boots','luck','plating']);
  run.redrawsLeft=5;run.roll();
  const c=vm.createContext({run,Campaign,testing:false,Coop:{guest:false},savedMission:null,pilot:0,world:0,window:{dispatchEvent(){}},Event});
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(app.slice(app.indexOf('function checkpointMission()'),app.indexOf('window.addEventListener("pagehide"')),c);
  c.checkpointMission();run.draftAction('redraw');c.checkpointMission();
  const restored=Campaign.restore();assert.equal(restored.redrawsLeft,4);assert.equal(restored.levelRerolls,1);
  assert.deepEqual([...restored.cards],run.cards);
});
