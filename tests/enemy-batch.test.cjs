const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../enemy-batch.js"),"utf8");
function setup(available=true){
  let creates=0,error=0,lost=false,lose;
  const noop=()=>{},matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  const g={canvas:{width:1688,height:780},globalAlpha:1,globalCompositeOperation:"source-over",filter:"none",shadowBlur:0,imageSmoothingEnabled:false,
    getTransform:()=>matrix,save:noop,restore:noop,setTransform:noop,drawImage:noop};
  const states=[];g.save=()=>states.push({...g});g.restore=()=>Object.assign(g,states.pop());
  const gl=new Proxy({MAX_TEXTURE_SIZE:1,NO_ERROR:0,getExtension:()=>null,getParameter:()=>4096,getShaderParameter:()=>true,getProgramParameter:()=>true,
    getError:()=>error,isContextLost:()=>lost,drawingBufferWidth:1688,drawingBufferHeight:780},{get:(o,k)=>k in o?o[k]:noop});
  const document={createElement(){creates++;return {getContext:kind=>kind==="webgl2"?(available?gl:null):{...g},addEventListener:(type,callback)=>{lose=callback}}}};
  const batch=vm.runInNewContext(source+";EnemyBatch",{document,Galaxy:{data:{enemies:{}}}});
  const run={world:0,t:1,fx:[],enemies:Array.from({length:600},()=>({x:0,y:0,hp:1}))};
  return {batch,g,run,gl,creates:()=>creates,fail:()=>{error=1},lose:()=>{lost=true;lose()}};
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
  const {batch,g,run,lose}=setup(),draw=g.drawImage;
  assert.equal(batch.begin(g,run,false),true);
  assert.equal(batch.sprite(g,run.enemies[0],{},0,0,32,32,0,0,32,32),true);
  assert.equal(g.drawImage,draw);assert.equal(batch.end(),true);
  assert.equal(batch.stats.sprites,1);
  assert.equal(batch.begin(g,run,false),true);lose();
  assert.equal(batch.end(),false);assert.equal(batch.begin(g,run,false),false);
});
test("GPU upload errors abandon the pass and request a clean Canvas2D redraw",()=>{
  const {batch,g,run,fail}=setup();
  assert.equal(batch.begin(g,run,false),true);fail();
  assert.equal(batch.sprite(g,run.enemies[0],{},0,0,32,32,0,0,32,32),true);
  assert.equal(batch.end(),false);assert.equal(batch.begin(g,run,false),false);
});

// 1000px sprites pack four to a page, so the four-page atlas holds exactly sixteen.
function atlas(){
  const env=setup(),{batch,g,run}=env,log=[];
  const sprites=list=>list.map(image=>batch.sprite(g,run.enemies[0],image,0,0,1000,1000,0,0,32,32));
  const fresh=n=>Array.from({length:n},()=>({}));
  const frame=list=>{const started=batch.begin(g,run,false),drawn=started?sprites(list):[];assert.equal(batch.end(),true);return {started,drawn}};
  return {...env,log,sprites,fresh,frame};
}
test("a full atlas is emptied and refilled after sprite canvases are replaced",()=>{
  const {batch,fresh,frame}=atlas();
  assert.ok(frame(fresh(16)).drawn.every(Boolean));
  for(let i=0;i<150;i++)frame([]);
  for(let generation=1;generation<=3;generation++){
    const replaced=fresh(16);
    assert.ok(frame(replaced).drawn.every(Boolean),"replacement sprites stay batched");
    assert.equal(batch.stats.reclaims,generation);
    assert.equal(batch.stats.pages,4);
    const uploads=batch.stats.uploads;
    for(let i=0;i<150;i++)frame(replaced);
    assert.equal(batch.stats.uploads,uploads,"no repeat uploads once resident");
  }
  assert.equal(batch.stats.fallbacks,0);
});
test("a sprite set larger than the atlas backs off to Canvas2D instead of thrashing",()=>{
  const {batch,fresh,frame}=atlas(),set=fresh(40);
  const first=frame(set);
  assert.equal(first.drawn.indexOf(false),32,"one refill, then stop");
  assert.ok(first.drawn.slice(32).every(drawn=>!drawn),"later sprites stay on Canvas so draw order holds");
  assert.deepEqual([batch.stats.reclaims,batch.stats.saturations,batch.stats.fallbacks,batch.stats.uploads],[1,1,1,32]);
  for(let i=0;i<600;i++)assert.equal(frame(set).started,false);
  assert.equal(batch.stats.uploads,32);
  assert.equal(frame(set.slice(0,4)).started,true,"batching is retried later");
});

test("new sprites are error-checked once per frame, and cached frames not at all",()=>{
  const {batch,g,run,gl,fresh,sprites,frame}=atlas();let checks=0;const read=gl.getError;gl.getError=()=>(checks++,read());
  const set=fresh(12);frame(set);assert.equal(checks,1);
  for(let i=0;i<5;i++)frame(set);assert.equal(checks,1);
});
test("an upload error in a frame that saturates the atlas still forces a redraw",()=>{
  const {batch,g,run,fail,fresh,sprites}=atlas();
  assert.equal(batch.begin(g,run,false),true);fail();
  assert.ok(sprites(fresh(40)).includes(false));
  assert.equal(batch.end(),false);assert.equal(batch.begin(g,run,false),false);
});
