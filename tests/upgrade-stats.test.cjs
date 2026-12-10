const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');
const css=fs.readFileSync(require.resolve('../style.css'),'utf8');
const statsSource=appSource.match(/function characterStats\([^]*?\n\}/)?.[0];
const dialogSource=appSource.match(/function dialog\(\)\{[^]*?\n\}/)?.[0];
assert.ok(statsSource);
assert.ok(dialogSource);

function equippedRun(){
  const run=new Galaxy.Survivor(14,0,()=>.5);
  run.level=26;
  run.gear={lens:4,plating:2,boots:3,splitter:2,bacta:2,core:2};
  run.equip({power:2,hull:1});
  run.hp=97;
  return run;
}

function statsRenderer(run){
  return vm.runInNewContext(statsSource+';characterStats',{run,pilots:Galaxy.pilots});
}

test('upgrade stats include the selected operative, current HP, level growth, passives, and shop bonuses',()=>{
  const run=equippedRun(),render=statsRenderer(run),html=render('upgrade');
  assert.match(html,/class="upgrade-stats" aria-labelledby="upgrade-stats-title"/);
  assert.match(html,/id="upgrade-stats-title">Han Solo · Current stats/);
  for(const [label,value] of [['HP','97 / 144'],['Recovery','0.4 / s'],['Armor','2'],['Move speed','+50%'],['Damage','+65%'],['Extra projectiles','+2']]){
    assert.ok(html.includes('<dt>'+label+'</dt><dd>'+value+'</dd>'),label);
  }
  assert.doesNotMatch(html,/pause-stats|NaN|undefined/);
  assert.match(render(),/class="pause-stats" aria-labelledby="pause-stats-title"/);
});

test('stats are regenerated from current equipment and remaining draft resources',()=>{
  const run=equippedRun(),render=statsRenderer(run);
  run.gear.lens=5;run.gear.splitter=1;run.refreshStats();
  run.stats.revivals=3;run.revived=1;run.redrawsLeft=4;run.skips=2;run.banishes=1;
  const html=render('upgrade');
  for(const [label,value] of [['Damage','+75%'],['Extra projectiles','+1'],['Revives left','2'],['Re-rolls left','4'],['Skips left','2'],['Banishes left','1']]){
    assert.ok(html.includes('<dt>'+label+'</dt><dd>'+value+'</dd>'),label);
  }
});

test('temporary effective damage uses the operative getter rather than base damage',()=>{
  const run=new Galaxy.Run(0,0,()=>.5),render=statsRenderer(run);
  run.gear.lens=2;run.t=1;run.overchargeUntil=20;
  const damage=Math.round((run.might-1)*100);
  assert.ok(render('upgrade').includes('<dt>Damage</dt><dd>+'+damage+'%</dd>'));
});

test('the choice dialog keeps stats and upgrade controls together without adding focus targets',()=>{
  const run=equippedRun();
  run.mode='choice';run.cards=['lens'];run.banishes=1;run.skips=2;
  const modal={querySelector:()=>null},elements={modal,hud:{},lab:{querySelectorAll:()=>[]}};
  const context=vm.createContext({
    run,Galaxy,pilots:Galaxy.pilots,gear:Galaxy.gear,$:id=>elements[id],
    inquisitorHold:()=>false,Coop:{watchedReward:()=>null,rewardSeconds:()=>0,other:()=>null},
    showingChest:()=>false,screen:'play',document:{hidden:false},trackPlayTime(){},
    pauseMapObserver:null,testing:true,banishMode:false,choiceRun:null,choiceLevel:0,
    performance:{now:()=>1000},powerIcon:()=>'',recipe:()=>'',loadout:()=>'<div class="loadout"></div>',
    checkpointMission(){}
  });
  vm.runInContext(statsSource+'\n'+dialogSource+';dialog()',context);
  const html=modal.innerHTML;
  assert.match(html,/class="dialog mode-choice" role="dialog" aria-modal="true"/);
  assert.match(html,/class="upgrade-layout"><div class="upgrade-options">/);
  assert.match(html,/data-card="0"/);
  assert.match(html,/data-act="redraw"/);
  assert.match(html,/data-act="banish-mode"/);
  assert.match(html,/data-act="skip"/);
  assert.ok(html.indexOf('data-act="skip"')<html.indexOf('class="upgrade-stats"'));
  assert.equal((html.match(/id="upgrade-stats-title"/g)||[]).length,1);
  assert.doesNotMatch(html.match(/<section class="upgrade-stats"[^]*?<\/section>/)[0],/<button|tabindex|position:/);
});

test('upgrade layout stacks by default, adds a sidebar only with room, and keeps the dialog scrollable',()=>{
  assert.match(css,/#game #modal \.dialog\.mode-choice \{ max-height:100%;overflow:auto;overscroll-behavior:contain; \}/);
  assert.match(css,/\.upgrade-layout \{ display:grid;grid-template-columns:minmax\(0,1fr\);gap:14px;align-items:start; \}/);
  assert.match(css,/\.upgrade-options,\.upgrade-stats \{ min-width:0; \}/);
  assert.match(css,/@media \(min-width:1100px\) and \(min-height:650px\) \{[^]*?\.upgrade-layout \{ grid-template-columns:minmax\(0,1fr\) 270px;/);
  assert.match(css,/\.upgrade-stats dl \{ display:grid;grid-template-columns:repeat\(auto-fit,minmax\(min\(180px,100%\),1fr\)\)/);
});
