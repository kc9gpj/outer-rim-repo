const test=require("node:test");
const assert=require("node:assert/strict");
const Galaxy=require("../engine.js");

function folded(rows,rank){
  const stats={...rows[0]};
  for(const row of rows.slice(1,rank))for(const [key,value] of Object.entries(row))
    if(typeof value==="number")stats[key]=(stats[key]||0)+value;
  return stats;
}

test("cached weapon ranks preserve every stat and return independent stat objects",()=>{
  const run=new Galaxy.Survivor();
  for(const id of Object.keys(Galaxy.data.weaponIDs))for(let rank=1;rank<=9;rank++){
    run.gear[id]=rank;
    const rows=Galaxy.sheet(id),evolution=rank===9&&rows[0].evoInto;
    const expected=folded(evolution&&id!=="disc"&&id!=="booma"?Galaxy.data.equipment[evolution]:rows,(id==="disc"||id==="booma")&&rank===9?8:evolution?1:rank);
    const first=run.weaponStats(id);
    assert.deepEqual(first,expected,id+" "+rank);
    first.power=-12345;
    assert.deepEqual(run.weaponStats(id),expected,id+" "+rank);
  }
});

test("cached Air Wing ranks follow upgrades and remain separate between operatives",()=>{
  const first=new Galaxy.Survivor(),second=new Galaxy.Survivor();
  first.gear.goldWing=second.gear.goldWing=9;
  for(const rank of [1,3,2,5,1]){
    first.airWingRank=rank;second.airWingRank=2;
    assert.deepEqual(first.weaponStats("goldWing"),folded(Galaxy.data.equipment.SILF3,rank));
    assert.deepEqual(second.weaponStats("goldWing"),folded(Galaxy.data.equipment.SILF3,2));
  }
});
