const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {Survivor}=require('../engine.js');

const appSource=fs.readFileSync(require.resolve('../app.js'),'utf8');

function appFunction(name){
  const source=appSource.match(new RegExp('function '+name+'\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}'))?.[0];
  assert.ok(source,name+' is defined');
  return source;
}

function finaleHarness(run=caughtRun(),reducedMotion=false){
  let now=1000;
  const heard=[],players=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true;players.push(this)}
    pause(){this.paused=true;this.pauses=(this.pauses||0)+1}
    play(){this.paused=false;heard.push(this.src);return Promise.resolve()}
  }
  const elements={
    modal:{hidden:true,querySelector:()=>null},
    hud:{inert:false},
    lab:{querySelectorAll:()=>[]}
  };
  const context=vm.createContext({
    run,reducedMotion,sound:true,profile:{music:true},Audio,$:id=>elements[id],screen:'play',
    Coop:{watchedReward:()=>null,rewardSeconds:()=>0,guest:false},
    showingChest:()=>false,trackPlayTime(){},document:{hidden:false},
    pauseMapObserver:null,testing:true,banishMode:false,
    syncCampaign(){},world:0,worlds:[['Test sector']],missionTime:()=> '2:00',
    menuCue(){},missionResults:()=>'',refreshRedeploy(){},
    performance:{now:()=>now}
  });
  const source='const inquisitorHolds=new WeakMap();let inquisitorOutro=null;'+
    ['prepareInquisitorOutro','stopInquisitorOutro','inquisitorHold','syncInquisitorOutro','dialog'].map(appFunction).join('\n');
  const api=vm.runInContext(source+';({inquisitorHold,syncInquisitorOutro,stopInquisitorOutro,dialog})',context);
  return {...api,context,elements,heard,players,at:age=>{now=1000+age}};
}

function caughtRun(){
  const run=new Survivor(0,0,()=>.5);
  run.reaperTime=true;run.hp=1;
  const pursuer=run.spawnUnit('BOSS_XLDEATH',true,0,{x:0,y:0});
  Object.assign(pursuer,{reaper:true,r:40,bodyR:0,contact:100});
  run.touchEnemy(pursuer);
  return run;
}

test('the late Inquisitor pursuer is slowed slightly',()=>{
  const run=new Survivor(0,12,()=>.5),baseline=new Survivor(0,12,()=>.5);
  run.t=baseline.t=120;
  run.director();
  const pursuer=run.enemies.find(e=>e.reaper);
  const reference=baseline.spawnUnit('BOSS_XLDEATH',true);
  assert.ok(pursuer);
  assert.equal(pursuer.speed,reference.speed*.8);
});

test('a lethal Inquisitor catch records the encounter without changing the win',()=>{
  const run=caughtRun();
  assert.equal(run.mode,'won');
  assert.equal(run.inquisitorCaught,true);
  assert.equal(Object.hasOwn(run,'reaperImpact'),false);
  const enemy=run.enemies.find(e=>e.reaper);
  run.touchEnemy(enemy);
  assert.equal(run.inquisitorCaught,true);
});

test('surviving contact does not trigger the finale',()=>{
  const run=new Survivor(0,0,()=>.5);
  run.reaperTime=true;
  const enemy=run.spawnUnit('BOSS_XLDEATH',true,0,{x:0,y:0});
  Object.assign(enemy,{reaper:true,r:40,contact:1});
  run.touchEnemy(enemy);
  assert.equal(run.mode,'play');
  assert.equal(run.inquisitorCaught,undefined);
});

test('the static hold lasts 2.8 seconds once per caught run',()=>{
  const h=finaleHarness();
  for(const [age,active] of [[0,true],[1200,true],[2799,true],[2800,false],[9000,false]]){
    h.at(age);
    assert.equal(h.inquisitorHold(),active);
  }
  h.context.run=caughtRun();
  assert.equal(h.inquisitorHold(),true);
});

test('the local Steam cue plays once during the hold and stops before results',()=>{
  const h=finaleHarness();
  for(const age of [0,16,500,2700]){h.at(age);h.syncInquisitorOutro()}
  assert.deepEqual(h.heard,['audio/music/jko-mission-complete.mp3']);
  assert.equal(h.players[0].preload,'auto');
  assert.equal(h.players[0].paused,false);
  h.at(2800);h.syncInquisitorOutro();
  assert.equal(h.players[0].paused,true);
  assert.equal(h.players[0].currentTime,0);
  h.at(9000);h.syncInquisitorOutro();
  assert.equal(h.heard.length,1);
  const pauses=h.players[0].pauses;
  h.at(9001);h.syncInquisitorOutro();
  assert.equal(h.players[0].pauses,pauses);
});

test('sound off, music off, and hidden pages suppress the cue without extending the hold',()=>{
  for(const setting of ['sound','music','hidden']){
    const h=finaleHarness();
    if(setting==='sound')h.context.sound=false;
    if(setting==='music')h.context.profile.music=false;
    if(setting==='hidden')h.context.document.hidden=true;
    h.syncInquisitorOutro();
    assert.deepEqual(h.heard,[]);
    h.at(2800);h.dialog();
    assert.equal(h.elements.modal.hidden,false);
  }
  const h=finaleHarness();
  h.syncInquisitorOutro();
  h.context.sound=false;h.syncInquisitorOutro();
  assert.equal(h.players[0].paused,true);
  h.context.sound=true;h.syncInquisitorOutro();
  assert.equal(h.heard.length,1);
});

test('unavailable audio does not block stage-complete results',async()=>{
  const h=finaleHarness();
  h.context.Audio=class {pause(){}play(){return Promise.reject(Error('blocked'))}};
  h.syncInquisitorOutro();
  await Promise.resolve();
  h.at(2800);h.syncInquisitorOutro();h.dialog();
  assert.equal(h.elements.modal.hidden,false);
  assert.match(h.elements.modal.innerHTML,/MISSION COMPLETE/);
});

test('results are built and focused only after the static hold finishes',()=>{
  const h=finaleHarness();
  h.dialog();
  assert.equal(h.elements.modal.hidden,true);
  assert.equal(h.elements.hud.inert,true);
  assert.equal(h.elements.modal.innerHTML,undefined);
  assert.equal(h.context.screen,'play');
  h.at(2799);h.dialog();
  assert.equal(h.elements.modal.hidden,true);
  h.at(2800);h.dialog();
  assert.equal(h.elements.modal.hidden,false);
  assert.match(h.elements.modal.innerHTML,/MISSION COMPLETE/);
  assert.match(h.elements.modal.innerHTML,/The Inquisitor caught you after 2:00/);
  h.at(9000);h.dialog();
  assert.equal(h.elements.modal.hidden,false);
});

test('reduced motion skips the optional hold and cue and never replays them when disabled',()=>{
  for(const midway of [false,true]){
    const h=finaleHarness(caughtRun(),!midway);
    h.syncInquisitorOutro();h.dialog();
    if(midway){h.at(1200);h.context.reducedMotion=true;h.syncInquisitorOutro();h.dialog()}
    assert.equal(h.elements.modal.hidden,false);
    assert.match(h.elements.modal.innerHTML,/MISSION COMPLETE/);
    h.context.reducedMotion=false;h.dialog();
    assert.equal(h.inquisitorHold(),false);
    assert.equal(h.elements.modal.hidden,false);
    assert.equal(h.heard.length,midway?1:0);
    assert.ok(h.players.every(player=>player.paused));
  }
});

test('ordinary victory and defeat show results immediately without a camera finale',()=>{
  for(const mode of ['won','lost']){
    const run=new Survivor(0,0,()=>.5);
    run.mode=mode;
    const h=finaleHarness(run);
    assert.equal(h.inquisitorHold(),false);
    h.syncInquisitorOutro();
    assert.deepEqual(h.heard,[]);
    h.dialog();
    assert.equal(h.elements.modal.hidden,false);
    assert.match(h.elements.modal.innerHTML,new RegExp(mode==='won'?'MISSION COMPLETE':'MISSION FAILED'));
    if(mode==='won')assert.match(h.elements.modal.innerHTML,/Sector secured at 2:00/);
  }
});

test('the rejected zoom, pan, vignette, and impact tracking are gone',()=>{
  assert.doesNotMatch(appSource,/drawReaperFinale|reaperFinale|reaperImpact|inquisitorCamera|impactEase|zoom=1\+3\.2/);
  assert.match(appFunction('draw'),/s=cameraScale\(\),W=cw\/s,H=ch\/s,ox=run\.x-W\/2,oy=run\.y-H\/2/);
  assert.match(appFunction('updateMissionAudio'),/syncInquisitorOutro\(\)/);
  assert.match(appSource,/function home\(\)\{stopInquisitorOutro\(\)/);
  assert.match(appSource,/function start\(restored=null\)\{stopInquisitorOutro\(\)/);
  assert.match(appSource,/window\.addEventListener\("pagehide",stopInquisitorOutro\)/);
});

test('the outro asset retains its exact local Steam attribution',()=>{
  const asset=fs.readFileSync(require.resolve('../audio/music/jko-mission-complete.mp3'));
  const source=fs.readFileSync(require.resolve('../audio/music/jko-mission-complete.source.txt'),'utf8');
  const sources=JSON.parse(fs.readFileSync(require.resolve('../audio/music/sources.json'),'utf8'));
  assert.ok(asset.length>10000);
  assert.match(source,/Jedi Knight II: Jedi Outcast \(Steam app 6030\)/);
  assert.match(source,/GameData\/base\/assets0\.pk3/);
  assert.match(source,/music\/goodsmall\.mp3/);
  assert.match(source,/project owner confirms redistribution rights/);
  assert.equal(sources['jko-mission-complete'].steam_app_id,6030);
  assert.equal(sources['jko-mission-complete'].entry,'music/goodsmall.mp3');
  assert.doesNotMatch(source,/\/home\/[^ ]+Steam/);
});

test('results clearly label victory and defeat',()=>{
  const css=fs.readFileSync(require.resolve('../style.css'),'utf8');
  assert.match(appSource,/mode==="won"\?"MISSION COMPLETE":"MISSION FAILED"/);
  assert.match(appSource,/result-hero '\+\(mode==="won"\?"secured":"failed"\)/);
  assert.match(css,/\.result-hero\.secured/);
  assert.match(css,/\.result-hero\.failed/);
});

test('guest pause dialog renders the current stats panel',()=>{
  const guestBranch=appSource.match(/if\(Coop\.guest\)\{\s*body="The host paused the mission\.";[\s\S]*?\n\s*\}/)?.[0];
  assert.ok(guestBranch);
  let statsCalls=0;
  const context=vm.createContext({
    Coop:{guest:true},body:"",buttons:"",testing:false,map:"<map>",
    pauseLoadout:()=>"<loadout>",characterStats:()=>{statsCalls++;return "<stats>"},
    fullscreenButton:()=>""
  });
  vm.runInContext(guestBranch,context);
  assert.equal(context.body,"The host paused the mission.");
  assert.equal(statsCalls,1);
  assert.match(context.buttons,/<stats>/);
  assert.doesNotMatch(context.buttons,/undefined/);
});
