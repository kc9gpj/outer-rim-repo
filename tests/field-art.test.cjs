const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

test("gameplay draws the pixel sheets for every operative and sector",()=>{
  const draws=[],scales=[],labels=[],arcs=[];
  const g=new Proxy({drawImage:(...args)=>draws.push(args),scale:(...args)=>scales.push(args),fillText:(...args)=>labels.push(args),arc:(...args)=>arcs.push(args)},{get:(obj,key)=>obj[key]??(()=>{})});
  class Image {
    set src(url){
      const file=url.split("?")[0];
      const data=fs.readFileSync(path.join(__dirname,"..",file));
      this.file=file;
      if(file.endsWith(".webp")){
        assert.equal(data.toString("ascii",12,16),"VP8L");
        this.naturalWidth=1+(data.readUInt32LE(21)&16383);
        this.naturalHeight=1+((data.readUInt32LE(21)>>>14)&16383);
      }
    }
  }
  let preferenceChanged;
  const matchMedia=()=>({matches:false,addEventListener:(_,callback)=>{preferenceChanged=callback}});
  const context=vm.createContext({Image,matchMedia,Art:{},Galaxy:require("../engine.js"),document:{createElement:()=>({getContext:()=>g})}});
  vm.runInContext(fs.readFileSync(require.resolve("../opus-art.js"),"utf8"),context);
  const walkRows={0:0,6:1,7:2,8:3,14:4,16:5,20:6,12:7,15:8};
  for(const id of [8,19,20])assert.doesNotThrow(()=>context.Art.operative(g,id,0,0));
  for(const [id] of context.Galaxy.pilots.entries()){
    for(const armed of [true,false]){
      context.Art.operative(g,id,0,0,1,armed,{walking:true,walkCycle:.75});
      const [image,x,y]=draws.pop();
      const selected=walkRows[id]!==undefined;
      assert.equal(image.file,"media/field-sprites/operative"+(selected?"-walk":"s")+".webp");
      assert.deepEqual([x,y],selected?[(armed?6:14)*72,walkRows[id]*72]:[(armed?4:9)*72,id*72]);
    }
  }
  for(const [id,row] of Object.entries(walkRows)){
    const actor={walking:true,walkWeight:1,walkLeft:true};
    for(const armed of [true,false]){
      for(let frame=0;frame<8;frame++){
        actor.walkCycle=(frame+.5)/8;
        context.Art.operative(g,Number(id),3,5,1,armed,actor,false,1);
        const [image,x,y]=draws.pop();
        assert.equal(image.file,"media/field-sprites/operative-walk.webp");
        assert.deepEqual([x,y],[(frame+(armed?0:8))*72,row*72]);
        assert.ok(scales.at(-1)[0]<0);
      }
    }
    actor.walking=false;actor.walkWeight=0;
    context.Art.operative(g,Number(id),0,0,1,true,actor);
    assert.equal(draws.pop()[0].file,"media/field-sprites/operatives.webp");
    actor.walking=true;actor.walkWeight=1;
    context.Art.operative(g,Number(id),0,0,1,true,actor,true,2);
    assert.equal(draws.pop()[0].file,"media/field-sprites/operatives.webp");
  }
  for(const id of [7,18,9,19]){
    const actor={walking:id!==7,walkCycle:.25,walkLeft:false};
    const frame=(time,reduce=false)=>{
      context.Art.operative(g,id,0,0,1,true,actor,reduce,time);
      const [image,x,y]=draws.pop();
      return [image.file,x,y];
    };
    frame(1);
    actor.walkLeft=true;
    const turn=frame(2),settled=frame(2.3);
    assert.equal(turn[0],"media/field-sprites/operative-motion.webp");
    assert.equal(turn[1],settled[1]);
    assert.equal(turn[2],settled[2]+72);
    assert.equal(frame(3,true)[0],"media/field-sprites/operatives.webp");
  }
  for(const duel of ["vader","mara"]){
    const actor={[duel]:true,x:5,y:5,phase:0};
    const frame=(time)=>{context.Art.enemy(g,4,actor,time);return draws.pop()[1]};
    assert.notEqual(frame(0),frame(.25));
    actor.frozen=3;actor.frozenAt=.25;
    assert.equal(frame(1),frame(2));
  }
  for(const [world,id] of [[2,"BOSS_XLSTALKER"],[9,"BOSS_XLSTALKER"],[9,"BOSS_XLDROWNER"],[11,"BOSS_ENDER_RASH"],[11,"BOSS_DRAGOGION"],[9,"SKETAMARI"],[2,"MASK_SILVER"],[0,"BOSS_XLDEATH"]]){
    const row=context.Galaxy.data.enemies[id];
    const danger={x:3,y:4,r:15,bodyR:45,bodyX:1,bodyY:-2,form:4,role:1,rank:0,hp:100,maxHp:100,refID:id,contact:row.power};
    const before=JSON.stringify(danger);arcs.length=0;labels.length=0;
    context.Art.enemy(g,world,danger,1);
    assert.deepEqual(arcs[0],[4,2,45,0,Math.PI*2]);
    assert.equal(labels.length,0);assert.equal(JSON.stringify(danger),before);
    arcs.length=0;
    context.Art.enemy(g,world,{...danger,contact:18},1);
    assert.equal(arcs.length,0);
  }
  const tusken={x:0,y:0,r:10,form:1,role:1,rank:0,hp:1,maxHp:1};
  function raiderSheets(){
    draws.length=0;
    context.Art.enemy(g,0,tusken,1,{x:2,y:0,playerRadius:8});
    return draws.map(([image])=>image.file).filter(Boolean);
  }
  assert.ok(raiderSheets().includes("media/field-sprites/enemy-motion.webp"));
  preferenceChanged({matches:true});
  assert.ok(raiderSheets().includes("media/field-sprites/sector-0.webp"));
  preferenceChanged({matches:false});
  for(const world of [0,2,7,14]){
    draws.length=0;
    context.Art.enemy(g,world,{...tusken,rank:1,reaper:true,phase:0},1);
    const [image,,y]=draws.find(([image])=>image.file);
    assert.equal(image.file,"media/field-sprites/enemy-motion.webp");
    assert.equal(y,4*128);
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
