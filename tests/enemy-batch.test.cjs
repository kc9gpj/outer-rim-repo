const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../enemy-batch.js"),"utf8");
function setup(available=true){
  let creates=0,error=0,lost=false,lose,errorReads=0;
  const noop=()=>{},matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  const g={canvas:{width:1688,height:780},globalAlpha:1,globalCompositeOperation:"source-over",filter:"none",shadowBlur:0,imageSmoothingEnabled:false,
    getTransform:()=>matrix,save:noop,restore:noop,setTransform:noop,drawImage:noop};
  const states=[];g.save=()=>states.push({...g});g.restore=()=>Object.assign(g,states.pop());
  const gl=new Proxy({MAX_TEXTURE_SIZE:1,NO_ERROR:0,getExtension:()=>null,getParameter:()=>4096,getShaderParameter:()=>true,getProgramParameter:()=>true,
    getError:()=>{errorReads++;return error},isContextLost:()=>lost},{get:(o,k)=>k in o?o[k]:noop});
  const document={createElement(){creates++;return {getContext:kind=>kind==="webgl2"?(available?gl:null):{...g},addEventListener:(type,callback)=>{lose=callback}}}};
  const batch=vm.runInNewContext(source+";EnemyBatch",{document,Galaxy:{data:{enemies:{}}}});
  const run={world:0,t:1,fx:[],enemies:Array.from({length:600},()=>({x:0,y:0,hp:1}))};
  return {batch,g,run,creates:()=>creates,errorReads:()=>errorReads,fail:()=>{error=1},lose:()=>{lost=true;lose()}};
}
test("enemy batching is lazy and excludes light, large-canvas and overlay scenes",()=>{
  const {batch,g,run,creates}=setup();
  run.enemies.length=449;assert.equal(batch.begin(g,run,false),false);
  run.enemies.length=600;g.canvas.width=3840;g.canvas.height=2160;assert.equal(batch.begin(g,run,false),false);
  g.canvas.width=1688;g.canvas.height=780;
  for(const change of [{rank:1},{mara:true},{walker:"atat"},{aat:true},{fambaa:true},{frozen:2},{gripUntil:2},{strikeAt:2},{swingAt:2},{action:"shield"},{windup:1},{brandUntil:2}]){
    const enemy={...change};run.enemies[0]=enemy;assert.equal(batch.begin(g,run,false),false);
  }
  assert.equal(creates(),0);
});
test("unavailable WebGL falls back permanently without throwing or repeated creation",()=>{
  const {batch,g,run,creates}=setup(false);
  assert.equal(batch.begin(g,run,false),false);assert.equal(batch.end(),true);
  assert.equal(batch.begin(g,run,false),false);assert.equal(creates(),1);
});
test("batching keeps context methods intact and requests a full redraw after GPU loss",()=>{
  const {batch,g,run,lose,errorReads}=setup(),draw=g.drawImage;
  assert.equal(batch.begin(g,run,false),true);
  assert.equal(batch.sprite(g,run.enemies[0],{},0,0,32,32,0,0,32,32),true);
  assert.equal(g.drawImage,draw);assert.equal(batch.end(),true);
  assert.equal(errorReads(),1);
  assert.equal(batch.stats.sprites,1);
  assert.equal(batch.begin(g,run,false),true);lose();
  assert.equal(batch.end(),false);assert.equal(batch.begin(g,run,false),false);
});
test("GPU upload errors abandon the pass and request a clean Canvas2D redraw",()=>{
  const {batch,g,run,fail}=setup();
  assert.equal(batch.begin(g,run,false),true);fail();
  assert.equal(batch.sprite(g,run.enemies[0],{},0,0,32,32,0,0,32,32),false);
  assert.equal(batch.end(),false);assert.equal(batch.begin(g,run,false),false);
});
