const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');
const {encoder,decoder}=require('../coop-sync.js');

function renderer(){
  let colors=[],geometry=[];
  const g=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop:(_,color)=>colors.push(color)})},{
    get:(o,k)=>k in o?o[k]:(...args)=>geometry.push([k,...args.map(v=>typeof v==='object'?[v.width,v.height]:v)]),
    set:(o,k,v)=>{if(k==='strokeStyle'||k==='fillStyle')colors.push(v);o[k]=v;return true}
  });
  const offscreen=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  const context={Galaxy,document:{createElement:()=>({getContext:()=>offscreen})},Art:{poly:(_,color,points)=>{colors.push(color);geometry.push(['poly',...points])}}};
  const art=vm.runInNewContext(fs.readFileSync(require.resolve('../feedback.js'),'utf8')+';CombatArt',context);
  return (method,obj)=>{colors=[];geometry=[];art[method](g,obj,...(method==='shot'?[1,'#abcdef']:method==='effect'?['#abcdef']: [1,false,300]));return {colors:[...colors],geometry:[...geometry]}};
}

const shot={id:'throw',k:'throw',reference:true,x:0,y:0,vx:20,vy:0,life:.5,max:1,size:1,radius:8,angle:0};
const slash={k:'saber',x:0,y:0,r:120,a:0,halfHeight:9,life:.1,tint:'#c685ff'};

test('Revan freeze ray and evolution do not fall through to the generic burst',()=>{
  const draw=renderer();
  for(const [k,life,arcs]of [['stasisRay',.6,0],['forceDominion',1,1]]){
    const {geometry}=draw('effect',{k,x:0,y:0,a:0,r:400,life});
    assert.equal(geometry.filter(c=>c[0]==='arc').length,arcs);
    assert.equal(geometry.filter(c=>c[0]==='save').length,geometry.filter(c=>c[0]==='restore').length);
  }
});

test('shared sabers use their owner in every rank without altering rendered geometry',()=>{
  for(const evolved of [false,true])for(const [pilot,tint] of [[0,'#d99aff'],[1,'#80efae'],[4,'#ffffff'],[8,'#ff3d48'],[10,'#ff3d48'],[15,'#4b8fe6'],[19,'#d99aff']]){
    for(const [method,obj] of [['shot',shot],['effect',slash],['shot',{...shot,id:'rotors'}]]){
      const draw=renderer();
      const baseline=draw(method,{...obj,evolved,ownerPilot:0});
      const actual=draw(method,{...obj,evolved,ownerPilot:pilot});
      assert.ok(actual.colors.includes(tint),method+' '+pilot);
      assert.deepEqual(actual.geometry,baseline.geometry);
    }
  }
  assert.ok(renderer()('shot',{...shot,ownerPilot:3}).colors.includes('#74e981'));
  assert.ok(renderer()('effect',{...slash,ownerPilot:3}).colors.includes('#c685ff'));
  assert.ok(renderer()('shot',{...shot,allyPilot:1}).colors.includes('#80efae'));
  assert.ok(renderer()('field',{k:'rotors',ownerPilot:8,x:0,y:0,a:0,r:68,life:.3,max:.56}).colors.includes('#ff3d48'));
});

test('Obi-Wan keeps a saturated blue blade and a blue-tinted weapon core',()=>{
  assert.equal(Galaxy.pilots[15].color,'#4b8fe6');
  const draw=renderer();
  for(const id of ['saber','throw','rotors']){
    const shotResult=draw('shot',{...shot,id,ownerPilot:15});
    assert.ok(shotResult.colors.includes('#4b8fe6'),id+' blade');
    assert.ok(shotResult.colors.includes('#bcd7ff'),id+' core');
    assert.ok(!shotResult.colors.includes('#ffffff'),id+' white core');
  }
  const slashResult=draw('effect',{...slash,ownerPilot:15});
  assert.ok(slashResult.colors.includes('#4b8fe6'));
  assert.ok(slashResult.colors.includes('#bcd7ff'));
  assert.ok(!['#fff8ff','#f4ffff','#fff0fe','#f7edff'].some(color=>slashResult.colors.includes(color)));
  const impact=draw('effect',{k:'spark',weapon:'saber',ownerPilot:15,x:0,y:0,a:0,r:16,life:.1});
  assert.ok(impact.colors.includes('#4b8fe6'));
  const redStaff=draw('shot',{...shot,id:'staff',ownerPilot:15});
  assert.ok(redStaff.colors.includes('#ff3d48'));
  assert.ok(!redStaff.colors.includes('#bcd7ff'));
});

test('signature pairs, red staff and non-saber powers keep their palettes',()=>{
  const draw=renderer();
  for(const id of ['twins','staff','choke','bolt','handBlades']){
    const a=draw('shot',{...shot,id,ownerPilot:0,evolved:true,orbit:30});
    const b=draw('shot',{...shot,id,ownerPilot:8,evolved:true,orbit:30});
    assert.deepEqual(b,a,id);
  }
  for(const k of ['twins','pulse']){
    const obj={k,x:0,y:0,r:50,a:0,arc:1,life:.2,tint:'#77aaff',evolved:true,crossing:20};
    assert.deepEqual(draw('effect',{...obj,ownerPilot:0}),draw('effect',{...obj,ownerPilot:8}),k);
  }
});

test('both divided blades and their impacts use the saber owner color at every rank',()=>{
  const draw=renderer();
  for(const [pilot,tint] of [[0,'#d99aff'],[1,'#80efae'],[2,'#5aec50'],[4,'#ffffff'],[8,'#ff3d48'],[9,'#9cff98'],[10,'#ff3d48'],[11,'#82ff73'],[13,'#ff3d48'],[15,'#4b8fe6'],[16,'#79abeb'],[19,'#d99aff'],[20,'#ff3d48']]){
    for(const rank of [1,9]){
      const run=new Galaxy.Survivor(pilot,0,()=>.5);
      run.gear={sundering:rank};run.refreshStats();run.attack({id:'sundering',i:0,count:1});
      const cut=run.fx.find(f=>f.k==='sundering');
      assert.equal(cut.ownerPilot,pilot);
      const baseline=draw('effect',{...cut,ownerPilot:3});
      const actual=draw('effect',cut);
      assert.equal(actual.colors.filter(c=>c===tint).length,2,`both blades: ${pilot}/${rank}`);
      assert.ok(actual.colors.includes(tint+'38'),`trail: ${pilot}/${rank}`);
      assert.ok(!actual.colors.includes('#ff566f'),`red fallback: ${pilot}/${rank}`);
      assert.ok(!actual.colors.includes('#6dbdff'),`blue fallback: ${pilot}/${rank}`);
      assert.deepEqual(actual.geometry,baseline.geometry);
      const enemy=run.spawnUnit('BAT1',false,0,{x:40,y:0});
      run.damage(enemy,1,0,0,'sundering','sundering','P1/'+pilot);
      const spark=run.fx.find(f=>f.k==='spark'&&f.weapon==='sundering');
      assert.equal(spark.ownerPilot,pilot);
      const impact=draw('effect',spark);
      assert.ok(impact.colors.includes(tint),`impact: ${pilot}/${rank}`);
      assert.ok(!impact.colors.includes('#d4abff'),`impact fallback: ${pilot}/${rank}`);
      if(pilot===15)assert.ok(actual.colors.includes('#bcd7ff'));
    }
  }
});

test('Anakin keeps one red and one blue divided blade at every rank',()=>{
  const draw=renderer();
  for(const rank of [1,9])for(const evolved of [false,true]){
    const run=new Galaxy.Survivor(12,0,()=>.5);
    run.gear={sundering:rank};run.refreshStats();run.attack({id:'sundering',i:0,count:1});
    const cut=run.fx.find(f=>f.k==='sundering');
    const actual=draw('effect',cut),colors=actual.colors;
    assert.ok(colors.includes('#ff566f'),`red blade ${rank}/${evolved}`);
    assert.ok(colors.includes('#6dbdff'),`blue blade ${rank}/${evolved}`);
    assert.ok(colors.includes('#eb425b38'),`red trail ${rank}/${evolved}`);
    assert.ok(colors.includes('#429cff38'),`blue trail ${rank}/${evolved}`);
    assert.equal(colors.filter(c=>c==='#ff566f').length,1);
    assert.equal(colors.filter(c=>c==='#6dbdff').length,1);
    assert.ok(!colors.includes('#78bfff'),`no uniform blue ${rank}/${evolved}`);
    assert.deepEqual(actual.geometry,draw('effect',{...cut,ownerPilot:3}).geometry);
  }
});

test('non-saber divided blades retain the default red and blue pair',()=>{
  const draw=renderer();
  const cut={k:'sundering',x:0,y:0,r:60,a:0,width:.43,life:.2,evolved:true};
  const baseline=draw('effect',cut);
  assert.ok(baseline.colors.includes('#ff566f'));
  assert.ok(baseline.colors.includes('#6dbdff'));
  for(const pilot of [3,5,6,7,14,17,18])assert.deepEqual(draw('effect',{...cut,ownerPilot:pilot}),baseline);
  assert.ok(draw('effect',{...cut,allyPilot:0}).colors.includes('#d99aff'));
});

test('Ahsoka divided blades render white across flight, cuts and impacts',()=>{
  const draw=renderer();
  const blade=draw('shot',{...shot,id:'twins',ownerPilot:4}).colors;
  const cut=draw('effect',{k:'twins',ownerPilot:4,x:0,y:0,a:0,r:50,crossing:20,life:.2,evolved:true});
  const impact=draw('effect',{k:'spark',weapon:'twins',ownerPilot:4,x:0,y:0,a:0,r:50,life:.2,evolved:true});
  assert.ok(blade.includes('#ffffff'));
  assert.ok(cut.colors.includes('#ffffff'));
  assert.ok(impact.colors.includes('#ffffff'));
  assert.ok(!blade.includes('#c8faff'));
  assert.ok(!cut.colors.includes('#68d3ff'));
  assert.ok(!impact.colors.includes('#bfefff'));
  assert.ok(!impact.colors.includes('#b8f4ff'));
  const other=draw('effect',{k:'twins',ownerPilot:5,x:0,y:0,a:0,r:50,crossing:20,life:.2,evolved:true});
  const generic=draw('effect',{k:'twins',x:0,y:0,a:0,r:50,crossing:20,life:.2,evolved:true});
  assert.deepEqual(other,generic);
});

test('gameplay damage sparks retain Ahsoka as the twin-blade owner',()=>{
  const run=new Galaxy.Survivor(4,0,()=>.5),enemy=run.spawnUnit('BAT1',false,0,{x:40,y:0});
  run.damage(enemy,1,0,0,'twins','twins','P1/4');
  const spark=run.fx.find(effect=>effect.k==='spark'&&effect.weapon==='twins');
  assert.equal(spark.ownerPilot,4);
  const draw=renderer(),impact=draw('effect',spark);
  assert.ok(impact.colors.includes('#ffffff'));
  assert.ok(!impact.colors.includes('#b8f4ff'));
});

test('casts stamp owners and co-op preserves host, guest and rescued saber colors',()=>{
  for(const pilot of [0,1,8,10,15]){
    const run=new Galaxy.Survivor(pilot,0,()=>.5);
    for(const id of ['throw','rotors']){
      run.gear={[id]:1};run.refreshStats();run.attack({id,i:0,count:1});
      const shots=run.shots.filter(s=>s.id===id);assert.ok(shots.length);
      assert.ok(shots.every(s=>s.ownerPilot===pilot));
    }
    run.gear={saber:1};run.refreshStats();run.attack({id:'saber',i:0,count:1});
    assert.ok(run.fx.some(f=>f.k==='saber'&&f.ownerPilot===pilot));
    run.startRotors(0,68,10,false,{pilot:11,x:0,y:0});
    assert.equal(run.fields.at(-1).ownerPilot,11);
  }
  const state={t:0,enemies:[],shots:[{...shot,ownerPilot:8},{...shot,allyPilot:1}],fx:[{...slash,ownerPilot:8}]};
  const wing={shots:[{...shot,ownerPilot:15}],fx:[{...slash,ownerPilot:15}]};
  const view=decoder()(JSON.parse(JSON.stringify(encoder()(state,false,undefined,wing))));
  assert.deepEqual(view.shots.map(s=>s.ownerPilot??s.allyPilot),[8,1,15]);
  assert.deepEqual(view.fx.map(f=>f.ownerPilot),[8,15]);
});

test('Anakin alternates red and blue across casts and mixes both on spinning blades',()=>{
  for(const rank of [1,9])for(const id of ['saber','throw','rotors']){
    const run=new Galaxy.Survivor(12,0,()=>.5);run.gear={[id]:rank};run.refreshStats();
    for(let cast=0;cast<4;cast++){
      for(let i=0;i<2;i++){
        run.attack({id,i,count:2});
        const obj=id==='saber'?run.fx.at(-1):run.shots.at(-1);
        assert.equal(obj.saberIndex,cast+i);
        const draw=renderer(),actual=draw(id==='saber'?'effect':'shot',obj);
        const color=(cast+i)%2?'#ff566f':'#78bfff';
        assert.ok(actual.colors.includes(color),id+' '+rank+' '+cast+' '+i);
        if(id==='rotors')assert.ok(['#ff566f','#78bfff'].every(c=>actual.colors.includes(c)));
        const other=draw(id==='saber'?'effect':'shot',{...obj,saberIndex:obj.saberIndex+1});
        assert.deepEqual(actual.geometry,other.geometry);
      }
    }
  }
  const draw=renderer();
  const wing={...shot,ownerPilot:12,saberIndex:1};
  const state={t:0,enemies:[],shots:[wing],fx:[{...slash,ownerPilot:12,saberIndex:1}]};
  const view=decoder()(JSON.parse(JSON.stringify(encoder()(state))));
  assert.ok(draw('shot',view.shots[0]).colors.includes('#ff566f'));
  assert.ok(draw('effect',view.fx[0]).colors.includes('#ff566f'));
});

test('Sidious overrides every saber palette to red without tinting Force powers',()=>{
  for(const rank of [1,9])for(const id of ['saber','throw','rotors','twins','handBlades','sundering']){
    const run=new Galaxy.Survivor(10,0,()=>.5);run.gear={[id]:rank};run.refreshStats();run.attack({id,i:0,count:1});
    const fx=id==='saber'||id==='sundering';
    const obj=fx?run.fx.find(f=>f.k===id):run.shots.find(s=>s.id===id);
    assert.ok(obj,id);assert.equal(obj.ownerPilot,10);
    const draw=renderer(),actual=draw(fx?'effect':'shot',obj);
    assert.ok(actual.colors.some(c=>c.startsWith('#ff3d48')),id+' '+rank);
    for(const color of ['#9de7f6','#8951cd','#6dbdff'])assert.ok(!actual.colors.includes(color),id+' '+color);
    const original=draw(fx?'effect':'shot',{...obj,ownerPilot:0});
    assert.deepEqual(actual.geometry,original.geometry,id+' geometry');
  }
  const obj={k:'twins',ownerPilot:10,x:0,y:0,r:60,a:0,crossing:20,life:.2,evolved:true};
  assert.ok(renderer()('effect',obj).colors.includes('#ff3d4899'));
  const draw=renderer();
  for(const id of ['choke','bolt'])assert.deepEqual(draw('shot',{...shot,id,ownerPilot:10,orbit:30}),draw('shot',{...shot,id,ownerPilot:0,orbit:30}));
  for(const k of ['pulse','lightning']){
    const fx={k,x:0,y:0,r:35,tx:20,ty:30,a:0,life:.2,charge:1};
    assert.deepEqual(draw('effect',{...fx,ownerPilot:10}),draw('effect',{...fx,ownerPilot:0}));
  }
});
