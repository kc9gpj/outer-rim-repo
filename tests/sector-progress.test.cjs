const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
function campaign(){
  const store=new Map();
  return vm.runInNewContext(fs.readFileSync(require.resolve('../campaign.js'),'utf8')+';Campaign',{Galaxy,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
}

test('sector rewards reflect real recruitment, relic and route progression',()=>{
  const c=campaign(),p=c.profile();
  for(let id=0;id<Galaxy.worlds.length;id++)assert.ok(c.sectorRewards(id,p).every(e=>typeof e.done==='boolean'));
  const rewards=()=>c.sectorRewards(2,p);
  assert.equal(rewards().find(e=>e.name===Galaxy.pilots[9].name).done,false);
  p.journal.eligible.push(9);p.journal.relics.push(1);p.journal.maps.push(3);
  assert.equal(rewards().find(e=>e.name===Galaxy.pilots[9].name).done,true);
  assert.equal(rewards().find(e=>e.name===Galaxy.relicNames[1]).done,true);
  assert.equal(rewards().find(e=>e.name===Galaxy.relicNames[2]).done,false);
  assert.equal(rewards().find(e=>e.name===Galaxy.worlds[3][0]).done,true);
});

test('boss and finale records distinguish planet and mode and survive save round trips',()=>{
  const c=campaign(),p=c.profile();
  const run=new Galaxy.Survivor(0,0);run.missionId='normal-clear';run.t=1800;run.director();run.hyperEarned=true;
  c.record(p,run.missionId,0,c.evidence(run));
  const hurry=new Galaxy.Survivor(0,6);hurry.fast=true;hurry.hyperEarned=true;hurry.t=750;
  c.record(p,'hurry-boss',6,c.evidence(hurry));
  let labels=c.sectorCompletion(0,p);
  assert.equal(labels.find(e=>e.name.startsWith('Normal clear')).done,true);
  assert.equal(labels.find(e=>e.name.startsWith('Hurry clear')).done,false);
  assert.equal(c.sectorCompletion(6,p).find(e=>e.name.startsWith('Normal 25-min')).done,false);
  assert.equal(c.sectorCompletion(6,p).find(e=>e.name.startsWith('Hurry 25-min')).done,true);
  c.saveProfile(p);const saved=c.progress();c.restoreProgress(saved);
  assert.equal(c.sectorCompletion(0,c.profile()).find(e=>e.name.startsWith('Normal clear')).done,true);
});

test('old clears are labelled without inventing mode-specific completions',()=>{
  const c=campaign(),p=c.profile();p.wins.push(1);p.journal.hypers.push(1);
  const labels=c.sectorCompletion(1,p);
  assert.equal(labels.filter(e=>e.done).length,2);
  assert.ok(labels.filter(e=>e.done).every(e=>/^(Earlier|Shared)/.test(e.name)));
  assert.ok(!c.sectorCompletion(5,p).find(e=>e.name.startsWith('Normal 25-min')).done);
  assert.deepEqual(Array.from(c.sectorObjectives(1,p).completed,e=>e.name),Array.from(labels.filter(e=>e.done),e=>e.name));
  assert.ok(c.sectorObjectives(5,p).completed.some(e=>e.name.startsWith('Shared')));
  assert.equal(c.sectorObjectives(1,p).pending.filter(e=>/^(Normal|Hurry)/.test(e.name)).length,4);
  p.journal.bossClears=['1/hurry'];p.journal.stageClears=['1/normal'];
  assert.deepEqual(Array.from(c.sectorObjectives(1,p).completed,e=>e.name),['Normal clear · 30 min','Hurry 25-min boss (12:30)']);
  assert.equal(c.sectorObjectives(7,p).pending.length,2);
});

test('sector objectives put missing relics first and suppress impossible Ilum replays',()=>{
  const c=campaign(),p=c.profile();
  const endor=()=>c.sectorObjectives(2,p);
  assert.equal(endor().relics,2);
  assert.equal(endor().pending[0].kind,'relic');
  p.journal.relics.push(1,2);
  assert.equal(endor().relics,0);
  assert.equal(endor().completed.filter(e=>e.kind==='relic').length,2);
  assert.equal(c.sectorObjectives(12,p).relics,1);
  p.journal.relics.push(7);
  const ilum=c.sectorObjectives(12,p);
  assert.equal(ilum.pending.length,0);
  assert.equal(ilum.relics,0);
  assert.ok(ilum.completed.some(e=>e.name===Galaxy.relicNames[7]));
});

test('co-op completion evidence awards the same planet and mode to guests',()=>{
  const c=campaign(),p=c.profile(),run=new Galaxy.Survivor(0,1);run.fast=true;run.hyperEarned=true;run.t=900;run.director();
  c.guestRewards(p,{world:1,id:'wing-'+'a'.repeat(32),credits:0,recruits:[],won:false,evidence:c.evidence(run)});
  assert.equal(c.sectorCompletion(1,p).find(e=>e.name.startsWith('Hurry clear')).done,true);
  assert.equal(c.sectorCompletion(1,p).find(e=>e.name.startsWith('Normal clear')).done,false);
});

test('special encounters require victory and ordinary stages require the full timer',()=>{
  const c=campaign(),p=c.profile();
  for(const world of [0,6,12,13]){
    const run=new Galaxy.Survivor(0,world);run.t=Galaxy.data.stages[Galaxy.data.stageIDs[world]].mods.TimeLimit-1;
    assert.equal(c.evidence(run).cleared,false);
    run.t++;assert.equal(c.evidence(run).cleared,false);
    if(world===0){run.director();assert.equal(c.evidence(run).cleared,true)}
    run.mode='won';
    if(world===6||world===12){
      assert.equal(c.evidence(run).cleared,false);
      if(world===6)run.maulDefeated=true;else run.foundRelics=[7];
    }
    assert.equal(c.evidence(run).cleared,true);
  }
  const first=c.profile(),second=c.profile();
  c.record(first,'normal',0,{fast:false,cleared:true,gear:{}});c.saveProfile(first);
  c.record(second,'hurry',0,{fast:true,cleared:true,gear:{}});c.saveProfile(second);
  assert.ok(c.sectorCompletion(0,c.profile()).filter(e=>e.name.includes('clear')).every(e=>e.done));
});

test('all normal-stage boss labels require the actual 25-minute boss kill in each mode',()=>{
  const c=campaign(),p=c.profile();
  for(let world=0;world<=6;world++)for(const fast of [false,true]){
    const run=new Galaxy.Survivor(0,world,()=>.5);run.fast=fast;run.setViewport(720,400);
    run.t=1500/(fast?2:1);run.director();
    const boss=run.enemies.find(e=>e.unlockHyper);assert.ok(boss,'boss exists on '+world+'/'+fast);
    const id='boss-'+world+'/'+fast;
    c.record(p,id,world,c.evidence(run));
    const label=()=>c.sectorCompletion(world,p).find(e=>e.name.startsWith((fast?'Hurry':'Normal')+' 25-min'));
    assert.equal(label().done,false);
    run.damage(boss,1e12,0,0,'saber');assert.equal(run.hyperEarned,true);
    c.record(p,id,world,c.evidence(run));assert.equal(label().done,true);
    assert.equal(c.sectorCompletion(world,p).find(e=>e.name.startsWith((fast?'Hurry':'Normal')+' clear')).done,false);
  }
});

test('all 15 planets distinguish stage endings from simply reaching a clock value',()=>{
  const c=campaign();
  for(let world=0;world<15;world++)for(const fast of [false,true]){
    const run=new Galaxy.Survivor(0,world,()=>.5);run.fast=fast;run.setViewport(720,400);
    const end=run.stage.mods.TimeLimit;run.t=(end-1)/(fast?2:1);run.director();
    assert.equal(c.evidence(run).cleared,false,world+'/'+fast+' before end');
    run.t=end/(fast?2:1);run.director();
    const encounter=[6,10,12,13].includes(world);
    assert.equal(c.evidence(run).cleared,!encounter,world+'/'+fast+' at end');
    if(world===10){
      const boss=run.enemies.find(e=>e.eclipse);assert.ok(boss);
      run.damage(boss,1e12,0,0,'saber');assert.equal(c.evidence(run).cleared,true);
    }
  }
});

test('relic labels match field placements and Force Recall requires both unlock conditions',()=>{
  const c=campaign(),p=c.profile();
  for(let world=0;world<15;world++){
    const run=new Galaxy.Survivor(0,world,()=>.5);run.seedFieldUpgrades();
    for(const drop of run.drops.filter(d=>d.kind==='relic')){
      const name=Galaxy.relicNames[drop.relic];
      assert.equal(c.sectorRewards(world,p).find(e=>e.name===name).done,false);
      run.takeRelic(drop.relic);c.record(p,'relic-'+world,world,c.evidence(run));
      assert.equal(c.sectorRewards(world,p).find(e=>e.name===name).done,true);
    }
    p.journal.relics=[];
  }
  p.journal.shopHonors=['forceRecall'];
  assert.equal(c.sectorRewards(0,p).find(e=>e.name==='Force Recall').done,false);
  const recall=c.sectorRewards(6,p).find(e=>e.name==='Force Recall');
  assert.match(recall.hint,/Geonosis/);
  assert.equal(recall.steps[0].done,false);
  assert.equal(recall.steps[1].done,true);
  assert.match(recall.steps[1].text,/31:00 Normal or 15:30 Hurry/);
  p.journal.relics=[4];assert.equal(c.sectorRewards(0,p).find(e=>e.name==='Force Recall').done,true);
});

test('locked sectors identify the missing boss groups and launch relics',()=>{
  const c=campaign(),p=c.profile(),j=p.journal;
  for(const world of [0,6,1,5,2,3])c.record(p,'boss-'+world,world,{hyper:true});
  const arena=c.sectorUnlockPlan(11,j);
  assert.equal(arena.progress,'4/5 campaign bosses');
  assert.equal(arena.summary,'Still needed: Mustafar');
  assert.deepEqual(Array.from(arena.checklist,e=>e.done),[true,true,true,true,false]);
  j.hypers=[1,2,3,4];
  const missingFirst=c.sectorUnlockPlan(11,j);
  assert.equal(missingFirst.summary,'Still needed: Tatooine or Naboo');
  assert.equal(missingFirst.checklist[0].name,'Campaign 1 · Tatooine or Naboo');
  assert.equal(missingFirst.checklist[0].done,false);
  j.hypers=[0,1,2,3];
  assert.equal(c.sectorType(0),'Campaign 1');
  assert.equal(c.sectorType(6),'Campaign 1B · Optional');
  assert.equal(c.sectorType(1),'Campaign 2');
  assert.equal(c.sectorType(5),'Campaign 2B · Optional');
  assert.equal(c.sectorType(4),'Campaign 5');
  assert.equal(c.sectorType(7),'Bonus');
  assert.equal(c.sectorType(11),'Challenge');
  assert.equal(c.sectorType(12),'Hidden');
  assert.equal(c.sectorType(13),'Special');
  assert.ok(!j.maps.includes(11));
  c.record(p,'boss-4',4,{hyper:true});
  assert.ok(j.maps.includes(11));
  j.relics=[0,1,2,3,4,5,6,7,8];
  const mortis=c.sectorUnlockPlan(13,j);
  assert.equal(mortis.progress,'9/11 relics');
  assert.match(mortis.steps[0],/Imperial testament.*Mustafar/i);
  assert.match(mortis.steps[1],/Memory prism.*50/i);
});

test('Hurry shows the same half minutes in setup and sector objectives',()=>{
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8'),summary={};
  const update=vm.runInNewContext(app.slice(app.indexOf('function updateModeSummary()'),app.indexOf('function select(){'))+';updateModeSummary',{Galaxy,world:7,sectorPreview:null,profile:{fast:true},$:()=>summary});
  update();
  assert.equal(summary.textContent,'Hurry · 7.5 min');
});

test('Endless clock only wraps once the director advances the cycle',()=>{
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8'),clock={},zone={},run=new Galaxy.Survivor(0,10);
  const context={Galaxy,run,world:10,worlds:Galaxy.worlds,testing:false,$:id=>id==='clock'?clock:id==='zone'?zone:{style:{},classList:{toggle(){}},setAttribute(){}},kitKey:'',loadout:()=>''};
  const hud=vm.runInNewContext(app.slice(app.indexOf('function missionTime('),app.indexOf('let choiceReadyAt'))+';hud',context);
  run.endless=true;run.t=899;run.director();run.t=901;run.director();hud();
  assert.equal(clock.textContent,'15:01 / 15:00');
  assert.equal(zone.textContent,'Kamino / Wave 15');
  run.enemies=[];run.director();hud();
  assert.equal(clock.textContent,'00:01 / 15:00 · CYCLE 2');
  assert.equal(zone.textContent,'Kamino / Wave 1');
});

test('pause details only promise a next wave during active waves',()=>{
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8'),run=new Galaxy.Survivor(0,7);
  const hint=vm.runInNewContext(app.slice(app.indexOf('function missionTime('),app.indexOf('let lastVitals='))+';waveHint',{run});
  run.t=901;run.director();
  assert.doesNotMatch(hint(),/Next wave/);
  run.endless=true;run.director();
  assert.equal(hint(),'Next wave at 16:00.');
});

test('sector briefings only send players to rescue pods that will spawn',()=>{
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8'),c=campaign(),p=c.profile(),elements=new Map();
  const $=id=>{if(!elements.has(id))elements.set(id,{dataset:{},replaceChildren(){}});return elements.get(id)};
  const render=vm.runInNewContext(app.slice(app.indexOf('function sectorTask('),app.indexOf('function doctrineLimit('))+';renderSectorIntel',{$,profile:p,Campaign:c,Galaxy,worlds:Galaxy.worlds,missionTime:String,document:{createElement:()=>({append(){},setAttribute(){}})}});
  p.journal.relics=[1,2,9];
  for(const [world,pod] of [[0,14],[2,9],[4,12]])for(const recruits of [[],[pod]]){
    p.recruits=recruits;render(world,c.sectorObjectives(world,p),false);
    const run=new Galaxy.Survivor(0,world);run.beginRescue(recruits);
    assert.equal(/rescue pod/.test($('brief').textContent),!!run.rescue,world+' '+recruits);
    assert.ok($('brief').textContent);
  }
});

test('relic and planet unlock hints name the real location and prerequisite',()=>{
  const c=campaign(),p=c.profile(),j=p.journal;
  assert.equal(c.relicHints.length,Galaxy.relicNames.length);
  for(const world of [1,2,3,4,5,8,9,10,12]){
    for(const entry of c.sectorRewards(world,p).filter(e=>e.kind==='relic'))assert.doesNotMatch(entry.hint,/marked relic/i);
  }
  const mustafar=c.sectorRewards(4,p).find(e=>e.name==='Imperial testament');
  assert.match(mustafar.hint,/Requires the Kyber Signet from Ilum/);
  assert.match(mustafar.hint,/30:00 Normal or 15:00 Hurry/);
  assert.match(mustafar.hint,/Testament Keeper/);
  assert.doesNotMatch(mustafar.hint,/with the Kyber Signet/i);
  const ilum=c.sectorRewards(12,p).find(e=>e.name==='Kyber signet');
  assert.match(ilum.hint,/passage east on Ilum/);
  assert.match(c.sectorRewards(1,p).find(e=>e.name==='Field manual').hint,/west of spawn/);
  assert.match(c.sectorRewards(2,p).find(e=>e.name==='Quartermaster cipher').hint,/northeast of spawn on Endor/);
  assert.match(c.sectorRewards(2,p).find(e=>e.name==='Galactic atlas').hint,/south of spawn on Endor/);
  assert.match(c.sectorRewards(3,p).find(e=>e.name==='Jedi star chart').hint,/north of spawn on Geonosis/);
  assert.match(c.sectorRewards(3,p).find(e=>e.name==='Force chronometer').hint,/south of spawn on Geonosis/);
  assert.match(c.sectorRewards(8,p).find(e=>e.name==='Signal amplifier').hint,/northeast of spawn on Ord Mantell/);
  assert.match(c.sectorRewards(9,p).find(e=>e.name==='Forbidden archive').hint,/south of spawn/);
  assert.match(c.sectorRewards(10,p).find(e=>e.name==='Merchant transponder').hint,/merchant near spawn on Kamino.*10,000 credits/);
  assert.match(c.sectorRewards(10,p).find(e=>e.name==='Ilum').hint,/Eclipse Sentinel on Kamino at 14:00 Normal or 7:00 Hurry/);
  assert.equal(c.sectorRewards(11,p).find(e=>e.name==='Jango Fett').hint,'Survive 10 minutes in Petranaki Arena using only one weapon');
  assert.match(c.sectorRewards(1,p).find(e=>e.name==='Salvage contract').hint,/field pickup far east/);
  const mortis=c.sectorUnlockPlan(13,j);
  assert.match(mortis.steps.find(s=>s.startsWith('Imperial testament')),/Requires the Kyber Signet from Ilum.*30:00 Normal or 15:00 Hurry.*Testament Keeper/);
  assert.match(mortis.steps.find(s=>s.startsWith('Memory prism')),/Discover 50 weapons/);
  assert.match(mortis.steps.find(s=>s.startsWith('Kyber signet')),/passage east on Ilum/);
  assert.match(c.sectorHints[12],/Eclipse Sentinel on Kamino at 14:00 Normal or 7:00 Hurry/);
  assert.match(c.sectorHints[13],/all eleven relics/);
  assert.match(c.sectorHints[14],/Reach level 80 in a run on Geonosis/);
  assert.match(c.sectorHints[7],/one campaign group/);
  assert.match(c.sectorHints[11],/all five campaign groups/);
});
