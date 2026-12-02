const Campaign=(()=>{
  const profileKey="outerrim.campaign.v1",missionKey="outerrim.mission.v1";
  function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));return true}
    catch{document.getElementById("save-status").textContent="Local saving unavailable in this browser.";return false}
  }
  function profile(){
    const data=read(profileKey)||{},ids=(v,min,max)=>Array.isArray(v)?v.filter(i=>Number.isInteger(i)&&i>=min&&i<=max):[];
    const sector=ids([data.sector],0,4)[0]||0,recruits=ids(data.recruits,4,8);
    const wins=ids(data.wins,0,4);
    for(let i=0;i<Galaxy.worlds.length;i++)if(!wins.includes(i)&&read("outerrim.held."+i)===1)wins.push(i);
    return {sector,recruits,wins,pilot:ids([data.pilot],0,8).filter(i=>i<4||recruits.includes(i))[0]||0,world:ids([data.world],0,sector)[0]||0,sound:data.sound!==false,music:data.music!==false,fast:data.fast===true};
  }
  function saveProfile(p){
    const prev=profile();p.sector=Math.max(p.sector,prev.sector);
    for(const key of ["wins","recruits"])p[key]=[...new Set([...p[key],...prev[key]])];
    return write(profileKey,p);
  }
  function checkpoint(run){
    const {random,cells,crates,region,events,fx,halfW,halfH,recycleAt,...state}=run;
    state.banned=[...run.banned];state.shots=run.shots.map(s=>({...s,hit:[...s.hit],pierce:s.pierce===Infinity?-1:s.pierce}));
    state.crateDamage=[];
    for(const [key,{crate}] of cells)if(crate.hp<crate.maxHp)state.crateDamage.push([...key.split(",").map(Number),crate.hp]);
    return write(missionKey,{version:1,state});
  }
  function restore(){
    try{
      const data=read(missionKey),s=data?.state;
      if(data?.version!==1||!s||!Number.isInteger(s.pilot)||!Galaxy.pilots[s.pilot]||!Number.isInteger(s.world)||!Galaxy.worlds[s.world]||!["choice","play","paused"].includes(s.mode)||s.training)return null;
      const r=new Galaxy.Run(s.pilot,s.world);
      for(const [key,value] of Object.entries(r)){
        if(typeof value==="number"&&!["halfW","halfH","recycleAt"].includes(key)&&!Number.isFinite(s[key]))return null;
        if(Array.isArray(value)&&!["crates","fx"].includes(key)&&!Array.isArray(s[key]))return null;
      }
      if(s.gear?.bounty||s.cards.includes("bounty")||s.banned?.includes("bounty")){
        if(s.gear.bounty){
          s.gear.luck=Math.min(3,(s.gear.luck||0)+s.gear.bounty);
          delete s.gear.bounty;
        }
        s.banned=s.banned.filter(k=>k!=="bounty");
        s.cards=[...new Set(s.cards.map(k=>k==="bounty"?"luck":k))].filter(k=>
          k!=="luck"||(!s.banned.includes(k)&&(s.gear.luck||0)<3));
      }
      if(!Galaxy.phases[s.phaseIndex]||!s.gear||!s.timer||!Array.isArray(s.banned)||!Array.isArray(s.crateDamage)||Object.keys(s.gear).some(k=>!Galaxy.gear[k]))return null;
      const {crateDamage,banned,shots,...state}=s;
      for(const [key,value] of Object.entries(state))if(!(key in Object.prototype)&&!["cells","crates","events","random","region","fx","training"].includes(key))r[key]=value;
      if(!s.enemyHealthDoubled)for(const e of r.enemies){e.hp*=2;e.maxHp*=2}
      r.fields=r.fields.filter(f=>f.k!=="echo");
      for(const e of r.enemies)if(e.mini!==undefined)e.r=Math.round((21+e.mini)*1.35);else if(e.rank===2)e.r=42;
      r.banned=new Set(banned);r.shots=shots.map(s=>({...s,hit:new Set(s.hit),pierce:s.pierce===-1?Infinity:s.pierce}));
      if(r.mode==="choice"&&!r.cards.length)r.roll(false);
      r.cells.clear();
      for(const [col,row,hp] of crateDamage)r.cell(col,row).crate.hp=hp;
      r.region="";r.updateRegion();
      if(r.mode==="play")r.mode="paused";
      return r;
    }catch{return null}
  }
  return {profile,saveProfile,checkpoint,restore,clear:()=>write(missionKey,null)};
})();
