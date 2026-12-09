const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function damageLabels(){
  const labels=[];
  const g=new Proxy({},{
    get:(target,key)=>target[key]??((text)=>{if(key==='fillText'||key==='strokeText')labels.push(text)}),
    set:(target,key,value)=>{target[key]=value;return true}
  });
  const context=vm.createContext({Art:{poly(){}}});
  const art=vm.runInContext(fs.readFileSync(require.resolve('../feedback.js'),'utf8')+';CombatArt',context);
  return amount=>{
    labels.length=0;
    art.effect(g,{k:'damage',x:0,y:0,amount,life:.46},'#fff0be');
    return labels;
  };
}

test('damage labels use Vampire Survivors display-scale units',()=>{
  const draw=damageLabels();
  assert.deepEqual(draw(.5),['5','5']);
  assert.deepEqual(draw(1),['10','10']);
  assert.deepEqual(draw(.2),['2','2']);
});
