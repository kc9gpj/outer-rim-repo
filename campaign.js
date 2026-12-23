const Campaign=(()=>{
  const Doc=typeof Doctrine!=="undefined"?Doctrine:null;
  const host=globalThis.location?.hostname||"";
  const localBuild=globalThis.location?.protocol==="file:"||["localhost","[::1]","nas","nas-tailscale","100.101.114.119"].includes(host)||host.endsWith(".localhost")||host.endsWith(".local")||/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  const profileKey="outerrim.campaign.v2",missionKey="outerrim.mission.v2";
  function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
  function write(key,value,event="campaignchange"){
    try{localStorage.setItem(key,JSON.stringify(value));if(key===profileKey||key===bankKey)globalThis.dispatchEvent?.(new Event(event));return true}
    catch{document.getElementById("save-status").textContent="Local saving unavailable in this browser.";return false}
  }
  const timePrefix="outerrim.v2.playtime.",timeKey=timePrefix+(globalThis.crypto?.randomUUID?.()||Date.now()+"."+Math.random());
  function playTime(sessionMs=Number(read(timeKey))||0){
    let total=Number.isFinite(sessionMs)?Math.max(0,sessionMs):0;
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key&&key!==timeKey&&key.startsWith(timePrefix)){
          const value=Number(read(key));if(Number.isFinite(value))total+=Math.max(0,value);
        }
      }
    }catch{}
    return total;
  }
  function savePlayTime(ms){return write(timeKey,Math.round(ms))}
  const banishMilestones=[60,70,80,84,88];
  const shopLabels={seal1:"Equipment seal I",seal2:"Equipment seal II",defang:"Ion inhibitor",redraw:"Tactical redraw",skip:"Reserve orders",banish:"Target exclusion",ration:"Salvage contract",prism:"Jedi mastery"};
  const upgrades=Object.fromEntries(Object.entries(Galaxy.data.shop).map(([id,item])=>[id,{
    name:shopLabels[id]||Galaxy.gear[id][0],effect:id==="redraw"?"Two rerolls per rank, refreshed each mission.":Galaxy.describe(item.stats)+" per rank.",
    icon:Galaxy.gear[id]?id:"archive",base:item.base,max:item.max,tradeoff:id==="beacon"
  }]));
  const legacyBase={power:18,hull:12,stride:24,pull:15,volley:250,splitter:250,rescue:120};
  const bankKey="outerrim.quartermaster.v2";
  function bank(){
    const data=read(bankKey)||{},ranks={},spent={};
    let refund=0;
    for(const [id,rank] of Object.entries(data.ranks||{})){
      if(data.rules!==2){
        if(Number.isInteger(rank)&&rank>0)refund+=data.spent?.[id]??(legacyBase[id]??36)*rank*(rank+1)/2;
        continue;
      }
      if(!upgrades[id]||!Number.isInteger(rank)||rank<=0)continue;
      ranks[id]=Math.min(rank,upgrades[id].max);
      const paid=data.spent?.[id];
      spent[id]=Number.isFinite(paid)&&paid>=0?paid:(legacyBase[id]??36)*rank*(rank+1)/2;
    }
    const paid=data.paid&&typeof data.paid==="object"?data.paid:{};
    const sealed=Array.isArray(data.sealed)?data.sealed.filter(k=>Galaxy.sheet(k)||Galaxy.data.items[k]).slice(0,(ranks.seal1||0)+(ranks.seal2||0)):[];
    return {rules:2,merchant:data.merchant||{},transponder:data.transponder===true,crew:Array.isArray(data.crew)?data.crew:[],sealed,credits:(Number.isFinite(data.credits)&&data.credits>0?Math.floor(data.credits):0)+refund,ranks,spent,paid};
  }
  function recordPayment(account,id,amount){
    const wing=id.startsWith("wing-");
    const same=Object.keys(account.paid).filter(key=>!key.startsWith("inverse/")&&key.startsWith("wing-")===wing&&key!==id);
    for(const old of same.slice(0,Math.max(0,same.length-19)))delete account.paid[old];
    delete account.paid[id];account.paid[id]=amount;
  }
  function settle(run){
    const account=bank();
    if(Object.hasOwn(account.paid,run.missionId))return true;
    const amount=Number.isFinite(run.credits)?Math.max(0,Math.floor(run.credits)):0;
    account.credits+=amount;recordPayment(account,run.missionId,amount);
    return write(bankKey,account);
  }
  function openRoute(p,world){
    if(world>=5||p.sector>world||p.routes?.includes(world+1))return false;
    if(p.sector===world){p.sector++;while(p.routes?.includes(p.sector+1))p.sector++}
    else (p.routes??=[]).push(world+1);
    return true;
  }
  function guestRewards(p,reward){
    const {world,id,credits,recruits,won,route}=reward;
    if(!Number.isInteger(world)||!Galaxy.worlds[world]||typeof id!=="string"||!/^wing-[a-f0-9]{32}$/.test(id)||!Number.isSafeInteger(credits)||credits<0||!Array.isArray(recruits))return;
    const account=bank(),previous=account.paid[id]||0;
    if(credits>previous){
      account.credits+=credits-previous;recordPayment(account,id,credits);
      write(bankKey,account,"wingcredits");
    }
    let changed=record(p,id,world,reward.evidence);
    for(const pilot of recruits){
      if(((world<5&&pilot===world+4)||(world===3&&pilot===11)||pilot===[14,null,9,null,12][world])&&!p.recruits.includes(pilot)){p.recruits.push(pilot);changed=true}
    }
    if(won===true&&!p.wins.includes(world)){p.wins.push(world);changed=true}
    if(route===true&&openRoute(p,world)){
      changed=true;
    }
    if(changed)saveProfile(p);
  }
  function cost(id,rank,account=bank()){
    const total=Object.values(account.ranks).reduce((sum,n)=>sum+n,0);
    return upgrades[id].base*(rank+1)+(total?Math.floor(20*Math.fround(1.1)**total):0);
  }
  function shopCap(id,j){
    const honors=j.shopHonors||[];
    if(id==="redraw"||id==="skip")return honors.some(k=>k.startsWith(id))?upgrades[id].max:0;
    if(id==="banish")return banishMilestones.filter(goal=>j.collection.length+j.relics.length>=goal).length;
    if(id==="prism")return honors.includes(id)?upgrades[id].max:0;
    return upgrades[id].max;
  }
  function shopRequirement(id,rank){
    if(id==="redraw")return "Reach level 80 with any operative";
    if(id==="skip")return "Survive 30 mission minutes on any map";
    if(id==="banish")return "Collect "+banishMilestones[rank]+" entries, including relics";
    if(id==="prism")return "Reach Sith Vault rank IX";
    return "";
  }
  function buy(id){
    const item=upgrades[id],account=bank(),rank=account.ranks[id]||0;
    if(!item||rank>=shopCap(id,profile().journal))return false;
    const price=cost(id,rank,account);
    if(account.credits<price)return false;
    account.credits-=price;account.ranks[id]=rank+1;account.spent[id]=(account.spent[id]||0)+price;
    return write(bankKey,account);
  }
  function seal(id){
    const account=bank(),i=account.sealed.indexOf(id);
    if(i>=0)account.sealed.splice(i,1);
    else if(account.sealed.length<(account.ranks.seal1||0)+(account.ranks.seal2||0)&&(Galaxy.sheet(id)||Galaxy.data.items[id]))account.sealed.push(id);
    return write(bankKey,account);
  }
  function refund(){
    const account=bank();
    for(const amount of Object.values(account.spent))account.credits+=amount;
    account.ranks={};account.spent={};return write(bankKey,account);
  }
  const pilotPrices=[0,500,500,10,500,500,100,500,500,1000,500,500,5000,0,1000,500,500,500,5000,666,2000];
  const lukeKillGoal=100000;
  const pilotHints=["","","Reach Force Pulse rank VII","","","Recover 1,000 HP","","Reach Wrist Rockets rank IV","Earn 5,000 credits in one run","Open the rescue pod on Endor","Reach Force Lightning rank IV","Survive 20 minutes with at least 10% bonus enemy strength","Open the rescue pod on Mustafar","Defeat Maul on Naboo","Open the rescue pod on Tatooine","Reach Force Surge rank VII","Defeat 3,000 Imperial troopers","Defeat 3,000 Hoth snowtroopers or Death Star stormtroopers in waves 12, 19 and 21–23","Survive 10 minutes in Petranaki Arena using only one weapon","Follow the two marked upgrades and code cylinders on the Death Star, then defeat Mara Jade","Evolve Force Stasis into Force Dominion"];
  const campaignStages=[0,1,2,3,4,1,0];
  const extraStageTypes=["Bonus","Challenge","Challenge","Bonus","Challenge","Hidden","Special","Challenge"];
  const sectorHints=["Available from the start","Reach level 20 in a run on Tatooine or Naboo","Reach level 40 in a run on Hoth or Death Star","Reach level 60 in a run on Endor","Reach level 80 in a run on Geonosis","Reach level 20 in a run on Tatooine or Naboo","Available from the start",...["one","two","three","four","all five"].map((count,i)=>"Defeat the 25-minute boss in "+count+" campaign group"+(i===0?"":"s")),"Defeat the Eclipse Sentinel on Kamino at 14:00 Normal or 7:00 Hurry","Recover all eleven relics","Reach level 80 in a run on Geonosis"];
  const relicNames=Galaxy.relicNames;
  const relicHints=[
    "Find west of spawn on Hoth or Death Star",
    "Find northeast of spawn on Endor",
    "Find south of spawn on Endor",
    "Find south of spawn on Geonosis",
    "Find north of spawn on Geonosis",
    "Find northeast of spawn on Ord Mantell",
    "Buy from the merchant near spawn on Kamino for 10,000 credits",
    "Follow the passage east on Ilum to the far end",
    "Defeat the ossuary guardian on Dathomir, south of spawn",
    "Requires the Kyber Signet from Ilum. Survive to 30:00 Normal or 15:00 Hurry on Mustafar, then defeat the Testament Keeper",
    "Discover 50 weapons, evolutions or passives"
  ];
  function freshJournal(){
    return {owned:[0],maps:[0,6],eligible:[0,3,4,6],hypers:[],relics:[],collection:[],doctrines:[],inverseClears:[],cycles:{},totals:[0,0,0,0],missions:{}};
  }
  function grant(list,id){if(list.includes(id))return false;list.push(id);return true}
  function unlockHint(id,p,preview=localBuild){
    if(preview||p.journal.owned.includes(id)||bank().crew.includes(id))return "";
    if(p.journal.eligible.includes(id))return "Recruit · "+crewPrice(id)+" credits";
    if(id===1)return (p.journal.totals[0]||0).toLocaleString("en-US")+" / "+lukeKillGoal.toLocaleString("en-US")+" enemies defeated";
    return pilotHints[id];
  }
  function crewPrice(id,account=bank()){return Math.round(pilotPrices[id]*(10+account.crew.length)/10)}
  function recruit(p,id){
    if(!p.journal.eligible.includes(id))return false;
    const account=bank(),price=crewPrice(id,account);
    if(account.crew.includes(id))return true;
    if(account.credits<price)return false;
    account.credits-=price;account.crew.push(id);return write(bankKey,account);
  }
  function merchantOpen(run,account){
    const location=run.merchantPosition||{x:0,y:0},access=run.world===10||account.transponder;
    return !!(run.survivor&&run.mode==="paused"&&run.merchantVisited&&access&&Math.hypot(run.x-location.x,run.y-location.y)<150&&!run.merchantClosed);
  }
  function merchantWeapon(run,id){
    const account=bank();
    if(!merchantOpen(run,account)||!["disc","booma"].includes(id)||run.gear[id]||run.banned.has(id)||run.slotCount(true)>=6)return false;
    const receipt=account.merchant;
    if(receipt.mission!==run.missionId||!receipt.items?.includes(id)){
      if(account.credits<1000)return false;
      account.credits-=1000;
      account.merchant={mission:run.missionId,items:[...(receipt.mission===run.missionId?receipt.items:[]),id]};
      if(!write(bankKey,account))return false;
    }
    run.gear[id]=1;run.usedMultipleWeapons=true;run.refreshStats();
    return true;
  }
  function buyTransponder(p){
    const account=bank();
    if(account.transponder||account.credits<10000)return false;
    account.credits-=10000;account.transponder=true;
    if(!write(bankKey,account))return false;
    grant(p.journal.relics,6);if(p.journal.relics.length===11)grant(p.journal.maps,13);
    saveProfile(p);return true;
  }
  function evidence(run){
    const pod=[run.rescue,run.secondRescue].find(c=>c?.state==="rescued"&&c.pilot===[14,null,9,null,12][run.world]);
    return {fast:run.fast===true,cleared:run.secured===true||run.mode==="won"&&![6,12].includes(run.world),singleWeapon:!run.usedMultipleWeapons&&Object.keys(run.gear).filter(k=>Galaxy.data.weaponIDs[k]).length===1,pilot:run.pilot,mara:!!run.maraDefeated,foundVault:run.vaultUnlocked===true,finds:run.supplyFinds,stoneMask:!!run.foundStoneMask,banished:run.banned.size-(run.sealed||[]).filter(k=>run.banned.has(k)).length,level:run.level,gear:run.gear,consumedGear:run.consumedGear,credits:run.credits,curse:run.threat,time:run.stageTime,counts:[run.kills,Math.floor(run.recoveredHP||0),run.trooperKills||0,run.buerKills||0,run.cachesOpened||0,run.supplyFinds?.bacta||0],hyper:run.hyperEarned===true,eclipse:run.eclipseCleared===true,pod:pod?.pilot,relics:run.foundRelics||[],doctrines:run.foundDoctrines||[],inverse:run.inverse===true,cycle:run.cycle||1,maul:run.world===6&&run.maulDefeated===true};
  }
  function record(p,id,world,v){
    if(!id||!v||!p.journal)return false;
    const j=p.journal;
    let changed=false;
    const add=(list,n)=>{if(grant(list,n))changed=true};
    const mode=world+"/"+(v.fast===true?"hurry":"normal");
    if(typeof v.fast==="boolean"){
      if(v.hyper)add(j.bossClears??=[],mode);
      if(v.cleared)add(j.stageClears??=[],mode);
    }
    const counts=v.counts,previous=j.missions[id]||[0,0,0,0];
    if(!Object.hasOwn(j.missions,id)&&Object.keys(j.missions).length>=48)delete j.missions[Object.keys(j.missions)[0]];
    if(Array.isArray(counts)&&(counts.length===4||counts.length===6)&&counts.every(n=>Number.isSafeInteger(n)&&n>=0)){
      for(let i=0;i<counts.length;i++)if(counts[i]>(previous[i]||0)){j.totals[i]=(j.totals[i]||0)+counts[i]-(previous[i]||0);previous[i]=counts[i];changed=true}
      j.missions[id]=previous;
    }
    const unlocks=j.draftUnlocks??=[],gear=v.gear||{},finds=v.finds||{};
    const has=(key,condition)=>{if(condition)add(unlocks,key)};
    has("throw",finds.seismic||finds.gunship||finds.purge);has("pulse",j.totals[5]>=5);has("rockets",j.totals[4]>=20);
    has("lightning",j.totals[0]>=5000);has("disc",j.totals[2]>=3000);has("booma",j.totals[3]>=3000);
    has("stasisBeam",finds.stun>0);
    if(gear.stasisBeam===9)add(j.eligible,20);
    has("mind",v.time>=1200);has("goldWing",v.time>=600);has("redWing",gear.goldWing>=7);
    has("caster",v.pilot===6&&v.time>=300);has("fault",v.pilot===9&&v.time>=900);
    has("staff",v.pilot===13&&v.time>=900);has("sundering",v.pilot===12&&v.time>=900);
    has("dl44",v.pilot===14&&v.time>=600);has("holdout",v.pilot===14&&v.time>=900);
    has("core",v.time>=60);has("bacta",v.pilot===4&&v.time>=300);
    has("cell",Object.keys(gear).filter(k=>Galaxy.data.weaponIDs[k]).length>=6);
    has("emitter",gear.remote>=4);has("accelerator",gear.choke>=4);has("stasis",gear.caster>=7);has("splitter",gear.bolt>=7);
    has("boots",v.level>=5);has("archive",v.level>=10);has("magnet",finds.magnet);has("luck",finds.clover);has("ration",v.stoneMask);
    has("beacon",v.pilot===11&&v.time>=1800);has("rescue",v.pilot===1&&v.time>=1200);
    const honors=j.shopHonors??=[];
    if(gear.vault===9)add(honors,"prism");
    if((world===0||world===6)&&v.time>=1860)add(honors,"forceRecall");
    if(v.level>=80)add(honors,"redraw");
    if(v.time>=1800)add(honors,"skip");
    for(const kind of Object.keys(finds))if(finds[kind]>0)add(j.collection,"supply/"+kind);
    if(world===5&&v.mara)add(j.eligible,19);
    if(world===11&&v.time>=600&&v.singleWeapon===true)add(j.eligible,18);
    const stage=campaignStages[world];
    if(stage<4&&v.level>=[20,40,60,80][stage]){add(j.maps,stage+1);if(stage===0)add(j.maps,5)}
    if(world===3&&v.level>=80)add(j.maps,14);
    for(const id of v.doctrines||[])if(Doc?.byId.has(id))add(j.doctrines??=[],id);
    if(v.inverse===true&&v.cleared===true){
      const clears=j.inverseClears??=[];
      if(!clears.includes(world)){
        const account=bank(),receipt="inverse/"+world;
        const alreadyPaid=Object.hasOwn(account.paid,receipt)||profile().journal.inverseClears.includes(world);
        if(!alreadyPaid){account.credits+=1000;account.paid[receipt]=1000}
        if(alreadyPaid||write(bankKey,account,"wingcredits"))add(clears,world);
      }
    }
    if(Number.isInteger(v.cycle)&&v.cycle>1){j.cycles??={};if(v.cycle>(j.cycles[world]||1)){j.cycles[world]=v.cycle;changed=true}}
    if(v.hyper&&stage!==undefined)add(j.hypers,stage);
    for(let i=0;i<j.hypers.length;i++)add(j.maps,7+i);
    if(v.eclipse)add(j.maps,12);
    for(const relic of v.relics||[])if(Number.isInteger(relic)&&relic>=0&&relic<11)add(j.relics,relic);
    for(const [k,rank] of [...Object.entries(v.consumedGear||{}),...Object.entries(gear)])if(Galaxy.sheet(k)){add(j.collection,k);if(rank===9&&Galaxy.data?.weaponIDs[k])add(j.collection,k+"+")}
    if(!j.vaultUnlocked&&(v.foundVault||Object.entries(v.gear||{}).filter(([k,n])=>Galaxy.evolvedWeapon(k,n)).length>=6)){j.vaultUnlocked=true;changed=true}
    if(j.collection.filter(k=>!k.startsWith("supply/")).length>=50)add(j.relics,10);
    if(j.relics.length===11)add(j.maps,13);
    if(j.totals[0]>=lukeKillGoal)add(j.eligible,1);
    if(v.gear?.pulse>=7)add(j.eligible,2);
    if(j.totals[1]>=1000)add(j.eligible,5);
    if(v.gear?.rockets>=4)add(j.eligible,7);
    if(v.credits>=5000)add(j.eligible,8);
    if(v.gear?.lightning>=4)add(j.eligible,10);
    if(v.time>=1200&&v.curse>=1.1)add(j.eligible,11);
    if(v.gear?.mind>=7)add(j.eligible,15);
    if(j.totals[2]>=3000)add(j.eligible,16);
    if(j.totals[3]>=3000)add(j.eligible,17);
    if(v.pod!==undefined&&v.pod===[14,null,9,null,12][world])add(j.eligible,v.pod);
    if(v.maul&&world===6)add(j.owned,13);
    return changed;
  }
  function forceRecallSteps(j){
    return [
      {done:j.relics.includes(4),text:"Recover the Jedi Star Chart north of spawn on Geonosis"},
      {done:j.shopHonors?.includes("forceRecall")===true,text:"Reach 31:00 Normal or 15:30 Hurry on Tatooine or Naboo. On Naboo, stay out of Maul’s duel"}
    ];
  }
  function sectorRewards(id,p){
    const j=p.journal,account=bank(),entries=[];
    const add=(name,done,hint,kind)=>entries.push({name,done:!!done,hint,kind});
    const recruit={0:14,2:9,4:12,5:19,6:13,11:18}[id];
    if(recruit!==undefined)add(Galaxy.pilots[recruit].name,j.owned.includes(recruit)||account.crew.includes(recruit)||j.eligible.includes(recruit),pilotHints[recruit]);
    for(const relic of ({1:[0],5:[0],2:[1,2],3:[3,4],8:[5],9:[8],12:[7],4:[9]}[id]||[]))add(relicNames[relic],j.relics.includes(relic),relicHints[relic],"relic");
    const doctrines=(Doc?.list||[]).filter(d=>d.world===id);
    if(doctrines.length){
      const pending=doctrines.filter(d=>!j.doctrines.includes(d.id));
      if(pending.length)entries.push({name:"Doctrines · "+pending.length+" to find",done:false,kind:"doctrine",hint:"Search far from spawn on "+Galaxy.worlds[id][0]+". Locations appear on the pause map and edge arrows",steps:pending.map(d=>({text:d.name+" · "+d.subtitle,done:false}))});
      else entries.push({name:"Doctrines · all recovered",done:true,kind:"doctrine"});
    }
    const stage=campaignStages[id];
    if(stage<4)for(const next of stage===0?[1,5]:[stage+1])add(Galaxy.worlds[next][0],j.maps.includes(next),sectorHints[next]);
    if(id===3)add(Galaxy.worlds[14][0],j.maps.includes(14),sectorHints[14]);
    if(id===10){add("Merchant transponder",j.relics.includes(6),relicHints[6],"relic");add(Galaxy.worlds[12][0],j.maps.includes(12),sectorHints[12])}
    if(id===0||id===6){
      const steps=forceRecallSteps(j);
      entries.push({name:"Force Recall",done:steps.every(step=>step.done),hint:steps.filter(step=>!step.done).map(step=>step.text).join(" · "),steps});
    }
    if(id===1||id===5)add(Galaxy.gear.ration[0],j.draftUnlocks?.includes("ration"),"Collect the Salvage Contract field pickup far east on Hoth or Death Star");
    return entries;
  }
  function sectorObjectives(id,p){
    const entries=[...sectorRewards(id,p),...sectorCompletion(id,p)];
    const pending=id===12&&p.journal.relics.includes(7)?[]:entries.filter(entry=>!entry.done)
      .sort((a,b)=>Number(b.kind==="relic")-Number(a.kind==="relic"));
    return {pending,completed:entries.filter(entry=>entry.done),relics:pending.filter(entry=>entry.kind==="relic").length};
  }
  function sectorCompletion(id,p){
    const j=p.journal,stage=campaignStages[id],entries=[];
    for(const fast of [false,true]){
      const mode=fast?"Hurry":"Normal",key=id+"/"+mode.toLowerCase();
      const minutes=Galaxy.data.stages[Galaxy.data.stageIDs[id]].mods.TimeLimit/60/(fast?2:1);
      if(stage!==undefined)entries.push({name:mode+" 25-min boss"+(fast?" (12:30)":""),done:j.bossClears?.includes(key)===true});
      entries.push({name:mode+" clear"+([6,12,13].includes(id)?"":" · "+minutes+" min"),done:j.stageClears?.includes(key)===true});
    }
    if(p.wins.includes(id)&&!entries.some(e=>e.done&&e.name.includes("clear")))entries.push({name:"Earlier clear · mode not recorded",done:true});
    if(stage!==undefined&&j.hypers.includes(stage)&&!entries.some(e=>e.done&&e.name.includes("boss")))entries.push({name:"Shared 25-min boss record · planet/mode unknown",done:true});
    if(p.inverse===true||j.inverseClears?.includes(id))entries.push({name:"Inverse victory",done:j.inverseClears?.includes(id)===true});
    if((j.cycles?.[id]||1)>1)entries.push({name:"Best cycle · "+j.cycles[id],done:true});
    return entries;
  }
  function sectorProgress(id,journal){return id===12&&journal.relics.includes(7)?"Completed · Kyber Signet recovered":journal.maps.includes(id)?"Unlocked":sectorHints[id]}
  function sectorType(id){
    if(id===6)return "Campaign 1B · Optional";
    if(id===5)return "Campaign 2B · Optional";
    const group=campaignStages[id];
    return group===undefined?extraStageTypes[id-campaignStages.length]:"Campaign "+(group+1);
  }
  function sectorUnlockPlan(id,j){
    if(id>=7&&id<=11){
      const stages=["Tatooine or Naboo","Hoth or Death Star","Endor","Geonosis","Mustafar"];
      const goal=id-6,remaining=stages.filter((_,stage)=>!j.hypers.includes(stage));
      return {progress:(stages.length-remaining.length)+"/"+goal+" campaign bosses",summary:"Still needed: "+remaining.join(" · "),steps:["Defeat the boss that spawns at 25:00 in Normal or 12:30 in Hurry. Either planet in a pair counts; you do not need both."],checklist:stages.map((name,stage)=>({name:"Campaign "+(stage+1)+" · "+name,done:j.hypers.includes(stage)}))};
    }
    if(id===13){
      const missing=relicNames.flatMap((name,i)=>j.relics.includes(i)?[]:[name+" · "+relicHints[i]]);
      return {progress:(relicNames.length-missing.length)+"/"+relicNames.length+" relics",steps:missing};
    }
    return {progress:"",steps:[]};
  }
  function sectorUnlocked(id,{sector,wins,routes=[],journal}){
    if(journal)return !!Galaxy.worlds[id]&&(localBuild||journal.maps.includes(id))&&(id!==12||!journal.relics.includes(7));
    return !!Galaxy.worlds[id]&&(localBuild||(id===6?wins.includes(0):id<=sector||routes.includes(id)));
  }
  function playableSector(id,profile){return sectorUnlocked(id,profile)?id:0}
  const profileBases=new WeakMap(),resetKey="outerrim.v2.progressReset";
  function resetStamp(){try{return localStorage.getItem(resetKey)}catch{return null}}
  function profile(){
    const data=read(profileKey)||{},ids=(v,min,max)=>Array.isArray(v)?v.filter(i=>Number.isInteger(i)&&i>=min&&i<=max):[];
    const recruits=ids(data.recruits,4,Galaxy.pilots.length-1);
    const wins=ids(data.wins,0,Galaxy.worlds.length-1);
    const legacySidious=data.legacySidious===true||(data.legacySidious===undefined&&wins.includes(4));
    const routes=ids(data.routes,1,5);
    let sector=wins.includes(4)&&!routes.includes(5)?5:ids([data.sector],0,5)[0]||0;
    while(routes.includes(sector+1))sector++;
    const log=data.journal||freshJournal();
    log.doctrines=Array.isArray(log.doctrines)?log.doctrines.filter(id=>Doc?.byId.has(id)):[];
    log.inverseClears=Array.isArray(log.inverseClears)?log.inverseClears.filter(id=>Number.isInteger(id)&&Galaxy.worlds[id]):[];
    log.cycles=log.cycles&&typeof log.cycles==="object"?Object.fromEntries(Object.entries(log.cycles).filter(([id,n])=>Galaxy.worlds[id]&&Number.isInteger(n)&&n>1)):{};
    if(bank().transponder)grant(log.relics,6);
    if(log.relics.length===11)grant(log.maps,13);
    if(log.maps.includes(4))grant(log.maps,14);
    const result={journal:log,sector,routes,recruits,wins,legacySidious,pilot:ids([data.pilot],0,Galaxy.pilots.length-1).filter(i=>!unlockHint(i,{wins,recruits,legacySidious,journal:log}))[0]||0,world:Number.isInteger(data.world)&&sectorUnlocked(data.world,{sector,wins,routes,journal:log})?data.world:0,publicGame:data.publicGame!==false,itemGuides:data.itemGuides!==false,sound:data.sound!==false,music:data.music!==false,recall:data.recall===true,fast:data.fast===true,inverse:data.inverse===true,endless:data.endless===true,doctrines:(Array.isArray(data.doctrines)?data.doctrines:[]).filter(id=>Doc?.byId.has(id)&&log.doctrines.includes(id))};
    profileBases.set(result,{journal:JSON.parse(JSON.stringify(log)),ref:log,reset:resetStamp()});
    return result;
  }
  function mergeJournal(local,previous,base){
    const merged={...previous,...local};
    for(const key of new Set([...Object.keys(previous),...Object.keys(local)]))if(Array.isArray(previous[key])||Array.isArray(local[key]))merged[key]=[...new Set([...(previous[key]||[]),...(local[key]||[])])];
    merged.vaultUnlocked=!!(local.vaultUnlocked||previous.vaultUnlocked);
    merged.cycles={...(previous.cycles||{})};
    for(const [world,cycle] of Object.entries(local.cycles||{}))merged.cycles[world]=Math.max(merged.cycles[world]||1,cycle);
    const missions={...previous.missions};
    for(const [id,counts] of Object.entries(local.missions||{})){
      const before=base?.missions?.[id]||[];
      if(!missions[id]&&base&&!counts.some((n,i)=>n>(before[i]||0)))continue;
      missions[id]=Array.from({length:Math.max(counts.length,missions[id]?.length||0)},(_,i)=>Math.max(counts[i]||0,missions[id]?.[i]||0));
    }
    merged.totals=Array.from({length:Math.max(local.totals.length,previous.totals.length)},(_,i)=>{
      if(!base)return Math.max(local.totals[i]||0,previous.totals[i]||0);
      let covered=0;
      for(const [id,counts] of Object.entries(local.missions||{})){
        const before=base.missions?.[id]?.[i]||0;
        covered+=Math.min(Math.max(0,(counts[i]||0)-before),Math.max(0,(previous.missions?.[id]?.[i]||0)-before));
      }
      return (previous.totals[i]||0)+Math.max(0,(local.totals[i]||0)-(base.totals[i]||0)-covered);
    });
    for(const id of Object.keys(missions).slice(0,Math.max(0,Object.keys(missions).length-48)))delete missions[id];
    merged.missions=missions;
    return merged;
  }
  function saveProfile(p){
    const prev=profile(),base=profileBases.get(p),reset=resetStamp();
    if(base&&base.reset!==reset){
      for(const key of ["journal","sector","wins","recruits","routes","legacySidious"])p[key]=prev[key];
    }else{
      p.sector=Math.max(p.sector,prev.sector);
      for(const key of ["wins","recruits","routes"])p[key]=[...new Set([...(p[key]||[]),...(prev[key]||[])])];
      p.legacySidious=p.legacySidious||prev.legacySidious;
      p.journal=mergeJournal(p.journal,prev.journal,base&&base.ref!==p.journal?prev.journal:base?.journal);
    }
    if(!write(profileKey,p))return false;
    profileBases.set(p,{journal:JSON.parse(JSON.stringify(p.journal)),ref:p.journal,reset});
    return true;
  }
  function progress(){
    const {sector,routes,recruits,wins,legacySidious,journal}=profile();
    return {journal,sector,...(routes.length?{routes}:{}),recruits,wins,legacySidious,bank:bank(),playTime:playTime()};
  }
  function clearProgress(reset=newStamp()){
    const {publicGame,fast,music,sound,itemGuides}=profile();
    localStorage.setItem(profileKey,JSON.stringify({publicGame,fast,music,sound,itemGuides}));
    localStorage.removeItem(bankKey);localStorage.removeItem(missionKey);
    localStorage.setItem(resetKey,reset);
    for(let i=localStorage.length-1;i>=0;i--){
      const key=localStorage.key(i);
      if(key?.startsWith(timePrefix))localStorage.removeItem(key);
    }
  }
  function freshProgress(){
    return {journal:freshJournal(),sector:0,recruits:[],wins:[],legacySidious:false,bank:{credits:0,ranks:{},spent:{},paid:{}},playTime:0};
  }
  function restoreProgress(data){
    const object=value=>value&&typeof value==="object"&&!Array.isArray(value),j=data?.journal,account=data?.bank;
    const required=["owned","maps","eligible","hypers","relics","collection","totals"];
    const optional=["doctrines","inverseClears","shopHonors","draftUnlocks","bossClears","stageClears"];
    if(!object(j)||!required.every(key=>Array.isArray(j[key]))||!optional.every(key=>j[key]===undefined||Array.isArray(j[key]))||
      !object(j.missions)||j.cycles!==undefined&&!object(j.cycles)||!Array.isArray(data.wins)||!Array.isArray(data.recruits)||
      !object(account)||!Number.isFinite(account.credits)||account.credits<0||!["ranks","spent","paid"].every(key=>account[key]===undefined||object(account[key]))||
      !Number.isInteger(data.sector))throw Error("Invalid campaign save");
    const count=value=>value==null||Number.isSafeInteger(value)&&value>=0,id=value=>Number.isSafeInteger(value)&&value>=0;
    const ids=["owned","maps","eligible","hypers","relics","inverseClears"],strings=["collection","doctrines","shopHonors","draftUnlocks","bossClears","stageClears"];
    if(!ids.every(key=>j[key]===undefined||j[key].every(id))||!strings.every(key=>j[key]===undefined||j[key].every(value=>typeof value==="string"))||
      !j.totals.every(count)||!Object.values(j.missions).every(value=>Array.isArray(value)&&value.every(count))||
      j.cycles!==undefined&&!Object.values(j.cycles).every(value=>Number.isSafeInteger(value)&&value>=1)||
      !data.wins.every(id)||!data.recruits.every(id)||!["ranks","spent","paid"].every(key=>Object.values(account[key]||{}).every(value=>Number.isFinite(value)&&value>=0))||
      account.merchant!==undefined&&(!object(account.merchant)||account.merchant.items!==undefined&&(!Array.isArray(account.merchant.items)||!account.merchant.items.every(value=>value==="disc"||value==="booma"))))throw Error("Invalid campaign save");
    const p=profile(),times=[],cloudTime=timePrefix+"cloud";
    for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(timePrefix))times.push(key)}
    const previous=new Map([profileKey,bankKey,cloudTime,...times].map(key=>[key,localStorage.getItem(key)]));
    const time=Number.isFinite(data.playTime)?Math.max(0,Math.round(data.playTime)):0;
    try{
      localStorage.setItem(profileKey,JSON.stringify({...p,journal:data.journal,sector:data.sector,routes:data.routes,recruits:data.recruits,wins:data.wins,legacySidious:data.legacySidious}));
      localStorage.setItem(bankKey,JSON.stringify(data.bank));
      localStorage.setItem(cloudTime,JSON.stringify(time));
      for(const key of times)if(key!==cloudTime)localStorage.removeItem(key);
    }catch{
      for(const [key,value] of previous)try{if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}
      throw Error("Local saving unavailable");
    }
    globalThis.dispatchEvent?.(new Event("campaignchange"));
    globalThis.dispatchEvent?.(new Event("playtimerestore"));
  }
  function clear(id){
    const current=id&&read(missionKey)?.state?.missionId;
    if(current&&current!==id)return true;
    return write(missionKey,null);
  }
  function checkpoint(run){
    if(run.downed)return false;
    const {random,cells,crates,region,events,fx,halfW,halfH,recycleAt,downed,reviveChest,outsideArena,...state}=run;
    if(run.coopActive){
      const solo=e=>e.coopScaled?{...e,hp:e.hp/2,maxHp:e.maxHp/2,coopScaled:false}:e;
      state.enemies=run.enemies.map(solo);
      if(run.returningEnemies)state.returningEnemies=run.returningEnemies.map(entry=>({...entry,enemy:solo(entry.enemy)}));
    }
    state.banned=[...run.banned];state.shots=run.shots.map(s=>({...s,hit:[...s.hit],pierce:s.pierce===Infinity?-1:s.pierce}));
    state.crateDamage=[];
    for(const [key,{crate}] of cells)if(crate.hp<crate.maxHp)state.crateDamage.push([...key.split(",").map(Number),crate.hp]);
    return write(missionKey,{version:2,stamp:newStamp(),enemyPace:run.enemyPace,state});
  }
  function newStamp(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
  function validMission(data){
    const s=data?.state,object=value=>value&&typeof value==="object"&&!Array.isArray(value);
    const drop=value=>object(value)&&Number.isFinite(value.x)&&Number.isFinite(value.y)&&Number.isFinite(value.v)&&
      (value.kind===undefined||typeof value.kind==="string")&&(value.kind!=="fieldUpgrade"||typeof value.id==="string"&&!!Galaxy.sheet(value.id));
    return [1,2].includes(data?.version)&&object(s)&&Number.isInteger(s.pilot)&&!!Galaxy.pilots[s.pilot]&&
      Number.isInteger(s.world)&&!!Galaxy.worlds[s.world]&&["choice","play","paused"].includes(s.mode)&&!s.training&&
      object(s.gear)&&object(s.timer)&&Object.values(s.timer).every(Number.isFinite)&&
      (s.scorecard===undefined||object(s.scorecard))&&(s.rubble===undefined||object(s.rubble))&&
      ["cullIndex","cullAt","stageMinute","cycle","cycleStart","phaseIndex"].every(key=>s[key]===undefined||Number.isFinite(s[key]))&&
      ["cards","banned","crateDamage"].every(key=>Array.isArray(s[key]))&&
      Array.isArray(s.drops)&&s.drops.every(drop)&&
      ["enemies","shots","fields","hazards"].every(key=>Array.isArray(s[key])&&s[key].every(object))&&
      ["stageEvents","zones","volleyQueue","stormEchoes","pileWalls","dragonStreams","lightSources"].every(key=>s[key]===undefined||Array.isArray(s[key])&&s[key].every(object));
  }
  function missionSave(){
    const data=read(missionKey);
    if(!validMission(data))return null;
    if(data&&!data.stamp){
      const mission=restore();
      if(!mission)return null;
      data.state.missionId=mission.missionId;data.stamp=newStamp();
      if(!write(missionKey,data))throw Error("Local saving unavailable");
    }
    return data;
  }
  function restore(data=read(missionKey)){
    try{
      const s=data?.state;
      if(!validMission(data))return null;
      const r=s.survivor?new Galaxy.Survivor(s.pilot,s.world):new Galaxy.Run(s.pilot,s.world);
      r.missionId=s.missionId||"legacy-"+[s.pilot,s.world,s.t,s.serial].join("-");
      for(const [key,value] of Object.entries(r)){
        if(!Object.hasOwn(s,key)&&["doctrineSelection","doctrineAt","cycle","oscPhase"].includes(key))continue;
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
      if(r.setDoctrines&&Array.isArray(r.doctrineSelection))r.setDoctrines(r.doctrineSelection);
      for(const key of ["skips","banishes","redrawsLeft"])if(Number.isFinite(s[key]))r[key]=s[key];
      if(r.survivor)for(const drop of r.drops)if(drop.kind==="purge")drop.kind=r.seismicPickup;
      r.credits=Math.round(r.credits*100)/100;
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
      for(const key of ["rescue","secondRescue"])if(r[key]?.pilot===8)delete r[key];
      r.enemies=r.enemies.filter(e=>!e.vader&&!(e.guard&&e.guardPilot===8));
      if(r.returningEnemies)r.returningEnemies=r.returningEnemies.filter(entry=>!entry.enemy?.vader);
      if(r.survivor){
        for(const e of [...r.enemies,...(r.returningEnemies||[]).map(entry=>entry.enemy)]){
          if(e.coopScaled)r.scaleEnemy(e,false);
          r.setEnemyCollider(e);
          if(e.reaper||e.refID&&Number.isInteger(e.form)&&!e.mara&&e.species!=="Ancient Sith sentinel")r.setEnemyForm(e,e.form);
        }
      }
      r.banned=new Set(banned);r.shots=shots.map(s=>({...s,hit:new Set(s.hit),pierce:(!s.reference&&s.k==="throw"&&s.allyPilot===undefined)||s.pierce===-1?Infinity:s.pierce}));
      if(r.mode==="choice"&&!r.cards.length)r.roll(false);
      r.cells.clear();
      for(const [col,row,hp] of crateDamage)r.cell(col,row).crate.hp=hp;
      r.region="";r.updateRegion();
      if(r.mode==="paused")r.mode="play";
      return r;
    }catch{return null}
  }
  return {banishMilestones,merchantOpen,merchantWeapon,shopCap,shopRequirement,progress,freshProgress,restoreProgress,clearProgress,playTime,savePlayTime,buyTransponder,recruit,crewPrice,sectorCompletion,sectorObjectives,sectorRewards,sectorProgress,sectorType,sectorUnlockPlan,forceRecallSteps,playableSector,sectorHints,relicNames,relicHints,evidence,record,unlockHint,sectorUnlocked,upgrades,bank,settle,openRoute,guestRewards,cost,buy,seal,refund,profile,saveProfile,checkpoint,restore,missionSave,replaceMission:data=>write(missionKey,data),clear};
})();
