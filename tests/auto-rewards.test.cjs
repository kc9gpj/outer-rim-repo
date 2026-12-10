const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
function exhausted(fast=false){
  const run=new Galaxy.Survivor(0,0);run.fast=fast;
  for(const id of Object.keys({...Galaxy.data.weaponIDs,...Galaxy.data.passiveIDs}))run.banned.add(id);
  run.roll();return run;
}

test('fallback choices preserve manual rewards and add matching automatic rewards',()=>{
  for(const fast of [false,true])for(const [manual,automatic,reward] of [[0,2,'heal'],[1,3,'credits']]){
    const a=exhausted(fast),b=exhausted(fast);a.hp=b.hp=10;
    assert.deepEqual(a.cards,['heal','credits','autoHeal','autoCredits']);
    a.choose(manual);b.choose(automatic);
    assert.equal(a.hp,b.hp);assert.equal(a.credits,b.credits);
    assert.equal(a.autoLevelReward,undefined);assert.equal(b.autoLevelReward,reward);
    if(reward==='heal')assert.equal(b.hp,40);
    else assert.equal(b.credits,25);
    a.xp=a.need;b.xp=b.need;a.checkLevel();b.checkLevel();
    assert.equal(a.mode,'choice');assert.equal(b.mode,'play');assert.deepEqual(b.cards,[]);
    a.choose(manual);assert.equal(a.hp,b.hp);assert.equal(a.credits,b.credits);
  }
});

test('automatic rewards never bypass an available upgrade',()=>{
  const run=exhausted();run.choose(3);run.gear.core=1;run.banned.delete('core');
  run.xp=run.need;run.checkLevel();
  assert.equal(run.mode,'choice');assert.ok(run.cards.includes('core'));
  assert.equal(run.credits,25);assert.equal(run.autoLevelReward,'credits');
});

test('queued automatic levels match manual rewards without recursive level processing',()=>{
  const manual=exhausted(),automatic=exhausted();manual.choose(1);automatic.choose(3);
  manual.xp=automatic.xp=1000000;
  manual.checkLevel();while(manual.mode==='choice')manual.choose(1);
  automatic.checkLevel();
  assert.ok(automatic.level>100);
  assert.equal(automatic.level,manual.level);assert.equal(automatic.xp,manual.xp);
  assert.equal(automatic.credits,manual.credits);assert.equal(automatic.mode,'play');
});

test('automatic reward selection survives a mission checkpoint',()=>{
  const storage=new Map();
  const Campaign=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  const run=exhausted();run.choose(3);run.mode='paused';
  assert.ok(Campaign.checkpoint(run));const restored=Campaign.restore();
  assert.equal(restored.autoLevelReward,'credits');
  restored.xp=restored.need;restored.checkLevel();
  assert.equal(restored.mode,'play');assert.equal(restored.credits,50);
});

test('reward dialog renders manual options above automatic options with identical amounts',()=>{
  const run=exhausted(),elements=new Map();
  const $=id=>{if(!elements.has(id))elements.set(id,{hidden:false,querySelector:()=>null});return elements.get(id)};
  const context=vm.createContext({run,Galaxy,pilots:Galaxy.pilots,gear:Galaxy.gear,screen:'',testing:false,banishMode:false,choiceRun:null,choiceLevel:0,choiceReadyAt:0,pauseMapObserver:null,document:{hidden:false},performance:{now:()=>100},Coop:{watchedReward:()=>null,rewardSeconds:()=>0,other:()=>null,guest:false},$: $,trackPlayTime(){},showingChest:()=>false,powerIcon:k=>'<i>'+k+'</i>',loadout:()=>'',checkpointMission(){},inquisitorHold:()=>false});
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(app.match(/function characterStats\([^]*?\n\}/)[0]+app.slice(app.indexOf('function dialog(){'),app.indexOf('$("modal").onclick=')),context);
  context.dialog();const html=$('modal').innerHTML;
  assert.match(html,/choices fallback-rewards/);
  const labels=[...html.matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1]);
  assert.deepEqual(labels,['Field bacta','Galactic Credits','Auto-pick Field bacta','Auto-pick Galactic Credits']);
  assert.equal((html.match(/Restore 30 HP/g)||[]).length,2);
  assert.equal((html.match(/Earn 25 Galactic Credits before bonuses/g)||[]).length,2);
  assert.doesNotMatch(html,/data-act="(?:redraw|skip|banish-mode)"/);
});
