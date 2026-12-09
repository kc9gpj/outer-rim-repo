const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function menu(){
  const nodes=new Map(),document={activeElement:null,body:{}};let handler;
  const controls=Array.from({length:4},(_,i)=>({id:i,tagName:'BUTTON',getClientRects:()=>[{}],focus(){document.activeElement=this},closest:()=>null}));
  const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,querySelectorAll:()=>controls});return nodes.get(id)};
  const context=vm.createContext({$,document,run:null,keys:new Set(),testing:false,Coop:{guest:false},atTitle:()=>true,showingChest:()=>false,choiceLocked:()=>false,closeShop(){},pause(){},window:{addEventListener:(type,fn)=>{handler=fn}}});
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(src.slice(src.indexOf('function menuKey('),src.indexOf('let onlineRequest=')),context);
  vm.runInContext(src.slice(src.indexOf('function draftKey('),src.indexOf('$("modal").addEventListener("keydown"')),context);
  vm.runInContext(src.slice(src.indexOf('window.addEventListener("keydown",e=>{const k=menuKey(e)'),src.indexOf('window.addEventListener("keyup"')),context);
  document.activeElement=controls[1];
  return {context,controls,$,document,press(key,extra={}){const event={key,target:document.activeElement,preventDefault(){this.prevented=true},...extra};handler(event);return event}};
}

test('WASD navigates title, shop, lobby and unlock menus like arrows',()=>{
  for(const scope of ['menu','shop','lobby','unlocks'])for(const [key,target] of [['w',0],['a',0],['s',2],['d',2],['W',0]]){
    const m=menu();if(scope!=='menu')m.$(scope).hidden=false;
    assert.equal(m.press(key).prevented,true);assert.equal(m.document.activeElement,m.controls[target]);
  }
});

test('WASD navigates upgrade, pause and result choices without moving the player',()=>{
  for(const mode of ['choice','paused','won','lost']){
    const m=menu();m.context.run={mode};
    m.press('s');assert.equal(m.document.activeElement,m.controls[2]);
    m.press('w');assert.equal(m.document.activeElement,m.controls[1]);
    assert.equal(m.context.keys.size,0);
  }
});

test('WASD remains movement input during active gameplay',()=>{
  const m=menu();m.context.run={mode:'play'};
  for(const key of ['w','a','s','d'])m.press(key);
  assert.deepEqual([...m.context.keys],['w','a','s','d']);assert.equal(m.document.activeElement,m.controls[1]);
});

test('typing and browser modifier shortcuts do not become menu navigation',()=>{
  for(const extra of [{ctrlKey:true},{metaKey:true},{altKey:true},{target:{tagName:'INPUT',closest:()=>({})}},{target:{tagName:'TEXTAREA',closest:()=>({})}},{target:{tagName:'SELECT',closest:()=>({})}},{target:{tagName:'DIV',closest:()=>({})}}]){
    const m=menu();m.$('lobby').hidden=false;
    assert.equal(m.press('s',extra).prevented,undefined);assert.equal(m.document.activeElement,m.controls[1]);
  }
});
