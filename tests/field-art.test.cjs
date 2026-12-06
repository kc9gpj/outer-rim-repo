const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

test("gameplay draws the pixel sheets for every operative and sector",()=>{
  const draws=[];
  const g=new Proxy({drawImage:(...args)=>draws.push(args)},{get:(obj,key)=>obj[key]??(()=>{})});
  class Image {
    set src(file){
      const data=fs.readFileSync(path.join(__dirname,"..",file));
      this.file=file;
      if(file.endsWith(".webp")){
        assert.equal(data.toString("ascii",12,16),"VP8L");
        this.naturalWidth=1+(data.readUInt32LE(21)&16383);
      }
    }
  }
  const context=vm.createContext({Image,Art:{},Galaxy:require("../engine.js"),document:{createElement:()=>({getContext:()=>g})}});
  vm.runInContext(fs.readFileSync(require.resolve("../opus-art.js"),"utf8"),context);
  for(const [id] of context.Galaxy.pilots.entries()){
    for(const armed of [true,false]){
      context.Art.operative(g,id,0,0,1,armed,{walking:true,walkCycle:.75});
      const [image,x,y]=draws.pop();
      assert.equal(image.file,"media/field-sprites/operatives.webp");
      assert.deepEqual([x,y],[(armed?4:9)*72,id*72]);
    }
  }
  for(const duel of ["vader","mara"]){
    const actor={[duel]:true,x:5,y:5,phase:0};
    const frame=(time)=>{context.Art.enemy(g,4,actor,time);return draws.pop()[1]};
    assert.notEqual(frame(0),frame(.25));
    actor.frozen=3;actor.frozenAt=.25;
    assert.equal(frame(1),frame(2));
  }
  for(const [world] of context.Galaxy.worlds.entries()){
    for(const [boss,variant,slot] of [[false,1,1],[true,undefined,world<7?15:6]]){
      if(boss&&world===1)continue;
      context.Art.enemyBody(world,1,boss,0,false,undefined,variant);
      const [image,,y]=draws.pop();
      assert.equal(image.file,"media/field-sprites/sector-"+world+".webp");
      assert.equal(y,128*slot);
    }
  }
});
