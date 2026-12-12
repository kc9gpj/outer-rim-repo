const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function menu(){
  const nodes=new Map(),document={activeElement:null,body:{}};let handler;
  const controls=Array.from({length:4},(_,i)=>({id:i,tagName:'BUTTON',getClientRects:()=>[{}],getBoundingClientRect:()=>({left:0,top:i*40,width:100,height:30,right:100,bottom:i*40+30}),focus(){document.activeElement=this},closest:()=>null}));
  const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,querySelectorAll:()=>controls});return nodes.get(id)};
  const context=vm.createContext({$,document,run:null,keys:new Set(),testing:false,Coop:{guest:false},atTitle:()=>true,showingChest:()=>false,choiceLocked:()=>false,closeShop(){},pause(){},window:{addEventListener:(type,fn)=>{handler=fn}}});
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(src.slice(src.indexOf('function menuKey('),src.indexOf('let onlineRequest=')),context);
  vm.runInContext(src.slice(src.indexOf('function draftKey('),src.indexOf('$("modal").addEventListener("keydown"')),context);
  vm.runInContext(src.slice(src.indexOf('window.addEventListener("keydown",e=>{'),src.indexOf('window.addEventListener("keyup"')),context);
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

test('arrow keys scroll a long unlock list before moving focus',()=>{
  const m=menu(),list=m.controls[1];
  Object.assign(m.$('unlocks'),{hidden:false,contains:el=>el===list});
  Object.assign(list,{hasAttribute:key=>key==='data-scroll',clientHeight:100,scrollHeight:400,scrollTop:0});
  m.press('ArrowDown');
  assert.ok(list.scrollTop>0);
  assert.equal(m.document.activeElement,list);
  m.press('ArrowUp');
  assert.equal(list.scrollTop,0);
});

test('arrow keys move by row and column through grids',()=>{
  const cells=Array.from({length:9},(_,i)=>({id:i,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:(i%3)*100,top:Math.floor(i/3)*50,width:100,height:40,right:(i%3)*100+100,bottom:Math.floor(i/3)*50+40})}));
  const document={activeElement:cells[4]};
  const context=vm.createContext({document});
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(src.slice(src.indexOf('function navCells('),src.indexOf('function screenKey(')),context);
  const scope={querySelectorAll:()=>cells};
  const step=(dx,dy)=>context.navStep(scope,dx,dy)?.id??null;
  assert.equal(step(0,-1),1,'up stays in the column');
  assert.equal(step(0,1),7,'down stays in the column');
  assert.equal(step(-1,0),3,'left stays in the row');
  assert.equal(step(1,0),5,'right stays in the row');
  document.activeElement=cells[8];
  assert.equal(step(0,1),null,'down at the last row stops');
  assert.equal(step(1,0),null,'right at the last column stops');
  document.activeElement=cells[2];
  assert.equal(step(1,0),null,'right at the end of the first row stops');
  document.activeElement=cells[0];
  assert.equal(step(-1,0),null,'left at the start of a row stops');
});

test('flat lists still step linearly when the requested axis has no neighbour',()=>{
  const cells=Array.from({length:4},(_,i)=>({id:i,getClientRects:()=>[{}],getBoundingClientRect:()=>({left:0,top:i*40,width:100,height:30,right:100,bottom:i*40+30})}));
  const document={activeElement:cells[1]};
  const context=vm.createContext({document});
  const src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  vm.runInContext(src.slice(src.indexOf('function navCells('),src.indexOf('function screenKey(')),context);
  const scope={querySelectorAll:()=>cells};
  assert.equal(context.navMove(scope,-1,0).id,0,'left steps back in a column');
  assert.equal(context.navMove(scope,1,0).id,2,'right steps forward in a column');
  document.activeElement=cells[3];
  assert.equal(context.navMove(scope,0,1),null,'down at the bottom of a column stops');
});

test('typing and browser modifier shortcuts do not become menu navigation',()=>{
  for(const extra of [{ctrlKey:true},{metaKey:true},{altKey:true},{target:{tagName:'INPUT',closest:()=>({})}},{target:{tagName:'TEXTAREA',closest:()=>({})}},{target:{tagName:'SELECT',closest:()=>({})}},{target:{tagName:'DIV',closest:()=>({})}}]){
    const m=menu();m.$('lobby').hidden=false;
    assert.equal(m.press('s',extra).prevented,undefined);assert.equal(m.document.activeElement,m.controls[1]);
  }
});

test('the fourth draft shortcut selects the last card once',()=>{
  const m=menu(),picks=[];
  m.context.run={mode:'choice',cards:['heal','credits','autoHeal','autoCredits']};
  m.context.pickCard=i=>picks.push(i);
  m.press('4');m.press('4',{repeat:true});
  assert.deepEqual(picks,[3]);
});

test('browsing a recruit previews the pilot and only Enter buys it',()=>{
  const m=menu(),next=m.controls[2];
  let purchases=0,preview;
  Object.assign(m.context,{atTitle:()=>false,rosterOrder:[0,1,4,5],showOperativeIntel:id=>{preview=id},phoneSetup(){},sectorOrder:[0],world:0});
  m.$('pilots').children=m.controls;
  m.$('sectors').querySelectorAll=()=>[{focus(){}}];
  next.classList={contains:()=>!purchases};
  next.click=()=>purchases++;
  m.press('s');
  assert.equal(m.document.activeElement,next);
  assert.equal(purchases,0);
  assert.equal(preview,4);
  m.press('Enter');
  assert.equal(purchases,1);
});

test('refunding upgrades returns keyboard focus to the shop back button',()=>{
  const m=menu(),src=fs.readFileSync(require.resolve('../app.js'),'utf8');
  m.context.Campaign={refund:()=>true};
  m.context.shop=()=>{m.$('refund').disabled=true};
  m.$('shop-back').focus=()=>{m.document.activeElement=m.$('shop-back')};
  vm.runInContext(src.slice(src.indexOf('$("refund").onclick='),src.indexOf('const sectorGroups=')),m.context);
  m.$('refund').onclick();
  assert.equal(m.document.activeElement,m.$('shop-back'));
});
