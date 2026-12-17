const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const Leaderboard=require('../leaderboard.js');

const source=fs.readFileSync(require.resolve('../app.js'),'utf8').match(/function missionResults\(\)\{[^]*?\n\}/)?.[0];
assert.ok(source);

function render(extra={}){
  const run=Object.assign({
    pilot:14,world:4,mode:'won',stageTime:1800,level:35,kills:1200,credits:250,
    scorecard:{'P1/14':{kills:1200,damage:80000,bosses:2,weapons:{saber:80000}}},
    partialScore:false,fast:false,inverse:false,endless:false,cycle:1
  },extra);
  return vm.runInNewContext(source+';missionResults()',{
    run,pilots:Galaxy.pilots,Galaxy,gear:Galaxy.gear,
    Coop:{guest:false,other:()=>null},Leaderboard,missionTime:()=> '30:00'
  });
}

test('mission results show the leaderboard high score computed from run stats',()=>{
  const html=render();
  assert.ok(html.includes('<dt>High score</dt><dd>29,300</dd>'),html);
  assert.ok(html.includes('<dt>Time survived</dt><dd>30:00</dd>'));
  assert.ok(html.includes('<dt>Kills</dt><dd>1,200</dd>'));
});

test('mission results high score reflects mode multipliers and the clear bonus',()=>{
  assert.ok(render({fast:true}).includes('<dt>High score</dt><dd>36,625</dd>'));
  assert.ok(render({mode:'lost'}).includes('<dt>High score</dt><dd>24,300</dd>'));
});
