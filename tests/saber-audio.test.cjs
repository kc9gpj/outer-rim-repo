const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Galaxy=require('../engine.js');
function harness(){
  const heard=[],timers=[],sources=[],levels=[];
  class Audio{
    constructor(src){this.src=src;this.paused=true}
    pause(){this.paused=true}
    play(){heard.push({src:this.src,volume:this.volume,rate:this.playbackRate,preservesPitch:this.preservesPitch});this.paused=false;return Promise.resolve()}
  }
  const audio={
    currentTime:1,decodeAudioData:async()=>({duration:2}),
    createBufferSource(){
      const s={connect(){return this},disconnect(){},start(t){this.started=t},stop(t){this.stopped=t}};
      sources.push(s);return s;
    },
    createGain(){return {context:audio,connect(){},disconnect(){},gain:{setValueAtTime(){},cancelAndHoldAtTime(){},setTargetAtTime(v){levels.push(v)}}}}
  };
  const c=vm.createContext({Galaxy,Audio,fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}),setTimeout:fn=>timers.push(fn)});
  const api=vm.runInContext(fs.readFileSync(require.resolve('../feedback.js'),'utf8')+';CombatAudio',c);
  return {api,audio,heard,timers,sources,levels,context:c};
}

test('red saber swings, throws and returns use the Steam Sith sounds without changing Jedi takes',()=>{
  const h=harness();
  h.api.play(h.audio,'saber@8',{pilot:0});h.api.play(h.audio,'saberFlight@10',{pilot:0});h.api.play(h.audio,'saberCatch@13',{pilot:0});
  assert.ok(h.heard[0].src.includes('saber-sith-swing'));
  assert.ok(h.heard[1].src.includes('saber-sith-flight'));
  assert.ok(h.heard[2].src.includes('saber-catch'));assert.equal(h.heard[2].rate,.84);assert.equal(h.heard[2].preservesPitch,false);
  h.api.play(h.audio,'saber@1',{pilot:8});h.api.play(h.audio,'saberFlight@0',{pilot:8});
  assert.ok(!h.heard[3].src.includes('sith'));assert.ok(h.heard[4].src.includes('/saber-flight.mp3'));
  assert.ok(h.heard.every(s=>s.volume>0&&s.volume<.6));
});

test('Anakin mixes both saber tones quietly, while signature white and red blades retain their own sounds',()=>{
  const h=harness();h.api.play(h.audio,'sundering@12',{pilot:1});
  assert.ok(h.heard[0].src.includes('divided-cut'));assert.equal(h.timers.length,1);
  h.timers.shift()();assert.ok(h.heard[1].src.includes('saber-sith-swing'));
  assert.deepEqual([...h.api.saberMix([{pilot:12,gear:{sundering:1}}])],[.5,.5]);
  assert.deepEqual([...h.api.saberMix([{pilot:10,gear:{twins:1}}])],[0,1]);
  assert.deepEqual([...h.api.saberMix([{pilot:4,gear:{twins:1}}])],[1,0]);
  assert.deepEqual([...h.api.saberMix([{pilot:7,gear:{staff:1}}])],[0,1]);
  assert.deepEqual([...h.api.saberMix([{pilot:12,downed:true,gear:{sundering:1}}])],[0,0]);
});

test('hum loops reuse sources, stop on pause and cancel pending paired swings',async()=>{
  const h=harness(),actors=[{pilot:12,gear:{sundering:1}}];
  h.api.syncSabers(h.audio,actors,true);await new Promise(resolve=>setImmediate(resolve));
  h.api.syncSabers(h.audio,actors,true);assert.equal(h.sources.length,2);
  assert.equal(h.sources[0].started,1);assert.equal(h.sources[1].started,1.045);
  for(let i=0;i<10;i++)h.api.syncSabers(h.audio,actors,true);
  assert.equal(h.sources.length,2);assert.ok(h.levels.every(v=>v<=.14));
  h.api.play(h.audio,'sundering@12',{pilot:12});const count=h.heard.length;
  h.api.syncSabers(h.audio);h.timers.shift()();
  assert.equal(h.heard.length,count);assert.ok(h.sources.every(s=>s.stopped===1.08));
});

test('actual thrown sabers carry audio ownership and returning cues without changing flight stats',()=>{
  const r=new Galaxy.Survivor(8,0);r.gear={throw:1};r.refreshStats();r.setViewport(1200,700);r.attack({id:'throw',i:0,count:1});
  assert.ok(r.events.has('saberFlight@8'));const shot=r.shots[0];
  shot.reversed=true;shot.x=r.x;shot.y=r.y;r.events.clear();r.advanceWeapons(0);
  assert.ok(r.events.has('saberCatch@8'));assert.equal(shot.damage,r.weaponStats('throw').power*r.stats.power);
  r.events.clear();r.advanceWeapons(0);assert.ok(!r.events.has('saberCatch@8'));
});

test('a temporary hum download failure retries after a delay instead of remaining silent or flooding requests',async()=>{
  const h=harness();let attempts=0;
  h.context.fetch=async()=>{attempts++;if(attempts<=2)throw Error('offline');return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}};
  const actors=[{pilot:1,gear:{saber:1}}];
  h.api.syncSabers(h.audio,actors,true);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(attempts,2);assert.equal(h.sources.length,0);
  h.audio.currentTime=2;h.api.syncSabers(h.audio,actors,true);assert.equal(attempts,2);
  h.audio.currentTime=7;h.api.syncSabers(h.audio,actors,true);await new Promise(resolve=>setImmediate(resolve));
  h.api.syncSabers(h.audio,actors,true);assert.equal(attempts,4);assert.equal(h.sources.length,1);
});

test('mission audio includes rescued saber allies with their own colors',()=>{
  const h=harness();let actors,active;
  const run={pilot:7,gear:{rockets:1},mode:'play',fields:[],fx:[],ally:{pilot:8},secondAlly:{pilot:1}};
  const c=vm.createContext({run,sound:true,document:{hidden:false},audio:h.audio,seismicQuiet:false,showingChest:()=>false,Coop:{guest:false,blocked:()=>false},lightningVolume:()=>0,CombatAudio:{syncLightning(){},syncSabers(a,list,playing){actors=list;active=playing}},SectorMusic:{update(){}},profile:{music:false},testing:false,setSeismicQuiet(){},syncInquisitorOutro(){}});
  const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(app.slice(app.indexOf('function updateMissionAudio(){'),app.indexOf('let lastDraftAt=')),c);
  c.updateMissionAudio();assert.equal(active,true);assert.ok(actors.includes(run.ally)&&actors.includes(run.secondAlly));
  assert.deepEqual([...h.api.saberMix(actors)],[1,1]);
  run.mode='paused';c.updateMissionAudio();assert.equal(active,false);
});
