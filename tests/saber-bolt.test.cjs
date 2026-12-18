const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Galaxy=require('../engine.js');

function recorder(){
  const calls=[];
  const g=new Proxy({},{
    get(target,key){
      if(key in target)return target[key];
      if(key==="save"||key==="restore"||key==="beginPath"||key==="stroke")return (...args)=>calls.push([key,...args]);
      if(key==="translate"||key==="rotate"||key==="moveTo"||key==="lineTo")return (...args)=>{calls.push([key,...args]);return undefined};
      return undefined;
    },
    set(target,key,value){target[key]=value;calls.push(["set",key,value]);return true}
  });
  return {g,calls};
}

test('saber-wielding shooters fire marked bolts with the same hitbox and damage',()=>{
  const son=new Galaxy.Survivor(0,13,()=>.5);
  son.enemies=[];son.hazards=[];
  const boss=son.spawnUnit('DIRECTER',true);
  assert.equal(boss.saberColor,'#ff4956');
  boss.rank=2;boss.x=-100;boss.y=0;boss.shotDamage=22;boss.firePeriod=1.8;boss.nextAttack=0;son.t=0;
  son.advanceEnemy(boss,100,0,100,1/60);
  const shot=son.hazards.at(-1);
  assert.equal(shot.k,'bolt');assert.equal(shot.saber,'#ff4956');assert.equal(shot.damage,22);
  assert.equal(shot.vx,130);assert.equal(shot.vy,0);

  const maraRun=new Galaxy.Survivor(0,5,()=>.5);
  maraRun.enemies=[];maraRun.hazards=[];maraRun.maraSite={x:0,y:0};maraRun.updateLandmark();
  const mara=maraRun.enemies.find(e=>e.mara);
  assert.equal(mara.saberColor,'#d986ff');
  mara.x=-100;mara.y=0;mara.nextAttack=0;maraRun.t=0;
  maraRun.advanceEnemy(mara,100,0,100,1/60);
  const mshot=maraRun.hazards.at(-1);
  assert.equal(mshot.k,'bolt');assert.equal(mshot.saber,'#d986ff');assert.equal(mshot.damage,18);
  assert.equal(mshot.vx,130);

  const regular=new Galaxy.Survivor(0,4,()=>.5);
  regular.enemies=[];regular.hazards=[];
  const droid=regular.spawnUnit('ARMOR_SWORD',false);
  assert.equal(droid.saberColor,undefined);
  droid.x=-100;droid.y=0;droid.firePeriod=1.5;droid.nextAttack=0;regular.t=0;
  regular.advanceEnemy(droid,100,0,100,1/60);
  const plain=regular.hazards.at(-1);
  assert.equal(plain.k,'bolt');assert.equal(plain.saber,undefined);assert.equal(plain.damage,droid.contact);
  assert.equal(plain.vx,130);
});

test('spinning saber bolts rotate and use the enemy blade color',()=>{
  const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
  const fn=source.match(/function drawSaberBolt\([^]*?\n\}/)?.[0];
  assert.ok(fn);
  const draw=vm.runInNewContext(fn+';drawSaberBolt',{});
  const h={x:120,y:-40,age:.25,shooter:3,vx:130,vy:0,saber:'#d986ff'};
  const a=recorder();draw(a.g,h,false);
  assert.ok(a.calls.some(c=>c[0]==='rotate'&&Math.abs(c[1]-(.25*17+3*.7))<1e-9));
  assert.ok(a.calls.some(c=>c[0]==='translate'&&c[1]===120&&c[2]===-40));
  assert.ok(a.calls.some(c=>c[0]==='set'&&c[1]==='strokeStyle'&&c[2]==='#d986ff'));
  assert.ok(a.calls.some(c=>c[0]==='set'&&c[1]==='strokeStyle'&&c[2]==='#fff4f0'));
  const b=recorder();draw(b.g,h,true);
  assert.ok(b.calls.some(c=>c[0]==='rotate'&&c[1]===0));
  assert.match(source,/h\.k==="bolt"&&h\.saber\)\{\s*drawSaberBolt\(g,h,reducedMotion\)/);
});
