const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function culling(){
  const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const start=source.indexOf('function worldBoundsVisible(');
  const end=source.indexOf('\nfunction draw(){',start);
  return vm.runInNewContext(source.slice(start,end)+';({worldBoundsVisible,effectVisible,shotVisible,hazardVisible})',{Math,Number});
}

test('world culling keeps anything that can touch the viewport',()=>{
  const {worldBoundsVisible}=culling(),view={ox:0,oy:0,width:100,height:80};
  const visible=(x0,y0,x1,y1,pad)=>worldBoundsVisible(x0,y0,x1,y1,pad,view.ox,view.oy,view.width,view.height);
  assert.equal(visible(50,40,50,40,0),true);
  assert.equal(visible(-10,40,-10,40,10),true);
  assert.equal(visible(-11,40,-11,40,10),false);
  assert.equal(visible(-60,40,10,40,0),true);
  assert.equal(visible(110,40,110,40,9),false);
});

test('effect, projectile and hazard bounds include their visible reach',()=>{
  const {effectVisible,shotVisible,hazardVisible}=culling(),view={ox:0,oy:0,width:100,height:80};
  const visible=fn=>fn(view.ox,view.oy,view.width,view.height);
  assert.equal(visible((...args)=>effectVisible({x:-100,y:40,r:100},...args)),true);
  assert.equal(visible((...args)=>effectVisible({x:-120,y:40,tx:10,ty:40,r:0},...args)),true);
  assert.equal(visible((...args)=>effectVisible({x:-150,y:40,r:50},...args)),false);
  assert.equal(visible((...args)=>effectVisible({},...args)),true);
  assert.equal(visible((...args)=>shotVisible({x:-60,y:40,radius:8,size:1},...args)),false);
  assert.equal(visible((...args)=>shotVisible({x:-40,y:40,orbit:20,radius:8,size:1},...args)),true);
  assert.equal(visible((...args)=>hazardVisible({k:'bolt',x:-100,y:40,vx:50,vy:0,wait:.5},...args)),true);
  assert.equal(visible((...args)=>hazardVisible({x:-70,y:40,fromX:-50,fromY:40,tx:10,ty:40,r:1},...args)),true);
});
