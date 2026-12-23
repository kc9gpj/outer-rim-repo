const Galaxy = (() => {
  const pilots = [
    {name:"Mace Windu",role:"Jedi Master",color:"#d99aff",weapon:"saber",hp:115,speed:176,detail:"Vaapad deals 20% more damage. Choose a signature Force technique at level 2."},
    {name:"Luke Skywalker",role:"Jedi Knight",color:"#80efae",weapon:"throw",hp:105,speed:185,detail:"Pickup range +45%. Move into a blaster bolt with your saber in hand to reflect it. Recharges in 1 second."},
    {name:"Yoda",clearSector:1,role:"Grand Master",color:"#bcec81",weapon:"pulse",hp:95,speed:212,detail:"Agility grants 15% shorter cooldowns."},
    {name:"Stormtrooper",clearSector:2,role:"Imperial Infantry",color:"#ffad83",weapon:"bolt",hp:145,speed:163,detail:"Plastoid armor absorbs 22% of damage. E-11 bolts pierce one extra enemy."},
    {name:"Ahsoka Tano",role:"Fulcrum",color:"#c2f6ff",weapon:"twins",hp:105,speed:204,detail:"Cross two white sabers through a pack. Enemies at the crossing take both hits."},
    {name:"Leia Organa",role:"Rebel Leader",color:"#ffcf87",weapon:"thermal",hp:110,speed:186,detail:"Thermal detonators recharge 20% faster."},
    {name:"Chewbacca",role:"Wookiee Warrior",color:"#b9ed84",weapon:"caster",hp:160,speed:154,detail:"Bowcaster quarrels deal 25% more damage."},
    {name:"Boba Fett",role:"Bounty Hunter",color:"#f8b86a",weapon:"rockets",hp:125,speed:175,detail:"Wrist rockets arc into enemy clusters. Bounty Barrage targets a nearby boss and up to two other packs."},
    {name:"Darth Vader",role:"Sith Lord",color:"#ff7169",weapon:"choke",hp:185,speed:137,detail:"Heavy armor reduces incoming damage by 10%. At level 2, strengthen it or choose another Sith discipline. Drain field deals 30% more damage."},
    {name:"Kit Fisto",role:"Jedi Master",color:"#9cff98",weapon:"fault",hp:105,speed:183,detail:"Force Push hits harder, fires faster and clears a wider lane. Move to extend its reach."},
    {name:"Darth Sidious",clearSector:5,role:"Sith Emperor",color:"#75aeff",weapon:"lightning",hp:95,speed:176,detail:"Channel blue lightning into a foe. Keep it in front of you to build damage with each pulse."},
    {name:"General Grievous",rescueSector:3,role:"Separatist General",color:"#9dedbb",weapon:"rotors",hp:125,speed:175,detail:"Spin two captured lightsabers through the front line. The four-arm evolution covers your back."},
    {name:"Anakin Skywalker",clearSector:4,role:"Fallen Jedi",color:"#78bfff",weapon:"sundering",hp:110,speed:187,detail:"Steer both blades with movement. Overlap both cuts straight ahead for a double hit."},
    {name:"Darth Maul",clearSector:6,role:"Sith Apprentice",color:"#ff534b",weapon:"staff",hp:110,speed:189,detail:"The leading blade brands enemies. Pass them to cash the brand with the trailing blade."},
    {name:"Han Solo",role:"Smuggler",color:"#edbd78",weapon:"dl44",hp:100,speed:150,detail:"Two blasters cover opposing diagonals. Gain 1% damage per level."},
    {name:"Obi-Wan Kenobi",role:"Jedi General",color:"#4b8fe6",weapon:"mind",hp:50,speed:195,detail:"Start with a bonus level. Force Surge clears enemies on screen."},
    {name:"Kyle Katarn",role:"Jedi Knight",color:"#79abeb",weapon:"disc",hp:100,speed:150,detail:"Gain one extra projectile every 20 levels, up to three."},
    {name:"Bossk",role:"Bounty Hunter",color:"#cbdf72",weapon:"booma",hp:100,speed:150,detail:"Gain one extra projectile every 20 levels, up to three."},
    {name:"Jango Fett",role:"Bounty Hunter",color:"#88bfff",weapon:"darts",hp:300,speed:150,detail:"Two revives, 30% extra damage and +1% enemy strength each level. Any chest can evolve a ready weapon."},
    {name:"Mara Jade",role:"Emperor’s Hand",color:"#d99aff",weapon:"handBlades",hp:120,speed:195,detail:"Fast on foot. Slow violet blades hang behind her as she moves."},
    {name:"Revan",role:"Sith Lord",color:"#ba83f0",weapon:"stasisBeam",hp:100,speed:150,detail:"Freeze enemies in a rotating ray. Start one level ahead with five rerolls and skips, faster cooldowns and longer weapon duration."}
  ];
  const worlds = [
    ["Tatooine","Dune Sea","Sandcrawler","f9b373","574031",["womp rat","Tusken raider","scavenger droid"]],
    ["Hoth","Echo Base","AT-ST Walker","a8dafa","334951",["snowtrooper","wampa cub","Imperial probe droid"]],
    ["Endor","Sanctuary Moon","Scout Commander","a5d88e","344738",["scout trooper","ID9 seeker droid","scout trooper on speeder"]],
    ["Geonosis","Stalgasin Hive","Acklay Matriarch","ef966d","533e35",["Geonosian drone","B1 droid","droideka"]],
    ["Mustafar","Lava Fields","Sith Inquisitor","ff796a","4e323b",["lava trooper","dark acolyte","sentry droid"]],
    ["Death Star","Reactor Galleries","Galak Fyyar","9fc8df","101820",["stormtrooper","Emperor’s Royal Guard","heavy weapons stormtrooper"]],
    ["Naboo","Theed Palace","Darth Maul","c1d79a","506746",["Gungan warrior","B1 battle droid","droideka"]]
  ];
  worlds.push(["Felucia","Spore Gardens","Ancient Felucian","ace978","404734",["spore pod","fungal stalk","jungle rancor"]],
    ["Ord Mantell","Salvage Fields","Scrap Warlord","d9a273","453d39",["salvage droid","mercenary","scrap walker"]],
    ["Dathomir","Burial Grounds","Nightbrother Elder","e6827a","4c3037",["burial guardian","nightbrother","undead Nightsister"]],
    ["Kamino","Tipoca Platforms","Kaminoan Sentinel","88d4dc","344555",["clone trooper","security droid","aqua droid"]],
    ["Petranaki Arena","Geonosian Gauntlet","Arena Champion","eca16a","593d31",["picador","Geonosian guard","arena beast"]],
    ["Ilum","Crystal Passage","Kyber Guardian","a1caff","34455e",["crystal moth","ID9 seeker droid","temple sentinel"]],
    ["Mortis","Altar of the Ones","The Son","d4afff","3e3650",["shade","altar guardian","the Son"]],
    ["Star Forge","Sith Foundry Catwalk","Sith Overseer","e6a474","161b24",["Sith trooper","Sith elite","security drone"]]);
  const strideLength=id=>({20:1162/11,0:105,6:1494/13,7:980/11,8:1162/11,12:98,14:1120/11,15:102,16:1120/11}[id]??(id===2?48:70));
  function advanceGait(actor,dt,distance,stride){
    const weight=actor.walkWeight||0;
    actor.walkWeight=actor.walking?Math.min(1,weight+dt*12):Math.max(0,weight-dt*9);
    if(actor.walking)actor.walkCycle=((actor.walkCycle||0)+distance/stride)%1;
    else if(!actor.walkWeight)actor.walkCycle=0;
  }
  const relicNames=["Field manual","Quartermaster cipher","Galactic atlas","Force chronometer","Jedi star chart","Signal amplifier","Merchant transponder","Kyber signet","Forbidden archive","Imperial testament","Memory prism"];
  const sectorTheme=id=>id<7?id:[2,5,4,5,3,1,6,5][id-7]??id;
  const enemyVoices=[
    ["womprat","raider","droid","droid"],
    ["trooper","wampa","droid","droid"],
    ["trooper","seeker","trooper","trooper"],
    ["beast","droid","droid","beast"],
    ["beast","acolyte","droid","acolyte"],
    ["trooper","acolyte","trooper","galak"],["gungan","droid","droid","acolyte"]
  ];
  const tactics=["Rat packs rush from one dune at a time.","Bait wampa charges through the trooper lines. Watch for AT-AT cannon sights.","Slip through seeker rings, watch the flanks for boar-wolves, and sidestep AT-ST volleys.","Drones circle in a tightening ring before diving.","Acolytes mark the ground for delayed lava eruptions.","Cross the reactor shafts on catwalks. Dodge cannon sights and cut through the Royal Guard.","Cross the Gungan and droid lines. Blue boomas burst where the landing ring appears."];
  const gear = {
    stasisBeam:["Force Stasis","A rotating ray freezes enemies. Ignores damage, area, projectile speed and extra projectiles.","silverFocus","Force Dominion"],
    darts:["Kamino Saberdarts","Fire three gauntlet darts at random enemies.",null,"Flechette Salvo"],
    flechettes:["Flechette Salvo","Piercing volleys travel farther.",null,"Plasma Salvo"],
    plasmaDarts:["Plasma Salvo","Leaves a damaging plasma charge where each dart expires.",null,"Plasma Salvo"],
    vault:["Sith Vault", "Amplifies damage, projectile speed, duration and area. Opening the final seal doubles base enemy strength."],
    silverFocus:["Silver Kyber Focus", "Stabilizes weapon fields. Ranks II–IX increase duration and area."],
    goldFocus:["Gold Kyber Focus", "Broadcasts your position. Ranks II–IX strengthen enemies."],
    wardShard:["Jedi Ward Shard", "Ranks II–IX increase maximum health and regeneration."],
    wrathShard:["Sith Wrath Shard", "Ranks II–IX strengthen enemies."],

    dl44:["DL-44 Blaster","Fires red bolts across four diagonals.","holdout","Crossfire"],
    holdout:["Hold-out Blaster","Fires blue bolts between DL-44 lanes.","dl44","Crossfire"],
    mind:["Force Surge","Sweeps the screen. Early ranks can erase XP.","archive","Force Harmony"],
    handBlades:["Emperor’s Hand","Leave a stream of violet blades in your wake.",null,"Emperor’s Hand"],
    disc:["FC-1 Flechette Launcher","Bank canisters off enemies and walls.","plating","Shrapnel Barrage"],
    booma:["Dioxis Canister","Bounces through enemies and may vent gas when it expires.","stasis","Dioxis Ambush"],
    goldWing:["Gold Squadron Beacon","Bombards a clockwise target zone.","redWing","Rebel Air Wing"],
    redWing:["Red Squadron Beacon","Bombards a counterclockwise target zone.","goldWing","Rebel Air Wing"],
    staff:["Saberstaff","Brand foes ahead. The rear blade ruptures brands for double damage. Evolve to unleash a wider, harder-hitting circular sweep on a running reversal.","boots","Duel of the Fates"],
    choke:["Voltaic Orbit","Red lightning bolts circle you, striking enemies in their path.","stasis","Crimson Cyclone"],
    cleave:["Crimson Cleave","Drive a red saber through a line of enemies. The evolution also strikes behind you.","lens","Executioner’s Cross"],
    gauntlet:["Sith Gauntlet","Periodically brace to block one incoming hit and repel nearby attackers. The evolution blocks twice.","plating","Dark Bastion"],
    saber:["Saber sweep","A wide arc cuts through nearby enemies.","lens","Shatterpoint"],
    sundering:["Divided Blades","Slash forward with two sabers. Both blades hit directly ahead.","boots","Reckoning"],
    twins:["Shoto Throw","Send white shoto blades in your direction of travel.","boots","Shoto Flurry"],
    throw:["Saber throw","Throw a blade roughly toward nearby enemies, piercing the entire pack. The first target takes full damage and later targets take 75%.","magnet","Returning Star"],
    pulse:["Force pulse","A shockwave damages and repels nearby enemies.","cell","Force Maelstrom"],
    bolt:["E-11 blaster","Rapid bolts seek the nearest enemy.","core","Heavy Repeater"],
    well:["Force Crush","A gravity well gathers a pack for two seconds, then crushes it.","magnet","Singularity"],
    echo:["Stormtrooper squad","A trooper follows you and fires a light blaster. Each rank adds a trooper. Evolve for synchronized piercing volleys.","cell","501st Detachment"],
    fault:["Force Push","Shove a lane of enemies in the direction you face.","lens","Force Repulse"],
    rotors:["Saber Rotors","Spin a green and a blue saber in front of you for two cutting passes.","accelerator","Four-Armed Onslaught"],
    lightning:["Force Lightning","Sustain a blue arc on one enemy. Turn to steer it. Consecutive hits on the same target grow stronger.","cell","Emperor’s Wrath"],
    rockets:["Wrist Rockets","Lob a rocket into a cluster of enemies.","emitter","Bounty Barrage"],
    arc:["Ion chain","Fork ion lightning from one nearby target to the next.","accelerator","Ion Supernova"],
    siphon:["Drain field","Drain a close ring of enemies. The evolution restores health on a successful pulse.","bacta","Life Drain"],
    cryo:["Cryo projector","Fan freezing mist in front of you. Frozen enemies stop moving and attacking.","stasis","Carbonite Storm"],
    thermal:["Thermal detonator","Lob a timed grenade into a pack. The blast throws nearby enemies back.","emitter","Baradium Charge"],
    caster:["Wookiee bowcaster","Fire a fan of green quarrels that punch the first target backward.","splitter","Siege Bowcaster"],
    remote:["Incendiary Grenade","Lob a canister ahead. Lead pursuers through the burning ground.","stasis","Firestorm"],
    emitter:["Wide-aperture emitter","Expand weapon reach, projectile size and blast area by 22%."],
    accelerator:["Galven accelerator","Increase projectile and canister flight speed by 20%."],
    stasis:["Stasis chamber","Extend projectile, fire patch and Force field duration by 25%."],
    splitter:["Volley coupler","Add one projectile, detonator or canister to each volley."],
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
    ration:["Salvage contract","Increase Galactic Credits earned."],
    badge:["Academy insignia","Gain one projectile on ranks I and III and 8% revival health per rank, but move 5% slower per rank."],
    lens:["Focus lens","Increase every weapon's damage by 14%."],
    magnet:["Tractor coil","Extend crystal pickup radius by 32."],
    cell:["Energy cell","Reduce weapon cooldowns by 8%."],
    core:["Shield core","Gain 18 maximum health and restore 26 health."]
  };
  const rareSupplies={seismic:"Seismic charge",ywing:"Y-wing bombing run",superlaser:"Death Star superlaser",tiebomber:"TIE bomber run",orbital:"Star Destroyer orbital strike",gunship:"Republic gunship sweep"};
  const tieBomb={damage:160,radius:85};
  const bomberLanes={ywing:[-138,-46,46,138],tiebomber:[-138,-46,46,138]};
  function bomberPosition(field,age){
    return field.r*((age-.6)*(.4/.48)-.6);
  }
  const seismicRadius=1020,seismicFlashAt=1,seismicBlastAt=1.12,seismicSoundAt=seismicBlastAt+.5;
  const rareKinds=["seismic","ywing","superlaser","tiebomber","orbital"];
  function rareDrop(world,random,seismic=false){
    if(world===3)return "gunship";
    return seismic?"seismic":rareKinds[Math.floor(random()*rareKinds.length)];
  }
  function gunshipPass(f,age,i){
    const returning=age>=7;
    const u=(age-(returning?7:0)-i*.68)/4.9;
    if(u<0||u>1)return null;
    const side=i%2?1:-1,dir=(i<2?1:-1)*(returning?-1:1);
    const x=dir*(2*u-1)*(f.r+88),y=side*f.height*(i<2?.41:.67)+Math.sin(u*4+i)*12;
    const tx=x+dir*(f.r*.56+Math.sin(u*7+i)*f.r*.18);
    const ty=y-side*f.height*(.22+.34*Math.sin(u*7+i));
    return {x,y,dir,tx,ty,firing:u>.09&&u<.92};
  }
  const slotLimit=5;
  const alternatePartners={rockets:[],staff:[],
    rotors:["plating"],lightning:["lens"],choke:["holocron"],cleave:["emitter"],gauntlet:["core"],
    sundering:["lens"],twins:["lens"],saber:["plating"],throw:["boots"],pulse:["prism"],bolt:["luck"],
    well:["beacon","lure"],echo:["rescue"],fault:["luck"],arc:["cipher"],
    siphon:["crest","ration"],cryo:["seal"],thermal:["holocron"],caster:["badge"],remote:["archive"]
  };
  const weapons=Object.keys(gear).filter(k=>gear[k].length===4);
  const partners=Object.fromEntries(weapons.map(k=>[k,[gear[k][2],...(alternatePartners[k]||[])].filter(Boolean)]));
  const disciplines=["choke","cleave","gauntlet"];
  const techniques=["well","echo","fault"];
  const ranks={rockets:["Increase blast damage.","Widen the blast.","Launch rockets sooner."],staff:["Extend both blades.","Widen the staff cuts.","Extend the brand and increase damage."],
    choke:["Increase crush damage.","Grip up to four foes at once.","Grip up to five foes at once.","Increase crush damage.","Grip up to six foes at once.","Crimson Cyclone seizes up to ten foes and strikes one with lightning."],
    cleave:["Lengthen the blade and increase damage.","Widen the strike and shorten its cooldown.","Cut farther and harder. Evolve for a rear strike."],
    gauntlet:["Extend the guard window and counter harder.","Increase counter radius and recharge sooner.","Brace longer. Evolve for two blocks per guard."],
    saber:["Widen the sweep and strike harder.","Cut a wider lane through the pack.","Reach and damage increase again. Pair with Focus lens to evolve."],
    sundering:["Both blades reach farther.","Widen both cutting arcs.","Cut a broader lane. Reckoning widens the overlap and bolts a random nearby enemy."],
    twins:["Extend both cuts.","Cut farther and strike sooner.","Increase reach and damage. Shoto Flurry repeats the crossing behind you."],
    throw:["Throw a larger, harder-hitting blade.","Throw a second blade per volley.","Increase blade size and damage. Evolve to hit enemies again on the return."],
    bolt:["Larger bolts hit harder and recharge faster.","Add another bolt to the volley.","Both bolts grow and gain damage."],
    pulse:["The wave gains 12 reach and 4 damage.","A wider wave fires more frequently.","Increase the wave’s reach and strength again."],
    rotors:["Increase blade reach.","The spinning blades cut harder.","Gain reach and pass damage. Evolve for two additional rear blades."],
    lightning:["Extend channel range.","Gain another pulse each channel.","Gain reach and pulse damage. Emperor’s Wrath channels stronger lightning into two foes."],
    arc:["Chain to a fourth target.","Chain to a fifth target from farther away.","Chain to a sixth target and deal more damage."],
    siphon:["Drain a wider ring and deal more damage.","Increase the ring radius by 9.","A larger field pulses more often."],
    cryo:["Spray reaches farther and holds enemies longer.","Increase freeze duration and cone reach.","A wider reach catches more of the pack."],
    thermal:["A larger detonator explodes over a wider radius.","Add 8 blast radius and 8 base damage.","Blast radius grows to 80 before modifiers."],
    caster:["Larger quarrels hit harder.","Increase quarrel size and firing rate.","More damage and faster volleys."],
    remote:["Burn longer.","Lob a second canister on the opposite flank.","Spread the fire across a wider patch.","Increase burn damage.","Widen both patches and redeploy sooner.","Firestorm connects the landing sites with a burning line."],
    well:["Pull radius grows from 85 to 105.","The well holds the pack for another half second.","The collapse hits harder and pulls from farther away."],
    echo:["A second trooper joins the formation.","Add a third blaster to the squad.","A fourth trooper covers the rear."],
    fault:["The push reaches farther and hits harder.","A stronger shove opens a wider lane.","Gain reach, damage and knockback."]
  };
  const tau=Math.PI*2, duration=30*60, swarmLimit=720, miniTimes=[300,600,900,1200,1500];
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
    ],[
      ["Detention Block Warden",0,"rifle","cross"],["Tavion Axmis",1,"ram","sweep"],["Repeater Sergeant",2,"broadside","mines"],["Shadowtrooper Captain",1,"ambush","fan"],["Desann",1,"cross","summon"]
    ],[["OOM Security Captain",1,"rifle","fan"],["Heavy Destroyer",2,"ring","ram"],["Gungan Bombardier",0,"mines","sweep"],["Palace Assault Commander",1,"broadside","cross"]]
  ];
  const sectorGlows=["#ffc078","#a4edff","#adf09a","#ffae76","#ff826e","#afdff7","#a3e5d7"];
  const phases=[
    {at:0,name:"Swarm",formation:"swarm",roles:[0],count:2,interval:1.7},
    {at:120,name:"Patrol files",formation:"column",roles:[0,1],count:3,interval:1.55},
    {at:270,name:"Scattered hunters",formation:"scatter",roles:[3,0],count:5,interval:1.8},
    {at:420,name:"Closing ring",formation:"ring",roles:[0,2],count:7,interval:2.1},
    {at:540,name:"Heavy patrol",formation:"fan",roles:[1,3],count:4,interval:1.85},
    {at:690,name:"Marching line",formation:"wall",roles:[0,1],count:7,interval:1.55},
    {at:840,name:"Flanking packs",formation:"pincer",roles:[2,3],count:8,interval:1.65},
    {at:990,name:"Massed swarm",formation:"swarm",roles:[0],count:10,interval:1.85},
    {at:1140,name:"Hunter sweep",formation:"wall",roles:[3,0,2],count:11,interval:1.7},
    {at:1320,name:"Staggered assault",formation:"scatter",roles:[0,1,3],count:12,interval:1.5},
    {at:1800,name:"Reserve columns",formation:"column",roles:[0,2],count:11,interval:1.5},
    {at:2280,name:"Siege line",formation:"wall",roles:[1,3],count:13,interval:1.65},
    {at:2760,name:"Encirclement",formation:"ring",roles:[0,2],count:12,interval:1.5},
    {at:3240,name:"Final pincer",formation:"pincer",roles:[3,0,1],count:13,interval:1.5}
  ];
  const sectorPhases=[
    [0,1,2,3,4,5,6,7,8,9,10,11,12,13],
    [1,2,4,0,5,6,3,8,7,9,11,12,10,13],
    [6,3,2,1,7,4,8,0,5,9,12,10,13,11],
    [2,0,6,4,1,3,7,5,9,8,13,11,10,12],
    [3,4,0,2,6,1,5,9,7,8,10,13,12,11],
    [1,5,2,6,4,3,8,7,9,0,11,10,13,12],
    [0,5,2,6,4,7,1,8,3,9,13,10,12,11]
  ].map(order=>order.map((id,i)=>({...phases[id],at:phases[i].at,count:phases[i].count,interval:phases[i].interval})));
  const sectors=[
    {site:"sandstone spires",floor:"loose dunes",container:"salvage canisters",pace:.76},
    {site:"ice pillars",floor:"packed ice",container:"rebel supply cells",pace:1.18},
    {site:"redwood groves",floor:"fern beds",container:"forest caches",pace:.78},
    {site:"hive spires",floor:"shale beds",container:"droid canisters",pace:.82},
    {site:"basalt stacks",floor:"hot slag",container:"coolant drums",pace:.85},
    {site:"reactor shafts",floor:"deck plating",container:"ordnance cases",pace:1},
    {site:"garden terraces",floor:"marble promenade",container:"palace stores",pace:1}
  ];
  const cellSize=320,stationSpacing=cellSize*9,stationDeck=1200,stationBridge=66;
  const landmarks=[
    {name:"Jawa salvage yard",hint:"Go east. Skirt the ridge or push into a cracked seam to mine through.",x:349,y:0,hold:0},
    {name:"Echo relay",hint:"Go east and hold the relay for four seconds. Ice pillars block incoming fire.",x:320,y:0,hold:4},
    {name:"Rebel field cache",hint:"Go east through the trees and spend two seconds opening the cache.",x:320,y:0,hold:2},
    {name:"Hive vault",hint:"Go east and defeat both droidekas guarding the vault.",x:320,y:0,hold:0},
    {name:"Foundry lockbox",hint:"Go east. Vent bursts interrupt the approach to the lockbox.",x:320,y:0,hold:2},
    {name:"Tractor control",hint:"Cross the east gantry and hold the console for three seconds.",x:stationSpacing,y:0,hold:3},
    {name:"Duel of the Fates",hint:"The generator arena lies east of the battlefield. Enter whenever you are ready to challenge Maul.",x:1920,y:0,hold:0}
  ];
  const rescueCells=[[60,-40],[-60,-60],[80,20],[-40,80],[60,80],[-60,60],[65,45]];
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
    if(world===5||world===6&&Math.hypot(x-1920,y)<510)rocks.length=0;
    rocks.forEach((rock,i)=>Object.assign(rock,{col,row,key:col+","+row+"/"+i}));
    const patch={x:x-side*78,y:y+53,rx:53+next()*24,ry:27+next()*13};
    const crate={id:"cache/"+col+"/"+row,x:x-side*(85+next()*27),y:y-40-next()*30,r:12,hp:14,maxHp:14,hit:0,phase:next()*6,crate:true,rank:0};
    if(col===0&&row===0){crate.x=-side*130;crate.y=-97}
    if(world===6)crate.offDeck=Math.hypot(crate.x-1920,crate.y)<265;
    if(world===5){
      const dx=Math.abs(crate.x-Math.round(crate.x/stationSpacing)*stationSpacing);
      const dy=Math.abs(crate.y-Math.round(crate.y/stationSpacing)*stationSpacing);
      crate.offDeck=Math.max(dx,dy)>stationDeck-22;
    }
    return {rocks,patch,crate};
  }
  function combatTier(rank){return [0,1,1,2,3,3,4,5][rank]||0}
  function rankPower(rank){return [1,1,1.22,1.4,1.85,2.1,2.35,3][rank]??1}
  for(const k of weapons){
    if(k==="remote"||k==="choke"||!ranks[k])continue;
    const [first,second,third]=ranks[k];
    ranks[k]=k==="echo"?Array.from({length:5},(_,i)=>"Expand the squad to "+(i+2)+" troopers.").concat("Form the 501st firing line."):
      ["Increase hit damage.",first,second,"Increase hit damage.",third,gear[k][3]+" evolution."];
  }
  function lightningPulseDamage(rank){return Math.max(34+rank*2,(15+combatTier(rank)*3)*rankPower(rank))*(rank===7?1.35:1)}
  function dividedBladeDamage(rank){return (24+combatTier(rank)*5)*rankPower(rank)+Math.max(0,4-rank)*3}
  function forcePushDamage(pilot,rank){
    const base=(22+combatTier(rank)*6)*rankPower(rank);
    return pilot===9?base+95+6*rank:base;
  }
  function startingBladeBonus(pilot,weapon,rank){
    return pilot===1&&weapon==="throw"?Math.max(0,4-rank)*8:0;
  }
  class Run {
    constructor(pilot=0,world=0,random=Math.random){
      Object.assign(this,{pilot,world,random,x:0,y:0,t:0,hp:pilots[pilot].hp,maxHp:pilots[pilot].hp,xp:0,lastPickup:-10,pickupCount:0,pickupXP:0,lastHeal:-10,healAmount:0,bactaAt:0,levelGoal:0,levelAt:-10,level:1,need:.5,kills:0,spawnAt:0,phaseIndex:0,waveNumber:0,nextElite:120,fields:[],hazards:[],boss:false,mode:"play",inv:0,enemies:[],drops:[],shots:[],fx:[],gear:{[pilots[pilot].weapon]:1},timer:{},cards:[],serial:0,facing:0,notice:"",events:new Set(),shake:0,hurtGlow:0,kx:0,ky:0,credits:0,revived:0,skips:1,banishes:1,banned:new Set()});
      this.scoreOwner="P1/"+pilot;this.scorecard={};
      this.draftedPassives=true;this.extendedRanks=true;this.enemyHealthDoubled=true;this.fast=false;this.halfW=0;this.halfH=0;this.recycleAt=860;this.nextBurn=0;
      this.landmark={cuts:{},claimed:false,progress:0};this.rubble={};
      this.cells=new Map();this.crates=[];this.region="";this.updateRegion();
    }
    cell(col,row){
      const key=col+","+row;
      const existing=this.cells.get(key);
      if(existing)return existing;
      const cell=sectorCell(this.world,col,row);cell.rocks=cell.rocks.filter(r=>!this.rubble[r.key]);this.cells.set(key,cell);
      return cell;
    }
    updateRegion(){
      const col=Math.floor(this.x/cellSize+.5),row=Math.floor(this.y/cellSize+.5),key=col+","+row;
      if(this.region===key)return;this.region=key;
      this.crates=[];
      for(let j=row-2;j<=row+2;j++)for(let i=col-2;i<=col+2;i++){
        const cell=this.cell(i,j);if(!cell.crate.offDeck)this.crates.push(cell.crate);
      }
    }
    resolveTerrain(actor,r,arenaSupply=false){
      if(this.world===6){
        const dx=actor.x-1920,dy=actor.y,d=Math.hypot(dx,dy);
        const inside=this.boss&&(actor===this||actor.rank===2||arenaSupply);
        const enter=actor===this&&!this.boss&&!this.training;
        const radius=inside?245-r:245+r;
        if(actor===this&&this.outsideArena&&d<=245-r)this.outsideArena=false;
        if(!(actor===this&&this.coopActive&&(this.reviveChest||this.outsideArena))&&!enter&&(inside?d>radius:d<radius)){
          actor.x=1920+(d?dx/d:-1)*radius;actor.y=(d?dy/d:0)*radius;return true;
        }
      }
      const col=Math.floor(actor.x/cellSize+.5),row=Math.floor(actor.y/cellSize+.5);
      if(this.world===5){
        const dx=actor.x-Math.round(actor.x/stationSpacing)*stationSpacing,dy=actor.y-Math.round(actor.y/stationSpacing)*stationSpacing;
        const cx=actor.x-dx,cy=actor.y-dy;
        const ax=Math.abs(dx),ay=Math.abs(dy),deck=stationDeck-r,bridge=stationBridge-r;
        if(Math.max(ax,ay)<=deck||Math.min(ax,ay)<=bridge)return false;
        const horizontal=ax>=ay,along=horizontal?ax:ay,across=horizontal?ay:ax;
        if(along-deck<across-bridge){
          actor.x=cx+Math.sign(dx)*Math.min(ax,deck);actor.y=cy+Math.sign(dy)*Math.min(ay,deck);
        }else if(horizontal)actor.y=cy+Math.sign(dy)*bridge;
        else actor.x=cx+Math.sign(dx)*bridge;
        return true;
      }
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
      const kind=roll<.21?"bacta":roll<.49?"credits":roll<.54?"magnet":roll<.656?"stun":roll<.966?"xp":rareDrop(this.world,this.random,roll<.970);
      this.drops.push({x:e.x,y:e.y,v:kind==="xp"?4:0,kind});
      this.events.add("cache");this.fx.push({k:"spark",x:e.x,y:e.y,a:e.phase,r:25,life:.24});
    }
    takeSupply(kind,owner=this.scoreOwner){
      if(rareSupplies[kind]){
        const max=kind==="gunship"?14:kind==="orbital"?8:kind==="superlaser"?3:kind==="tiebomber"?2.65:kind==="ywing"?2.4:seismicBlastAt+.55;
        const drop={x:this.x,y:this.y};
        if(kind==="gunship")drop.height=this.halfH||300;
        if(owner!==this.scoreOwner)drop.scoreOwner=owner;
        if(kind==="seismic"){
          drop.releaseX=this.x+(this.walkLeft?-8:8);drop.releaseY=this.y-3;
        }
        this.fields.push({k:kind,...drop,r:kind==="gunship"?(this.halfW||420):kind==="tiebomber"?(this.halfH||300)+40:Math.min(this.halfW||420,520),max,life:max,ticks:0});
        this.notice=rareSupplies[kind];this.messageUntil=this.t+max;
        if(kind!=="seismic")this.events.add(kind);
        return;
      }
      if(kind==="credits"){this.notice="+"+this.earnCredits(10)+" Galactic Credits"}
      if(kind==="magnet"){for(const d of this.drops)if(d.v>0)d.pull=true;this.notice="Tractor beacon · crystals recalled"}
      if(kind==="stun"){
        for(const e of this.enemies)if(Math.hypot(e.x-this.x,e.y-this.y)<240)this.freezeEnemy(e,Math.max(e.frozen||0,this.t+(e.rank===2?.5:3)));
        this.fx.push({k:"pulse",a:0,arc:Math.PI,x:this.x,y:this.y,r:240,life:.32});this.notice="Ion charge · nearby enemies stunned";
      }
      this.events.add(kind==="magnet"?"tractorBeacon":kind==="stun"?"ionCharge":"supply");this.messageUntil=this.t+2;
    }
    seedFieldUpgrades(){
      if(this.fieldUpgradesPlaced)return;
      const [col,row]=rescueCells[this.world];
      for(const [id,x,y] of [["boots",-row,col],["core",row,-col]]){
        const drop={kind:"fieldUpgrade",id,x:x*cellSize,y:y*cellSize,v:0};
        if(this.world===5)this.resolveTerrain(drop,12);
        this.drops.push(drop);
      }
      this.fieldUpgradesPlaced=true;
    }
    beginRescue(recruits=[]){
      if(this.world>=4)return;
      const [col,row]=rescueCells[this.world];
      if(!recruits.includes(4+this.world))this.rescue??={pilot:4+this.world,x:col*cellSize,y:row*cellSize,state:"hidden"};
      if(this.world===3&&!recruits.includes(11))this.secondRescue??={pilot:11,x:-col*cellSize,y:-row*cellSize,state:"hidden"};
    }
    updateRescue(camp=this.rescue){
      if(!camp||camp.pilot===8||camp.state==="rescued")return;
      const mate=this.wingmate;
      const distance=Math.min(this.downed?Infinity:Math.hypot(this.x-camp.x,this.y-camp.y),mate&&!mate.downed?Math.hypot(mate.x-camp.x,mate.y-camp.y):Infinity);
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
        camp.state="rescued";this[camp===this.secondRescue?"secondAlly":"ally"]={x:camp.x,y:camp.y,pilot:camp.pilot,until:this.t+60,fireAt:this.t};this.events.add("rescue");if(this.pilot===5)this.events.add("leiaRescue");
        this.notice=pilots[camp.pilot].name+" joining the fight for 60s";this.messageUntil=this.t+5;
      }
    }
    updateCourier(dt){
      if(!this.courier){
        if(this.stageTime<(this.nextCourier??12)||this.stageTime>=duration)return;
        const cx=Math.round(this.x/stationSpacing)*stationSpacing,cy=Math.round(this.y/stationSpacing)*stationSpacing;
        const dx=this.x-cx,dy=this.y-cy,horizontal=Math.abs(dx)>Math.abs(dy);
        const along=horizontal?dx:dy,across=horizontal?dy:dx;
        if(Math.abs(along)<stationDeck-180||Math.abs(across)>190)return;
        const mid=Math.sign(along)*stationSpacing/2;
        const direction=along===mid?(this.random()<.5?-1:1):Math.sign(along-mid);
        const lane=across>0?-27:27;
        const start=mid-direction*330;
        this.courier={x:cx+(horizontal?start:lane),y:cy+(horizontal?lane:start),horizontal,direction,remaining:660};
        this.nextCourier=this.stageTime+100+this.random()*50;
        this.events.add("mouseCourier");
      }
      const d=this.courier,step=Math.min(d.remaining,dt*252);
      if(d.horizontal)d.x+=step*d.direction;else d.y+=step*d.direction;
      d.remaining-=step;
      const caught=Math.hypot(this.x-d.x,this.y-d.y)<27;
      if(!caught&&d.remaining>0)return;
      this.courier=null;
      if(caught){this.earnCredits(75);this.events.add("courierPaid")}
    }
    updateSupport(dt){
      if(this.world===5)this.updateCourier(dt);
      if(this.stageTime>=(this.nextSupply??150)&&this.stageTime<duration){
        const a=this.random()*tau,distance=5*cellSize;
        this.supply={x:this.x+Math.cos(a)*distance,y:this.y+Math.sin(a)*distance,until:this.t+35};
        if(this.world===5)this.resolveTerrain(this.supply,12);
        this.events.add("quote:landing");this.nextSupply=this.stageTime+270;this.notice="Supply pod landed · reach it for an upgrade";this.messageUntil=this.t+4;
      }
      if(this.supply){
        if(this.t>=this.supply.until)this.supply=null;
        else if(Math.hypot(this.x-this.supply.x,this.y-this.supply.y)<30||(this.wingmate&&Math.hypot(this.wingmate.x-this.supply.x,this.wingmate.y-this.supply.y)<30)){this.supply=null;this.openChest()}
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
      advanceGait(ally,dt,travel,52);
      if(ally.walking&&!(ally.attackUntil>this.t)){
        ally.facing=Math.atan2(dy,dx);ally.walkLeft=dx<0;
      }
      if(this.t<ally.fireAt)return;
      let target,range=315;
      for(const e of this.enemies){
        const d=Math.hypot(e.x-ally.x,e.y-ally.y);
        if(e.hp>0&&!(ally.pilot===8&&e.gripDamage)&&d<range&&(pilots[ally.pilot].weapon!=="fault"||Math.abs(e.x-ally.x)<=54+e.r)){range=d;target=e}
      }
      if(!target){ally.fireAt=this.t+.12;return}
      const angle=Math.atan2(target.y-ally.y,target.x-ally.x),weapon=pilots[ally.pilot].weapon;
      const owner="ally/"+ally.pilot;
      const damage=(43+Math.min(25,this.combatTime/60)*3)*1.45;
      if(weapon==="twins"&&range>106+target.r){ally.fireAt=this.t+.12;return}
      if(weapon==="dl44"||weapon==="fault"||weapon==="sundering"){
        if(weapon==="sundering"&&range>140+target.r){ally.fireAt=this.t+.12;return}
        ally.facing=angle;ally.walkLeft=target.x<ally.x;ally.attackUntil=this.t+.32;
        ally.fireAt=this.t+(weapon==="fault"?1.35:.95);
        if(weapon==="dl44"){
          this.fx.push({k:"muzzle",ally:true,ownerPilot:ally.pilot,weapon:"dl44",x:ally.x,y:ally.y-8,a:angle,r:18,life:.14});this.events.add("hanBlaster");
          for(const offset of [-.025,.025])this.shots.push({k:"dl44",id:"dl44",allyPilot:ally.pilot,scoreOwner:owner,x:ally.x,y:ally.y-8,vx:480*Math.cos(angle+offset),vy:480*Math.sin(angle+offset),speed:480,angle:angle+offset,life:.85,max:.85,size:1.2,hit:new Set(),damage:damage*.55,pierce:1});
        }else if(weapon==="fault"){
          this.fx.push({k:"forceColumn",ally:true,ownerPilot:ally.pilot,x:ally.x,y:ally.y,r:54,h:315,life:.32});this.events.add("forcePush");
          for(const e of this.enemies)if(e.hp>0&&Math.abs(e.x-ally.x)<=54+e.r&&Math.abs(e.y-ally.y)<=315+e.r)this.damage(e,damage,Math.atan2(e.y-ally.y,e.x-ally.x),1,"fault","fault",owner);
        }else{
          this.fx.push({k:"sundering",ally:true,ownerPilot:ally.pilot,x:ally.x,y:ally.y,a:angle,r:140,width:.43,life:.32});this.events.add("sundering@"+ally.pilot);
          const c=Math.cos(angle),s=Math.sin(angle);
          for(const e of this.enemies){
            const dx=e.x-ally.x,dy=e.y-ally.y,forward=dx*c+dy*s,lateral=dy*c-dx*s;
            if(e.hp<=0||forward < -e.r||forward>140+e.r||Math.abs(lateral)>forward*.43+e.r)continue;
            for(let blade=0;blade<2&&e.hp>0;blade++)this.damage(e,damage*.6,angle,1,"sundering","sundering",owner);
          }
        }
        return;
      }
      if(weapon==="rockets"){
        ally.fireAt=this.t+1.5;ally.facing=angle;ally.walkLeft=target.x<ally.x;
        this.launchRocket(ally,target,51,damage*1.1,0,false);
        return;
      }
      if(weapon==="rotors"){
        if(range>75+target.r){ally.fireAt=this.t+.12;return}
        ally.fireAt=this.t+1;ally.attackUntil=this.t+.56;ally.facing=angle;ally.walkLeft=target.x<ally.x;
        this.startRotors(angle,68,damage*.44,false,ally);
        return;
      }
      if(weapon!=="thermal"&&weapon!=="twins")this.fx.push({k:"allyCast",pilot:ally.pilot,x:ally.x,y:ally.y,a:angle,tx:target.x,ty:target.y,life:.38});
      ally.attackUntil=this.t+.26;ally.facing=angle;ally.walkLeft=target.x<ally.x;
      ally.fireAt=this.t+(weapon==="thermal"?1.6:1);
      if(weapon==="twins"){
        this.crossBlades(ally,angle,106,range,damage*.54,this.enemies,false);return;
      }
      if(weapon!=="thermal")this.events.add(weapon);
      if(weapon==="choke"){
        this.grip(target,damage,.75,false,owner);ally.fireAt=this.t+1.5;return;
      }
      if(weapon==="arc"||weapon==="siphon"){
        const drain=weapon==="siphon";
        const zap=(from,to,power)=>{
          this.fx.push({k:drain?"tether":"arc",x:from.x,y:from.y,tx:to.x,ty:to.y,a:angle,r:2,life:.32});
          this.damage(to,power,Math.atan2(to.y-from.y,to.x-from.x),0,weapon,weapon,owner);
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
        const shot={k:weapon,allyPilot:ally.pilot,scoreOwner:owner,x:ally.x,y:ally.y,vx:speed*Math.cos(aim),vy:speed*Math.sin(aim),speed,angle:aim,life,max:life,size:1,hit:new Set(),damage:damage*(saber?.53:grenade?1.25:1),pierce:saber?2:1};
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
    freezeEnemy(e,until){
      if(!(e.frozen>this.t))e.frozenAt=this.t;
      e.frozen=Math.max(e.frozen||0,until);
    }
    setViewport(width,height){
      this.halfW=width/2;this.halfH=height/2;
      const limit=this.areaLimit;
      for(const field of this.fields)if(!field.reference&&(field.k==="well"||field.k==="incendiary"))field.r=Math.min(field.r,limit);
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
    entryPoint(angle,minimum,radius,anchor=this){
      let distance=this.entryDistance(angle,minimum);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      for(;;distance+=16){
        const x=anchor.x+dx*distance,y=anchor.y+dy*distance;
        const rocks=this.cell(Math.floor(x/cellSize+.5),Math.floor(y/cellSize+.5)).rocks;
        if(rocks.every(rock=>Math.hypot(x-rock.x,y-rock.y)>=radius+rock.r)){const pos={x,y};if(this.world===5){
            this.resolveTerrain(pos,radius*.7);
            if(Math.abs(pos.x-anchor.x)<this.halfW+32&&Math.abs(pos.y-anchor.y)<this.halfH+32)continue;
          }
          return pos}
      }
    }
    phaseAt(index){
      const at=phases[index].at;
      if(this.fast&&at>=duration)return Infinity;
      return this.fast?at:at/2;
    }
    get enemyPace(){return this.fast?1.05:1}
    get combatTime(){return this.stageTime*(this.fast?1:2)}
    get stageTime(){return this.t+(this.fast?this.t:0)+(this.stageOffset||0)}
    get finalBossRadius(){return this.world===6?20:42}
    spawn(role,rank=0,bearing=this.random()*tau,radius=rank===2?this.finalBossRadius:rank===1?18:role===1?13:10,position=null){
      const mate=this.wingmate;
      const anchor=!rank&&mate&&!mate.downed&&this.world!==6&&this.waveNumber%2&&Math.hypot(this.x-mate.x,this.y-mate.y)>this.recycleAt?mate:this;
      const pos=position||this.entryPoint(bearing,rank?490:500+this.random()*80,radius,anchor);
      const w=this.world===6?1:this.world,minutes=Math.min(25,this.combatTime/60);
      const hp=rank===2?8500+700*w:rank===1?135+22*w+minutes*22:10+role*4+w*1.6+minutes*2+Math.max(0,minutes-12)**1.5*1.45;
      const threat=this.threat;
      const infantry=w===5&&!rank&&role===0;
      const maxHp=hp*threat*(this.training?1:6)*(infantry?.72:1);
      this.enemies.push({id:++this.serial,x:pos.x,y:pos.y,role,rank,hp:maxHp,kx:0,ky:0,nextAttack:this.t+2+this.random()*2,dash:0,maxHp,hit:0,phase:this.random()*tau,speed:this.enemyPace*threat*((rank===2?69:rank===1?78:[63,48,80][role])+w*3+minutes*1.15),r:radius});
    }
    ewokAmbush(){
      if(this.world!==2||this.training||this.stageTime>=duration)return;
      this.nextEwoks??=this.stageTime+35+this.random()*45;
      if(this.stageTime<this.nextEwoks)return;
      this.nextEwoks=this.stageTime+5;
      const count=4+Math.floor(this.random()*3);
      if(this.enemies.length+count>swarmLimit||this.enemies.filter(e=>e.ewok&&e.hp>0).length+count>9)return;
      const scouts=this.enemies.filter(e=>this.battleSide(e)===2&&Math.hypot(e.x-this.x,e.y-this.y)<350);
      if(!scouts.length)return;
      const scout=scouts[Math.floor(this.random()*scouts.length)];
      const angle=Math.atan2(scout.y-this.y,scout.x-this.x)+(this.random()<.5?-1:1)*1.2;
      for(const ally of scouts)if(Math.hypot(ally.x-scout.x,ally.y-scout.y)<230)ally.ambushUntil=this.t+35;
      for(let i=0;i<count;i++){
        this.spawn(0,0,angle,8);
        const e=this.enemies.at(-1),spread=(i-(count-1)/2)*17;
        e.ewok=true;e.x=scout.x+Math.cos(angle)*145-Math.sin(angle)*spread;
        e.y=scout.y+Math.sin(angle)*145+Math.cos(angle)*spread;
        e.maxHp=e.hp=e.hp*.8;e.nextAttack=this.t+.65+i*.22;this.resolveTerrain(e,8);
      }
      this.nextEwoks=this.stageTime+65+this.random()*65;
      this.notice="Ewok ambush · watch the crossfire";this.messageUntil=this.t+2.8;
    }
    walkerKind(e){
      if(e.walker)return e.walker;
      if(e.refID&&e.form===5&&(this.world===1||this.world===2))return this.world===1?"atat":"atst";
      if(e.refID&&this.world===8&&(e.form===2||e.form===5))return "atst";
      return null;
    }
    walkerSound(e,action){
      const kind=this.walkerKind(e);if(!kind)return false;
      const nearby=[this,this.wingmate].some(player=>player&&!player.downed&&
        Math.abs(e.x-player.x)<(player.halfW||400)+100&&Math.abs(e.y-player.y)<(player.halfH||250)+100);
      if(nearby)this.events.add(kind+action);
      return true;
    }
    walkerStep(e,distance){
      if(!this.walkerKind(e))return;
      e.stepTravel=(e.stepTravel||0)+distance;
      const stride=this.walkerKind(e)==="atat"?40:28;
      if(e.stepTravel>=stride){e.stepTravel%=stride;this.walkerSound(e,"Step")}
    }
    walkerPatrol(){
      if(this.training||this.stageTime>=duration||(this.world!==1&&this.world!==2))return;
      this.nextWalker??=this.stageTime+75+this.random()*60;
      if(this.stageTime<this.nextWalker)return;
      if(this.enemies.length>=swarmLimit||this.enemies.some(e=>e.walker&&e.hp>0))return;
      const hoth=this.world===1;
      this.spawn(0,0,undefined,hoth?31:21);
      const e=this.enemies.at(-1);
      e.walker=hoth?"atat":"atst";
      e.maxHp=e.hp=(hoth?120:92)*(1+Math.min(25,this.combatTime/60)*.095)*6*this.threat;
      e.speed=(hoth?32:48)*this.threat*this.enemyPace;
      this.nextWalker=this.stageTime+100+this.random()*75;
    }
    spawnMiniboss(index,leader=true){
      const [name,role]=minibosses[this.world][index];
      this.spawn(role,1,undefined,Math.round((21+index)*1.35));
      const e=this.enemies.at(-1);
      if(this.world===5&&(index===1||index===4))this.events.add(index===1?"tavion-arrival":"desann-arrival");
      e.chestLeader=leader;e.speed*=1.15;e.mini=index;e.casts=0;e.maxHp=Math.round(e.maxHp*(2.78+index*.18));e.hp=e.maxHp;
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
        const damage=(75+Math.min(25,this.combatTime/60)*12)*(e.mini!==undefined?1.8:1);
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
    tuneHordeTrooper(e){
      e.horde=true;e.speed*=.85;
      e.maxHp*=.78;e.hp=e.maxHp;
    }
    shieldedGungan(e){
      const s=this.fambaaShield;
      return s&&s.until>this.t&&!e.specialist&&!e.crate&&!e.rank&&e.role===0&&Math.hypot(e.x-s.x,e.y-s.y)<=s.r;
    }
    swarm(phase){
      const naboo=this.world===6;
      if(naboo&&this.boss)return false;
      this.walkerPatrol();
      this.ewokAmbush();
      const formation=phase.formation;
      const openingSwarm=this.phaseIndex===0&&formation==="swarm";
      if(this.waveAxis===undefined||this.waveNumber%(openingSwarm?12:4)===0)this.waveAxis=this.random()*tau;
      const openingProgress=Math.min(1,this.t/52);
      const initialArc=this.world===0?.85:.55;
      const swarmArc=openingSwarm?Math.PI*(initialArc+(1.5-initialArc)*openingProgress):tau;
      const center=this.waveAxis,side=this.waveNumber%2?1:-1;
      let waveLimit=naboo?144-this.enemies.length:swarmLimit;
      if(waveLimit<=0)return false;
      if(this.fast&&this.world<2&&this.stageTime>=duration)waveLimit=Math.min(waveLimit,36);
      const endorFinale=this.world===2&&!this.training&&this.stageTime>=duration;
      if(endorFinale||(this.boss&&this.world>=3&&this.world<=5)){
        const waveSize=this.world===2?72:this.world===5?12:48;
        const infantry=this.enemies.filter(e=>e.rank===0&&e.hp>0).length;
        waveLimit=Math.min(waveSize,waveSize*3-infantry);
        if(waveLimit<=0)return false;
      }
      const hordeWave=!this.boss&&this.stageTime<duration;
      const waveScale=hordeWave?1.5:1;
      const count=Math.min(waveLimit,swarmLimit-this.enemies.length,waveScale*(this.world===5&&this.combatTime<120?6:8)*(phase.count+Math.round((this.threat-1)*6)+(this.gear.lure||0)));
      let squadAnchor;
      const offset=Math.floor(this.random()*phase.roles.length);
      const forwardX=Math.cos(center),forwardY=Math.sin(center);
      if(naboo){
        this.nextTankWave??=this.stageTime+52+this.random()*30;
        this.nextFambaa??=this.stageTime+70+this.random()*45;
      }
      for(let i=0;i<count;i++){
        const fraction=count>1?i/(count-1):.5;
        let angle=center;
        if(formation==="swarm")angle+=(fraction-.5)*swarmArc;
        else if(formation==="column")angle+=(i%3-1)*.07;
        else if(formation==="fan")angle+=(fraction-.5)*1.5;
        else if(formation==="pincer")angle+=(i%2)*Math.PI+(fraction-.5)*.65;
        else if(formation==="ring")angle+=(fraction-.5)*(tau-1.15);
        else if(formation==="wall")angle+=Math.atan((fraction-.5)*1.8);
        else angle=this.random()*tau;
        const slot=this.world===5?Math.floor(i/4):i;
        const type=phase.roles[(slot+offset)%phase.roles.length];
        const specialist=type===3;
        const role=specialist?0:naboo&&type<2?1-type:type;
        if(this.world===1&&role===1){
          this.skipNextWampa=!this.skipNextWampa;
          if(this.skipNextWampa)continue;
        }
        const endorPack=this.world===2&&role===1;
        if(endorPack)this.nextBoar=phase.roles.length<3?!this.nextBoar:formation==="pincer";
        const seeker=endorPack&&!this.nextBoar;
        if(endorPack&&!seeker)angle=center+side*(.78+fraction*.48);
        if(seeker)angle=center+tau*i/count;
        this.spawn(role,0,angle);
        const e=this.enemies[this.enemies.length-1];
        if(hordeWave){
          this.tuneHordeTrooper(e);
          if((this.world===1&&role===0)||(this.world===3&&role===1)){
            this.rifleIndex=((this.rifleIndex||0)+1)%3;
            e.assaultTrooper=this.rifleIndex!==0;
          }
        }
        if(naboo){
          e.skirmisher=true;
          if(!specialist&&role===0&&this.stageTime>=this.nextFambaa&&!this.enemies.some(other=>other.fambaa&&other.hp>0)){
            e.fambaa=true;e.r=20;e.marchUntil=this.t+11;e.retreatAngle=angle;
            e.rallyX=this.x;e.rallyY=this.y;e.hp*=2;e.maxHp=e.hp;e.speed*=1.35;
            this.nextFambaa=this.stageTime+90+this.random()*65;
          }else if(!specialist&&role!==0&&this.stageTime>=this.nextTankWave&&!this.enemies.some(other=>other.aat&&other.hp>0)){
            e.aat=true;e.r=33;e.hp*=3;e.maxHp=e.hp;e.speed*=.72;
            this.nextTankWave=this.stageTime+70+this.random()*50;
            this.notice="Trade Federation AAT column";this.messageUntil=this.t+3;
          }else e.assaultTrooper=role!==0&&(this.waveNumber+i)%3!==0;
        }
        if(this.world===5){
          if(i%4===0)squadAnchor={x:e.x,y:e.y};
          const lateral=(i%2-.5)*27,depth=Math.floor(i%4/2)*27;
          e.x=squadAnchor.x-forwardY*lateral+forwardX*depth;e.y=squadAnchor.y+forwardX*lateral+forwardY*depth;
          e.gunner=i%4===0||(role===2&&i%4===2);
          if(e.horde&&e.gunner&&role!==1){
            this.stationGunnerIndex=((this.stationGunnerIndex||0)+1)%3;
            e.gunner=this.stationGunnerIndex===1;
          }
          e.file=lateral;this.resolveTerrain(e,e.r*.7);
        }
        if(endorPack&&!seeker){e.boar=true;e.flank=side;e.speed*=1.23;continue}
        if(seeker){e.ringAngle=angle;continue}
        if(specialist){e.specialist=true;continue}
        if(e.fambaa||e.aat)continue;
        if(formation==="ring"){e.ringAngle=angle;e.encircleUntil=this.t+12}
        if(formation==="wall"||formation==="column"){
          const distance=this.entryDistance(angle,545)+(formation==="wall"?135:-180);
          e.line={x:forwardX,y:forwardY,remaining:distance/e.speed};
          if(this.world===5&&formation==="column"&&e.gunner)e.line.breakRange=245;
          if(naboo&&!e.assaultTrooper)e.line.breakRange=215;
        }
      }
      this.waveNumber++;
      return formation==="wall"&&this.waveNumber%4===0;
    }
    hurt(amount,a=0,heavy=false,preview=false,recovery=this.survivor ? .12 : .6){
      if(amount<=0||this.downed||(this.training&&!preview)||this.inv>0)return;
      if(this.guardUntil>this.t&&this.guardCharges>0){
        this.guardCharges--;this.inv=.35;
        const lv=combatTier(this.gear.gauntlet),r=this.areaRadius(65+lv*10);
        this.fx.push({k:"parry",x:this.x,y:this.y,r,a,life:.32});this.events.add("parry");
        for(const e of this.enemies)if(Math.hypot(e.x-this.x,e.y-this.y)<=r+e.r)this.damage(e,(15+lv*7)*rankPower(this.gear.gauntlet)*this.might,Math.atan2(e.y-this.y,e.x-this.x),48,"gauntlet");
        return;
      }
      this.inv=recovery;
      const armored=Math.max(amount*.38,amount-(this.gear.plating||0)*2)*(this.pilot===3?.78:1);
      const heavyFloor=heavy?this.maxHp*.13:0;
      const damage=this.survivor?(this.stats.armor>0?Math.max(1,amount-this.stats.armor):amount):Math.max(1,Math.max(armored,heavyFloor)*(this.pilot===8?.9:1)*(this.coopActive?1.25:1));
      this.hp=Math.max(0,this.hp-damage);
      this.regenAt=this.t+3;
      this.events.add(this.coopActive?"hurt:"+this.pilot:"hurt");this.hurtGlow=.32;this.shake=heavy?6:3;
      if(heavy){this.kx=Math.cos(a)*230;this.ky=Math.sin(a)*230}
      this.checkSurvival();
    }
    get secured(){return this.world===6?!!this.maulDefeated:this.world===12?!!this.foundRelics?.includes(7):!!this.reaperTime}
    checkSurvival(){
      if(!this.hp&&this.revived<(this.survivor?this.stats.revivals:(this.gear.rescue||0))){
        this.revived++;this.hp=this.maxHp*(.5+(this.gear.badge||0)*.08);this.inv=2;this.events.add("revive");
        this.fx.push({k:"pulse",x:this.x,y:this.y,r:150,a:0,arc:Math.PI,life:.32});
        if(!this.survivor)for(const e of this.enemies){const dx=e.x-this.x,dy=e.y-this.y;if(Math.hypot(dx,dy)<150)this.damage(e,0,Math.atan2(dy,dx),65)}
      }
      if(!this.hp){
        if(this.coopActive){this.downed=true;this.walking=false;this.kx=this.ky=0;this.shots=[];this.fields=[]}
        else{
          if(!this.secured&&this.mode!=="lost")this.events.add("defeat");
          this.mode=this.secured?"won":"lost";
        }
      }
    }
    revivalSite(survivor,angle,distance){
      const pos={x:survivor.x+Math.cos(angle)*distance,y:survivor.y+Math.sin(angle)*distance};
      this.resolveTerrain(pos,18);return pos;
    }
    updateCoopRevival(){
      const mate=this.wingmate;
      if(!mate||this.mode==="won"||this.mode==="lost")return;
      if(this.downed&&mate.downed){this.mode=this.reaperTime?"won":"lost";if(this.mode==="won"&&!this.endless)this.inquisitorCaught=true;this.reviveChest=null;return}
      if(!this.downed&&!mate.downed)return;
      const survivor=this.downed?mate:this, fallen=this.downed?this:mate;
      if(!this.reviveChest){
        const angle=this.random()*tau,distance=11000+this.random()*8000;
        const pod=this.revivalSite(survivor,angle,distance);
        this.reviveChest=pod;
        this.events.add("supply");
      }
      const pod=this.reviveChest;
      if(Math.hypot(survivor.x-pod.x,survivor.y-pod.y)>32)return;
      Object.assign(fallen,{downed:false,x:survivor.x,y:survivor.y,hp:Math.ceil(fallen.maxHp*.5),inv:3});
      if(this.world===6&&this.boss){this.outsideArena=true;mate.outsideArena=true}
      this.scoreRow(survivor.scoreOwner).revives++;this.reviveChest=null;this.events.add("revive");
      this.notice=pilots[fallen.pilot].name+" revived";this.messageUntil=this.t+4;
    }
    updateLandmark(mx,my,dt){
      const site=this.landmark,info=landmarks[sectorTheme(this.world)];
      if(this.training||this.world===6&&this.boss)return;
      const cacheX=this.world===6?info.x-360:info.x;
      if(!site.partner&&this.slotCount(false)>=slotLimit&&Math.hypot(this.x-cacheX,this.y-info.y)<100){
        const unmatched=Object.keys(this.gear).filter(k=>partners[k]&&this.gear[k]<7&&!this.banned.has(k)&&!partners[k].some(p=>this.gear[p]));
        unmatched.sort((a,b)=>this.gear[b]-this.gear[a]);
        const partner=unmatched.flatMap(k=>partners[k]).find(p=>!this.banned.has(p));
        if(partner){
          if(!site.partnerGuarded){
            site.partnerGuarded=true;
            for(const offset of [-48,48]){
              this.spawn(1,1);const guard=this.enemies.at(-1);
              guard.siteGuard=true;guard.partnerGuard=true;guard.x=cacheX+offset;guard.y=info.y;this.resolveTerrain(guard,guard.r);
            }
          }
          if(Math.hypot(this.x-cacheX,this.y-info.y)<30&&!this.enemies.some(e=>e.partnerGuard&&e.hp>0)){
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
      const distance=Math.hypot(this.x-cacheX,this.y-info.y);
      if(this.world===4&&distance<160&&this.t>=(site.ventAt||0)){
        site.ventAt=this.t+4;this.hazards.push({k:"lava",x:cacheX,y:info.y,r:38,age:0,limit:1.75});
      }
      if(distance>31){site.progress=0;return}
      if(this.world===3&&!site.defended){
        site.defended=true;
        for(const offset of [-55,55]){
          this.spawn(2,1);const guard=this.enemies.at(-1);
          guard.x=cacheX+offset;guard.y=info.y;guard.siteGuard=true;this.resolveTerrain(guard,guard.r);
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
      if(!boss&&!probe&&!roller&&!e.walker)return false;
      if(!e.action){
        if(this.t<e.nextAttack||d>(boss||e.walker?335:250))return false;
        e.action=e.walker?"patrolVolley":boss?["broadside","walker","scoutRush","acklay","fissure","siege"][this.world]:probe?"probe":"unfold";
        e.clock=0;e.fired=0;e.lock=Math.atan2(dy,dx);e.route=null;
      }
      e.clock+=dt;
      const finish=delay=>{e.action=null;e.nextAttack=this.t+delay};
      const fire=(angle,offset=0,icebreaker=false)=>{
        this.hazards.push({k:"bolt",x:e.x-Math.sin(angle)*offset,y:e.y+Math.cos(angle)*offset,
          shooter:e.id,deflectable:!boss,vx:Math.cos(angle)*(boss?300:265),vy:Math.sin(angle)*(boss?300:265),age:0,limit:1.65,cover:true,icebreaker,heavy:e.walker==="atat"});
        if(!this.walkerSound(e,"Fire"))this.events.add("enemyBolt");
      };
      if(e.action==="patrolVolley"){
        const heavy=e.walker==="atat";
        if(e.clock>=(heavy?1.4:.95)+e.fired*.26){
          fire(e.lock,e.fired===0?-7:7,heavy);
          if(++e.fired===2)finish(heavy?6.4:4.9);
        }
      }else if(e.action==="siege"){
        if(e.clock>=1.15+e.fired*.42&&e.fired<2){
          for(const offset of [-1,0,1])fire(e.lock+offset*.16+(e.fired?.08:0));
          this.events.add("stationCannon");e.fired++;
        }
        if(e.fired===2){e.action="exposed";e.clock=0}
      }else if(e.action==="unfold"){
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
      const tx=dx+Math.cos(e.ringAngle)*radius,ty=dy+Math.sin(e.ringAngle)*radius;
      const distance=Math.hypot(tx,ty),step=Math.min(1,e.speed*dt/(distance||1));
      e.x+=tx*step;e.y+=ty*step;
      if(distance<24)e.closeRingAt??=this.t+2;
    }
    crossStationBridge(e,d,dt){
      if(e.action||d<=90)return false;
      const cx=Math.round(e.x/stationSpacing),cy=Math.round(e.y/stationSpacing);
      const gx=Math.round(this.x/stationSpacing)-cx,gy=Math.round(this.y/stationSpacing)-cy;
      if(!gx&&!gy)return false;
      const horizontal=gx&&(!gy||Math.abs(gx)>=Math.abs(gy));
      const tx=(cx+(horizontal?Math.sign(gx):0))*stationSpacing,ty=(cy+(horizontal?0:Math.sign(gy)))*stationSpacing;
      const off=horizontal?cy*stationSpacing-e.y:cx*stationSpacing-e.x;
      const align=Math.abs(off)>stationBridge-e.r*.7-3;
      const rx=align?(horizontal?0:off):tx-e.x,ry=align?(horizontal?off:0):ty-e.y;
      const move=Math.min(1,e.speed*dt/(Math.hypot(rx,ry)||1));e.x+=rx*move;e.y+=ry*move;
      this.resolveTerrain(e,e.r*.7);if(Math.abs(rx)>1)e.facingLeft=rx<0;
      return true;
    }
    battleSide(e){
      if(e.rank||e.walker)return 0;
      if(this.world===2)return e.ewok?1:e.role===0?2:0;
      return e.role===0?1:2;
    }
    battleMove(e,dt,d){
      const naboo=this.world===6;
      if(naboo&&this.boss)return;
      const mate=this.wingmate;
      const player=naboo&&mate&&!mate.downed&&(this.downed||Math.hypot(mate.x-e.x,mate.y-e.y)<d)?mate:this;
      if(player!==this)d=Math.hypot(player.x-e.x,player.y-e.y);

      if(e.marchUntil&&(!naboo||e.fambaa)){
        const dx=e.rallyX-e.x,dy=e.rallyY-e.y,range=Math.hypot(dx,dy);
        if(this.t<e.marchUntil&&range>(e.fambaa?72:135)){
          e.x+=dx/range*e.speed*dt;e.y+=dy/range*e.speed*dt;return;
        }
        e.marchUntil=0;e.nextAttack=this.t+.25+this.random()*1.2;
        if(e.fambaa&&!this.boss){
          this.fambaaShield={x:e.x,y:e.y,r:76,until:this.t+10};
          e.holdShieldUntil=this.fambaaShield.until;
          if(d<480){this.events.add("fambaaShield");this.notice="Fambaa shield · Gungans protected";this.messageUntil=this.t+2.5}
        }
      }
      if(e.fambaa&&e.holdShieldUntil){
        if(this.t>=e.holdShieldUntil){
          e.x+=Math.cos(e.retreatAngle)*e.speed*dt;e.y+=Math.sin(e.retreatAngle)*e.speed*dt;
          if(this.t-e.holdShieldUntil>6)e.hp=0;
        }
        return;
      }

      if(this.t>=e.nextAttack){
        const forest=this.world===2,side=this.battleSide(e);
        let target=player,range=forest?Math.max(245,d):d;
        if(forest)for(const foe of this.enemies){
          if(foe.hp<=0||this.battleSide(foe)!==3-side)continue;
          const distance=Math.hypot(e.x-foe.x,e.y-foe.y);
          if(distance<range){target=foe;range=distance}
        }
        if(target===player)range=d;
        e.targetX=target.x;e.targetY=target.y;e.closingOnPlayer=e.assaultTrooper&&target===player;
        const blaster=!forest&&side===2;
        e.nextAttack=this.t+(e.aat?3.6:2.1)+this.random()*2;
        if(e.aat&&range<340&&this.hazards.length<55){
          this.hazards.push({k:"aatShell",x:target.x,y:target.y,fromX:e.x+(target.x<e.x?-60:60),fromY:e.y-36,r:29,age:0,limit:.96});
          if(d<450)this.events.add("aatCannon");
          return;
        }
        if(range<(naboo&&this.phaseIndex===0?235:300)&&this.hazards.length<55&&!(e.assaultTrooper&&target===player)){
          const booma=!forest&&side===1,spear=forest&&side===1;
          const flight=booma?.82:Math.max(.14,range/(spear?205:blaster?335:250));
          this.hazards.push({k:booma?"booma":spear?"ewokSpear":"crossbolt",x:e.x,y:e.y,tx:target.x,ty:target.y,vx:(target.x-e.x)/flight,vy:(target.y-e.y)/flight,age:0,limit:flight,r:booma?27:5,repeater:blaster&&e.role===2});
          if(!spear&&!this.boss&&d<360)this.events.add(booma?"boomaLaunch":"battleBlaster");
          if(!forest&&!this.boss&&d<300&&this.t>=(this.battleCallAt||0)&&(this.droidCallNext?e.role!==0:booma)){
            this.events.add(booma?"gunganCall":"oomCommand");this.droidCallNext=booma;
            this.battleCallAt=this.t+(7+this.random()*5);
          }
        }
      }
      const dx=(naboo?player.x:e.targetX??this.x)-e.x,dy=(naboo?player.y:e.targetY??this.y)-e.y,range=Math.hypot(dx,dy);
      if(Math.abs(dx)>1)e.facingLeft=dx<0;
      if(range>(e.aat?200:e.closingOnPlayer?12:110)){e.x+=dx/range*e.speed*dt;e.y+=dy/range*e.speed*dt}
    }
    duelDamage(base,readyLevel){
      const deficit=Math.max(0,readyLevel-this.level)/(readyLevel-1);
      return Math.round(base*(1+deficit));
    }
    moveSpecialist(e,dx,dy,d,dt){
      const beat=this.t+e.phase;
      let forward=1,side=0;
      switch(this.world){
        case 0:
          if(d<240||e.passUntil>this.t){
            if(!(e.passUntil>this.t)){e.passUntil=this.t+2.4;e.passAngle=Math.atan2(dy,dx)}
            e.x+=Math.cos(e.passAngle)*e.speed*1.6*dt;e.y+=Math.sin(e.passAngle)*e.speed*1.6*dt;return;
          }
          break;
        case 1: forward=beat%2.2<.65?2.1:.55;break;
        case 2: side=Math.sin(beat*1.6)*1.1;forward=.85;break;
        case 3: side=(e.id%2?1:-1)*Math.min(1,d/150);forward=d<100?1.5:.7;break;
        case 4: forward=beat%3<1?0:1.5;break;
        case 5: side=d<210&&beat%5<3?1.15:0;forward=side?.15:1.3;break;
        case 6: side=Math.sin(beat*3)*1.35;forward=1.2;break;
      }
      const step=e.speed*dt/d;
      e.x+=(dx*forward-dy*side)*step;e.y+=(dy*forward+dx*side)*step;
    }
    advanceEnemy(e,dx,dy,d,dt){
      if(e.vader){
        if(e.strikeAt){
          if(this.t>=e.strikeAt){
            for(const target of this.wingmate?[this,this.wingmate]:[this])if(Math.hypot(target.x-e.strikeX,target.y-e.strikeY)<e.strikeRadius+7)target.hurt(this.duelDamage(e.grasp?21:28,10),Math.atan2(dy,dx),true,false,.6,e);
            this.fx.push({k:e.grasp?"siphon":"staff",a:e.aim,r:e.strikeRadius,x:e.strikeX,y:e.strikeY,life:.32});
            this.events.add(e.grasp?"choke":"saber");e.strikeAt=0;e.nextAttack=this.t+(e.grasp?2.8:1.65);
          }
        }else if(this.t>=e.nextAttack&&d<220){
          e.grasp=d>80;e.aim=Math.atan2(dy,dx);
          e.strikeX=e.grasp?this.x:e.x+dx/d*30;e.strikeY=e.grasp?this.y:e.y+dy/d*30;
          e.strikeRadius=e.grasp?34:48;e.strikeAt=this.t+(e.grasp?.9:.69);
        }else if(d>35){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt}
        return;
      }
      if(this.world===6&&e.rank===2){
        if(e.swingAt){
          if(this.t>=e.swingAt){
            const ax=Math.cos(e.aim),ay=Math.sin(e.aim);
            for(const target of this.wingmate?[this,this.wingmate]:[this]){
              const tx=target.x-e.x,ty=target.y-e.y,along=ax*tx+ay*ty;
              if(along>=-12&&along<135&&Math.abs(tx*ay-ty*ax)<26)target.hurt(this.duelDamage(35,18),e.aim,true,false,.6,e);
            }
            e.x+=ax*80;e.y+=ay*80;e.swingAt=0;e.nextAttack=this.t+1.2;
            this.fx.push({k:"staff",x:e.x,y:e.y,a:e.aim,r:78,life:.28});this.events.add("staff");
          }
        }else if(d<128&&this.t>=e.nextAttack){e.aim=Math.atan2(dy,dx);e.swingAt=this.t+(e.hp<e.maxHp*.5?.48:.65)}
        else if(d>29){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt}
        return;
      }
      if(this.world===6&&this.boss&&e.skirmisher)return;
      if(e.specialist){this.moveSpecialist(e,dx,dy,d,dt);return}
      if(e.encircleUntil>this.t){this.closeSeekerRing(e,dx,dy,dt);return}
      if(e.line?.breakRange&&d<e.line.breakRange)e.line.remaining=0;
      if(e.line?.remaining>0){
        e.line.remaining-=dt;e.x-=e.line.x*e.speed*dt;e.y-=e.line.y*e.speed*dt;return;
      }
      if(e.ewok||e.ambushUntil>this.t||this.world===6&&e.skirmisher){this.battleMove(e,dt,d);return}
      if(e.walker){
        if(!this.encounterMove(e,dx,dy,d,dt)){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt}
        return;
      }
      if(e.boar){
        const flank=e.flank*Math.min(.85,Math.max(0,(d-65)/170));
        const stride=e.speed*dt/(d*Math.hypot(1,flank));
        e.x+=(dx-dy*flank)*stride;e.y+=(dy+dx*flank)*stride;
        return;
      }
      if(this.world===1&&e.role===1&&e.rank!==2){
        if(e.windup>0||e.rush>0){this.advanceRush(e,dt,true);return}
        if(this.t>=e.nextAttack&&d>55&&d<245){
          e.aim=e.lock=Math.atan2(dy,dx);e.windup=1;e.nextAttack=this.t+6.5;return;
        }
      }
      if(this.world===2&&e.role===1&&e.rank!==2){this.closeSeekerRing(e,dx,dy,dt);return}
      if(this.encounterMove(e,dx,dy,d,dt))return;
      let forward=1,side=0;
      if(this.world===5&&e.rank!==2){
        if(e.role===1){
          forward=d<110?1.18:1.05;
          if(e.windup>0){
            e.windup-=dt;
            if(e.windup<=0){
              this.fx.push({k:"guardPike",x:e.x,y:e.y,a:e.aim,r:72,life:.22});
              for(const target of this.wingmate?[this,this.wingmate]:[this]){
                const tx=target.x-e.x,ty=target.y-e.y;
                if(Math.hypot(tx,ty)<78&&Math.abs(tx*Math.sin(e.aim)-ty*Math.cos(e.aim))<16&&tx*Math.cos(e.aim)+ty*Math.sin(e.aim)>0)target.hurt(13,e.aim,false,false,undefined,e);
              }
            }
            return;
          }
          if(d<76&&this.t>=e.nextAttack){e.aim=Math.atan2(dy,dx);e.windup=.65;e.nextAttack=this.t+3.8;return}
        }else if(d<255&&(!e.horde||e.gunner)){
          forward=d<95?-.28:d>178?.48:.06;
          if(e.gunner&&this.t>=e.nextAttack){
            const heavy=e.role===2,angle=Math.atan2(dy,dx);
            for(let i=0;i<(heavy?2:1);i++)this.hazards.push({k:"bolt",x:e.x,y:e.y,shooter:e.id,deflectable:true,cover:true,vx:Math.cos(angle)*205,vy:Math.sin(angle)*205,age:0,limit:1.65,wait:(heavy?.82:.52)+i*.22,heavy,tint:heavy?"#ffac62":"#ff6c60"});
            e.nextAttack=this.t+(heavy?7:6)+this.random()*2;
          }
        }else side=(e.file||0)/125;
      }else if(this.world===0){
        forward=e.role===0&&Math.sin(this.t*3+e.phase*.2)>.56?2.15:1;
      }else if(((this.world===1&&e.role===0)||(this.world===3&&e.role===1))&&!e.assaultTrooper&&e.rank!==2&&d<255){
        forward=d<130?-.38:.12;
        if(this.t>=e.nextAttack){
          this.hazards.push({k:"bolt",x:e.x,y:e.y,shooter:e.id,deflectable:true,cover:true,vx:dx/d*189,vy:dy/d*189,age:0,limit:2.4});
          this.events.add("enemyBolt");
          e.nextAttack=this.t+(this.world===1?4.1:3.7)+Math.max(0,1-this.combatTime/360)*1.8;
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
    get saberAway(){return this.shots.some(s=>s.k==="throw"&&(!s.reference||s.id==="throw")&&s.allyPilot===undefined&&s.life>0)}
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
    hazardOverlaps(x,y,radius,legacyBody){
      return Math.hypot(x-this.x-(this.bodyOffsetX||0),y-this.y-(this.bodyOffsetY||0))<radius+(this.playerRadius||legacyBody);
    }
    advanceHazards(dt){
      for(const h of this.hazards){
        if(this.world===6&&Math.hypot(h.x-1920,h.y)<245){h.age=h.limit;continue}
        if(h.k==="aatShell"&&h.forgeStar){
          h.age+=dt;
          if(h.age<2)continue;
          if(!h.fired){h.fired=true;this.fx.push({k:"booma",x:h.x,y:h.y,r:h.r,life:.32,tank:true});this.events.add("proton-impact")}
          const targets=this.wingmate?[this,this.wingmate]:[this];
          h.hitPlayers??=[];
          for(let i=0;i<targets.length;i++){
            const target=targets[i];
            if(!h.hitPlayers.includes(i)&&Math.hypot(target.x-h.x,target.y-h.y)<h.r){target.hurt(h.damage,0,false,false,undefined,h.shooter);h.hitPlayers.push(i)}
          }
          continue;
        }
        if(h.k==="aatShell"){
          h.age+=dt;
          if(h.age<h.limit)continue;
          for(const target of this.wingmate?[this,this.wingmate]:[this])if(target.hazardOverlaps(h.x,h.y,h.r,8))target.hurt(h.damage??13,Math.atan2(target.y-h.fromY,target.x-h.fromX),false,false,undefined,h.shooter);
          this.fx.push({k:"booma",x:h.x,y:h.y,r:h.r,life:.32,tank:true});continue;
        }
        if(h.k==="booma"||h.k==="crossbolt"||h.k==="ewokSpear"){
          const step=Math.min(dt,h.limit-h.age);h.x+=h.vx*step;h.y+=h.vy*step;h.age+=step;
          if(this.world===6&&Math.hypot(h.x-1920,h.y)<245){h.age=h.limit;continue}
          const ball=h.k==="booma",enemySide=ball||h.k==="ewokSpear"?2:1;
          if(ball&&h.age<h.limit)continue;
          for(const target of this.wingmate?[this,this.wingmate]:[this])if(Math.hypot(target.x-h.x,target.y-h.y)<h.r+9){target.hurt(ball?(this.combatTime<120?7:9):(this.combatTime<120?6:8),Math.atan2(h.vy,h.vx),false,false,undefined,h.shooter);h.age=h.limit}
          if(this.world===2)for(const foe of this.enemies){
            if(foe.hp<=0||this.battleSide(foe)!==enemySide||Math.hypot(foe.x-h.x,foe.y-h.y)>=foe.r+h.r)continue;
            foe.hp-=foe.maxHp*.36;foe.hit=.15;
            if(this.world===2&&!foe.ewok)foe.ambushUntil=this.t+15;
            if(!ball){h.age=h.limit;break}
          }
          if(ball){
            this.fx.push({k:"booma",x:h.x,y:h.y,r:h.r,life:.32});
            if(!this.boss&&Math.hypot(this.x-h.x,this.y-h.y)<360)this.events.add("boomaImpact");
          }
          continue;
        }
        if(h.wait>0){h.wait-=dt;if(h.wait<=0&&h.k==="bolt")this.events.add(this.world===5&&h.heavy?"stationCannon":"enemyBolt");continue}
        h.age+=dt;
        if(h.k==="bolt"){
          if(this.survivor&&this.shotWall(h.x,h.y,h.vx*dt,h.vy*dt)){h.age=h.limit;continue}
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
            const mate=this.wingmate;
            if(mate&&!mate.downed&&mate.deflectBolt(h))continue;
            if(mate&&!mate.downed&&mate.hazardOverlaps(h.x,h.y,0,13)){
              mate.hurt(h.damage??(h.heavy?18:9),Math.atan2(h.vy,h.vx),!!h.heavy,false,undefined,h.shooter);h.age=h.limit;continue;
            }
            const distance=Math.hypot(this.x-h.x,this.y-h.y);
            if(distance<=27&&this.deflectBolt(h))continue;
            if(this.hazardOverlaps(h.x,h.y,0,13)){
              this.hurt(h.damage??(h.heavy?18:9),Math.atan2(h.vy,h.vx),!!h.heavy,false,undefined,h.shooter);h.age=h.limit;
              if(this.deflectDrill){this.notice=this.saberAway?"Saber away":"Bolt hit";this.messageUntil=this.t+.6}
            }
          }
        }else if(h.age>=1.05){
          for(const target of this.wingmate?[this,this.wingmate]:[this])if(Math.hypot(target.x-h.x,target.y-h.y)<h.r+6)target.hurt(14,Math.atan2(target.y-h.y,target.x-h.x),true,false,undefined,h.shooter);
        }
      }
      this.hazards=this.hazards.filter(h=>h.age<h.limit);
    }
    slotCount(weapon){return Object.keys(this.gear).filter(k=>Boolean(partners[k])===weapon&&this.fieldRank(k)>0&&k!==this.landmark.partner).length}
    canUpgrade(k){
      if(["dl44","holdout","mind","disc","booma","goldWing","redWing"].includes(k))return false;
      if((k==="rockets"&&this.pilot!==7)||(k==="staff"&&this.pilot!==13)||!gear[k]||this.banned.has(k)||(k==="sundering"&&this.pilot!==12)||(k==="twins"&&this.pilot!==4)||(k==="lightning"&&this.pilot!==10)||(k==="rotors"&&this.pilot!==11))return false;
      const weapon=Boolean(partners[k]),rank=this.gear[k]||0;
      return rank<(weapon?6:4)&&(this.fieldRank(k)>0||k===this.landmark.partner||this.slotCount(weapon)<slotLimit);
    }
    fieldRank(k){return Math.max(0,(this.gear[k]||0)-(this.legacyPassiveRanks?.[k]||0))}
    get signatureCards(){return this.pilot===8?disciplines:this.pilot===0?techniques:null}
    get signatureDraft(){return this.level===2&&this.signatureCards?.every(k=>this.cards.includes(k))}
    draftPool(){
      return Object.keys(gear).filter(k=>!["handBlades","darts","flechettes","plasmaDarts","vault","silverFocus","goldFocus","wardShard","wrathShard"].includes(k)&&(this.pilot===0||k===pilots[this.pilot].weapon||!techniques.includes(k))&&(this.pilot===8||!disciplines.includes(k))&&(!this.signature||!this.signatureCards?.includes(k)||k===this.signature||this.gear[k])&&this.canUpgrade(k));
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
      const previous=this.credits;
      this.credits=Math.round((previous+earned)*100)/100;
      this.onCredit?.(Math.round((this.credits-previous)*100)/100);
      return Number(earned.toFixed(2));
    }
    chestOdds(index,luck=this.gear.luck||0){
      const multiplier=1+.15*luck;
      return {threeOrMore:(.22+.05*index)*multiplier,five:(.03+.015*index)*multiplier};
    }
    nextMiniboss(){
      let next=miniTimes.filter(t=>this.stageTime>=t).length;
      for(const e of this.enemies)if(e.hp>0&&e.mini!==undefined)next=Math.min(next,e.mini);
      return next<minibosses[sectorTheme(this.world)].length?next:null;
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
      const gain=value*.125*1.25*(1+((this.gear.archive||0)+(this.gear.cipher||0)+(this.gear.ration||0))*.15);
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
        if(!this.training&&!this.downed)this.roll();
      }
    }
    openChest(count=1,miniboss=false,elite=miniboss){
      if(this.wingmate&&!this.wingmate.downed)this.wingmate.openChest(count,miniboss,elite);
      if(this.downed)return;
      const prizes=[],names=[];
      for(let i=0;i<count;i++){
        const before=this.credits,id=this.chest(miniboss,Array.isArray(elite)?elite[i]:elite);
        const prize={id,rank:this.gear[id]||0,credits:this.credits-before};
        if(this.airWingRank&&(id==="goldWing"||id==="redWing"))prize.airWingRank=this.airWingRank;
        prizes.push(prize);
        names.push(this.notice);
      }
      (this.chestReveals??=[]).push(prizes);
      if(miniboss)this.notice="Upgrade chest · "+names.join(" / ");
      this.events.add("cache");
    }
    chest(miniboss=false,elite=miniboss){
      let reward;
      const evo=elite&&this.stageTime>=480&&Object.keys(this.gear).find(k=>partners[k]&&this.gear[k]===6&&!this.banned.has(k)&&partners[k].some(p=>this.gear[p]));
      if(evo){reward=evo;this.gear[evo]=7;this.events.add("evolve");if(this.pilot===12&&evo==="sundering")this.events.add("anakinReckoning");if(this.pilot===10&&evo==="lightning")this.events.add("quote:unlimited");this.shake=4;this.fx.push({k:"evolve",x:this.x,y:this.y,r:135,life:.72});this.notice=gear[evo][3]+" evolved"}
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
    scaleEnemy(e,active){
      if(Boolean(e.coopScaled)===active)return;
      const factor=active?2:.5;
      e.maxHp*=factor;e.hp*=factor;e.coopScaled=active;
    }
    scoreRow(owner){
      return this.scorecard[owner]??={kills:0,damage:0,bosses:0,revives:0,weapons:{}};
    }
    damage(e,n,a=0,push=0,weapon="",visualWeapon=weapon,owner=this.scoreOwner){
      if(this.coopActive&&!e.crate)this.scaleEnemy(e,true);
      if(e.hp<=0)return;
      const ownerPilot=Number(owner?.match(/^(?:P1|P2|ally)\/(\d+)$/)?.[1]);
      if(e.action==="shield"&&["bolt","caster","throw","remote"].includes(weapon)&&Math.cos(a+Math.PI-e.lock)>.35){
        if(this.fx.length<90)this.fx.push({k:"spark",x:e.x+Math.cos(e.lock)*e.r,y:e.y+Math.sin(e.lock)*e.r,r:9,a:e.lock,life:.18});return;
      }
      const fixedDamage=this.survivor&&weapon==="stasisBeam";
      if(fixedDamage)n=e.hp*.5;
      if(!fixedDamage&&this.shieldedGungan(e))n*=.30;
      const incoming=weapon||push?a:Math.atan2(e.y-this.y,e.x-this.x);
      if(!fixedDamage&&e.action==="exposed"&&(this.world!==3||Math.cos(incoming+Math.PI-e.lock)<.4))n*=1.5;
      if(!fixedDamage&&this.survivor&&!e.refID&&!e.crate&&n>0&&(this.gear[weapon]||this.wingmate?.gear[weapon]||["resonance","soresu","djemSo","flame"].includes(weapon)))n*=20;
      if(n>0&&!e.crate){
        const row=this.scoreRow(weapon==="trample"?"field":owner),dealt=Math.min(n,e.hp);
        row.damage+=dealt;if(e.reaper)row.reaperDamage=(row.reaperDamage||0)+dealt;
        const key=visualWeapon==="incendiary"?"remote":visualWeapon;
        if(key)row.weapons[key]=(row.weapons[key]||0)+dealt;
        if(n>=e.hp){row.kills++;if((e.remainingLives||1)===1&&(e.vader||e.mini!==undefined||e.rank===2||e.refID&&e.rank===1))row.bosses++}
      }
      e.hp-=n;
      if(n>0){e.hit=.12;if(e.hp>0&&!e.crate)e.lastHitAt=this.t}
      if(e.crate){if(e.hp<=0)this.breakCache(e);else this.events.add("hit");return}
      if(n>0)e.hitAngle=push||weapon?a:Math.atan2(e.y-this.y,e.x-this.x);
      if(n>0&&!(e.vader&&e.hp<=0)&&typeof Splatter!=="undefined")Splatter.hit(this,e,incoming,visualWeapon||weapon);
      if(n>0&&weapon!=="arc"&&this.fx.length<55){
        const recent=this.fx.find(f=>f.k==="damage"&&f.target===e.id&&f.life>.24);
        if(recent){recent.amount+=n;recent.heavy=recent.amount>=e.maxHp*.45}
        else this.fx.push({k:"damage",target:e.id,x:e.x+(e.id%3-1)*5,y:e.y-e.r-3,amount:n,heavy:n>=e.maxHp*.45,life:.46});
      }
      if(push){const force=push*(e.knockback??1)*(e.walker||e.aat||e.fambaa?1.4:e.rank===2?1.1:e.rank===1?4:8);e.kx=Math.cos(a)*force;e.ky=Math.sin(a)*force}
      if(n>0){
        this.events.add(this.survivor&&e.hp>0?"enemyHit":"impact");
        const heavyBossHit=(e.mini!==undefined||e.rank===2)&&n>=e.maxHp*.08;
        if(!e.ewok&&(heavyBossHit||(e.hp<=0&&(this.kills+1)%5===0)))this.events.add("enemy-"+(e.walker?"droid":e.boar?"beast":(e.voice||enemyVoices[sectorTheme(this.world)][e.rank===2?3:e.role])));
      }
      if(this.fx.length<90)this.fx.push({k:"spark",weapon:visualWeapon,ownerPilot:Number.isInteger(ownerPilot)?ownerPilot:undefined,evolved:this.gear[weapon]===(this.survivor?9:7),x:e.x,y:e.y,a:e.hitAngle||0,r:6+e.r*.5,heavy:n>=e.maxHp*.45,life:.18});
      if(e.hp<=0){
        this.walkerSound(e,"Destroy");
        if(e.frozen>this.t&&this.fx.length<110){this.fx.push({k:"shatter",x:e.x,y:e.y,a:e.phase,r:e.r*2,life:.32});this.events.add("shatter")}
        if(e.mini!==undefined||e.rank===2){
          this.fx.push({k:"rupture",x:e.x,y:e.y,r:e.r*3.3,a:incoming,life:.72});
          this.events.add("blast");this.shake=6;
        }
        const duel=e.vader&&[this.rescue,this.secondRescue].find(c=>c?.pilot===8&&c.state==="duel");
        if(duel){
          duel.state="rescued";this[duel===this.secondRescue?"secondAlly":"ally"]={x:e.x,y:e.y,pilot:8,until:this.t+60,fireAt:this.t};
          this.fx.push({k:"pulse",x:e.x,y:e.y,r:75,a:0,arc:Math.PI,life:.32});
          this.events.add("rescue");this.notice="Darth Vader unlocked · fighting alongside you for 60s";this.messageUntil=this.t+6;
        }
        this.kills++;
        if((this.pilot===8||this.pilot===10)&&!this.training&&this.t>=(this.killVoiceReadyAt??this.cackleReadyAt??0)&&this.random()<1/(this.pilot===8?2400:950)){
          this.events.add(this.pilot===8?"vaderBreath":"sidiousCackle");
          this.killVoiceReadyAt=this.t+(this.pilot===8?180:60);
        }
        if(this.survivor)this.rewardKill(e,weapon,owner);
        else{
        const bounty=e.rank?8:this.kills<=40?2:this.kills<=250?.5:.05;
        this.earnCredits(bounty,true);
        if(!this.training&&(e.mini!==undefined||this.kills%150===0))this.drops.push({kind:"credits",v:0,x:e.x-12,y:e.y+6});
        const hordeXP=this.level===2?1:this.world===6?.78:this.level===1?.85:this.level<5?.65:.54;
        const crystalScale=e.rank?1:.5*(e.horde?hordeXP:1);
        if(this.gear.luck&&this.random()<this.gear.luck*.12)this.drops.push({x:e.x+5,y:e.y-3,v:crystalScale});
        this.drops.push({x:e.x,y:e.y,v:e.rank?12:(e.walker?6:e.role===1?2:1)*crystalScale});
        if(this.hp<this.maxHp*.78&&this.t>=this.bactaAt&&(e.rank||this.kills%7===0)){
          this.drops.push({x:e.x-10,y:e.y+6,v:0,kind:"bacta"});this.bactaAt=this.t+10;
        }
        }
        if(e.rank===1&&!e.guard&&!e.siteGuard){
          const drop={x:e.x+10,y:e.y,v:-1};
          if(e.mini!==undefined){
            if(weapon==="thermal")this.events.add("quote:wilhelm");
            this.events.add("minibossDefeated");
            if(this.pilot===3&&!this.enemies.some(other=>other.mini===e.mini&&other.hp>0))this.events.add("areaSecure");
            const odds=this.chestOdds(e.mini),roll=this.random();
            drop.rewards=roll<odds.five?5:roll<odds.threeOrMore?3:1;
          }
          if(e.mini!==undefined&&e.chestLeader!==false&&!(this.rewardedWaves||[]).includes(e.mini)){
            (this.rewardedWaves??=[]).push(e.mini);this.drops.push(drop);
          }
          if(e.mini===undefined&&!this.survivor)this.events.add("elite");
          if(!this.training&&this.random()<.09)this.drops.push({kind:rareDrop(this.world,this.random),v:0,x:e.x-16,y:e.y});
          this.fx.push({k:"elite",x:e.x+10,y:e.y,r:36,life:.55});
        }
        if(this.world===6&&this.boss&&e.rank===2){this.maulDefeated=true;this.mode="won"}
        else if(this.world!==6&&this.boss&&(e.rank===2||e.mini!==undefined)&&!this.enemies.some(other=>(other.rank===2||other.mini!==undefined)&&other.hp>0))this.mode="won";
      }
    }
    cast(k,lv){
      if(k==="fault"){
        const reach=Math.min(this.areaLimit,this.areaRadius(140+lv*20)*(this.pilot===9&&this.walking?1.2:1)),width=(this.pilot===9?34:22)+lv*2;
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
      const cooldown=k==="well"?7.1:(k==="fault"&&this.pilot===9?2.4:3.6)-lv*.1;
      this.timer[k]=cooldown*(1-(this.gear.cell||0)*.08);
    }
    updateStrike(f,targets){
      const age=f.max-f.life,lanes=bomberLanes[f.k],vertical=f.k==="tiebomber";
      if(f.k==="gunship"){
        const focus=this.wingmate&&this.wingmate.scoreOwner===f.scoreOwner?this.wingmate:this;
        f.x=focus.x;f.y=focus.y;
        while(f.ticks<f.max*4&&age+.00001>=f.ticks*.25){
          const at=f.ticks++*.25;
          if(at===7)this.events.add("gunship");
          if(at===.5||at===7.5)this.events.add("gunshipBeam");
          for(let i=0;i<4;i++){
            const p=gunshipPass(f,at,i);if(!p?.firing)continue;
            const ax=p.x+p.dir*40,ay=p.y,dx=p.tx-ax,dy=p.ty-ay,len=dx*dx+dy*dy||1;
            for(const e of targets){
              if(e.hp<=0)continue;
              const ex=e.x+(e.bodyX||0)-f.x-ax,ey=e.y+(e.bodyY||0)-f.y-ay;
              const t=Math.max(0,Math.min(1,(ex*dx+ey*dy)/len));
              if(Math.hypot(ex-t*dx,ey-t*dy)<30+(e.bodyR||e.r))
                this.damage(e,800*(1+this.stageTime/600),Math.atan2(dy,dx),0,"gunship","gunship",f.scoreOwner);
            }
          }
        }
        return;
      }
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
            if(e.hp>0&&Math.hypot(dx,dy)<tieBomb.radius+e.r)this.damage(e,tieBomb.damage*(1+this.stageTime/600),Math.atan2(dy,dx),0,f.k,f.k,f.scoreOwner);
          }
          f.aimed=false;f.ticks++;
        }
        return;
      }
      if(f.k==="superlaser"){f.x=this.x;f.y=this.y}
      if(f.k==="seismic"&&age+.00001>=seismicSoundAt&&!f.sounded){this.events.add("seismic");f.sounded=true}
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
          if(hit)this.damage(e,(lanes?(vertical?tieBomb.damage:195):f.k==="seismic"?260:192)*(1+this.stageTime/600),Math.atan2(dy,dx),0,f.k,f.k,f.scoreOwner);
        }
        f.ticks++;
      }
    }
    updateFields(dt){
      if(!this.fields.length)return;
      const targets=this.enemies.concat(this.crates);
      for(const f of this.fields){
        f.life-=dt;
        if(f.k==="wristRocket"){
          if(f.life<=0){
            this.fx.push({k:"blast",rocket:true,evolved:f.evolved,x:f.tx,y:f.ty,r:f.r,life:.32});
            this.shake=Math.max(this.shake,f.evolved?3:2);this.events.add("rocketImpact");
            for(const e of targets){
              if(e.hp<=0)continue;
              const distance=Math.max(0,Math.hypot(e.x-f.tx,e.y-f.ty)-e.r);
              if(distance>=f.r)continue;
              const strength=Math.min(1,1.3-.8*distance/f.r);
              this.damage(e,f.damage*strength,Math.atan2(e.y-f.ty,e.x-f.tx),24*strength,"rockets","rockets",f.scoreOwner);
            }
          }
          continue;
        }
        if(f.k==="incendiary"){this.burnIncendiary(f,targets);continue}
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
    randomLightningBolt(x,y,damage,weapon,lastHit=null){
      const nearby=this.enemies.filter(e=>e.hp>0&&(e.x-this.x)**2+(e.y-this.y)**2<=260**2);
      const target=nearby.length?nearby[Math.floor(this.random()*nearby.length)]:lastHit;
      if(!target)return;
      this.fx.push({k:"reckoningBolt",x,y,tx:target.x,ty:target.y,life:.22});
      if(target.hp>0)this.damage(target,damage,Math.atan2(target.y-y,target.x-x),0,weapon,"lightning");
    }
    releaseGrip(e,damage,evolved,owner=this.scoreOwner){
      if(evolved)this.fx.push({k:"gripCollapse",x:e.x,y:e.y-5,r:Math.min(38,e.r+15),life:.32});
      this.damage(e,damage,Math.atan2(e.y-this.y,e.x-this.x),0,"choke","choke",owner);
    }
    grip(e,damage,hold,evolved,owner=this.scoreOwner){
      const duration=this.controlDuration(e,hold*(e.rank===2?.35:e.mini!==undefined?.45:1));
      if(!duration){this.releaseGrip(e,damage,evolved,owner);return}
      e.gripUntil=this.t+duration;e.gripDamage=damage;e.gripOwner=owner;e.evolvedGrip=evolved;e.dash=0;e.windup=0;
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
          foes.sort((a,b)=>{
            if(a.rank!==b.rank)return b.rank-a.rank;
            const woundedA=a.hp<a.maxHp,woundedB=b.hp<b.maxHp;
            if(woundedA!==woundedB)return woundedA?-1:1;
            return (woundedA?a.hp-b.hp:b.hp-a.hp)||a.id-b.id;
          });
          const damage=(50+lv*16)*rankPower(this.gear[k])*this.might;
          for(const e of foes.slice(0,lv===5?10:2+lv)){
            this.grip(e,damage,(.65+lv*.15)*this.sustain,lv===5);
          }
          if(lv===5)this.randomLightningBolt(this.x,this.y-5,damage*.70,k);
        }else{
          const nearest=foes.reduce((a,b)=>Math.hypot(a.x-this.x,a.y-this.y)<Math.hypot(b.x-this.x,b.y-this.y)?a:b);
          const angle=Math.atan2(nearest.y-this.y,nearest.x-this.x),dx=Math.cos(angle),dy=Math.sin(angle),width=(12+lv*2)*this.size;
          this.fx.push({k,x:this.x,y:this.y,r:radius,a:angle,width,evolved:lv===5,life:.32});
          for(const e of foes){
            const x=e.x-this.x,y=e.y-this.y,along=x*dx+y*dy;
            if(along>=(lv===5?-radius:-e.r)&&Math.abs(y*dx-x*dy)<=width+e.r)this.damage(e,(22+lv*10)*rankPower(this.gear[k])*this.might,along<0?angle+Math.PI:angle,15,k);
          }
        }
        this.timer[k]=(k==="choke"?2.45:1.55)*(1-lv*.055)*(1-(this.gear.cell||0)*.08);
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
      this.fx.push({k:"twins",ownerPilot:origin.pilot,x:origin.x,y:origin.y,a:angle,r:reach,crossing,evolved,ally:origin!==this,life:.32});
      this.events.add("fulcrumCut@"+origin.pilot);
      for(const e of targets){
        const dx=e.x-origin.x,dy=e.y-origin.y;
        const forward=dx*cos+dy*sin,depth=evolved?Math.abs(forward):forward;
        if(depth < -e.r||depth>reach+e.r)continue;
        const lateral=dy*cos-dx*sin,offset=(depth-crossing)*.38;
        for(const side of [-1,1]){
          if(e.hp>0&&Math.abs(lateral-side*offset)<=10+e.r)
            this.damage(e,damage,Math.atan2(dy,dx),6,"twins","twins",origin===this?this.scoreOwner:"ally/"+origin.pilot);
        }
      }
    }
    startRotors(angle,reach,damage,evolved,owner=this){
      this.fields.push({k:"rotors",ownerPilot:owner.pilot,ally:owner!==this,allyPilot:owner!==this?owner.pilot:undefined,x:owner.x,y:owner.y,a:angle,r:reach,damage,evolved,life:.56,max:.56,ticks:0});
      this.events.add("rotorSweep@"+owner.pilot);
    }
    updateRotors(f,targets){
      const owner=f.ally?(f.allyPilot===undefined?this.secondAlly:[this.ally,this.secondAlly].find(a=>a?.pilot===f.allyPilot)):this;
      if(!owner){f.life=0;return}
      f.x=owner.x;f.y=owner.y;
      const c=Math.cos(f.a),s=Math.sin(f.a),r=f.r;
      while(f.ticks<2&&f.max-f.life>=f.ticks*.28){
        for(const e of targets){
          if(e.hp<=0)continue;
          const dx=e.x-f.x,dy=e.y-f.y,forward=dx*c+dy*s,lateral=dy*c-dx*s;
          const depth=f.evolved?Math.abs(forward):forward;
          if((depth-r*.48)**2+(Math.abs(lateral)-r*.32)**2<(r*.58+e.r)**2){
            this.damage(e,f.damage,Math.atan2(dy,dx),0,"rotors","rotors",f.ally?"ally/"+owner.pilot:this.scoreOwner);
            if(this.pilot===11&&!f.ally&&e.mini!==undefined&&e.hp<=0)f.cough=true;
          }
        }
        f.ticks++;
      }
      if(f.cough&&(f.life<=0||this.mode==="won"))this.events.add("grievousCough");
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
        this.fx.push({k:"lightning",x:this.x,y:this.y-5,tx:target.x,ty:target.y-4,charge,evolved:lv===5,side:i,tick:channel.ticks,life:.2});
        this.damage(target,lightningPulseDamage(rank)*this.might*(1+charge*.2),angle,0,"lightning");
      }
      if(!channel.ticks&&!locks.length){this.timer.lightning=.12;return}
      channel.locks=locks;channel.ticks++;
      const finished=channel.ticks>=(lv>=3?5:4)||!locks.length;
      this.lightningChannel=finished?null:channel;
      const recovery=locks.length?1.14:.45;
      this.timer.lightning=finished?recovery*(1-(this.gear.cell||0)*.08):.15;
    }
    staffStrike(rank,pivot=false){
      const lv=combatTier(rank),reach=this.areaRadius((78+lv*9)*(pivot?1.08:1)),a=this.facing,ax=Math.cos(a),ay=Math.sin(a);
      const damage=(30+lv*5)*rankPower(rank)*this.might*(pivot?1.18:1);
      let hit=false;
      for(const e of this.enemies.concat(this.crates)){
        if(e.hp<=0)continue;
        const dx=e.x-this.x,dy=e.y-this.y,along=dx*ax+dy*ay;
        if(Math.hypot(dx,dy)>reach+e.r||!pivot&&Math.abs(dy*ax-dx*ay)>20+lv*2+e.r)continue;
        const rupture=e.brandUntil>this.t&&(pivot||along<0);
        this.damage(e,damage*(rupture?2:1),Math.atan2(dy,dx),0,"staff");
        if(rupture){
          e.brandUntil=0;
          if(rank===7&&this.fx.length<80)this.fx.push({k:"staffRupture",ownerPilot:this.pilot,x:e.x,y:e.y,a:Math.atan2(dy,dx),r:Math.min(24,e.r+8),life:.23});
        }
        else if(!pivot&&along>=0)e.brandUntil=this.t+3+lv*.35;
        hit=true;
      }
      if(hit||pivot){this.fx.push({k:"staff",ownerPilot:this.pilot,x:this.x,y:this.y,r:reach,a,pivot,evolved:rank===7,life:pivot?.43:.32});this.events.add(pivot?"staffPivot":"staff")}
      if(!pivot)this.timer.staff=hit?.80*(1-lv*.045)*(1-(this.gear.cell||0)*.08):.12;
    }
    throwIncendiary(rank){
      const dx=Math.cos(this.facing),dy=Math.sin(this.facing);
      const count=(rank>=3?2:1)+this.extraShots,patches=[];
      this.grenadeSide=-(this.grenadeSide||-1);
      for(let i=0;i<count;i++){
        const forward=92+Math.floor(i/2)*44;
        const side=(i%2?-1:1)*this.grenadeSide*(count===1?36:66);
        const p={x:this.x+dx*forward-dy*side,y:this.y+dy*forward+dx*side};
        if(this.world===5)this.resolveTerrain(p,5);
        patches.push({x:p.x-this.x,y:p.y-this.y});
      }
      const flight=.48/this.speed,burn=(rank===1?3:rank<6?3.6:4)*this.sustain;
      const life=flight+burn;
      this.fields.push({k:"incendiary",x:this.x,y:this.y,patches,r:this.areaRadius(40+combatTier(rank)*4),
        flight,life,max:life,link:rank===7?2*this.sustain:0,width:this.areaRadius(16),
        damage:(6+2*combatTier(rank))*rankPower(rank)*this.might});
      this.timer.remote=(3.95-(rank-1)*.09)*(1-(this.gear.cell||0)*.08);
    }
    burnIncendiary(f,targets){
      const age=f.max-f.life;
      if(age<f.flight||f.life<=0)return;
      if(this.t+1e-8<(f.nextBurnAt||0))return;
      f.nextBurnAt=this.t+.5;
      const [a,b]=f.patches,linked=b&&age-f.flight<f.link;
      for(const e of targets){
        if(e.hp<=0||this.t+1e-8<(e.nextBurnHit||0))continue;
        const x=e.x-f.x,y=e.y-f.y;
        let hit=f.patches.some(p=>(x-p.x)**2+(y-p.y)**2<=(f.r+e.r)**2);
        if(!hit&&linked){
          const dx=b.x-a.x,dy=b.y-a.y;
          const u=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
          hit=(x-a.x-u*dx)**2+(y-a.y-u*dy)**2<=(f.width+e.r)**2;
        }
        if(hit){e.nextBurnHit=f.nextBurnAt;this.damage(e,f.damage,Math.atan2(y,x),0,"incendiary")}
      }
    }
    wristRockets(rank){
      const tier=combatTier(rank),r=this.areaRadius(46+tier*6);
      const bins=new Map();
      let bounty,bountyDistance=Infinity;
      for(const e of this.enemies){
        const distance=Math.hypot(e.x-this.x,e.y-this.y);
        if(e.hp<=0||distance>440)continue;
        if(rank===7&&e.rank>0&&(!bounty||e.rank>bounty.rank||(e.rank===bounty.rank&&distance<bountyDistance))){
          bounty=e;bountyDistance=distance;
        }
        const key=Math.floor(e.x/75)+","+Math.floor(e.y/75);
        let b=bins.get(key);
        if(!b){b={x:0,y:0,n:0};bins.set(key,b)}
        b.n++;b.x+=e.x;b.y+=e.y;
      }
      const groups=[...bins.values()];
      for(const b of groups){b.x/=b.n;b.y/=b.n}
      groups.sort((a,b)=>b.n-a.n||Math.hypot(a.x-this.x,a.y-this.y)-Math.hypot(b.x-this.x,b.y-this.y));
      if(!groups.length){this.timer.rockets=.15;return}
      const chosen=bounty?[bounty]:[];
      for(const group of groups){
        if(chosen.some(p=>Math.hypot(p.x-group.x,p.y-group.y)<r*1.25))continue;
        chosen.push(group);if(chosen.length===(rank===7?3:1))break;
      }
      for(const [i,p] of chosen.entries()){
        this.launchRocket(this,p,r,(66+tier*13)*rankPower(rank)*this.might,i*.19,rank===7);
      }
      this.timer.rockets=(1.48-tier*.065)*(1-(this.gear.cell||0)*.08);
    }
    launchRocket(source,target,r,damage,delay,evolved){
      const flight=.32+Math.min(.16,Math.hypot(target.x-source.x,target.y-source.y)/2200);
      this.fields.push({k:"wristRocket",scoreOwner:source===this?this.scoreOwner:"ally/"+source.pilot,x:source.x,y:source.y-6,tx:target.x,ty:target.y,r,flight,life:delay+flight,max:delay+flight,damage,evolved});
      this.events.add("rocketLaunch");
    }
    fire(k,rank){
      if(k==="rockets"){this.wristRockets(rank);return}
      if(k==="remote"){this.throwIncendiary(rank);return}
      if(k==="staff"){this.staffStrike(rank);return}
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
      if(k==="sundering"){
        const reach=this.areaRadius(94+lv*12),width=.60+lv*.045+(evolved?.18:0);
        if(dist>reach+near.r){this.timer[k]=.10;return}
        let hits=0,lastHit=null;
        for(const e of targets){
          const dx=e.x-this.x,dy=e.y-this.y;
          if(e.hp<=0||Math.hypot(dx,dy)>reach+e.r)continue;
          const relative=Math.atan2(dy,dx)-this.facing;
          for(const side of [-1,1])if(e.hp>0&&Math.cos(relative-side*.33)>=Math.cos(width)){
            if(!e.crate)lastHit=e;
            this.damage(e,dividedBladeDamage(rank)*this.might,this.facing,3,k);hits++;
          }
        }
        if(!hits){this.timer[k]=.10;return}
        this.fx.push({k,ownerPilot:this.pilot,x:this.x,y:this.y,a:this.facing,r:reach,width,evolved,life:.32});
        if(evolved)this.randomLightningBolt(this.x+Math.cos(this.facing)*reach*.65,this.y+Math.sin(this.facing)*reach*.65,dividedBladeDamage(rank)*this.might,k,lastHit);
      }else if(k==="rotors"){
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
        for(let i=0;target&&i<2+lv+this.extraShots;i++){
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
            if(duration)this.freezeEnemy(e,Math.max(e.frozen||0,this.t+duration));
          }
        }
        if(drain&&evolved&&hits)this.hp=Math.min(this.maxHp,this.hp+Math.min(3,hits));
      }else if(k==="saber"||k==="pulse"){
        const pulse=k==="pulse",r=this.areaRadius((pulse?116:100)+(lv-1)*24+(evolved?50:0)),arc=pulse||evolved?Math.PI:1.85+(lv-1)*.22;
        if(dist>r+12)return;
        this.fx.push({k,ownerPilot:k==="saber"?this.pilot:undefined,x:this.x,y:this.y,a,r,arc,evolved,life:.32});if(pulse)this.shake=2;
        const killsBefore=this.kills;
        for(const e of targets){
          const b=Math.atan2(e.y-this.y,e.x-this.x);
          if(Math.hypot(e.x-this.x,e.y-this.y)<r+e.r&&Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))<=arc){
            this.damage(e,(pulse?17+lv*4:18+lv*6)*power,b,pulse?29:9,k);
          }
        }
        if(pulse&&this.pilot===2&&this.kills-killsBefore>=8&&this.t>=(this.pulseYellAt||0)){
          this.events.add("yodaYell");this.pulseYellAt=this.t+45;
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
          const volley=k==="throw"?{ownerPilot:this.pilot}:{};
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
            pierce:k==="remote"||k==="throw"?Infinity:k==="caster"?(evolved?4:2):k==="bolt"?1+Number(lv>=2)+Number(this.pilot===3):1,hit:new Set(),evolved});
        }
        if(k==="bolt"||k==="caster")this.fx.push({k:"muzzle",weapon:k,x:this.x,y:this.y,a,r:18,life:.14});
      }
      if(k!=="thermal"&&k!=="remote"&&k!=="twins")this.events.add(k);
      this.timer[k]=({sundering:.92,rotors:evolved?1.38:1.12,twins:.84,saber:.94,pulse:1.55,bolt:.64,throw:1.02,thermal:2.15,caster:1.25,remote:3.1,arc:1.65,cryo:1.75,siphon:.88}[k])*(1-lv*.06)*(1-(this.gear.cell||0)*.08)*(this.pilot===2?.85:this.pilot===5&&k==="thermal"?.8:1);
    }
    advanceWeapons(dt){
      for(const [k,lv] of Object.entries(this.gear)){if(gear[k].length!==4)continue;
        if(k==="echo"){this.updateSquad(dt,lv);continue}
        if(k==="throw"&&this.pilot===1&&this.saberAway){this.timer[k]=Math.max(0,(this.timer[k]||0)-dt);continue}
        this.timer[k]=(this.timer[k]||0)-dt;if(this.timer[k]<=0)this.fire(k,lv)}
      this.advanceShots(dt);
    }
    advanceShots(dt){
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
              this.damage(e,s.damage*(overlap?.45:1),Math.atan2(dy,dx),48,"thermal","thermal",s.scoreOwner);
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
          s.hit.add(e.id);s.pierce--;this.damage(e,damage,s.k==="remote"?Math.atan2(e.y-s.y,e.x-s.x):Math.atan2(s.vy,s.vx),s.k==="caster"?23:0,s.k,s.squadShot?"echo":s.k,s.scoreOwner);
          if(this.pilot===6&&s.k==="caster"&&e.hp<=0&&e.mini!==undefined&&!s.roared){
            s.roared=true;this.events.add("chewieRoar");
          }
        }
      }
      this.shots=this.shots.filter(s=>s.life>0&&(s.pierce>0||s.k==="throw"&&s.evolved));
    }
    moveOperative(dt,mx,my,wingmate=false){
      this.x+=this.kx*dt;this.y+=this.ky*dt;const drag=Math.exp(-9*dt);this.kx*=drag;this.ky*=drag;
      if(this.downed)return;
      if(this.survivor)this.recover(this.stats.regen*dt);
      else if(this.t>=(this.regenAt||0))this.hp=Math.min(this.maxHp,this.hp+((this.gear.bacta||0)*.7+(this.gear.crest||0)*.3)*dt);
      this.inv=Math.max(0,this.inv-dt);
      const patch=this.onPatch(),mag=Math.hypot(mx,my);
      if(!this.survivor&&patch&&this.world===4&&!this.training&&this.t>=this.nextBurn&&this.inv<=0){
        this.nextBurn=this.t+.6;
        this.hp=Math.max(0,this.hp-Math.max(1,3*(this.pilot===3?.78:1)-(this.gear.plating||0)*2));
        this.hurtGlow=.32;
        this.checkSurvival();if(this.downed||this.mode==="lost")return;
      }
      const footX=this.x,footY=this.y,previousFacing=this.facing;
      if(mag){const s=(this.survivor?150*this.stats.moveSpeed*this.stage.mods.PlayerPxSpeed:pilots[this.pilot].speed*(patch?sectors[sectorTheme(this.world)].pace:1)*(1+(this.perks?.stride||0)*.05+(this.gear.boots||0)*.12-(this.gear.badge||0)*.05))*dt/Math.max(1,mag);this.x+=mx*s;this.y+=my*s;this.facing=Math.atan2(my,mx)}
      this.resolveTerrain(this,10);this.updateRegion();
      if(!wingmate)this.updateLandmark(mx,my,dt);
      const travelled=mag?Math.max(0,((this.x-footX)*mx+(this.y-footY)*my)/mag):0;
      this.walking=travelled>.02;
      if(!this.survivor&&this.gear.staff===7&&this.walking){
        if(Math.cos(this.facing-previousFacing)<-.5){
          if(this.staffTravel>=46&&this.t>=(this.pivotReady||0)){this.staffStrike(7,true);this.pivotReady=this.t+1}
          this.staffTravel=0;
        }
        this.staffTravel=(this.staffTravel||0)+travelled;
      }
      if(this.pilot===12)this.facing=this.walking?Math.atan2(this.y-footY,this.x-footX):previousFacing;
      if(this.walking&&patch&&this.world===0&&!this.crossedDune){
        this.crossedDune=true;this.events.add("quote:sand");
      }
      advanceGait(this,dt,travelled,strideLength(this.pilot));
      if(this.walking&&Math.abs(mx)>.08)this.walkLeft=mx<0;
    }
    get pickupRange(){return this.survivor?(150/.825)*.30*(1+this.stats.magnet):(73+(this.perks?.pull||0)*16+(this.gear.magnet||0)*32)*(this.pilot===1?1.45:1)}
    step(dt,mx=0,my=0,clockOverflow=0){
      if(this.mode!=="play"||!Number.isFinite(dt)||dt<=0)return;
      const previousTime=this.stageTime;
      if(clockOverflow)this.stageOffset=(this.stageOffset||0)+clockOverflow*(this.fast?2:1);
      this.t+=dt;
      if(this.survivor)this.tickCreditRush(dt);
      this.hurtGlow=Math.max(0,this.hurtGlow-dt);this.shake=Math.max(0,this.shake-16*dt);
      const podracingAt=12;
      if(this.world===6&&!this.training&&previousTime<podracingAt&&this.stageTime>=podracingAt)this.events.add("nabooPodracing");
      if(this.downed&&this.wingmate){this.x=this.wingmate.x;this.y=this.wingmate.y;this.updateRegion()}
      else this.moveOperative(dt,mx,my);
      if(this.mode==="lost")return;
      const drag=Math.exp(-9*dt);
      for(const crate of this.crates){
        if(crate.hit>0)crate.hit=Math.max(0,crate.hit-dt);
        if(crate.hp>0&&(crate.x-this.x)**2+(crate.y-this.y)**2<=(crate.r+10)**2)this.damage(crate,crate.hp);
      }
      while(this.phaseIndex+1<phases.length&&this.stageTime>=this.phaseAt(this.phaseIndex+1)){
        this.phaseIndex++;this.waveNumber=0;
      }
      const phase=sectorPhases[sectorTheme(this.world)][this.phaseIndex];
      if(this.survivor)this.director(this.stageTime-previousTime);
      else if(!(this.world===6&&this.boss)&&this.t>=this.spawnAt&&this.enemies.length<swarmLimit){
        const intercept=this.swarm(phase);
        const regroup=intercept?2.6:this.waveNumber%8===0?1.9:1;
        this.spawnAt=this.t+(phase.interval-this.world*.04)*regroup*(this.boss?2:1)/this.threat;
      }
      if(!this.survivor&&!(this.world===6&&this.boss)&&this.combatTime>=this.nextElite&&this.stageTime<duration){for(let i=0;i<(this.world===1?1:2);i++)this.spawn(this.world===6?i:1,1);this.nextElite=120+180*(1+Math.floor((this.combatTime-120)/180))}
      if(this.world===6&&!this.training&&!this.boss&&!this.maulDefeated){
        if(Math.hypot(this.x-1920,this.y)<=225){
          this.boss=true;this.hazards=[];this.fambaaShield=null;this.spawn(2,2);const maul=this.enemies.at(-1);maul.x=1920;maul.y=0;maul.speed=140*this.enemyPace;maul.hp=maul.maxHp=39000*this.threat*(this.survivor?this.enemyHealthMultiplier:1);this.notice="Duel of the Fates · Darth Maul";this.messageUntil=this.t+4;this.events.add("maulIgnition");
        }
      }

      if(!this.survivor&&this.world!==6&&!this.training&&this.stageTime>=duration&&!this.boss){for(let i=0;i<(this.world===5?1:2);i++)this.spawn(2,2);this.boss=true;this.notice=worlds[this.world][2]+" inbound";this.messageUntil=this.t+5}
      const milestone=miniTimes.findIndex(t=>previousTime<t&&this.stageTime>=t);
      if(!this.survivor&&!(this.world===6&&this.boss)&&!this.training&&milestone>=0&&milestone<minibosses[this.world].length){for(let i=0;i<(this.world===5?1:2);i++)this.spawnMiniboss(milestone,i===0)}
      if(!this.survivor&&!this.training&&Math.floor(previousTime/30)<Math.floor(this.stageTime/30)&&this.stageTime<=duration)this.earnCredits(18);
      this.updateRescue();if(this.secondRescue)this.updateRescue(this.secondRescue);if(!this.training)this.updateSupport(dt);this.updateFields(dt);
      if(this.mode==="won")return;
      for(const e of this.enemies){
        if(e.hp<=0)continue;
        e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=drag;e.ky*=drag;
        let dx=this.x-e.x,dy=this.y-e.y,d=Math.hypot(dx,dy)||1;
        const mate=this.wingmate;
        if(mate)this.scaleEnemy(e,true);
        let target=this;
        if(mate&&!mate.downed&&(!e.rank||e.archiveKeeper)&&!e.guard&&!e.skirmisher&&(this.downed||Math.hypot(mate.x-e.x,mate.y-e.y)<d)){
          target=mate;
          dx=mate.x-e.x;dy=mate.y-e.y;d=Math.hypot(dx,dy)||1;
        }
        if(this.world!==6&&e.rank===2&&e.hp<=e.maxHp*.5){
          if(!e.enraged){e.enraged=true;e.volleyAt=this.t+1;this.notice="Boss enraged · radial volley incoming";this.messageUntil=this.t+4;this.events.add("roar")}
          if(this.t>=e.volleyAt){
            e.volleyAt=this.t+4;
            const saber=e.saberColor??(this.world===4&&e.rank===2?"#ff3b30":null);
            for(let i=0;i<8;i++){const a=i*tau/8+e.phase;const shot={k:"bolt",shooter:e.id,x:e.x,y:e.y,vx:190*Math.cos(a),vy:190*Math.sin(a),age:0,limit:2.4,wait:.65,heavy:true,tint:"#ff654d"};if(saber)shot.saber=saber;this.hazards.push(shot)}
          }
        }
        if(Math.abs(dx)>1)e.facingLeft=dx<0;
        if(e.gripDamage){
          if(e.gripUntil>this.t){e.hit=Math.max(0,e.hit-dt);continue}
          const damage=e.gripDamage;e.gripDamage=0;this.releaseGrip(e,damage,e.evolvedGrip,e.gripOwner);
          if(e.hp<=0)continue;
        }
        const camp=e.guard&&(e.guardPilot!==undefined&&this.secondRescue?.pilot===e.guardPilot?this.secondRescue:this.rescue);
        if(camp&&(d>360||Math.hypot(e.x-camp.x,e.y-camp.y)>235)){
          e.strikeAt=0;const rx=camp.x-e.x,ry=camp.y-e.y,len=Math.hypot(rx,ry);
          if(len>25){if(Math.abs(rx)>1)e.facingLeft=rx<0;const move=Math.min(len,e.speed*dt);e.x+=rx/len*move;e.y+=ry/len*move;this.resolveTerrain(e,e.r*.7)}
          continue;
        }
        const guardX=landmarks[sectorTheme(this.world)].x-(this.world===6?360:0);
        if(e.siteGuard&&(d>360||Math.hypot(e.x-guardX,e.y-landmarks[sectorTheme(this.world)].y)>220)){
          e.action=null;const dx=guardX-e.x,dy=landmarks[sectorTheme(this.world)].y-e.y,len=Math.hypot(dx,dy);
          if(len>25){if(Math.abs(dx)>1)e.facingLeft=dx<0;e.x+=dx/len*e.speed*dt;e.y+=dy/len*e.speed*dt;this.resolveTerrain(e,e.r*.7)}
          continue;
        }
        if(this.world===6&&this.boss&&!e.skirmisher&&e.rank!==2)continue;
        if(d>this.recycleAt&&this.world===6&&this.boss)continue;
        if(d>this.recycleAt&&(e.rank||!e.refID||e.departAt)&&!e.stayOnCourse){if(e.marchUntil){e.rallyX=this.x;e.rallyY=this.y}e.action=null;e.route=null;const pos=this.entryPoint(this.random()*tau,540,e.r);e.x=pos.x;e.y=pos.y;continue}
        if(e.frozen>this.t){if(e.stayOnCourse&&e.departAt&&this.t>=e.departAt)e.hp=0;e.hit=Math.max(0,e.hit-dt);continue}
        const startX=e.x,startY=e.y;
        if(this.world===5&&this.crossStationBridge(e,d,dt)){e.hit=Math.max(0,e.hit-dt);continue}
        if(e.action){this.encounterMove(e,dx,dy,d,dt)}else if(e.route?.length&&d>75){
          const next=e.route[0],rx=next.x-e.x,ry=next.y-e.y,len=Math.hypot(rx,ry),move=Math.min(len,e.speed*dt);
          e.x+=rx/(len||1)*move;e.y+=ry/(len||1)*move;
          if(move>=len)e.route.shift();
        }else if(e.mini!==undefined)this.miniMove(e,dx,dy,d,dt);
        else this.advanceEnemy(e,dx,dy,d,dt,target);e.hit=Math.max(0,e.hit-dt);
        const blocked=this.resolveTerrain(e,e.r*.7);
        if(this.walkerKind(e))this.walkerStep(e,Math.hypot(e.x-startX,e.y-startY));
        if(e.action&&Number.isFinite(e.lock))e.facingLeft=Math.cos(e.lock)<0;
        else if(Math.abs(e.x-startX)>.01)e.facingLeft=e.x<startX;
        if(blocked&&this.world<5&&!e.action&&(e.walker||e.rank===2||e.mini!==undefined)&&d>75&&this.t>=(e.pathAt||0)){
          e.route=this.bossDetour(e);e.pathAt=this.t+.6;e.windup=0;e.dash=0;
        }
        if(!e.refID&&!e.vader&&!(this.world===6&&e.rank===2)){
          const reach=e.r+11;
          const bx=e.x,by=e.y,px=this.x-bx,py=this.y-by;
          const hitPlayer=px*px+py*py<reach*reach;
          const hitMate=mate&&(mate.x-bx)**2+(mate.y-by)**2<reach*reach;
          if((hitPlayer||hitMate)&&!e.harmless){
            const heavy=e.rank>0||e.dash>0||(this.world===1&&e.role===1&&e.rush>0);
            const contact=e.contact??((e.rank===2?25:e.rank?17:9)+(this.world===6?1:this.world));
            let crowdDamage=.88;
            if(this.world===1||this.combatTime<120)crowdDamage=.78;
            if(this.world===6)crowdDamage=1;
            const amount=e.horde&&!heavy?contact*crowdDamage:contact;
            if(hitPlayer)this.hurt(amount,Math.atan2(py,px),heavy,false,undefined,e);
            if(hitMate)mate.hurt(amount,Math.atan2(mate.y-e.y,mate.x-e.x),heavy,false,undefined,e);
          }
        }
        if(this.mode==="lost")return;
      }
      if(this.survivor){this.resolveSurvivorContacts();if(this.mode==="lost")return}
      this.advanceHazards(dt);if(this.mode!=="play")return;
      if(!this.downed)this.advanceWeapons(dt);
      this.enemies=this.enemies.filter(e=>e.hp>0);
      for(const f of this.fx)f.life-=dt;this.fx=this.fx.filter(f=>f.life>0);
      for(const g of this.drops){
        if(g.wake>this.t)continue;
        const mate=this.wingmate;
        const collector=this.downed?mate:mate&&!mate.downed&&Math.hypot(mate.x-g.x,mate.y-g.y)<Math.hypot(this.x-g.x,this.y-g.y)?mate:this;
        const reach=collector.pickupRange;
        if(!this.survivor&&g.kind==="bacta"&&collector.hp>=collector.maxHp){g.pull=false;continue}
        const dx=collector.x-g.x,dy=collector.y-g.y;
        if(!g.pull&&(Math.abs(dx)>=reach||Math.abs(dy)>=reach))continue;
        const d=Math.hypot(dx,dy);
        if(d<reach&&!g.guarded)g.pull=true;
        if(g.pull){
          g.speed=Math.min(600,(g.speed||135)+dt*1150);
          const p=Math.min(1,dt*g.speed/(d||1));g.x+=(collector.x-g.x)*p;g.y+=(collector.y-g.y)*p;
        }
        if((g.collectRadius?d<=g.collectRadius:d<18)&&!(g.guarded&&collector.walking)){
          if(this.survivor&&g.kind&&!["xp","fieldUpgrade","relic","codeCylinder","doctrine"].includes(g.kind)){
            const finds=collector.supplyFinds??={};
            finds[g.kind]=(finds[g.kind]||0)+1;
          }
          if(this.survivor&&g.kind==="relic")this.takeRelic(g.relic);
          else if(this.survivor&&g.kind==="doctrine")this.takeDoctrine(g.doctrine);
          else if(this.survivor&&g.kind==="codeCylinder")this.advanceMaraTrail(g);
          else if(this.survivor&&g.kind==="fieldUpgrade"){collector.takeFieldItem(g.id,this);if(g.maraKey)this.advanceMaraTrail(g);this.events.add("supply")}
          else if(this.survivor&&g.kind==="credits")this.collectCoin(g,collector);
          else if(this.survivor&&["clover","flame","creditRush"].includes(g.kind)){this.takeCommon(g.kind,collector)}
          else if(g.kind==="fieldUpgrade"){
            const id=this.canUpgrade(g.id)?g.id:Object.keys(this.gear).find(k=>!partners[k]&&this.canUpgrade(k));
            if(id){this.upgrade(id);this.notice=gear[id][0]+" · rank "+this.gear[id]}
            else this.notice="+"+this.earnCredits(50)+" Galactic Credits";
            this.messageUntil=this.t+3;this.events.add("supply");
          }else if(g.kind==="bacta")collector.collectBacta();
          else if(g.kind&&g.kind!=="xp")this.takeSupply(g.kind,collector.scoreOwner);
          else if(g.v<0)this.openChest(g.rewards||1,!!g.rewards,g.prizeTypes??g.canEvolve??true);
          else this.collectXP(g.v);
          g.gone=true;
        }
      }
      this.drops=this.drops.filter(g=>!g.gone);
      if(!this.survivor&&this.drops.length>180&&this.t>=(this.packAt||0)){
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
  return {strideLength,advanceGait,relicNames,sectorTheme,rareSupplies,rareDrop,gunshipPass,bomberLanes,bomberPosition,seismicRadius,seismicFlashAt,seismicBlastAt,dividedBladeDamage,combatTier,lightningPulseDamage,forcePushDamage,startingBladeBonus,rankPower,pilots,worlds,minibosses,sectorGlows,landmarks,tactics,sectors,slotLimit,partners,stationSpacing,stationDeck,stationBridge,cellSize,gear,ranks,Run,duration,phases,sectorPhases};
})();
const survivorRules=typeof module!=="undefined"?require("./survivor.js")(Galaxy,require("./survivor-data.js")):createSurvivorRules(Galaxy,SurvivorData);
Object.assign(Galaxy,survivorRules);
if(typeof module!=="undefined")module.exports=Galaxy;
