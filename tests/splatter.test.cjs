const test=require("node:test");
const fs=require("node:fs");
const vm=require("node:vm");
const Galaxy=require("../engine.js");

test("the Mortis boss renders hit particles and reduced-motion remains",()=>{
  const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]||(()=>{})});
  const Art={hash:()=>.5,enemyBody:()=>({}),enemyScale:()=>1,enemyArtScale:1,poly(){}};
  const document={createElement:()=>({getContext:()=>g})};
  const fx=vm.runInNewContext(fs.readFileSync(require.resolve("../splatter.js"),"utf8")+";Splatter",{Art,Galaxy,document});
  const run=new Galaxy.Survivor(0,13);
  run.director();
  const boss=run.enemies.find(e=>e.rank===2);
  for(const dead of [false,true]){
    run.damage(boss,dead?boss.hp:1,0,0,"bolt");
    fx.hit(run,boss,0,"bolt");
    fx.draw(g,run,boss.x-200,boss.y-200,400,400,!dead,dead);
  }
});
