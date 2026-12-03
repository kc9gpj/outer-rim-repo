const Galaxy = (() => {
  const pilots = [
    {name:"Mace Windu",role:"Jedi Master",color:"#d99aff",weapon:"saber",hp:115,speed:176,detail:"Vaapad deals 20% more damage. Choose a signature Force technique at level 2."},
    {name:"Luke Skywalker",role:"Jedi Knight",color:"#80efae",weapon:"throw",hp:105,speed:185,detail:"Pickup range +45%. Move into a blaster bolt with your saber in hand to reflect it. Recharges in 1 second."},
    {name:"Yoda",clearSector:1,role:"Grand Master",color:"#bcec81",weapon:"pulse",hp:95,speed:212,detail:"Agility grants 15% shorter cooldowns."},
    {name:"Stormtrooper",clearSector:2,role:"Imperial Infantry",color:"#ffad83",weapon:"bolt",hp:145,speed:163,detail:"Plastoid armor absorbs 22% of damage."},
    {name:"Ahsoka Tano",role:"Fulcrum",color:"#c2f6ff",weapon:"twins",hp:105,speed:204,detail:"Cross two white sabers through a pack. Enemies at the crossing take both hits."},
    {name:"Leia Organa",role:"Rebel General",color:"#ffcf87",weapon:"thermal",hp:110,speed:186,detail:"Thermal detonators recharge 20% faster."},
    {name:"Chewbacca",role:"Wookiee Warrior",color:"#b9ed84",weapon:"caster",hp:160,speed:154,detail:"Bowcaster quarrels deal 25% more damage."},
    {name:"Plo Koon",role:"Jedi General",color:"#9bd1ff",weapon:"arc",hp:110,speed:180,detail:"Ion chain jumps to two additional targets."},
    {name:"Darth Vader",role:"Sith Lord",color:"#ff7169",weapon:"siphon",hp:155,speed:152,detail:"Drain field deals 30% more damage. Choose a Sith discipline at level 2."},
    {name:"Kit Fisto",role:"Nautolan Jedi",color:"#9cff98",weapon:"fault",hp:105,speed:183,detail:"Force Push reaches 20% farther while moving, up to the area limit."},
    {name:"Darth Sidious",clearSector:4,role:"Sith Emperor",color:"#75aeff",weapon:"lightning",hp:95,speed:176,detail:"Channel blue lightning into a foe. Keep it in front of you to build damage with each pulse."},
    {name:"General Grievous",rescueSector:3,role:"Separatist General",color:"#9dedbb",weapon:"rotors",hp:125,speed:175,detail:"Spin two captured lightsabers through the front line. The four-arm evolution covers your back."}
  ];
  const worlds = [
    ["Tatooine","Dune Sea","Sandcrawler","f9b373","574031",["womp rat","Tusken raider","scavenger droid"]],
    ["Hoth","Echo Base","AT-ST Walker","a8dafa","334951",["snowtrooper","wampa cub","Imperial probe droid"]],
    ["Endor","Sanctuary Moon","Scout Commander","a5d88e","344738",["scout trooper","Imperial seeker droid","speeder scout"]],
    ["Geonosis","Stalgasin Hive","Acklay Matriarch","ef966d","533e35",["Geonosian drone","B1 droid","droideka"]],
    ["Mustafar","Lava Fields","Sith Inquisitor","ff796a","4e323b",["lava flea","dark acolyte","sentry droid"]]
  ];
  const enemyVoices=[
    ["womprat","raider","droid","droid"],
    ["trooper","wampa","droid","droid"],
    ["trooper","seeker","trooper","trooper"],
    ["beast","droid","droid","beast"],
    ["beast","acolyte","droid","acolyte"]
  ];
  const tactics=["Rat packs rush from one dune at a time.","Bait wampa charges through the trooper lines.","Seeker droids encircle you, then close in slowly. Move through a gap before it narrows.","Drones circle in a tightening ring before diving.","Acolytes mark the ground for delayed lava eruptions."];
  const gear = {
    choke:["Force Choke","Hold the strongest nearby enemy in place, then crush it. Bosses resist the hold.","stasis","Crushing Grip"],
    cleave:["Crimson Cleave","Drive a red saber through a line of enemies. The evolution also strikes behind you.","lens","Executioner’s Cross"],
    gauntlet:["Sith Gauntlet","Periodically brace to block one incoming hit and repel nearby attackers. The evolution blocks twice.","plating","Dark Bastion"],
    saber:["Saber sweep","A wide arc cuts through nearby enemies.","lens","Shatterpoint"],
    twins:["Fulcrum Blades","Cross two white blades in front of you. Enemies caught by both cuts take both hits.","boots","Fulcrum Reversal"],
    throw:["Saber throw","Throw a blade roughly toward nearby enemies, piercing the entire pack. The first target takes full damage and later targets take 75%.","magnet","Returning Star"],
    pulse:["Force pulse","A shockwave damages and repels nearby enemies.","cell","Force Maelstrom"],
    bolt:["E-11 blaster","Rapid bolts seek the nearest enemy.","core","Heavy Repeater"],
    well:["Force Crush","A gravity well gathers a pack for two seconds, then crushes it.","magnet","Singularity"],
    echo:["Stormtrooper squad","A trooper follows you and fires a light blaster. Each rank adds a trooper. Evolve for synchronized piercing volleys.","cell","501st Detachment"],
    fault:["Force Push","Shove a lane of enemies in the direction you face.","lens","Force Repulse"],
    rotors:["Saber Rotors","Spin a green and a blue saber in front of you for two cutting passes.","accelerator","Four-Armed Onslaught"],
    lightning:["Force Lightning","Sustain a blue arc on one enemy. Turn to steer it. Consecutive hits on the same target grow stronger.","cell","Emperor’s Wrath"],
    arc:["Ion chain","Fork ion lightning from one nearby target to the next.","accelerator","Ion Supernova"],
    siphon:["Drain field","Drain a close ring of enemies. The evolution restores health on a successful pulse.","bacta","Life Drain"],
    cryo:["Cryo projector","Fan freezing mist in front of you. Frozen enemies stop moving and attacking.","stasis","Carbonite Storm"],
    thermal:["Thermal detonator","Lob a timed grenade into a pack. The blast throws nearby enemies back.","emitter","Baradium Charge"],
    caster:["Wookiee bowcaster","Fire a fan of green quarrels that punch the first target backward.","splitter","Siege Bowcaster"],
    remote:["Training remote","A hovering remote circles you, zapping foes it passes.","stasis","Sentinel Wing"],
    emitter:["Wide-aperture emitter","Expand weapon reach, projectile size and blast area by 22%."],
    accelerator:["Galven accelerator","Increase projectile and remote flight speed by 20%."],
    stasis:["Stasis chamber","Extend projectile, remote and Force field duration by 25%."],
    splitter:["Volley coupler","Add one projectile, detonator or remote to each volley."],
    plating:["Beskar weave","Block 2 damage per rank, up to 62% of an incoming hit."],
    bacta:["Bacta pump","Recover 0.7 health per second per rank after 3 seconds without a hit."],
    boots:["Repulsor boots","Move 12% faster."],
    archive:["Jedi archives","Gain 15% more experience from crystals."],
    luck:["Sabacc charm","Each rank adds a 12% bonus crystal chance, 15% more credits for rerolls, and better miniboss chests."],
    beacon:["Imperial beacon","Stronger, faster enemies arrive in larger, more frequent waves."],
    lure:["Holonet lure","Increase regular wave size per rank."],
    rescue:["Rescue beacon","Revive once per rank with half health and a repulsor burst."],
    holocron:["Sith holocron","Boost damage, size, duration and shot speed by 8%. At rank III, intensify waves."],
    prism:["Lothal prism","Gain 8% area and duration per rank."],
    seal:["Inquisitor seal","Increase enemy health, speed and wave pressure by 8% per rank."],
    crest:["Guardian crest","Gain 8 maximum health and regenerate 0.3 health per second per rank after 3 seconds without a hit."],
    cipher:["Sith cipher","Stronger reinforcements carry 15% more experience per rank."],
    ration:["Smuggler’s ration","Trade 6 maximum health for 15% more credits and experience per rank."],
    badge:["Academy insignia","Gain one projectile on ranks I and III and 8% revival health per rank, but move 5% slower per rank."],
    lens:["Focus lens","Increase every weapon's damage by 14%."],
    magnet:["Tractor coil","Extend crystal pickup radius by 32."],
    cell:["Energy cell","Reduce weapon cooldowns by 8%."],
    core:["Shield core","Gain 18 maximum health and restore 26 health."]
  };
  const rareSupplies={seismic:"Seismic charge",ywing:"Y-wing bombing run",superlaser:"Death Star superlaser",tiebomber:"TIE bomber run",orbital:"Star Destroyer orbital strike"};
  const tieBomb={damage:160,radius:85};
  const bomberLanes={ywing:[-46,46],tiebomber:[-138,-46,46,138]};
  function bomberPosition(field,age){
    return field.r*((age-.6)*(.4/.48)-.6);
  }
  const seismicRadius=1020,seismicFlashAt=1,seismicBlastAt=1.12;
  const rareKinds=Object.keys(rareSupplies);
  const slotLimit=5;
  const alternatePartners={
    rotors:["plating"],lightning:["lens"],choke:["holocron"],cleave:["emitter"],gauntlet:["core"],
    twins:["lens"],saber:["plating"],throw:["boots"],pulse:["prism"],bolt:["luck"],
    well:["beacon","lure"],echo:["rescue"],fault:["luck"],arc:["cipher"],
    siphon:["crest","ration"],cryo:["seal"],thermal:["holocron"],caster:["badge"],remote:["archive"]
  };
  const weapons=Object.keys(gear).filter(k=>gear[k].length===4);
  const partners=Object.fromEntries(weapons.map(k=>[k,[gear[k][2],...alternatePartners[k]]]));
  const disciplines=["choke","cleave","gauntlet"];
  const techniques=["well","echo","fault"];
  const ranks={
    choke:["Hold longer and crush harder.","Increase the grip range and damage.","A longer hold deals more damage. Evolve to grip three enemies."],
    cleave:["Lengthen the blade and increase damage.","Widen the strike and shorten its cooldown.","Cut farther and harder. Evolve for a rear strike."],
    gauntlet:["Extend the guard window and counter harder.","Increase counter radius and recharge sooner.","Brace longer. Evolve for two blocks per guard."],
    saber:["Widen the sweep and strike harder.","Cut a wider lane through the pack.","Reach and damage increase again. Pair with Focus lens to evolve."],
    twins:["Extend both cuts.","Cut farther and strike sooner.","Increase reach and damage. Fulcrum Reversal repeats the crossing behind you."],
    throw:["Throw a larger, harder-hitting blade.","Throw a second blade per volley.","Increase blade size and damage. Evolve to hit enemies again on the return."],
    bolt:["Larger bolts hit harder and recharge faster.","Add another bolt to the volley.","Both bolts grow and gain damage."],
    pulse:["The wave gains 12 reach and 4 damage.","A wider wave fires more frequently.","Increase the wave’s reach and strength again."],
    rotors:["Increase blade reach.","The spinning blades cut harder.","Gain reach and pass damage. Evolve for two additional rear blades."],
    lightning:["Extend channel range.","Gain another pulse each channel.","Gain reach and pulse damage. Emperor’s Wrath channels into two foes."],
    arc:["Chain to a fourth target.","Chain to a fifth target from farther away.","Chain to a sixth target and deal more damage."],
    siphon:["Drain a wider ring and deal more damage.","Increase the ring radius by 9.","A larger field pulses more often."],
    cryo:["Spray reaches farther and holds enemies longer.","Increase freeze duration and cone reach.","A wider reach catches more of the pack."],
    thermal:["A larger detonator explodes over a wider radius.","Add 8 blast radius and 8 base damage.","Blast radius grows to 80 before modifiers."],
    caster:["Larger quarrels hit harder.","Increase quarrel size and firing rate.","More damage and faster volleys."],
    remote:["A larger remote flies a wider orbit.","Widen the orbit by another 6.","The remote hits harder and redeploys sooner."],
    well:["Pull radius grows from 85 to 105.","The well holds the pack for another half second.","The collapse hits harder and pulls from farther away."],
    echo:["A second trooper joins the formation.","Add a third blaster to the squad.","A fourth trooper covers the rear."],
    fault:["The push reaches farther and hits harder.","A stronger shove opens a wider lane.","Gain reach, damage and knockback."]
  };
  const tau=Math.PI*2, duration=25*60, swarmLimit=720, miniTimes=[300,600,900,1200,1500];
  const minibosses=[
    [
      ["Tusken Sharpshooter",1,"rifle","mines"],["Scrapjaw Loader",2,"ram","broadside"],["Dune Packmother",0,"summon","ram"],["Salvage Welder Droid",2,"cross","sweep"],["Sand Clan Warlord",1,"broadside","ring"]
    ],[
      ["Echo Rangefinder",0,"rifle","cross"],["Frostmaw Wampa",1,"ram","iceStomp"],["Whiteout Surveyor",2,"mines","spiral"],["Glacier Breacher",0,"broadside","mines"],["Aurora Probe",2,"spiral","cross"]
    ],[
      ["ISB Tracker Droid",1,"spiral","mines"],["Speeder Ace",2,"sweep","ram"],["Canopy Trapper",0,"ambush","mines"],["Seeker Swarm Controller",1,"summon","cross"],["Moon Patrol Captain",0,"cross","rifle"]
    ],[
      ["Hive Skirmisher",0,"ambush","fan"],["B1 Volley Marshal",1,"fan","broadside"],["Copperwheel Destroyer",2,"ring","ram"],["Brood Caller",0,"summon","spiral"],["Hive Siege Captain",1,"sweep","cross"]
    ],[
      ["Cinder Broodmother",0,"summon","mines"],["Slag Diviner",1,"mines","ring"],["Furnace Gunner",2,"broadside","sweep"],["Obsidian Duelist",1,"ram","spiral"],["Caldera Sentinel",2,"spiral","ambush"]
    ]
  ];
  const sectorGlows=["#ffc078","#a4edff","#adf09a","#ffae76","#ff826e"];
  const phases=[
    {at:0,name:"Scout patrols",patterns:["sector","fan"],roles:[0,0,1],count:2,interval:1.7},
    {at:120,name:"Flanking parties",patterns:["pincer","sector"],roles:[0,2,0],count:3,interval:1.55},
    {at:270,name:"Raider columns",patterns:["column","fan"],roles:[2,2,0,1],count:5,interval:1.8},
    {at:420,name:"Encirclement",patterns:["ring","sector"],roles:[0,1,2],count:7,interval:2.1},
    {at:540,name:"Heavy patrols",patterns:["sector","column"],roles:[1,1,1,0],count:4,interval:1.85},
    {at:690,name:"Crossfire",patterns:["pincer","fan"],roles:[1,2,1,0],count:7,interval:1.55},
    {at:840,name:"Hunting packs",patterns:["column","pincer"],roles:[2,0,2,2],count:8,interval:1.65},
    {at:990,name:"Siege lines",patterns:["wall","sector"],roles:[1,1,2],count:10,interval:1.85},
    {at:1140,name:"Closing net",patterns:["ring","wall","pincer"],roles:[0,2,1,2],count:11,interval:1.7},
    {at:1320,name:"Final assault",patterns:["column","ring","wall","sector"],roles:[2,1,0,2,1],count:12,interval:1.5}
  ];
  const sectors=[
    {site:"sandstone spires",floor:"loose dunes",container:"salvage canisters",pace:.76},
    {site:"ice pillars",floor:"packed ice",container:"rebel supply cells",pace:1.18},
    {site:"redwood groves",floor:"fern beds",container:"forest caches",pace:.78},
    {site:"hive spires",floor:"shale beds",container:"droid canisters",pace:.82},
    {site:"basalt stacks",floor:"hot slag",container:"coolant drums",pace:.85}
  ];
  const landmarks=[
    {name:"Jawa salvage yard",hint:"Go east. Skirt the ridge or push into a cracked seam to mine through.",x:349,y:0,hold:0},
    {name:"Echo relay",hint:"Go east and hold the relay for four seconds. Ice pillars block incoming fire.",x:320,y:0,hold:4},
    {name:"Rebel field cache",hint:"Go east through the trees and spend two seconds opening the cache.",x:320,y:0,hold:2},
    {name:"Hive vault",hint:"Go east and defeat both droidekas guarding the vault.",x:320,y:0,hold:0},
    {name:"Foundry lockbox",hint:"Go east. Vent bursts interrupt the approach to the lockbox.",x:320,y:0,hold:2}
  ];
  const rescueCells=[[60,-40],[-60,-60],[80,20],[-40,80],[60,80]];
  const cellSize=320;
  function sectorCell(world,col,row){
    let seed=(Math.imul(col,73856093)^Math.imul(row,19349663)^Math.imul(world+1,83492791))>>>0;
    function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const x=col*cellSize,y=row*cellSize,side=next()>.5?1:-1;
    const rocks=[],count=world===2?3:2;
    for(let j=0;j<count;j++){
      const r=15+next()*9;
      rocks.push({x:x+side*(56+next()*53),y:y-72+j*45+next()*16,r,variant:next()});
    }
    if(world===0&&col===1&&row===0){
      rocks.length=0;
      for(let i=-4;i<=4;i++)rocks.push({x:275+Math.abs(i)**2*2.7,y:i*26,r:15,variant:.5,seam:true});
    }
    rocks.forEach((rock,i)=>Object.assign(rock,{col,row,key:col+","+row+"/"+i}));
    const patch={x:x-side*78,y:y+53,rx:53+next()*24,ry:27+next()*13};
    const crate={id:"cache/"+col+"/"+row,x:x-side*(85+next()*27),y:y-40-next()*30,r:12,hp:14,maxHp:14,hit:0,phase:next()*6,crate:true,rank:0};
    if(col===0&&row===0){crate.x=-side*130;crate.y=-97}
    return {rocks,patch,crate};
  }
  function combatTier(rank){return [0,1,1,2,3,3,4,5][rank]||0}
  function rankPower(rank){return [1,1,1.22,1.4,1.85,2.1,2.35,3][rank]??1}
  for(const k of weapons){
    const [first,second,third]=ranks[k];
    ranks[k]=k==="echo"?Array.from({length:5},(_,i)=>"Expand the squad to "+(i+2)+" troopers.").concat("Form the 501st firing line."):
      ["Increase hit damage.",first,second,"Increase hit damage.",third,gear[k][3]+" evolution."];
  }
  function lightningPulseDamage(rank){return Math.max(34+rank*2,(15+combatTier(rank)*3)*rankPower(rank))}
  function forcePushDamage(pilot,rank){
    const base=(22+combatTier(rank)*6)*rankPower(rank);
    return pilot===9?Math.max(base,84+4*rank):base;
  }
  function startingBladeBonus(pilot,weapon,rank){
    return pilot===1&&weapon==="throw"?Math.max(0,4-rank)*8:0;
  }
  class Run {
    constructor(pilot=0,world=0,random=Math.random){
      Object.assign(this,{pilot,world,random,x:0,y:0,t:0,hp:pilots[pilot].hp,maxHp:pilots[pilot].hp,xp:0,lastPickup:-10,pickupCount:0,pickupXP:0,lastHeal:-10,healAmount:0,bactaAt:0,levelGoal:0,levelAt:-10,level:1,need:.5,kills:0,spawnAt:0,phaseIndex:0,waveNumber:0,nextElite:120,fields:[],hazards:[],boss:false,mode:"play",inv:0,enemies:[],drops:[],shots:[],fx:[],gear:{[pilots[pilot].weapon]:1},timer:{},cards:[],serial:0,facing:0,notice:"",events:new Set(),shake:0,hurtGlow:0,kx:0,ky:0,credits:0,revived:0,skips:1,banishes:1,banned:new Set()});
      this.draftedPassives=true;this.extendedRanks=true;this.enemyHealthDoubled=true;this.fast=false;this.halfW=0;this.halfH=0;this.recycleAt=860;this.nextBurn=0;
      this.landmark={cuts:{},claimed:false,progress:0};this.rubble={};
      this.cells=new Map();this.crates=[];this.region="";this.updateRegion();
    }
    cell(col,row){
      const key=col+","+row;
      if(!this.cells.has(key)){
        const cell=sectorCell(this.world,col,row);cell.rocks=cell.rocks.filter(r=>!this.rubble[r.key]);this.cells.set(key,cell);
      }
      return this.cells.get(key);
    }
    updateRegion(){
      const col=Math.floor(this.x/cellSize+.5),row=Math.floor(this.y/cellSize+.5),key=col+","+row;
      if(this.region===key)return;this.region=key;
      this.crates=[];
      for(let j=row-2;j<=row+2;j++)for(let i=col-2;i<=col+2;i++){
        const cell=this.cell(i,j);this.crates.push(cell.crate);
      }
    }
    resolveTerrain(actor,r){
      const col=Math.floor(actor.x/cellSize+.5),row=Math.floor(actor.y/cellSize+.5);
      let blocked=false;
      for(const rock of this.cell(col,row).rocks){
        const dx=actor.x-rock.x,dy=actor.y-rock.y,d2=dx*dx+dy*dy,limit=r+rock.r;
        if(d2>=limit*limit)continue;
        blocked=true;const d=Math.sqrt(d2);actor.x=rock.x+(d?dx/d:1)*limit;actor.y=rock.y+(d?dy/d:0)*limit;
      }
      return blocked;
    }
    bossDetour(e){
      const start={x:e.x,y:e.y},queue=[start],seen=new Set(["0,0"]);
      let best=start,bestDistance=Math.hypot(e.x-this.x,e.y-this.y);
      const clear=(x,y)=>this.cell(Math.floor(x/cellSize+.5),Math.floor(y/cellSize+.5)).rocks.every(
        rock=>Math.hypot(x-rock.x,y-rock.y)>=rock.r+e.r*.7-.01);
      for(let i=0;i<queue.length;i++){
        const from=queue[i];
        for(const [dx,dy] of [[16,0],[-16,0],[0,16],[0,-16]]){
          const x=from.x+dx,y=from.y+dy,ox=Math.round(x-start.x),oy=Math.round(y-start.y),key=ox+","+oy;
          if(Math.abs(ox)>144||Math.abs(oy)>144||seen.has(key)||!clear(x,y)||!clear(x-dx/2,y-dy/2))continue;
          seen.add(key);const node={x,y,from};queue.push(node);
          const distance=Math.hypot(x-this.x,y-this.y);
          if(distance<bestDistance){best=node;bestDistance=distance}
        }
      }
      const path=[];while(best.from){path.push(best);best=best.from}
      return path.reverse();
    }
    onPatch(){
      const patch=this.cell(Math.floor(this.x/cellSize+.5),Math.floor(this.y/cellSize+.5)).patch;
      return ((this.x-patch.x)/patch.rx)**2+((this.y-patch.y)/patch.ry)**2<1;
    }
    breakCache(e){
      const roll=this.random();
      const kind=roll<.28?"bacta":roll<.49?"credits":roll<.54?"magnet":roll<.67?"stun":roll<.97?"xp":rareKinds[Math.floor(this.random()*rareKinds.length)];
      this.drops.push({x:e.x,y:e.y,v:kind==="xp"?4:0,kind});
      this.events.add("cache");this.fx.push({k:"spark",x:e.x,y:e.y,a:e.phase,r:25,life:.24});
    }
    takeSupply(kind){
      if(rareSupplies[kind]){
        const max=kind==="orbital"?(this.fast?16:8):kind==="superlaser"?3:kind==="tiebomber"?2.65:kind==="ywing"?2.4:seismicBlastAt+.55;
        this.fields.push({k:kind,x:this.x,y:this.y,r:kind==="tiebomber"?(this.halfH||300)+40:Math.min(this.halfW||420,520),max,life:max,ticks:0});
        this.notice=rareSupplies[kind];this.messageUntil=this.t+max;
        if(kind!=="seismic"&&kind!=="orbital")this.events.add(kind);
        return;
      }
      if(kind==="credits"){this.notice="+"+this.earnCredits(10)+" Galactic Credits"}
      if(kind==="magnet"){for(const d of this.drops)if(d.v>0)d.pull=true;this.notice="Tractor beacon · crystals recalled"}
      if(kind==="stun"){
        for(const e of this.enemies)if(Math.hypot(e.x-this.x,e.y-this.y)<240)e.frozen=Math.max(e.frozen||0,this.t+(e.rank===2?.5:3));
        this.fx.push({k:"pulse",a:0,arc:Math.PI,x:this.x,y:this.y,r:240,life:.32});this.notice="Ion charge · nearby enemies stunned";
      }
      this.events.add("supply");this.messageUntil=this.t+2;
    }
    seedFieldUpgrades(){
      if(this.fieldUpgradesPlaced)return;
      const [col,row]=rescueCells[this.world];
      for(const [id,x,y] of [["boots",-row,col],["core",row,-col]]){
        this.drops.push({kind:"fieldUpgrade",id,x:x*cellSize,y:y*cellSize,v:0});
      }
      this.fieldUpgradesPlaced=true;
    }
    beginRescue(recruits=[]){
      const [col,row]=rescueCells[this.world];
      if(!recruits.includes(4+this.world))this.rescue??={pilot:4+this.world,x:col*cellSize,y:row*cellSize,state:"hidden"};
      if(this.world===3&&!recruits.includes(11))this.secondRescue??={pilot:11,x:-col*cellSize,y:-row*cellSize,state:"hidden"};
    }
    updateRescue(camp=this.rescue){
      if(!camp||camp.state==="rescued")return;
      const distance=Math.hypot(this.x-camp.x,this.y-camp.y);
      if(camp.state==="hidden"&&distance<325){
        camp.state="guarded";this.events.add("quote:trap");
        const roles=[[1,1,1],[0,0,2],[0,2,0],[1,2,1],[1,2,1]];
        for(let i=0;i<6;i++){
          this.spawn(roles[this.world][i%3],1);
          const e=this.enemies.at(-1),angle=i*tau/6;
          e.guard=true;e.guardPilot=camp.pilot;e.x=camp.x+Math.cos(angle)*38;e.y=camp.y+Math.sin(angle)*38;
          this.resolveTerrain(e,e.r*.7);
        }
        this.notice="Rescue site · defeat the six guards";this.messageUntil=this.t+4;
      }
      if(camp.state==="guarded"&&!this.enemies.some(e=>e.guard&&(e.guardPilot??4+this.world)===camp.pilot&&e.hp>0))camp.state="clear";
      if(camp.state==="clear"&&distance<36){
        camp.state="rescued";this[camp===this.secondRescue?"secondAlly":"ally"]={x:camp.x,y:camp.y,pilot:camp.pilot,until:this.t+60,fireAt:this.t};this.events.add("rescue");
        this.notice=pilots[camp.pilot].name+" joining the fight for 60s";this.messageUntil=this.t+5;
      }
    }
    updateSupport(dt){
      if(this.t>=(this.nextSupply??150)&&this.t<duration){
        const a=this.random()*tau,distance=5*cellSize;
        this.supply={x:this.x+Math.cos(a)*distance,y:this.y+Math.sin(a)*distance,until:this.t+35};
        this.events.add("quote:landing");this.nextSupply=this.t+270;this.notice="Supply pod landed · reach it for an upgrade";this.messageUntil=this.t+4;
      }
      if(this.supply){
        if(this.t>=this.supply.until)this.supply=null;
        else if(Math.hypot(this.x-this.supply.x,this.y-this.supply.y)<30){this.supply=null;this.openChest()}
      }
      this.updateAlly("ally",dt);
      if(this.secondAlly)this.updateAlly("secondAlly",dt);
    }
    updateAlly(slot,dt){
      const ally=this[slot];
      if(!ally)return;
      if(this.t>=ally.until){this[slot]=null;this.notice=pilots[ally.pilot].name+" extracted";this.messageUntil=this.t+3;return}
      const dx=(this.x+(slot==="secondAlly"?32:-32)-ally.x)*Math.min(1,dt*5),dy=(this.y+18-ally.y)*Math.min(1,dt*5);
      ally.x+=dx;ally.y+=dy;
      const travel=Math.hypot(dx,dy);
      ally.walking=travel>dt*8;
      ally.walkCycle=((ally.walkCycle||0)+travel/52)%1;
      if(ally.walking&&!(ally.attackUntil>this.t)){
        ally.facing=Math.atan2(dy,dx);ally.walkLeft=dx<0;
      }
      if(this.t<ally.fireAt)return;
      let target,range=315;
      for(const e of this.enemies){
        const d=Math.hypot(e.x-ally.x,e.y-ally.y);
        if(e.hp>0&&d<range){range=d;target=e}
      }
      if(!target){ally.fireAt=this.t+.12;return}
      const angle=Math.atan2(target.y-ally.y,target.x-ally.x),weapon=pilots[ally.pilot].weapon;
      const damage=43+Math.min(25,this.t/60)*3;
      if(weapon==="twins"&&range>106+target.r){ally.fireAt=this.t+.12;return}
      if(weapon==="rotors"){
        if(range>75+target.r){ally.fireAt=this.t+.12;return}
        ally.fireAt=this.t+1.25;ally.attackUntil=this.t+.56;ally.facing=angle;ally.walkLeft=target.x<ally.x;
        this.startRotors(angle,68,damage*.44,false,ally);
        return;
      }
      if(weapon!=="thermal"&&weapon!=="twins")this.fx.push({k:"allyCast",pilot:ally.pilot,x:ally.x,y:ally.y,a:angle,tx:target.x,ty:target.y,life:.38});
      ally.attackUntil=this.t+.26;ally.facing=angle;ally.walkLeft=target.x<ally.x;
      ally.fireAt=this.t+(weapon==="thermal"?2:1.25);
      if(weapon==="twins"){
        this.crossBlades(ally,angle,106,range,damage*.54,this.enemies,false);return;
      }
      if(weapon!=="thermal")this.events.add(weapon);
      if(weapon==="arc"||weapon==="siphon"){
        const drain=weapon==="siphon";
        const zap=(from,to,power)=>{
          this.fx.push({k:drain?"tether":"arc",x:from.x,y:from.y,tx:to.x,ty:to.y,a:angle,r:2,life:.32});
          this.damage(to,power,Math.atan2(to.y-from.y,to.x-from.x),0,weapon);
        };
        zap(ally,target,damage);
        if(drain)this.fx.push({k:"siphon",x:ally.x,y:ally.y,r:40,a:angle,arc:Math.PI,life:.32});
        else{
          const next=this.enemies.find(e=>e!==target&&e.hp>0&&Math.hypot(e.x-target.x,e.y-target.y)<92);
          if(next)zap(target,next,damage*.65);
        }
        return;
      }
      const saber=weapon==="throw",grenade=weapon==="thermal",speed=grenade?370:480;
      for(let i=0;i<(saber?2:1);i++){
        const aim=angle+(saber?(i-.5)*.085:0),life=grenade?.55:.78;
        const shot={k:weapon,allyPilot:ally.pilot,x:ally.x,y:ally.y,vx:speed*Math.cos(aim),vy:speed*Math.sin(aim),speed,angle:aim,life,max:life,size:1,hit:new Set(),damage:damage*(saber?.53:grenade?1.25:1),pierce:saber?2:1};
        if(grenade)Object.assign(shot,{landX:target.x,landY:target.y,flight:.46,blast:49});
        this.shots.push(shot);
      }
    }
    get size(){return 1+(this.gear.prism||0)*.08+(this.gear.emitter||0)*.22+(this.gear.holocron||0)*.08}
    get speed(){return 1+(this.gear.accelerator||0)*.2+(this.gear.holocron||0)*.08}
    get sustain(){return 1+(this.gear.prism||0)*.08+(this.gear.stasis||0)*.25+(this.gear.holocron||0)*.08}
    equip(perks){
      this.perks={...perks};
      this.startingPower=.82;
      this.maxHp=Math.round(pilots[this.pilot].hp*.76)+(perks.hull||0)*12;
      this.hp=this.maxHp;
      this.lastUpgrade=null;
    }
    get might(){return (this.t<this.overchargeUntil?1.2:1)*((this.startingPower??1)*(1+(this.perks?.power||0)*.12)+(this.gear.lens||0)*.14+(this.gear.holocron||0)*.08)}
    get extraShots(){return (this.perks?.volley||0)+(this.gear.splitter||0)+Math.ceil((this.gear.badge||0)/2)}
    get threat(){return 1+(this.gear.seal||0)*.08+(this.gear.cipher||0)*.08+(this.gear.beacon||0)*.12+(this.gear.holocron>=3?.25:0)}
    get areaLimit(){return Math.min(160,(Math.min(this.halfW,this.halfH)||240)*.68)}
    areaRadius(base){
      const radius=base*this.size,limit=this.areaLimit,knee=limit*.65;
      if(radius<=knee)return radius;
      const excess=radius-knee;
      return knee+(limit-knee)*excess/(limit-knee+excess);
    }
    setViewport(width,height){
      this.halfW=width/2;this.halfH=height/2;
      const limit=this.areaLimit;
      for(const field of this.fields)if(field.k==="well")field.r=Math.min(field.r,limit);
      for(const shot of this.shots){
        if(shot.k==="thermal")shot.blast=Math.min(shot.blast,limit);
        if(shot.k==="remote")shot.orbit=Math.min(shot.orbit,limit);
      }
      for(const f of this.fx){
        if(["saber","pulse","collapse","blast","cryo","siphon","cleave","parry","fracture","forcePush"].includes(f.k))f.r=Math.min(f.r,limit);
      }
      this.recycleAt=Math.max(860,Math.hypot(this.halfW+48,this.halfH+48)+170);
    }
    entryDistance(a,minimum){
      const edge=Math.min((this.halfW+48)/Math.max(.0001,Math.abs(Math.cos(a))),(this.halfH+48)/Math.max(.0001,Math.abs(Math.sin(a))));
      return Math.max(minimum,edge);
    }
    entryPoint(angle,minimum,radius){
      let distance=this.entryDistance(angle,minimum);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      for(;;distance+=16){
        const x=this.x+dx*distance,y=this.y+dy*distance;
        const rocks=this.cell(Math.floor(x/cellSize+.5),Math.floor(y/cellSize+.5)).rocks;
        if(rocks.every(rock=>Math.hypot(x-rock.x,y-rock.y)>=radius+rock.r))return {x,y};
      }
    }
    spawn(role,rank=0,bearing=this.random()*tau,radius=rank===2?42:rank===1?18:role===1?13:10){
      const pos=this.entryPoint(bearing,rank?490:500+this.random()*80,radius);
      const w=this.world,minutes=Math.min(25,this.t/60);
      const hp=rank===2?8500+700*w:rank===1?135+22*w+minutes*22:10+role*4+w*1.6+minutes*2+Math.max(0,minutes-12)**1.5*1.45;
      const threat=this.threat;
      const maxHp=hp*threat*(this.training?1:6);
      this.enemies.push({id:++this.serial,x:pos.x,y:pos.y,role,rank,hp:maxHp,kx:0,ky:0,nextAttack:this.t+2+this.random()*2,dash:0,maxHp,hit:0,phase:this.random()*tau,speed:threat*((rank===2?69:rank===1?78:[63,48,80][role])+w*3+minutes*1.15),r:radius});
    }
    spawnMiniboss(index){
      const [name,role]=minibosses[this.world][index];
      this.spawn(role,1,undefined,Math.round((21+index)*1.35));
      const e=this.enemies.at(-1);
      e.speed*=1.15;e.mini=index;e.casts=0;e.maxHp=Math.round(e.maxHp*(2.78+index*.18));e.hp=e.maxHp;
      this.notice=(index===4?worlds[this.world][2]+" and "+name:name)+" inbound · "+(index===4?"Sector finale":"Defeat for an upgrade chest");this.messageUntil=this.t+5;
    }
    advanceRush(e,dt,wampa){
      if(e.windup>0){
        e.windup=Math.max(0,e.windup-dt);
        if(!e.windup){e.rush=.72;if(wampa)e.trampled=[]}
        return;
      }
      const move=Math.min(e.rush,dt)*370;
      e.x+=Math.cos(e.lock)*move;e.y+=Math.sin(e.lock)*move;
      if(this.resolveTerrain(e,e.r*.7)){e.rush=0;return}
      e.rush-=dt;
      if(!wampa)return;
      const hits=e.trampled??=[];
      for(const foe of this.enemies){
        if(foe===e||foe.hp<=0||Math.abs(foe.x-e.x)>foe.r+e.r||Math.hypot(foe.x-e.x,foe.y-e.y)>foe.r+e.r||hits.includes(foe.id))continue;
        hits.push(foe.id);
        const damage=(75+Math.min(25,this.t/60)*12)*(e.mini!==undefined?1.8:1);
        this.damage(foe,damage,e.lock,50,"trample");
      }
    }
    miniMove(e,dx,dy,d,dt){
      if(e.rush>0||e.windup>0){
        this.advanceRush(e,dt,this.world===1&&e.role===1);return;
      }
      if(d>285||this.t<e.nextAttack){
        if(this.world===2&&e.role===1){this.closeSeekerRing(e,dx,dy,dt);return}
        const move=e.speed*dt*(d>120?1:.25);
        e.x+=dx/d*move;e.y+=dy/d*move;return;
      }
      const pattern=minibosses[this.world][e.mini][2+e.casts%2];
      e.casts++;e.nextAttack=this.t+2.9;e.lock=Math.atan2(dy,dx);
      const tint=sectorGlows[this.world],a=e.lock,c=Math.cos(a),s=Math.sin(a);
      const bolt=(angle,offset=0,delay=0,speed=230)=>{
        this.hazards.push({k:"bolt",x:e.x-s*offset,y:e.y+c*offset,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,age:0,limit:2.2,wait:.65+delay,cover:true,heavy:true,tint});
      };
      const strike=(x,y,r,delay=0)=>this.hazards.push({k:"lava",x,y,r,age:0,limit:1.45,wait:delay,tint,ice:pattern==="iceStomp"});
      switch(pattern){
        case "ram":e.aim=a;e.windup=this.world===1?1:.85;break;
        case "rifle":for(let i=0;i<3;i++)bolt(a,0,i*.24,395);break;
        case "broadside":for(let i=-2;i<=2;i++)bolt(a,i*33);break;
        case "fan":for(let i=-2;i<=2;i++)bolt(a+i*.21);break;
        case "sweep":for(let i=-3;i<=3;i++)bolt(a+i*.17,0,(i+3)*.13);break;
        case "iceStomp":
          for(let i=0;i<8;i++)strike(e.x+Math.cos(a+i*tau/8)*70,e.y+Math.sin(a+i*tau/8)*70,25);
          this.events.add("iceStomp");break;
        case "ring":for(let i=0;i<12;i++)bolt(a+i*tau/12);break;
        case "spiral":for(let i=0;i<16;i++)bolt(a+i*tau/8,0,i*.1);break;
        case "cross":for(let i=-2;i<=2;i++){
          strike(this.x+i*40,this.y,18);
          if(i)strike(this.x,this.y+i*40,18);
        }break;
        case "mines":for(let i=-1;i<=1;i++)strike(this.x+c*i*62,this.y+s*i*62,30,(i+1)*.22);break;
        case "ambush":for(let i=0;i<5;i++)strike(this.x+Math.cos(a+i*tau/5)*55,this.y+Math.sin(a+i*tau/5)*55,23);
          strike(this.x,this.y,28,.65);break;
        case "summon":for(let i=0;i<6&&this.enemies.length<swarmLimit;i++){
          this.spawn(e.role);const add=this.enemies.at(-1),angle=a+i*tau/6;
          add.x=e.x+Math.cos(angle)*32;add.y=e.y+Math.sin(angle)*32;this.resolveTerrain(add,add.r);
        }break;
      }
    }
    swarm(phase){
      const intercept=this.walking&&!this.training&&this.t>=40&&this.waveNumber%8===7;
      const flank=this.random();
      const center=intercept?this.facing:flank*tau;
      const pattern=phase.patterns[this.waveNumber%phase.patterns.length];
      const formation=pattern==="sector"?["column","fan","pincer","ring","scatter"][this.world]:pattern;
      const count=Math.min(swarmLimit-this.enemies.length,8*(this.fast?2:1)*(phase.count+Math.round((this.threat-1)*6)+(this.gear.lure||0)));
      const crossfire=!intercept&&this.t>=120&&this.waveNumber%3===1&&["column","fan","wall"].includes(formation);
      const offset=Math.floor(this.random()*phase.roles.length);
      const forwardX=Math.cos(center),forwardY=Math.sin(center);
      let side=flank<.5?-1:1;
      if(intercept){
        let balance=0;
        for(const e of this.enemies){
          const dx=e.x-this.x,dy=e.y-this.y;
          if(e.hp>0&&dx*forwardX+dy*forwardY>0&&dx*dx+dy*dy<600*600)balance+=Math.sign(dy*forwardX-dx*forwardY);
        }
        if(balance)side=-Math.sign(balance);
      }
      for(let i=0;i<count;i++){
        const fraction=count>1?i/(count-1):.5;
        const bearing=crossfire&&i%3===0?center+side*Math.PI*.62:center;
        let angle=bearing;
        if(intercept){
          angle+=i%3===0?(fraction-.5)*.45:side*(.65+fraction*.65);
        }else if(formation==="column")angle+=(i%3-1)*.07;
        else if(formation==="fan")angle+=(fraction-.5)*1.5;
        else if(formation==="pincer")angle+=(i%2)*Math.PI+(fraction-.5)*.8;
        else if(formation==="ring")angle+=(fraction-.5)*(tau-1.15);
        else if(formation==="wall")angle+=Math.atan((fraction-.5)*2.3);
        else angle=this.random()*tau;
        const role=phase.roles[(i+offset)%phase.roles.length];
        if(this.world===1&&role===1){
          this.skipNextWampa=!this.skipNextWampa;
          if(this.skipNextWampa)continue;
        }
        const seeker=this.world===2&&role===1;
        if(seeker)angle=center+tau*i/count;
        this.spawn(role,0,angle);
        const e=this.enemies[this.enemies.length-1];
        if(seeker){e.ringAngle=angle;continue}
        if(intercept){
          const dx=e.x-this.x-forwardX*190,dy=e.y-this.y-forwardY*190,d=Math.hypot(dx,dy)||1;
          e.line={x:dx/d,y:dy/d,remaining:3.2};
        }
        else if(formation==="wall")e.line={x:Math.cos(bearing),y:Math.sin(bearing),remaining:2.4};
        if(!intercept&&formation==="column")e.speed*=1+(i%3)*.12;
      }
      this.waveNumber++;
      return intercept;
    }
    hurt(amount,a=0,heavy=false,preview=false){
      if((this.training&&!preview)||this.inv>0)return;
      if(this.guardUntil>this.t&&this.guardCharges>0){
        this.guardCharges--;this.inv=.35;
        const lv=combatTier(this.gear.gauntlet),r=this.areaRadius(65+lv*10);
        this.fx.push({k:"parry",x:this.x,y:this.y,r,a,life:.32});this.events.add("parry");
        for(const e of this.enemies)if(Math.hypot(e.x-this.x,e.y-this.y)<=r+e.r)this.damage(e,(15+lv*7)*rankPower(this.gear.gauntlet)*this.might,Math.atan2(e.y-this.y,e.x-this.x),48,"gauntlet");
        return;
      }
      this.inv=.6;
      const armored=Math.max(amount*.38,amount-(this.gear.plating||0)*2)*(this.pilot===3?.78:1);
      const heavyFloor=heavy?this.maxHp*.13:0;
      this.hp=Math.max(0,this.hp-Math.max(1,armored,heavyFloor));
      this.regenAt=this.t+3;
      this.events.add("hurt");this.hurtGlow=.32;this.shake=heavy?6:3;
      if(heavy){this.kx=Math.cos(a)*230;this.ky=Math.sin(a)*230}
      this.checkSurvival();
    }
    checkSurvival(){
      if(!this.hp&&this.revived<(this.gear.rescue||0)){
        this.revived++;this.hp=this.maxHp*(.5+(this.gear.badge||0)*.08);this.inv=2;this.events.add("revive");
        this.fx.push({k:"pulse",x:this.x,y:this.y,r:150,a:0,arc:Math.PI,life:.32});
        for(const e of this.enemies){const dx=e.x-this.x,dy=e.y-this.y;if(Math.hypot(dx,dy)<150)this.damage(e,0,Math.atan2(dy,dx),65)}
      }
      if(!this.hp)this.mode="lost";
    }
    updateLandmark(mx,my,dt){
      const site=this.landmark,info=landmarks[this.world];
      if(this.training)return;
      if(!site.partner&&this.slotCount(false)>=slotLimit&&Math.hypot(this.x-info.x,this.y-info.y)<100){
        const unmatched=Object.keys(this.gear).filter(k=>partners[k]&&this.gear[k]<7&&!this.banned.has(k)&&!partners[k].some(p=>this.gear[p]));
        unmatched.sort((a,b)=>this.gear[b]-this.gear[a]);
        const partner=unmatched.flatMap(k=>partners[k]).find(p=>!this.banned.has(p));
        if(partner){
          if(!site.partnerGuarded){
            site.partnerGuarded=true;
            for(const offset of [-48,48]){
              this.spawn(1,1);const guard=this.enemies.at(-1);
              guard.siteGuard=true;guard.partnerGuard=true;guard.x=info.x+offset;guard.y=info.y;this.resolveTerrain(guard,guard.r);
            }
          }
          if(Math.hypot(this.x-info.x,this.y-info.y)<30&&!this.enemies.some(e=>e.partnerGuard&&e.hp>0)){
            site.partner=partner;this.upgrade(partner);
            (this.chestReveals??=[]).push([{id:partner,rank:this.gear[partner],credits:0,bonusPartner:true}]);this.events.add("cache");
          }
        }
      }
      if(site.claimed)return;
      const cell=this.cell(1,0);
      if(this.world===0&&Math.abs(this.x-320)<160&&Math.abs(this.y)<150){
        const seam=cell.rocks.find(r=>r.seam&&Math.hypot(this.x-r.x,this.y-r.y)<=r.r+12&&
          (mx*(r.x-this.x)+my*(r.y-this.y))>6);
        if(seam){
          site.mining=seam.key;site.cuts[seam.key]=Math.min(1,(site.cuts[seam.key]||0)+dt/1.8);
          if(site.cuts[seam.key]>=1){this.breakRock(seam);this.events.add("break");site.mining=null}
        }else site.mining=null;
      }else site.mining=null;
      const distance=Math.hypot(this.x-info.x,this.y-info.y);
      if(this.world===4&&distance<160&&this.t>=(site.ventAt||0)){
        site.ventAt=this.t+4;this.hazards.push({k:"lava",x:info.x,y:info.y,r:38,age:0,limit:1.75});
      }
      if(distance>31){site.progress=0;return}
      if(this.world===3&&!site.defended){
        site.defended=true;
        for(const offset of [-55,55]){
          this.spawn(2,1);const guard=this.enemies.at(-1);
          guard.x=info.x+offset;guard.y=info.y;guard.siteGuard=true;this.resolveTerrain(guard,guard.r);
        }
      }
      if(this.world===3&&this.enemies.some(e=>e.siteGuard&&e.hp>0))return;
      site.progress+=dt;
      if(site.progress>=info.hold){
        site.claimed=true;this.openChest();this.notice=info.name+" · "+this.notice;
        this.messageUntil=this.t+4;this.events.add("cache");
      }
    }
    breakRock(rock){
      this.rubble[rock.key]=true;
      const cell=this.cell(rock.col,rock.row);
      cell.rocks=cell.rocks.filter(r=>r.key!==rock.key);
      this.fx.push({k:"fracture",x:rock.x,y:rock.y,r:rock.r,life:.32});
    }
    encounterMove(e,dx,dy,d,dt){
      const boss=e.rank===2,probe=this.world===1&&e.role===2&&!boss,roller=this.world===3&&e.role===2&&!boss;
      if(!boss&&!probe&&!roller)return false;
      if(!e.action){
        if(this.t<e.nextAttack||d>(boss?335:250))return false;
        e.action=boss?["broadside","walker","scoutRush","acklay","fissure"][this.world]:probe?"probe":"unfold";
        e.clock=0;e.fired=0;e.lock=Math.atan2(dy,dx);e.route=null;
      }
      e.clock+=dt;
      const finish=delay=>{e.action=null;e.nextAttack=this.t+delay};
      const fire=(angle,offset=0,icebreaker=false)=>{
        this.hazards.push({k:"bolt",x:e.x-Math.sin(angle)*offset,y:e.y+Math.cos(angle)*offset,
          shooter:e.id,deflectable:!boss,vx:Math.cos(angle)*(boss?300:265),vy:Math.sin(angle)*(boss?300:265),age:0,limit:1.65,cover:true,icebreaker});
        this.events.add("enemyBolt");
      };
      if(e.action==="unfold"){
        if(e.clock>=.65){e.action="shield";e.clock=0}
      }else if(e.action==="shield"){
        if(e.clock>1+e.fired*.65&&e.fired<3){fire(e.lock);e.fired++}
        if(e.clock>=3.1)finish(4.5);
      }else if(e.action==="acklay"||e.action==="scoutRush"){
        if(e.clock>=.9){e.action="charge";e.clock=0}
      }else if(e.action==="charge"){
        const speed=this.world===3?350:305;
        e.x+=Math.cos(e.lock)*speed*dt;e.y+=Math.sin(e.lock)*speed*dt;
        if(this.resolveTerrain(e,e.r*.7)||e.clock>.78){e.action="exposed";e.clock=0}
      }else if(e.action==="exposed"){
        if(e.clock>1.6){
          if(this.world===2){e.lock=Math.atan2(dy,dx);for(const offset of [-.18,0,.18])fire(e.lock+offset)}
          finish(4);
        }
      }else if(e.action==="fissure"){
        if(e.clock>=.45+e.fired*.24&&e.fired<5){
          const r=50+e.fired*52;
          this.hazards.push({k:"lava",x:e.x+Math.cos(e.lock)*r,y:e.y+Math.sin(e.lock)*r,r:33,age:0,limit:1.75});e.fired++;
        }
        if(e.fired===5)finish(5);
      }else{
        const walker=e.action==="walker",wide=e.action==="broadside",count=probe?1:3;
        if(e.clock>=1.1+e.fired*.26&&e.fired<count){
          const lane=wide?(e.fired-1)*28:0;
          fire(e.lock+(walker?(e.fired-1)*.07:0),lane,walker);e.fired++;
        }
        if(e.fired===count)finish(probe?4.7:boss?5.5:4.2);
      }
      return true;
    }
    closeSeekerRing(e,dx,dy,dt){
      e.dash=0;e.windup=0;
      e.ringAngle??=Math.atan2(-dy,-dx);
      const radius=Math.max(8,165-10*Math.max(0,this.t-(e.closeRingAt??Infinity)));
      const tx=this.x+Math.cos(e.ringAngle)*radius-e.x,ty=this.y+Math.sin(e.ringAngle)*radius-e.y;
      const distance=Math.hypot(tx,ty),step=Math.min(1,e.speed*dt/(distance||1));
      e.x+=tx*step;e.y+=ty*step;
      if(distance<24)e.closeRingAt??=this.t+2;
    }
    advanceEnemy(e,dx,dy,d,dt){
      if(this.world===1&&e.role===1&&e.rank!==2){
        if(e.windup>0||e.rush>0){this.advanceRush(e,dt,true);return}
        if(this.t>=e.nextAttack&&d>55&&d<245){
          e.aim=e.lock=Math.atan2(dy,dx);e.windup=1;e.nextAttack=this.t+6.5;return;
        }
      }
      if(this.world===2&&e.role===1&&e.rank!==2){this.closeSeekerRing(e,dx,dy,dt);return}
      if(e.line?.remaining>0){
        e.line.remaining-=dt;e.x-=e.line.x*e.speed*dt;e.y-=e.line.y*e.speed*dt;return;
      }
      if(this.encounterMove(e,dx,dy,d,dt))return;
      let forward=1,side=0;
      if(this.world===0){
        forward=e.role===0&&Math.sin(this.t*3+e.phase*.2)>.56?2.15:1;
      }else if(((this.world===1&&e.role===0)||(this.world===3&&e.role===1))&&e.rank!==2&&d<255){
        forward=d<130?-.38:.12;
        if(this.t>=e.nextAttack){
          this.hazards.push({k:"bolt",x:e.x,y:e.y,shooter:e.id,deflectable:true,cover:true,vx:dx/d*189,vy:dy/d*189,age:0,limit:2.4});
          this.events.add("enemyBolt");
          e.nextAttack=this.t+(this.world===1?4.1:3.7)+Math.max(0,1-this.t/360)*1.8;
        }
      }else if(this.world===2){
        side=e.id%2===0?.5:-.5;
        if(e.windup>0){
          e.windup=Math.max(0,e.windup-dt);
          if(e.windup>0)return;
          e.dash=.55;
        }else if(this.t>=e.nextAttack&&d<230){
          e.aim=Math.atan2(dy,dx);e.windup=.42;e.nextAttack=this.t+3.3;return;
        }
        if(e.dash>0){
          e.dash-=dt;e.x+=Math.cos(e.aim)*e.speed*3.2*dt;e.y+=Math.sin(e.aim)*e.speed*3.2*dt;return;
        }
      }else if(this.world===3&&e.role===2&&e.rank!==2){
        forward=d>55?1.65:.25;
      }else if(this.world===3&&d<235){
        const dive=(this.t+e.phase*.22)%6>4.4;
        side=dive?0:1.18;forward=dive?2.25:d>105?.43:-.15;
      }else if(this.world===4&&(e.role===1||e.rank===2)&&d<235&&this.t>=e.nextAttack){
        this.hazards.push({k:"lava",x:this.x,y:this.y,age:0,limit:1.75,r:e.rank===2?53:34});
        e.nextAttack=this.t+(e.rank===2?2.3:5.2);
      }
      e.x+=(dx/d*forward-dy/d*side)*e.speed*dt;e.y+=(dy/d*forward+dx/d*side)*e.speed*dt;
    }
    get saberAway(){return this.shots.some(s=>s.k==="throw"&&s.allyPilot===undefined&&s.life>0)}
    deflectBolt(h){
      if(this.pilot!==1||!this.walking||!h.deflectable||this.t<(this.deflectAt||0)||this.saberAway)return false;
      const dx=h.x-this.x,dy=h.y-this.y,dist=Math.hypot(dx,dy);
      const facingX=Math.cos(this.facing),facingY=Math.sin(this.facing);
      if(dist>27||dx*facingX+dy*facingY<dist*.77||h.vx*facingX+h.vy*facingY>=0)return false;
      const shooter=this.enemies.find(e=>e.id===h.shooter&&e.hp>0);
      const angle=shooter?Math.atan2(shooter.y-h.y,shooter.x-h.x):Math.atan2(-h.vy,-h.vx);
      h.vx=Math.cos(angle)*400;h.vy=Math.sin(angle)*400;
      h.reflected=true;h.tint="#93ffb0";h.age=0;h.limit=1.5;
      this.deflectAt=this.t+1;this.events.add("deflect");
      this.fx.push({k:"deflect",x:this.x,y:this.y,a:this.facing,life:.19});
      if(this.deflectDrill){this.notice="Deflected";this.messageUntil=this.t+.6}
      return true;
    }
    advanceHazards(dt){
      for(const h of this.hazards){
        if(h.wait>0){h.wait-=dt;if(h.wait<=0&&h.k==="bolt")this.events.add("enemyBolt");continue}
        h.age+=dt;
        if(h.k==="bolt"){
          h.x+=h.vx*dt;h.y+=h.vy*dt;
          if(h.cover||this.world===1){
            const cell=this.cell(Math.round(h.x/cellSize),Math.round(h.y/cellSize));
            const rock=cell.rocks.find(r=>Math.hypot(h.x-r.x,h.y-r.y)<r.r+2);
            if(rock){if(h.icebreaker)this.breakRock(rock);h.age=h.limit;continue}
          }
          if(h.reflected){
            const target=this.enemies.find(e=>e.hp>0&&Math.hypot(e.x-h.x,e.y-h.y)<e.r+4);
            if(target){this.damage(target,32*this.might,Math.atan2(h.vy,h.vx),0,"bolt");h.age=h.limit}
            if(this.mode==="won")return;
          }else{
            const distance=Math.hypot(this.x-h.x,this.y-h.y);
            if(distance<=27&&this.deflectBolt(h))continue;
            if(distance<13){
              this.hurt(h.heavy?18:9,Math.atan2(h.vy,h.vx),!!h.heavy);h.age=h.limit;
              if(this.deflectDrill){this.notice=this.saberAway?"Saber away":"Bolt hit";this.messageUntil=this.t+.6}
            }
          }
        }else if(h.age>=1.05&&Math.hypot(this.x-h.x,this.y-h.y)<h.r+6)this.hurt(14,Math.atan2(this.y-h.y,this.x-h.x),true);
      }
      this.hazards=this.hazards.filter(h=>h.age<h.limit);
    }
    slotCount(weapon){return Object.keys(this.gear).filter(k=>Boolean(partners[k])===weapon&&this.fieldRank(k)>0&&k!==this.landmark.partner).length}
    canUpgrade(k){
      if(!gear[k]||this.banned.has(k)||(k==="twins"&&this.pilot!==4)||(k==="lightning"&&this.pilot!==10)||(k==="rotors"&&this.pilot!==11))return false;
      const weapon=Boolean(partners[k]),rank=this.gear[k]||0;
      return rank<(weapon?6:4)&&(this.fieldRank(k)>0||k===this.landmark.partner||this.slotCount(weapon)<slotLimit);
    }
    fieldRank(k){return Math.max(0,(this.gear[k]||0)-(this.legacyPassiveRanks?.[k]||0))}
    get signatureCards(){return this.pilot===8?disciplines:this.pilot===0?techniques:null}
    get signatureDraft(){return this.level===2&&this.signatureCards?.every(k=>this.cards.includes(k))}
    draftPool(){
      return Object.keys(gear).filter(k=>(this.pilot===0||k===pilots[this.pilot].weapon||!techniques.includes(k))&&(this.pilot===8||!disciplines.includes(k))&&(!this.signature||!this.signatureCards?.includes(k)||k===this.signature||this.gear[k])&&this.canUpgrade(k));
    }
    roll(signature=true,previous=[]){
      if(signature&&this.signatureCards&&this.level===2){this.cards=[...this.signatureCards];this.canRedraw=false;this.mode="choice";return}
      const pool=this.draftPool();
      for(let i=pool.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
      this.cards=pool.slice(0,3);this.canRedraw=pool.length>3;
      const unmatched=Object.keys(this.gear).filter(w=>partners[w]&&!partners[w].some(k=>this.gear[k]));
      const pair=pool.find(k=>unmatched.some(w=>gear[w][2]===k))||pool.find(k=>unmatched.some(w=>partners[w].includes(k)));
      if(pair&&!this.cards.includes(pair))this.cards[this.cards.length-1]=pair;
      const owned=pool.find(k=>this.gear[k]&&gear[k].length===4);
      const freshWeapon=this.level<=5&&pool.find(k=>partners[k]&&!this.gear[k]);
      if(freshWeapon&&!this.cards.some(k=>partners[k]&&!this.gear[k]))this.cards[0]=freshWeapon;
      if(owned&&!this.cards.some(k=>this.gear[k]&&gear[k].length===4)){
        const slot=this.cards.findIndex(k=>k!==pair&&k!==freshWeapon);if(slot>=0)this.cards[slot]=owned;
      }
      if(this.canRedraw&&previous.length&&this.cards.every(k=>previous.includes(k))){
        const slot=this.cards.findIndex(k=>k!==pair&&k!==owned);
        this.cards[slot]=pool.find(k=>!previous.includes(k));
      }
      if(!this.cards.length)this.cards=["overcharge","stun",this.hp<this.maxHp?"heal":"credits"];
      this.mode="choice";
    }
    nextRank(k){
      return this.gear[k]?this.gear[k]+1:Math.min(4,1+(this.perks?.[k]||0));
    }
    upgrade(k){
      if(k==="heal"){this.hp=Math.min(this.maxHp,this.hp+40);return}
      if(k==="overcharge"){this.overchargeUntil=this.t+20;this.notice="Weapon overcharge";this.messageUntil=this.t+2;return}
      if(k==="stun"){this.takeSupply("stun");return}
      if(k==="credits"){this.earnCredits(25);return}
      if(!this.canUpgrade(k))return;
      const rank=this.nextRank(k),gain=rank-(this.gear[k]||0);
      this.gear[k]=rank;this.lastUpgrade=k;
      if(k==="boots")this.events.add("boots");
      if(k==="crest"){this.maxHp+=8*gain;this.hp+=8*gain}
      if(k==="ration"){this.maxHp-=6*gain;this.hp=Math.min(this.maxHp,this.hp)}
      if(k==="core"){this.maxHp+=18*gain;this.hp=Math.min(this.maxHp,this.hp+26*gain)}
    }
    choose(i){
      if(this.mode!=="choice"||!this.cards[i])return;
      const chosen=this.cards[i];
      if(this.signatureDraft)this.signature=chosen;
      this.upgrade(chosen);this.mode="play";this.cards=[];
      if(chosen!=="heal"){
        const radius=this.areaRadius(125);
        this.fx.push({k:"pulse",x:this.x,y:this.y,r:radius,a:0,arc:Math.PI,life:.32});
        for(const e of this.enemies){
          const dx=e.x-this.x,dy=e.y-this.y;
          if(e.hp>0&&Math.hypot(dx,dy)<radius+e.r){
            const angle=Math.atan2(dy,dx),force=e.rank?90:320;
            e.kx=Math.cos(angle)*force;e.ky=Math.sin(angle)*force;
          }
        }
        if(partners[chosen])this.timer[chosen]=0;
      }
      this.checkLevel();
    }
    earnCredits(base,kill=false){
      const earned=base*(1+.15*((this.gear.luck||0)+(kill?(this.gear.ration||0):0)));
      this.credits=Math.round((this.credits+earned)*100)/100;
      return Number(earned.toFixed(2));
    }
    chestOdds(index,luck=this.gear.luck||0){
      const multiplier=1+.15*luck;
      return {threeOrMore:(.22+.05*index)*multiplier,five:(.03+.015*index)*multiplier};
    }
    nextMiniboss(){
      let next=miniTimes.filter(t=>this.t>=t).length;
      for(const e of this.enemies)if(e.hp>0&&e.mini!==undefined)next=Math.min(next,e.mini);
      return next<minibosses[this.world].length?next:null;
    }
    get redrawCost(){return 15*(1+(this.redraws||0))}
    draftAction(action,id){
      if(this.mode!=="choice"||this.signatureDraft)return;
      if(action==="redraw"&&this.canRedraw&&this.credits>=this.redrawCost){this.credits-=this.redrawCost;this.redraws=(this.redraws||0)+1;this.roll(false,this.cards)}
      if(action==="banish"&&this.banishes&&this.cards.includes(id)&&gear[id]){
        this.banishes--;this.banned.add(id);this.roll(false)
      }
      if(action==="skip"&&this.skips){this.skips--;this.mode="play";this.cards=[];this.checkLevel()}
    }
    collectXP(value){
      const gain=value*.125*(1+((this.gear.archive||0)+(this.gear.cipher||0)+(this.gear.ration||0))*.15);
      const before=Math.floor(4*this.xp/this.need);
      if(this.t-this.lastPickup>.85){this.pickupXP=0;this.pickupCount=0}
      this.pickupXP+=gain;this.pickupCount++;this.lastPickup=this.t;this.xp+=gain;
      this.events.add("pickup");
      if(this.xp<this.need&&Math.floor(4*this.xp/this.need)>before)this.events.add("meter");
    }
    collectBacta(){
      const amount=Math.min(this.maxHp-this.hp,Math.ceil(this.maxHp*.22));
      if(amount<=0)return false;
      this.hp+=amount;this.healAmount=amount;this.lastHeal=this.t;this.events.add("bacta");
      return true;
    }
    checkLevel(){
      if((!this.training||this.previewXP)&&this.mode==="play"&&this.xp>=this.need){
        this.levelGoal=this.need;this.xp-=this.need;this.level++;this.need=Math.floor(Math.max(5,this.need)*(this.level>=18?1.08:1.12)+2);
        this.levelAt=this.t;this.events.add("level");
        if(!this.training)this.roll();
      }
    }
    openChest(count=1,miniboss=false,elite=miniboss){
      const prizes=[],names=[];
      for(let i=0;i<count;i++){
        const before=this.credits,id=this.chest(miniboss,elite);
        prizes.push({id,rank:this.gear[id]||0,credits:this.credits-before});
        names.push(this.notice);
      }
      (this.chestReveals??=[]).push(prizes);
      if(miniboss)this.notice="Upgrade chest · "+names.join(" / ");
      this.events.add("cache");
    }
    chest(miniboss=false,elite=miniboss){
      let reward;
      const evo=elite&&this.t>=480&&Object.keys(this.gear).find(k=>partners[k]&&this.gear[k]===6&&!this.banned.has(k)&&partners[k].some(p=>this.gear[p]));
      if(evo){reward=evo;this.gear[evo]=7;this.events.add("evolve");if(this.pilot===10&&evo==="lightning")this.events.add("quote:unlimited");this.shake=4;this.fx.push({k:"evolve",x:this.x,y:this.y,r:135,life:.72});this.notice=gear[evo][3]+" evolved"}
      else{
        const keys=Object.keys(this.gear).filter(k=>this.canUpgrade(k));
        const k=keys[Math.floor(this.random()*keys.length)];
        if(k){reward=k;this.upgrade(k);this.notice=gear[k][0]+" upgraded"}
        else if(miniboss){reward="credits";this.notice="+"+this.earnCredits(25)+" Galactic Credits"}
        else{reward="heal";this.upgrade("heal");this.notice="Bacta recovered"}
      }
      this.messageUntil=this.t+4;
      return reward;
    }
    damage(e,n,a=0,push=0,weapon="",visualWeapon=weapon){
      if(e.hp<=0)return;
      if(e.action==="shield"&&["bolt","caster","throw","remote"].includes(weapon)&&Math.cos(a+Math.PI-e.lock)>.35){
        if(this.fx.length<90)this.fx.push({k:"spark",x:e.x+Math.cos(e.lock)*e.r,y:e.y+Math.sin(e.lock)*e.r,r:9,a:e.lock,life:.18});return;
      }
      const incoming=weapon||push?a:Math.atan2(e.y-this.y,e.x-this.x);
      if(e.action==="exposed"&&(this.world!==3||Math.cos(incoming+Math.PI-e.lock)<.4))n*=1.5;
      e.hp-=n;e.hit=.16;
      if(e.crate){if(e.hp<=0)this.breakCache(e);else this.events.add("hit");return}
      if(n>0)e.hitAngle=push||weapon?a:Math.atan2(e.y-this.y,e.x-this.x);
      if(n>0&&typeof Splatter!=="undefined")Splatter.hit(this,e,incoming,weapon);
      if(n>0&&weapon!=="arc"&&this.fx.length<55){
        const recent=this.fx.find(f=>f.k==="damage"&&f.target===e.id&&f.life>.24);
        if(recent){recent.amount+=n;recent.heavy=recent.amount>=e.maxHp*.45}
        else this.fx.push({k:"damage",target:e.id,x:e.x+(e.id%3-1)*5,y:e.y-e.r-3,amount:n,heavy:n>=e.maxHp*.45,life:.46});
      }
      if(push){const force=push*(e.rank===2?1.1:e.rank===1?4:8);e.kx=Math.cos(a)*force;e.ky=Math.sin(a)*force}
      if(n>0){
        this.events.add("impact");
        const heavyBossHit=(e.mini!==undefined||e.rank===2)&&n>=e.maxHp*.08;
        if(heavyBossHit||(e.hp<=0&&(this.kills+1)%5===0))this.events.add("enemy-"+enemyVoices[this.world][e.rank===2?3:e.role]);
      }
      if(this.fx.length<90)this.fx.push({k:"spark",weapon:visualWeapon,evolved:this.gear[visualWeapon]===7,x:e.x,y:e.y,a:e.hitAngle||0,r:6+e.r*.5,heavy:n>=e.maxHp*.45,life:.18});
      if(e.hp<=0){
        if(e.frozen>this.t&&this.fx.length<110){this.fx.push({k:"shatter",x:e.x,y:e.y,a:e.phase,r:e.r*2,life:.32});this.events.add("shatter")}
        if(e.mini!==undefined||e.rank===2){
          this.fx.push({k:"rupture",x:e.x,y:e.y,r:e.r*3.3,a:incoming,life:.72});
          this.events.add("blast");this.shake=6;
        }
        this.kills++;
        const bounty=e.rank?8:this.kills<=40?2:this.kills<=250?.5:.05;
        this.earnCredits(bounty*(this.fast?.8:1),true);
        if(!this.training&&(e.mini!==undefined||this.kills%150===0))this.drops.push({kind:"credits",v:0,x:e.x-12,y:e.y+6});
        const crystalScale=e.rank?1:this.fast?.25:.5;
        if(this.gear.luck&&this.random()<this.gear.luck*.12)this.drops.push({x:e.x+5,y:e.y-3,v:crystalScale});
        this.drops.push({x:e.x,y:e.y,v:e.rank?12:(e.role===1?2:1)*crystalScale});
        if(this.hp<this.maxHp*.78&&this.t>=this.bactaAt&&(e.rank||this.kills%7===0)){
          this.drops.push({x:e.x-10,y:e.y+6,v:0,kind:"bacta"});this.bactaAt=this.t+10;
        }
        if(e.rank===1&&!e.guard&&!e.siteGuard){
          const drop={x:e.x+10,y:e.y,v:-1};
          if(e.mini!==undefined){
            if(weapon==="thermal")this.events.add("quote:wilhelm");
            this.events.add("minibossDefeated");
            const odds=this.chestOdds(e.mini),roll=this.random();
            drop.rewards=roll<odds.five?5:roll<odds.threeOrMore?3:1;
          }
          this.drops.push(drop);this.events.add("elite");
          if(!this.training&&this.random()<.09)this.drops.push({kind:rareKinds[Math.floor(this.random()*rareKinds.length)],v:0,x:e.x-16,y:e.y});
          this.fx.push({k:"elite",x:e.x+10,y:e.y,r:36,life:.55});
        }
        if(this.boss&&(e.rank===2||e.mini!==undefined)&&!this.enemies.some(other=>(other.rank===2||other.mini!==undefined)&&other.hp>0))this.mode="won";
      }
    }
    cast(k,lv){
      if(k==="fault"){
        const reach=Math.min(this.areaLimit,this.areaRadius(140+lv*20)*(this.pilot===9&&this.walking?1.2:1)),width=22+lv*2;
        const hit=new Set();
        const lanes=lv===5?[0,-.52,.52]:[0];
        const targets=this.enemies.concat(this.crates);
        for(const offset of lanes){
          const angle=this.facing+offset,c=Math.cos(angle),s=Math.sin(angle);
          for(const e of targets){
            const dx=e.x-this.x,dy=e.y-this.y,forward=dx*c+dy*s;
            if(e.hp<=0||forward<0||forward>reach+e.r||Math.abs(dy*c-dx*s)>width+e.r||hit.has(e))continue;
            hit.add(e);
            this.damage(e,forcePushDamage(this.pilot,this.gear.fault)*this.might,angle,65+lv*6,k);
          }
        }
        if(!hit.size){this.timer[k]=.15;return}
        for(const offset of lanes)this.fx.push({k:"forcePush",x:this.x,y:this.y,a:this.facing+offset,r:reach,width,life:.32});
      }else{
        const live=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-this.x,e.y-this.y)<480);
        if(!live.length)live.push(...this.crates.filter(c=>c.hp>0&&Math.hypot(c.x-this.x,c.y-this.y)<150));
        if(!live.length){this.timer[k]=.15;return}
        const density=e=>live.reduce((n,f)=>n+(Math.hypot(f.x-e.x,f.y-e.y)<85),0);
        let target=live[0],best=-1;
        for(const e of live){const score=density(e);if(score>best){target=e;best=score}}
        const life=(lv>=3?2.5:2)*this.sustain;
        this.fields.push({k,x:target.x,y:target.y,r:this.areaRadius([0,85,115,150,185,230][lv]),life,max:life,lv});
      }
      this.events.add(k);
      this.timer[k]=(k==="well"?7.1:3.6-lv*.1)*(1-(this.gear.cell||0)*.08);
    }
    updateStrike(f,targets){
      const age=f.max-f.life,lanes=bomberLanes[f.k],vertical=f.k==="tiebomber";
      if(f.k==="orbital"){
        const interval=f.max/32;
        while(f.ticks<32){
          const phase=age/interval-f.ticks;
          if(phase<-.00001)break;
          if(!f.aimed){
            f.x=this.x+(this.random()*2-1)*(this.halfW||420)*.9;
            f.y=this.y+(this.random()*2-1)*(this.halfH||300)*.9;
            f.aimed=true;
          }
          if(phase<.6)break;
          this.fx.push({k:"blast",x:f.x,y:f.y,r:tieBomb.radius,life:.32});
          this.events.add("proton-impact");
          for(const e of targets){
            const dx=e.x-f.x,dy=e.y-f.y;
            if(e.hp>0&&Math.hypot(dx,dy)<tieBomb.radius+e.r)this.damage(e,tieBomb.damage*(1+this.t/600),Math.atan2(dy,dx),0,f.k);
          }
          f.aimed=false;f.ticks++;
        }
        return;
      }
      if(f.k==="superlaser"){f.x=this.x;f.y=this.y}
      if(f.k==="seismic"&&age+.00001>=seismicBlastAt&&!f.sounded){this.events.add("seismic");f.sounded=true}
      const pulses=lanes?4:f.k==="superlaser"?12:1;
      const interval=lanes?.48:.25;
      const delay=lanes?.6:f.k==="seismic"?seismicBlastAt:0;
      while(f.ticks<pulses&&age+.00001>=delay+f.ticks*interval){
        const along=bomberPosition(f,delay+f.ticks*interval),bombRadius=vertical?tieBomb.radius:110;
        if(lanes){
          for(const lane of lanes)this.fx.push({k:"blast",x:f.x+(vertical?lane:along),y:f.y+(vertical?along:lane),r:bombRadius,life:.32});
          this.events.add("proton-impact");
        }else if(f.k==="seismic")this.shake=4;
        for(const e of targets){
          if(e.hp<=0)continue;
          const dx=e.x-f.x,dy=e.y-f.y;
          const hit=lanes?lanes.some(lane=>Math.hypot((vertical?dy:dx)-along,(vertical?dx:dy)-lane)<bombRadius+e.r):
            f.k==="seismic"?Math.hypot(dx,dy)<seismicRadius+e.r:Math.abs(dx)<24+e.r&&Math.abs(dy)<(this.halfH||300)+e.r;
          if(hit)this.damage(e,(lanes?(vertical?tieBomb.damage:195):f.k==="seismic"?260:192)*(1+this.t/600),Math.atan2(dy,dx),0,f.k);
        }
        f.ticks++;
      }
    }
    updateFields(dt){
      if(!this.fields.length)return;
      const targets=this.enemies.concat(this.crates);
      for(const f of this.fields){
        f.life-=f.k==="seismic"&&this.fast?dt/2:dt;
        if(f.k==="rotors"){this.updateRotors(f,targets);continue}
        if(rareSupplies[f.k]){this.updateStrike(f,targets);continue}
        for(const e of targets){
          const dx=f.x-e.x,dy=f.y-e.y,d=Math.hypot(dx,dy);
          if(d>f.r||e.hp<=0)continue;
          if(f.k==="well"){
            const pull=Math.min(d,(e.rank===2?21:110)*dt);
            if(!e.crate){e.x+=dx/(d||1)*pull;e.y+=dy/(d||1)*pull}
            if(f.life<=0)this.damage(e,(14+f.lv*7)*rankPower(this.gear.well)*this.might,Math.atan2(dy,dx),0,"well");
          }else if(f.life<=0&&f.lv===5)this.damage(e,42*this.might,Math.atan2(-dy,-dx),40,"echo");
        }
        if(f.life<=0&&(f.k==="well"||f.lv===5)){this.events.add(f.k==="well"?"collapse":"blast");this.shake=4}
        if(f.life<=0&&(f.k==="well"||f.lv===5))this.fx.push({k:f.k==="well"?"collapse":"fracture",x:f.x,y:f.y,r:f.r,life:.32});
      }
      this.fields=this.fields.filter(f=>f.life>0);
    }
    controlDuration(e,duration){
      if(e.mini===undefined&&e.rank!==2)return duration;
      if(this.t<(e.controlReady||0))return 0;
      e.controlReady=this.t+duration+.8;
      return duration;
    }
    castDiscipline(k,lv){
      if(k==="gauntlet"){
        this.guardCharges=lv===5?2:1;this.guardUntil=this.t+(.85+lv*.25)*this.sustain;
        this.timer[k]=(7.4-lv*.4)*(1-(this.gear.cell||0)*.08);
      }else{
        const radius=k==="choke"?(175+lv*15)*this.size:this.areaRadius(85+lv*15);
        const foes=this.enemies.filter(e=>e.hp>0&&!(k==="choke"&&e.gripDamage)&&Math.hypot(e.x-this.x,e.y-this.y)<=radius+e.r);
        if(!foes.length){this.timer[k]=.12;return}
        if(k==="choke"){
          foes.sort((a,b)=>b.rank-a.rank||b.hp-a.hp||a.id-b.id);
          for(const e of foes.slice(0,lv===5?4:lv>=3?2:1)){
            const duration=this.controlDuration(e,(.65+lv*.15)*this.sustain*(e.rank===2?.35:e.mini!==undefined?.45:1));
            const damage=(36+lv*14)*rankPower(this.gear[k])*this.might;
            if(duration){e.gripUntil=this.t+duration;e.gripDamage=damage;e.dash=0;e.windup=0}
            else this.damage(e,damage,Math.atan2(e.y-this.y,e.x-this.x),0,"choke");
          }
        }else{
          const nearest=foes.reduce((a,b)=>Math.hypot(a.x-this.x,a.y-this.y)<Math.hypot(b.x-this.x,b.y-this.y)?a:b);
          const angle=Math.atan2(nearest.y-this.y,nearest.x-this.x),dx=Math.cos(angle),dy=Math.sin(angle),width=(12+lv*2)*this.size;
          this.fx.push({k,x:this.x,y:this.y,r:radius,a:angle,width,evolved:lv===5,life:.32});
          for(const e of foes){
            const x=e.x-this.x,y=e.y-this.y,along=x*dx+y*dy;
            if(along>=(lv===5?-radius:-e.r)&&Math.abs(y*dx-x*dy)<=width+e.r)this.damage(e,(22+lv*10)*rankPower(this.gear[k])*this.might,along<0?angle+Math.PI:angle,15,k);
          }
        }
        this.timer[k]=(k==="choke"?2.7:1.55)*(1-lv*.055)*(1-(this.gear.cell||0)*.08);
      }
      this.events.add(k);
    }
    updateSquad(dt,rank){
      const squad=this.squad??=[];
      const volley=rank===7&&this.t>=(this.squadVolleyAt||0);
      let volleyFired=false;
      while(squad.length<rank)squad.push({x:this.x,y:this.y,fireAt:this.t+squad.length*.19});
      for(const [i,trooper] of squad.entries()){
        const back=rank===7?38:28+Math.floor(i/2)*22,side=rank===7?(i-3)*19:(i%2?1:-1)*23;
        const c=Math.cos(this.facing),s=Math.sin(this.facing);
        const dx=this.x-back*c-side*s-trooper.x,dy=this.y-back*s+side*c-trooper.y;
        const distance=Math.hypot(dx,dy),step=Math.min(distance,dt*320);
        trooper.walking=step>.05;
        trooper.walkCycle=((trooper.walkCycle||0)+step/42)%1;
        trooper.x+=dx*step/(distance||1);trooper.y+=dy*step/(distance||1);
        this.resolveTerrain(trooper,6);
        if(!volley&&this.t<trooper.fireAt)continue;
        let target,range=volley?340:250;
        for(const e of this.enemies){
          const d=Math.hypot(e.x-trooper.x,e.y-trooper.y);
          if(e.hp>0&&d<range){target=e;range=d}
        }
        trooper.fireAt=this.t+(target?1.35*(1-(this.gear.cell||0)*.08):.15);
        if(!target)continue;
        const a=Math.atan2(target.y-trooper.y,target.x-trooper.x);
        trooper.walkLeft=target.x<trooper.x;
        if(volley)volleyFired=true;
        this.events.add("bolt");
        this.shots.push({k:"bolt",squadShot:true,squadVolley:volley,evolved:volley,x:trooper.x,y:trooper.y,vx:410*Math.cos(a),vy:410*Math.sin(a),life:volley?1:.7,max:volley?1:.7,size:volley?1.6:.7,damage:(5+rank+(volley?1:0))*this.might,pierce:volley?4:1,hit:new Set()});
      }
      if(volley)this.squadVolleyAt=this.t+(volleyFired?3:.15);
    }
    crossBlades(origin,angle,reach,crossing,damage,targets,evolved){
      const cos=Math.cos(angle),sin=Math.sin(angle);
      this.fx.push({k:"twins",x:origin.x,y:origin.y,a:angle,r:reach,crossing,evolved,ally:origin!==this,life:.32});
      this.events.add("saber");
      for(const e of targets){
        const dx=e.x-origin.x,dy=e.y-origin.y;
        const forward=dx*cos+dy*sin,depth=evolved?Math.abs(forward):forward;
        if(depth < -e.r||depth>reach+e.r)continue;
        const lateral=dy*cos-dx*sin,offset=(depth-crossing)*.38;
        for(const side of [-1,1]){
          if(e.hp>0&&Math.abs(lateral-side*offset)<=10+e.r)
            this.damage(e,damage,Math.atan2(dy,dx),6,"twins");
        }
      }
    }
    startRotors(angle,reach,damage,evolved,owner=this){
      this.fields.push({k:"rotors",ally:owner!==this,x:owner.x,y:owner.y,a:angle,r:reach,damage,evolved,life:.56,max:.56,ticks:0});
      this.events.add("rotors");
    }
    updateRotors(f,targets){
      const owner=f.ally?this.secondAlly:this;
      if(!owner){f.life=0;return}
      f.x=owner.x;f.y=owner.y;
      const c=Math.cos(f.a),s=Math.sin(f.a),r=f.r;
      while(f.ticks<2&&f.max-f.life>=f.ticks*.28){
        for(const e of targets){
          if(e.hp<=0)continue;
          const dx=e.x-f.x,dy=e.y-f.y,forward=dx*c+dy*s,lateral=dy*c-dx*s;
          const depth=f.evolved?Math.abs(forward):forward;
          if((depth-r*.48)**2+(Math.abs(lateral)-r*.32)**2<(r*.58+e.r)**2)
            this.damage(e,f.damage,Math.atan2(dy,dx),0,"rotors");
        }
        f.ticks++;
      }
    }
    channelLightning(rank){
      const lv=combatTier(rank),reach=150+lv*14,angle=this.facing;
      const channel=this.lightningChannel||{ticks:0,locks:[]};
      const count=lv===5?2:1,c=Math.cos(angle),s=Math.sin(angle);
      const locks=[];
      for(let i=0;i<count;i++){
        const previous=channel.locks[i];
        let target=null,best=Infinity;
        for(const e of this.enemies){
          if(e.hp<=0||locks.some(lock=>lock.id===e.id))continue;
          const dx=e.x-this.x,dy=e.y-this.y,d=dx*dx+dy*dy;
          if(d>reach*reach||(d>78*78&&dx*c+dy*s<Math.sqrt(d)*.42))continue;
          if(e.id===previous?.id){target=e;break}
          if(d<best){target=e;best=d}
        }
        if(!target)continue;
        const charge=target.id===previous?.id?Math.min(3,previous.charge+1):0;
        locks.push({id:target.id,charge});
        this.fx.push({k:"lightning",x:this.x,y:this.y-5,tx:target.x,ty:target.y-4,charge,side:i,tick:channel.ticks,life:.2});
        this.damage(target,lightningPulseDamage(rank)*this.might*(1+charge*.2),angle,0,"lightning");
      }
      if(!channel.ticks&&!locks.length){this.timer.lightning=.12;return}
      if(!channel.ticks)this.events.add("lightning");
      channel.locks=locks;channel.ticks++;
      const finished=channel.ticks>=(lv>=3?5:4)||!locks.length;
      this.lightningChannel=finished?null:channel;
      const recovery=locks.length?1.14:.45;
      this.timer.lightning=finished?recovery*(1-(this.gear.cell||0)*.08):.15;
    }
    fire(k,rank){
      if(k==="lightning"){this.channelLightning(rank);return}
      const lv=combatTier(rank);
      if(k==="echo"){this.updateSquad(0,rank);return}
      if(disciplines.includes(k)){this.castDiscipline(k,lv);return}
      if(techniques.includes(k)){this.cast(k,lv);return}
      const evolved=lv===5,throwing=k==="throw";
      const targets=throwing?this.enemies:this.enemies.concat(this.crates);
      const throwTargets=[];
      const reach=throwing?370*this.speed*(this.pilot===1?1.05:1.65)*this.sustain*(evolved?.46:1):0;
      let near,dist=Infinity;
      for(const e of targets){
        if(e.hp<=0)continue;
        const d=Math.hypot(e.x-this.x,e.y-this.y);
        if(throwing){
          if(d>reach+e.r)continue;
          throwTargets.push({enemy:e,distance:d});
        }
        if(d<dist&&(!e.crate||d<150)){near=e;dist=d}
      }
      if(k==="bolt"||k==="caster"){
        const locked=this.enemies.find(e=>e.id===this.weaponLocks?.[k]&&e.hp>0&&Math.hypot(e.x-this.x,e.y-this.y)<=Math.min(420,dist+110));
        if(locked){near=locked;dist=Math.hypot(near.x-this.x,near.y-this.y)}
        if(near)(this.weaponLocks??={})[k]=near.id;
      }
      if(!near){if(throwing)this.timer[k]=.12;return}
      const a=Math.atan2(near.y-this.y,near.x-this.x);
      const power=rankPower(this.gear[k])*this.might*(this.pilot===0?1.2:this.pilot===6&&k==="caster"?1.25:this.pilot===8&&k==="siphon"?1.3:1);
      if(k==="rotors"){
        const reach=this.areaRadius(83+lv*12);
        if(dist>reach+near.r){this.timer[k]=.12;return}
        this.startRotors(a,reach,(20+lv*5)*power,evolved);
      }else if(k==="twins"){
        const reach=this.areaRadius(100+lv*13);
        if(dist>reach+near.r)return;
        this.crossBlades(this,a,reach,dist,(17+lv*4)*power,targets,evolved);
      }else if(k==="arc"){
        if(dist>260*this.size)return;
        let target=near,x=this.x,y=this.y,total=0,last=null;const visited=new Set();
        for(let i=0;target&&i<2+lv+this.extraShots+(this.pilot===7?2:0);i++){
          this.fx.push({k:"arc",x,y,tx:target.x,ty:target.y,r:lv,life:.24});
          if(!target.crate){total+=Math.min(target.hp,(17+lv*4)*power);last=target}
          this.damage(target,(17+lv*4)*power,Math.atan2(target.y-y,target.x-x),0,k);visited.add(target);x=target.x;y=target.y;
          let closest=(84+lv*9)*this.size;target=null;
          for(const e of targets){const d=Math.hypot(e.x-x,e.y-y);if(e.hp>0&&!visited.has(e)&&d<closest){closest=d;target=e}}
        }
        if(evolved&&last)this.fx.push({k:"ionNova",x:last.x,y:last.y,r:34,life:.32});
        if(last&&this.fx.length<65)this.fx.push({k:"damage",chain:true,x:last.x,y:last.y-last.r-5,amount:total,life:.46});
      }else if(k==="siphon"||k==="cryo"){
        const drain=k==="siphon",r=this.areaRadius((drain?81:57)+(lv-1)*18+(evolved?40:0)),arc=drain||evolved?Math.PI:.88+(lv-1)*.18;
        if(dist>r+12)return;
        this.fx.push({k,x:this.x,y:this.y,a,r,arc,evolved,life:.32});
        let hits=0;
        for(const e of targets){
          const dx=e.x-this.x,dy=e.y-this.y,b=Math.atan2(dy,dx);
          if(e.hp<=0||Math.hypot(dx,dy)>r+e.r||Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))>arc)continue;
          if(drain&&!e.crate&&hits<6)this.fx.push({k:"tether",x:this.x,y:this.y,tx:e.x,ty:e.y,a:e.phase,life:.32});
          this.damage(e,(drain?16+lv*2:5+lv*2)*power,b,0,k);if(!e.crate)hits++;
          if(!drain&&!e.crate){
            const duration=this.controlDuration(e,(e.rank===2?.15:e.mini!==undefined?.22:.65)*this.sustain*(1+lv*.08));
            if(duration)e.frozen=Math.max(e.frozen||0,this.t+duration);
          }
        }
        if(drain&&evolved&&hits)this.hp=Math.min(this.maxHp,this.hp+Math.min(3,hits));
      }else if(k==="saber"||k==="pulse"){
        const pulse=k==="pulse",r=this.areaRadius((pulse?116:100)+(lv-1)*24+(evolved?50:0)),arc=pulse||evolved?Math.PI:1.85+(lv-1)*.22;
        if(dist>r+12)return;
        this.fx.push({k,x:this.x,y:this.y,a,r,arc,evolved,life:.32});if(pulse)this.shake=2;
        for(const e of targets){
          const b=Math.atan2(e.y-this.y,e.x-this.x);
          if(Math.hypot(e.x-this.x,e.y-this.y)<r+e.r&&Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))<=arc){
            this.damage(e,(pulse?17+lv*4:18+lv*6)*power,b,pulse?29:9,k);
          }
        }
      }else{
        if(!throwing&&dist>560)return;
        const count=(k==="caster"?3:1)+(lv>=3?1:0)+(k==="bolt"&&lv>=2?1:0)+(evolved?2:0)+((throwing||k==="thermal")?Math.ceil(this.extraShots/2):this.extraShots)+(k==="throw"&&this.pilot===4&&!this.gear.twins?1:0);
        const blast=this.areaRadius(56+(lv-1)*16);
        if(throwing&&count>1)throwTargets.sort((left,right)=>left.distance-right.distance);
        for(let i=0;i<count;i++){
          let b=a+(i-(count-1)/2)*(k==="caster"?.17:.12);
          if(throwing){
            const target=count===1?near:throwTargets[i%throwTargets.length].enemy;
            b=Math.atan2(target.y-this.y,target.x-this.x)+(this.random()-.5)*.22;
          }
          const speed=({bolt:560,throw:370,caster:440,thermal:260,remote:180}[k])*this.speed;
          const life=({bolt:1.05,throw:this.pilot===1?1.05:1.65,caster:1,thermal:.65,remote:2.6}[k])*this.sustain;
          const size=(1+lv*.09)*this.size;
          const volley={};
          if(k==="throw"||k==="thermal")volley.delay=i*(k==="throw"?.063:.095);
          if(k==="thermal"){
            const range=Math.min(dist,speed*.65),spread=i?blast*.9:0;
            const offset=a+(count===2?Math.PI/2:tau*(i-1)/Math.max(1,count-1));
            volley.blastGroup=this.t;volley.landX=this.x+Math.cos(a)*range+Math.cos(offset)*spread;
            volley.landY=this.y+Math.sin(a)*range+Math.sin(offset)*spread;
            volley.flight=Math.min(life*.9,.34+range/speed*.45);
          }
          this.shots.push({...volley,x:this.x,y:this.y,vx:Math.cos(b)*speed,vy:Math.sin(b)*speed,k,life,max:life,size,speed,
            angle:i*tau/count+b,orbit:this.areaRadius(52+(lv-1)*12),blast,
            travel:Math.min(dist,speed*.65),damage:(k==="thermal"?28+lv*8:(k==="bolt"?20:k==="caster"?16:11)+lv*5)*power+startingBladeBonus(this.pilot,k,lv)*this.might,
            pierce:k==="remote"||k==="throw"?Infinity:k==="caster"?(evolved?4:2):k==="bolt"&&lv>=2?2:1,hit:new Set(),evolved});
        }
        if(k==="bolt"||k==="caster")this.fx.push({k:"muzzle",weapon:k,x:this.x,y:this.y,a,r:18,life:.14});
      }
      if(k!=="thermal"&&k!=="remote"&&k!=="twins")this.events.add(k);
      this.timer[k]=({rotors:evolved?1.38:1.12,twins:.84,saber:.94,pulse:1.55,bolt:.64,throw:1.02,thermal:2.15,caster:1.25,remote:3.1,arc:1.65,cryo:1.75,siphon:.88}[k])*(1-lv*.06)*(1-(this.gear.cell||0)*.08)*(this.pilot===2?.85:this.pilot===5&&k==="thermal"?.8:1);
    }
    step(dt,mx=0,my=0){
      if(this.mode!=="play")return;
      const previousTime=this.t;
      this.t+=dt;this.hurtGlow=Math.max(0,this.hurtGlow-dt);this.shake=Math.max(0,this.shake-16*dt);
      this.x+=this.kx*dt;this.y+=this.ky*dt;const drag=Math.exp(-9*dt);this.kx*=drag;this.ky*=drag;
      if(this.t>=(this.regenAt||0))this.hp=Math.min(this.maxHp,this.hp+((this.gear.bacta||0)*.7+(this.gear.crest||0)*.3)*dt);
      this.inv=Math.max(0,this.inv-dt);
      const patch=this.onPatch(),mag=Math.hypot(mx,my);
      if(patch&&this.world===4&&!this.training&&this.t>=this.nextBurn&&this.inv<=0){
        this.nextBurn=this.t+.6;
        this.hp=Math.max(0,this.hp-Math.max(1,3*(this.pilot===3?.78:1)-(this.gear.plating||0)*2));
        this.hurtGlow=.32;
        this.checkSurvival();if(this.mode==="lost")return;
      }
      const footX=this.x,footY=this.y;
      if(mag){const s=pilots[this.pilot].speed*(this.fast?.9:1)*(patch?sectors[this.world].pace:1)*(1+(this.perks?.stride||0)*.05+(this.gear.boots||0)*.12-(this.gear.badge||0)*.05)*dt/Math.max(1,mag);this.x+=mx*s;this.y+=my*s;this.facing=Math.atan2(my,mx)}
      this.resolveTerrain(this,10);this.updateRegion();
      this.updateLandmark(mx,my,dt);
      const travelled=mag?Math.max(0,((this.x-footX)*mx+(this.y-footY)*my)/mag):0;
      this.walking=travelled>.02;
      if(this.walking&&patch&&this.world===0&&!this.crossedDune){
        this.crossedDune=true;this.events.add("quote:sand");
      }
      if(this.walking){
        const stride=this.pilot===2?48:this.pilot===6||this.pilot===8?83:70;
        this.walkCycle=((this.walkCycle||0)+travelled/stride)%1;
        if(Math.abs(mx)>.08)this.walkLeft=mx<0;
      }else this.walkCycle=0;
      for(const crate of this.crates)if(crate.hit>0)crate.hit=Math.max(0,crate.hit-dt);
      while(this.phaseIndex+1<phases.length&&this.t>=phases[this.phaseIndex+1].at){
        this.phaseIndex++;this.waveNumber=0;
      }
      const phase=phases[this.phaseIndex];
      if(this.t>=this.spawnAt&&this.enemies.length<swarmLimit){
        const intercept=this.swarm(phase);
        const regroup=intercept?2.6:this.waveNumber%8===0?1.9:1;
        this.spawnAt=this.t+(phase.interval-this.world*.04)*regroup*(this.boss?(this.fast?3:2):1)/this.threat;
      }
      if(this.t>=this.nextElite&&this.t<duration){for(let i=0;i<(this.world===1?1:2);i++)this.spawn(1,1);this.nextElite+=180}
      if(!this.training&&this.t>=duration&&!this.boss){for(let i=0;i<2;i++)this.spawn(2,2);this.boss=true;this.notice=worlds[this.world][2]+" inbound";this.messageUntil=this.t+5}
      const milestone=miniTimes.findIndex(t=>previousTime<t&&this.t>=t);
      if(!this.training&&milestone>=0){for(let i=0;i<2;i++)this.spawnMiniboss(milestone)}
      if(!this.training&&Math.floor(previousTime/30)<Math.floor(this.t/30)&&this.t<=duration)this.earnCredits(18);
      this.updateRescue();if(this.secondRescue)this.updateRescue(this.secondRescue);if(!this.training)this.updateSupport(dt);this.updateFields(dt);
      if(this.mode==="won")return;
      for(const e of this.enemies){
        if(e.hp<=0)continue;
        e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=drag;e.ky*=drag;
        let dx=this.x-e.x,dy=this.y-e.y,d=Math.hypot(dx,dy)||1;
        if(e.rank===2&&e.hp<=e.maxHp*.5){
          if(!e.enraged){e.enraged=true;e.volleyAt=this.t+1;this.notice="Boss enraged · radial volley incoming";this.messageUntil=this.t+4;this.events.add("roar")}
          if(this.t>=e.volleyAt){
            e.volleyAt=this.t+4;
            for(let i=0;i<8;i++){const a=i*tau/8+e.phase;this.hazards.push({k:"bolt",x:e.x,y:e.y,vx:190*Math.cos(a),vy:190*Math.sin(a),age:0,limit:2.4,wait:.65,heavy:true,tint:"#ff654d"})}
          }
        }
        if(Math.abs(dx)>1)e.facingLeft=dx<0;
        if(e.gripDamage){
          if(e.gripUntil>this.t){e.hit=Math.max(0,e.hit-dt);continue}
          const damage=e.gripDamage;e.gripDamage=0;this.damage(e,damage,Math.atan2(e.y-this.y,e.x-this.x),0,"choke");
          if(e.hp<=0)continue;
        }
        const camp=e.guard&&(e.guardPilot===11?this.secondRescue:this.rescue);
        if(camp&&(d>360||Math.hypot(e.x-camp.x,e.y-camp.y)>235)){
          const rx=camp.x-e.x,ry=camp.y-e.y,len=Math.hypot(rx,ry);
          if(len>25){if(Math.abs(rx)>1)e.facingLeft=rx<0;const move=Math.min(len,e.speed*dt);e.x+=rx/len*move;e.y+=ry/len*move;this.resolveTerrain(e,e.r*.7)}
          continue;
        }
        if(e.siteGuard&&(d>360||Math.hypot(e.x-landmarks[this.world].x,e.y-landmarks[this.world].y)>220)){
          e.action=null;const dx=landmarks[this.world].x-e.x,dy=landmarks[this.world].y-e.y,len=Math.hypot(dx,dy);
          if(len>25){if(Math.abs(dx)>1)e.facingLeft=dx<0;e.x+=dx/len*e.speed*dt;e.y+=dy/len*e.speed*dt;this.resolveTerrain(e,e.r*.7)}
          continue;
        }
        if(d>this.recycleAt){e.action=null;e.route=null;const pos=this.entryPoint(this.random()*tau,540,e.r);e.x=pos.x;e.y=pos.y;continue}
        if(e.frozen>this.t){e.hit=Math.max(0,e.hit-dt);continue}
        const startX=e.x;
        if(e.action){this.encounterMove(e,dx,dy,d,dt)}else if(e.route?.length&&d>75){
          const next=e.route[0],rx=next.x-e.x,ry=next.y-e.y,len=Math.hypot(rx,ry),move=Math.min(len,e.speed*dt);
          e.x+=rx/(len||1)*move;e.y+=ry/(len||1)*move;
          if(move>=len)e.route.shift();
        }else if(e.mini!==undefined)this.miniMove(e,dx,dy,d,dt);
        else this.advanceEnemy(e,dx,dy,d,dt);e.hit=Math.max(0,e.hit-dt);
        const blocked=this.resolveTerrain(e,e.r*.7);
        if(e.action&&Number.isFinite(e.lock))e.facingLeft=Math.cos(e.lock)<0;
        else if(Math.abs(e.x-startX)>.01)e.facingLeft=e.x<startX;
        if(blocked&&!e.action&&(e.rank===2||e.mini!==undefined)&&d>75&&this.t>=(e.pathAt||0)){
          e.route=this.bossDetour(e);e.pathAt=this.t+.6;e.windup=0;e.dash=0;
        }
        if(Math.hypot(this.x-e.x,this.y-e.y)<e.r+11)this.hurt((e.rank===2?25:e.rank?17:9)+this.world,Math.atan2(dy,dx),e.rank>0||e.dash>0||(this.world===1&&e.role===1&&e.rush>0));
        if(this.mode==="lost")return;
      }
      this.advanceHazards(dt);if(this.mode!=="play")return;
      for(const [k,lv] of Object.entries(this.gear)){if(gear[k].length!==4)continue;
        if(k==="echo"){this.updateSquad(dt,lv);continue}
        if(k==="throw"&&this.pilot===1&&this.saberAway){this.timer[k]=Math.max(0,(this.timer[k]||0)-dt);continue}
        this.timer[k]=(this.timer[k]||0)-dt;if(this.timer[k]<=0)this.fire(k,lv)}
      const targets=this.shots.length?this.enemies.concat(this.crates):[];
      for(const s of this.shots){
        let flightDt=dt;
        if(s.delay>0){
          flightDt=Math.max(0,dt-s.delay);s.delay=Math.max(0,s.delay-dt);
          s.x=this.x;s.y=this.y;
          if(!flightDt)continue;
        }
        s.life-=flightDt;
        const age=s.max-s.life;
        if(s.k==="remote"){
          s.angle+=s.speed*.014*dt;s.x=this.x+Math.cos(s.angle)*s.orbit;s.y=this.y+Math.sin(s.angle)*s.orbit;
          if(Math.floor(age*3)!==Math.floor((age-dt)*3))s.hit.clear();
        }else{
          if(s.evolved&&s.k==="throw"&&(s.returning||age>s.max*.46)){
            if(!s.returning){s.hit.clear();s.returning=true}
            s.life=Math.max(s.life,flightDt);
            const dx=this.x-s.x,dy=this.y-s.y,dist=Math.hypot(dx,dy);
            if(dist<=s.speed*dt){s.life=0;continue}
            s.vx=dx/dist*s.speed;s.vy=dy/dist*s.speed;
          }
          if(s.k==="thermal"&&s.flight){
            const remaining=s.flight-age+flightDt;
            const advance=remaining>0?Math.min(1,flightDt/remaining):1;
            s.x+=(s.landX-s.x)*advance;s.y+=(s.landY-s.y)*advance;
          }else{
            const move=s.k==="thermal"?Math.min(flightDt,Math.max(0,s.travel/s.speed-age+flightDt)):flightDt;
            s.x+=s.vx*move;s.y+=s.vy*move;
          }
        }
        if(s.k==="thermal"){
          if(s.life<=0){
            this.fx.push({k:"blast",x:s.x,y:s.y,r:s.blast,evolved:s.evolved,life:.32});this.shake=5;this.events.add("blast");
            for(const e of targets){
              const dx=e.x-s.x,dy=e.y-s.y;
              if(Math.hypot(dx,dy)>=s.blast+e.r)continue;
              const overlap=s.blastGroup!==undefined&&e.lastBlastGroup===s.blastGroup;
              this.damage(e,s.damage*(overlap?.45:1),Math.atan2(dy,dx),48,"thermal");
              if(s.blastGroup!==undefined)e.lastBlastGroup=s.blastGroup;
            }
          }
          continue;
        }
        const shotRadius=(s.k==="throw"?15:s.k==="remote"?14:7)*s.size;
        for(const e of targets){
          if(s.pierce<=0)break;
          const reach=e.r+shotRadius,dx=e.x-s.x,dy=e.y-s.y;
          if(e.hp<=0||Math.abs(dx)>=reach||Math.abs(dy)>=reach||s.hit.has(e.id)||Math.hypot(dx,dy)>=reach)continue;
          if(s.k==="remote"){
            s.aimAngle=Math.atan2(e.y-s.y,e.x-s.x);s.aimUntil=this.t+.14;
            this.fx.push({k:"remoteZap",x:s.x,y:s.y,tx:e.x,ty:e.y,evolved:s.evolved,life:.14});
          }
          if(s.squadVolley&&!s.hit.size)this.fx.push({k:"volleyImpact",x:e.x,y:e.y,a:Math.atan2(s.vy,s.vx),life:.22});
          const damage=s.k==="throw"&&s.hit.size?s.damage*.75:s.damage;
          s.hit.add(e.id);s.pierce--;this.damage(e,damage,s.k==="remote"?Math.atan2(e.y-s.y,e.x-s.x):Math.atan2(s.vy,s.vx),s.k==="caster"?23:0,s.k,s.squadShot?"echo":s.k);
        }
      }
      this.shots=this.shots.filter(s=>s.life>0&&(s.pierce>0||s.k==="throw"&&s.evolved));this.enemies=this.enemies.filter(e=>e.hp>0);
      for(const f of this.fx)f.life-=dt;this.fx=this.fx.filter(f=>f.life>0);
      const reach=(73+(this.perks?.pull||0)*16+(this.gear.magnet||0)*32)*(this.pilot===1?1.45:1);
      for(const g of this.drops){
        if(g.wake>this.t)continue;
        const d=Math.hypot(this.x-g.x,this.y-g.y);
        if(g.kind==="bacta"&&this.hp>=this.maxHp){g.pull=false;continue}
        if(d<reach)g.pull=true;
        if(g.pull){
          g.speed=Math.min(600,(g.speed||135)+dt*1150);
          const p=Math.min(1,dt*g.speed/(d||1));g.x+=(this.x-g.x)*p;g.y+=(this.y-g.y)*p;
        }
        if(d<18){
          if(g.kind==="fieldUpgrade"){
            const id=this.canUpgrade(g.id)?g.id:Object.keys(this.gear).find(k=>!partners[k]&&this.canUpgrade(k));
            if(id){this.upgrade(id);this.notice=gear[id][0]+" · rank "+this.gear[id]}
            else this.notice="+"+this.earnCredits(50)+" Galactic Credits";
            this.messageUntil=this.t+3;this.events.add("supply");
          }else if(g.kind==="bacta")this.collectBacta();
          else if(g.kind&&g.kind!=="xp")this.takeSupply(g.kind);
          else if(g.v<0)this.openChest(g.rewards||1,!!g.rewards,true);
          else this.collectXP(g.v);
          g.gone=true;
        }
      }
      this.drops=this.drops.filter(g=>!g.gone);
      if(this.drops.length>180&&this.t>=(this.packAt||0)){
        this.packAt=this.t+4;
        const stacks=new Map();
        this.drops=this.drops.filter(d=>{
          if(d.v<=0||d.pull||Math.hypot(d.x-this.x,d.y-this.y)<280)return true;
          const key=Math.floor(d.x/128)+","+Math.floor(d.y/128),other=stacks.get(key);
          if(other){other.v+=d.v;return false}
          stacks.set(key,d);return true;
        });
      }
      this.checkLevel();
    }
  }
  return {rareSupplies,bomberLanes,bomberPosition,seismicRadius,seismicFlashAt,seismicBlastAt,combatTier,lightningPulseDamage,forcePushDamage,startingBladeBonus,rankPower,pilots,worlds,minibosses,sectorGlows,landmarks,tactics,sectors,slotLimit,partners,cellSize,gear,ranks,Run,duration,phases};
})();
if(typeof module!=="undefined")module.exports=Galaxy;
