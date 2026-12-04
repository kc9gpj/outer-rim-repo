const Campaign=(()=>{
  const host=globalThis.location?.hostname||"";
  const localBuild=globalThis.location?.protocol==="file:"||["localhost","[::1]","nas","nas-tailscale","100.101.114.119"].includes(host)||host.endsWith(".localhost")||host.endsWith(".local")||/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  const profileKey="outerrim.campaign.v1",missionKey="outerrim.mission.v1";
  function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));return true}
    catch{document.getElementById("save-status").textContent="Local saving unavailable in this browser.";return false}
  }
  const timePrefix="outerrim.playtime.",timeKey=timePrefix+(globalThis.crypto?.randomUUID?.()||Date.now()+"."+Math.random());
  function playTime(sessionMs){
    let total=sessionMs;
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key&&key!==timeKey&&key.startsWith(timePrefix))total+=Math.max(0,Number(read(key))||0);
      }
    }catch{}
    return total;
  }
  function savePlayTime(ms){return write(timeKey,Math.round(ms))}
  const upgrades={
    power:{name:"Blaster calibration",effect:"+12% weapon damage",icon:"lens",base:180,max:5},
    hull:{name:"Shield battery",effect:"+12 starting and maximum HP",icon:"core",base:120,max:5},
    stride:{name:"Servo boots",effect:"+5% movement speed",icon:"boots",base:240,max:4},
    pull:{name:"Tractor array",effect:"+16 pickup radius",icon:"magnet",base:150,max:4},
    volley:{name:"Auxiliary barrel",effect:"+1 projectile per volley",icon:"splitter",base:2500,max:2}
  };
  const tradeoffs=["beacon","seal","lure","ration","badge","cipher"];
  for(const [id,data] of Object.entries(Galaxy.gear)){
    if(data.length===2)upgrades[id]={name:data[0],effect:data[1],icon:id,base:id==="splitter"?2500:id==="rescue"?1200:360,max:3,tradeoff:tradeoffs.includes(id)};
  }
  const legacyBase={power:18,hull:12,stride:24,pull:15,volley:250,splitter:250,rescue:120};
  const bankKey="outerrim.quartermaster.v1";
  function bank(){
    const data=read(bankKey)||{},ranks={},spent={};
    for(const [id,rank] of Object.entries(data.ranks||{})){
      if(!upgrades[id]||!Number.isInteger(rank)||rank<=0)continue;
      ranks[id]=Math.min(rank,upgrades[id].max);
      const paid=data.spent?.[id];
      spent[id]=Number.isFinite(paid)&&paid>=0?paid:(legacyBase[id]??36)*rank*(rank+1)/2;
    }
    const paid=data.paid&&typeof data.paid==="object"?data.paid:{};
    return {credits:Number.isFinite(data.credits)&&data.credits>0?Math.floor(data.credits):0,ranks,spent,paid};
  }
  function settle(run){
    const account=bank();
    if(Object.hasOwn(account.paid,run.missionId))return true;
    const amount=Math.max(0,Math.floor(run.credits));
    account.credits+=amount;account.paid[run.missionId]=amount;
    account.paid=Object.fromEntries(Object.entries(account.paid).slice(-20));
    return write(bankKey,account);
  }
  function cost(id,rank){return upgrades[id].base*(rank+1)}
  function buy(id){
    const item=upgrades[id],account=bank(),rank=account.ranks[id]||0;
    if(!item||rank>=item.max)return false;
    const price=cost(id,rank);
    if(account.credits<price)return false;
    account.credits-=price;account.ranks[id]=rank+1;account.spent[id]=(account.spent[id]||0)+price;
    return write(bankKey,account);
  }
  function refund(){
    const account=bank();
    for(const amount of Object.values(account.spent))account.credits+=amount;
    account.ranks={};account.spent={};return write(bankKey,account);
  }
  function unlockHint(id,{wins,recruits,legacySidious}){
    if(localBuild)return "";
    if(id===10&&legacySidious)return "";
    const sector=Galaxy.pilots[id].clearSector;
    if(sector!==undefined)return wins.includes(sector)?"":"Clear "+Galaxy.worlds[sector][0];
    if(id===11&&!recruits.includes(id))return "Rescue on "+Galaxy.worlds[Galaxy.pilots[id].rescueSector][0];
    if(id===8&&!recruits.includes(8))return "Defeat on Mustafar";
    if(id>=4&&id<=8&&!recruits.includes(id))return "Rescue on "+Galaxy.worlds[id-4][0];
    return "";
  }
  function sectorUnlocked(id,{sector,wins}){
    return !!Galaxy.worlds[id]&&(localBuild||(id===6?wins.includes(0):id<=sector));
  }
  function profile(){
    const data=read(profileKey)||{},ids=(v,min,max)=>Array.isArray(v)?v.filter(i=>Number.isInteger(i)&&i>=min&&i<=max):[];
    const recruits=ids(data.recruits,4,11).filter(id=>id<=8||id===11);
    const wins=ids(data.wins,0,Galaxy.worlds.length-1);
    for(let i=0;i<Galaxy.worlds.length;i++)if(!wins.includes(i)&&read("outerrim.held."+i)===1)wins.push(i);
    const legacySidious=data.legacySidious===true||(data.legacySidious===undefined&&wins.includes(4));
    const sector=wins.includes(4)?5:ids([data.sector],0,4)[0]||0;
    return {sector,recruits,wins,legacySidious,pilot:ids([data.pilot],0,Galaxy.pilots.length-1).filter(i=>!unlockHint(i,{wins,recruits,legacySidious}))[0]||0,world:Number.isInteger(data.world)&&sectorUnlocked(data.world,{sector,wins})?data.world:0,sound:data.sound!==false,music:data.music!==false,fast:data.fast===true};
  }
  function saveProfile(p){
    const prev=profile();p.sector=Math.max(p.sector,prev.sector);
    for(const key of ["wins","recruits"])p[key]=[...new Set([...p[key],...prev[key]])];
    return write(profileKey,p);
  }
  function checkpoint(run){
    if(run.downed)return false;
    const {random,cells,crates,region,events,fx,halfW,halfH,recycleAt,downed,reviveChest,outsideArena,...state}=run;
    if(run.coopActive)state.enemies=run.enemies.map(e=>e.coopScaled?{...e,hp:e.hp/2,maxHp:e.maxHp/2,coopScaled:false}:e);
    state.banned=[...run.banned];state.shots=run.shots.map(s=>({...s,hit:[...s.hit],pierce:s.pierce===Infinity?-1:s.pierce}));
    state.crateDamage=[];
    for(const [key,{crate}] of cells)if(crate.hp<crate.maxHp)state.crateDamage.push([...key.split(",").map(Number),crate.hp]);
    return write(missionKey,{version:2,enemyPace:run.enemyPace,state});
  }
  function restore(){
    try{
      const data=read(missionKey),s=data?.state;
      if(![1,2].includes(data?.version)||!s||!Number.isInteger(s.pilot)||!Galaxy.pilots[s.pilot]||!Number.isInteger(s.world)||!Galaxy.worlds[s.world]||!["choice","play","paused"].includes(s.mode)||s.training)return null;
      const r=new Galaxy.Run(s.pilot,s.world);
      r.missionId=s.missionId||"legacy-"+[s.pilot,s.world,s.t,s.serial].join("-");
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
      if(!s.scorecard&&s.t>0)r.partialScore=true;
      if(data.version===1){
        r.stageOffset=(s.fast?-s.t:0)+(s.t>=1500?300:0);
      }
      if(!s.draftedPassives){
        r.legacyPassiveRanks={};
        for(const [id,rank] of Object.entries(r.gear))if(s.perks?.[id]&&!Galaxy.partners[id])r.legacyPassiveRanks[id]=rank;
        r.signature=r.signatureCards?.find(k=>r.gear[k]);
      }
      if(!s.extendedRanks){
        const migrate=rank=>[0,1,3,4,6,7][rank];
        for(const k of Object.keys(r.gear))if(Galaxy.partners[k])r.gear[k]=migrate(r.gear[k]);
        for(const prizes of r.chestReveals||[])for(const prize of prizes)if(Galaxy.partners[prize.id])prize.rank=migrate(prize.rank);
      }
      if(r.fast&&data.enemyPace!==r.enemyPace)for(const e of r.enemies)e.speed*=r.enemyPace/(data.enemyPace||1);
      if(!s.enemyHealthDoubled)for(const e of r.enemies){e.hp*=2;e.maxHp*=2}
      r.fields=r.fields.filter(f=>f.k!=="echo");
      for(const f of r.fields)if(f.k==="seismic"&&f.max===1){
        f.life+=Galaxy.seismicBlastAt-.45;f.max=Galaxy.seismicBlastAt+.55;
      }
      for(const e of r.enemies)if(e.mini!==undefined)e.r=Math.round((21+e.mini)*1.35);else if(e.rank===2)e.r=r.finalBossRadius;
      r.banned=new Set(banned);r.shots=shots.map(s=>({...s,hit:new Set(s.hit),pierce:(s.k==="throw"&&s.allyPilot===undefined)||s.pierce===-1?Infinity:s.pierce}));
      if(r.mode==="choice"&&!r.cards.length)r.roll(false);
      r.cells.clear();
      for(const [col,row,hp] of crateDamage)r.cell(col,row).crate.hp=hp;
      r.region="";r.updateRegion();
      if(r.mode==="paused")r.mode="play";
      return r;
    }catch{return null}
  }
  return {playTime,savePlayTime,unlockHint,sectorUnlocked,upgrades,bank,settle,cost,buy,refund,profile,saveProfile,checkpoint,restore,clear:()=>write(missionKey,null)};
})();
