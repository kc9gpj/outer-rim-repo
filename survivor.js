function createSurvivorRules(Galaxy,data){
  const tau=Math.PI*2,baseSpeed=150,flameHalfWidth=52,flameReach=flameHalfWidth*7;
  const DoctrineRef=typeof Doctrine!=="undefined"?Doctrine:null;
  const {equipment,weaponIDs,passiveIDs}=data;
  const byPassive=Object.fromEntries(Object.entries(passiveIDs).map(([id,key])=>[key,id]));
  const byWeapon=Object.fromEntries(Object.entries(weaponIDs).map(([id,key])=>[key,id]));
  function evolvedWeapon(id,rank){return !!weaponIDs[id]&&(rank===9||id==="flechettes"||id==="plasmaDarts"||id==="handBlades")}
  function saberColor(e){
    if(e.mara)return "#d986ff";
    if(e.vader)return "#ff2828";
    if(e.reaper)return "#ff3b30";
    if(e.species==="dark acolyte")return "#ff4a3e";
    if(e.refID==="DIRECTER"||e.species==="the Son"||e.species==="The Son")return "#ff4956";
    if(["Ancient Sith","Ancient Sith sentinel","Dark Jedi"].includes(e.species))return "#ff4956";
    return null;
  }
  function starter(pilot){return byWeapon[data.characters[data.pilotIDs[pilot]][0].startingWeapon]}
  const startingDraft=["saber","bolt","twins","rotors","choke","remote","lens","plating"];
  const referenceBossRadius=17;
  const slotCount=6,worldUnits=baseSpeed/.825,singleCast=new Set(["pulse","fault","mind","stasisBeam"]);
  const stageBounds={
    11:{halfCols:9,halfRows:6},
    12:{halfCols:Infinity,halfRows:2},
    13:{halfCols:9,halfRows:6}
  };
  function neighborhood(values,size){
    const near=new Uint16Array(size*size);
    for(let v=0;v<size;v++)for(let u=0;u<size;u++){
      let any=0;
      for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++)
        if(values[((u+du+size)%size)+(((v+dv+size)%size)*size)])any|=1<<(du+1+(dv+1)*3);
      near[u+(v*size)]=any;
    }
    return near;
  }
  const stageFields={};
  for(const world of [7,8,9]){
    const table=new Uint8Array(256);
    for(let v=0;v<16;v++)for(let u=0;u<16;u++)
      table[u+(v<<4)]=world===9?u>=6&&u<=7&&v>=4&&v<=6?1:0:world===7?u>=6&&u<=8&&v>=8&&v<=9?1:0:u>=5&&u<=7&&v>=9&&v<=12?1:0;
    const start=(data.collisionMaps[data.stageIDs[world]]||data.collisionMaps.FOREST).start;
    stageFields[world]={values:table,near:neighborhood(table,16),mask:15,shift:4,ox:Math.floor(start[0]),oy:Math.floor(start[1]),periodic:true};
  }
  const terrainFields={};
  for(const name of Object.keys(data.collisionMaps)){
    const rows=data.collisionMaps[name].rows,values=new Uint8Array(4096);
    for(let row=0;row<64;row++){const line=rows[row];for(let col=0;col<64;col++)values[col+(row<<6)]=line.charCodeAt(col)-48}
    terrainFields[name]={values,near:neighborhood(values,64)};
  }
  for(const world of [0,1,2,3,4,5,6,14]){
    const field=terrainFields[data.stageIDs[world]]||terrainFields.FOREST;
    stageFields[world]={values:field.values,near:field.near,mask:63,shift:6,ox:0,oy:0};
  }
  const sinkingStart=(data.collisionMaps[data.stageIDs[10]]||data.collisionMaps.FOREST).start;
  stageFields[10]={sinking:true,ox:Math.floor(sinkingStart[0]),oy:Math.floor(sinkingStart[1])};
  const referencePixelsHigh=684*.666875;
  function visibleHeight(aspect){
    const pixels=2*Math.round(referencePixelsHigh*Math.max(1,1.6/aspect)/2);
    return pixels*worldUnits/100;
  }
  const survivorViewHeight=visibleHeight(1.6);
  function survivorViewScale(width,height){return height/visibleHeight(width/height)}
  const shotSpeed={rotors:2,twins:2,caster:1.1,rockets:.8};
  const shotRadius={rotors:12,throw:12,rockets:12,choke:8,caster:8,bolt:8,twins:8};
  const equipmentText={
    stasisBeam:"Freeze enemies along a rotating Force ray. Complete the twelve-direction cycle to repeat.",
    darts:"Fire a burst of saberdarts at random foes.",flechettes:"Fire longer, piercing flechette salvos.",plasmaDarts:"Salvos leave burning plasma at the end of their flight.",
    dl44:"Fire red bolts along all four diagonals.",holdout:"Fire blue bolts up, down, left and right.",
    mind:"Clear the screen. Luck and ranks help preserve XP.",disc:"Bounce a flechette canister between enemies.",handBlades:"Throw six violet blades in rapid succession.",
    booma:"Bounce a pressurized canister through enemies. It may vent dioxis at the end of its flight.",goldWing:"Bombard a clockwise target zone.",redWing:"Bombard a counterclockwise target zone.",airWing:"Bombard two target zones that circle in opposite directions.",
    saber:"Slash to the side you face. Extra strikes alternate sides.",throw:"Throw a lightsaber at the nearest foe. It sweeps back through the pack.",
    pulse:"A close Force aura damages enemies around you.",bolt:"Fire at the nearest enemy.",twins:"Throw white blade strikes in the direction of travel.",
    remote:"Scatter incendiary canisters that leave burning ground.",caster:"Ricocheting bowcaster bolts rebound at the screen edges.",rockets:"Launch a heavy blast at a random enemy.",
    choke:"Red lightning bolts circle you, striking enemies in their path.",fault:"Send a column of Force above and below you.",lightning:"Blue lightning strikes random enemies.",
    rotors:"Throw heavy spinning sabers in high arcs.",sundering:"Rapid forward saber strikes grow stronger in motion.",staff:"Leave spinning saberstaffs while moving. Stop to send them in your last direction."
  };
  const species=[
    ["pit droid","Tusken raider","scavenger droid","Jawa","dune tracker","bantha"],
    ["snowtrooper","snowtrooper commander","probe droid","wampa","snow scout trooper","AT-AT"],
    ["scout trooper","ID9 seeker droid","scout trooper on speeder","boar-wolf","scout trooper captain","AT-ST"],
    ["Geonosian drone","B1 battle droid","droideka","Geonosian warrior","hive sentry","acklay"],
    ["lava trooper","dark acolyte","sentry droid","Mustafarian guard","mining droid","lava behemoth"],
    ["stormtrooper","Emperor’s Royal Guard","heavy weapons stormtrooper","mouse droid","stormtrooper officer","dark trooper"],
    ["Gungan warrior","B1 battle droid","droideka","veermok","OOM commander","AAT"]
  ];
  const enemyVoice=[
    ["droid","raider","droid","droid","raider","sand"],
    ["trooper","trooper","seeker","wampa","trooper","droid"],
    ["trooper","seeker","trooper","beast","trooper","droid"],
    ["beast","droid","droid","beast","droid","beast"],
    ["trooper","acolyte","droid","acolyte","droid","beast"],
    ["trooper","acolyte","trooper","seeker","trooper","droid"],
    ["gungan","droid","droid","beast","droid","droid"]
  ];
  const speciesVoice={Jawa:"jawa","clone trooper":"trooper","ID9 seeker droid":"seeker","jungle rancor":"rancor"};
  const stageItems={
    TOWER: [
      ["DURATION", 0.0, 18618.2, 1.0],
      ["SPEED", 0.0, -18618.2, 1.0]
    ],
    FOREST: [
      ["LUCK", -33746.4, 12112.5, 0.1],
      ["POWER", 18430.9, -6536.4, 1.0],
      ["MAXHEALTH", -1234.5, -16456.4, 1.0],
      ["LUCK", -22316.0, 15895.7, 1.0],
      ["POWER", 22212.7, 8358.2, 0.4],
      ["LUCK", -26038.3, 12113.9, 0.3],
      ["POWER", 25994.5, -6536.4, 0.3],
      ["REGEN", -101.8, 19585.1, 1.0],
      ["CURSE", -13569.1, -14740.0, 1.0],
      ["LUCK", -30023.7, 15894.8, 0.2],
      ["POWER", 29776.4, 8358.2, 0.2]
    ],
    CHAPEL: [
      ["ROSARY", 0.0, 10269.1, 1.0],
      ["NFT", 0.0, -17832.7, 1.0],
      ["AMOUNT", 0.0, 13992.7, 1.0],
      ["GROWTH", -87.3, -15040.0, 1.0],
      ["ROSARY", 0.0, 2821.8, 1.0],
      ["REVIVAL", 87.3, -15040.0, 1.0],
      ["ROSARY", 0.0, 6545.5, 1.0]
    ],
    WAREHOUSE: [
      ["VACUUM", 0.0, 6981.8, 1.0],
      ["MOVESPEED", -7010.9, 9338.2, 1.0],
      ["VACUUM", -58.2, -465.5, 1.0],
      ["ARMOR", 9687.3, -7040.0, 1.0],
      ["GEM", 2094.5, 1483.6, 1.0],
      ["GEM", 581.8, 1760.0, 1.0],
      ["GEM", 465.5, -43.6, 1.0],
      ["AREA", 17745.5, 16407.3, 1.0],
      ["MAGNET", -14167.3, -14574.5, 1.0],
      ["VACUUM", 58.2, 14429.1, 1.0]
    ],
    LIBRARY: [
      ["COOLDOWN", -19055.9, -320.6, 0.4],
      ["GEM", -378.2, -329.1, 1.0],
      ["COOLDOWN", -26496.4, -320.5, 0.2],
      ["COOLDOWN", -30108.5, -320.6, 1.0],
      ["COOLDOWN", -22653.2, -320.5, 0.3],
      ["GREED", 15680.0, -380.5, 1.0]
    ]
  };
  const discRanks=equipment.BONE.map((row,i)=>i?row:{...row,evoInto:"RICOCHET",evoSynergy:["ARMOR"]});
  const dioxisRanks=equipment.CHERRY.map((row,i)=>i?row:{...row,evoInto:"DIOXIS",evoSynergy:["DURATION"]});
  const spaceHead=new Int32Array(4096).fill(-1),spaceTail=new Int32Array(4096),spaceUsed=new Int32Array(4096);
  let spaceStore;
  const shotStores=new WeakMap();
  function spaceBuffers(count){
    if(!spaceStore||spaceStore.next.length<count){
      const n=Math.max(1024,count*2),floats=()=>new Float64Array(n);
      spaceStore={x:floats(),y:floats(),bodyX:floats(),bodyY:floats(),radius:floats(),column:floats(),row:floats(),next:new Int32Array(n),members:new Array(n).fill(null)};
    }
    return spaceStore;
  }
  function sheet(id){return id==="booma"?dioxisRanks:id==="disc"?discRanks:equipment[weaponIDs[id]||passiveIDs[id]]}
  function recipe(id){return (sheet(id)?.[0].evoSynergy||[]).map(key=>byPassive[key]||byWeapon[key]||(key==="VAMPIRICA"?"saber":null)).filter(Boolean)}
  function describe(stats){
    const labels={seal:"equipment seal",armor:"armor",revivals:"revival",defang:"harmless enemies",rerolls:"rerolls",banish:"banishes",skips:"skips",amount:"projectiles",regen:"HP/sec",charm:"enemies",maxHp:"max HP",power:"damage",speed:"projectile speed",moveSpeed:"movement",area:"area",duration:"duration",cooldown:"cooldown",luck:"luck",growth:"XP",greed:"credits",curse:"enemy strength",magnet:"pickup range"};
    return Object.entries(stats).filter(([k])=>labels[k]).map(([k,v])=>{
      const flat=["seal","armor","revivals","amount","regen","skips","banish","rerolls","charm"].includes(k);
      return (v>=0?"+":"")+(flat?v:Number((100*v).toFixed(1))+"%")+" "+(k==="amount"&&Math.abs(v)===1?"projectile":labels[k]);
    }).join(", ");
  }
  function operativeIntel(pilot){
    const [base,...milestones]=data.characters[data.pilotIDs[pilot]];
    const weapons=[starter(pilot),...(base.exWeapons||[]).map(key=>byWeapon[key])];
    const labels={armor:"armor",regen:"HP/sec",amount:"projectile",revivals:"revival",power:"damage",speed:"projectile speed",duration:"weapon duration",area:"weapon area",cooldown:"cooldown",magnet:"pickup range",growth:"XP gain",greed:"credit gain",curse:"enemy strength",moveSpeed:"move speed",rerolls:"rerolls",skips:"skips"};
    const flat=new Set(["armor","regen","amount","revivals","rerolls","skips"]);
    const format=(key,delta)=>{
      const value=flat.has(key)?delta:Number((delta*100).toFixed(2));
      const plural=(key==="amount"||key==="revivals")&&Math.abs(value)!==1?"s":"";
      return (value>0?"+":"")+value+(flat.has(key)?"":"%")+" "+labels[key]+plural;
    };
    const traits=[];
    for(const key of Object.keys(labels)){
      if(key==="moveSpeed")continue;
      const baseline=flat.has(key)||key==="magnet"?0:1;
      const delta=base[key]-baseline;
      if(delta)traits.push(format(key,delta)+(key==="speed"&&base.speed<0?" (shots start in reverse)":""));
    }
    if(base.exLevels)traits.push("Starts with a level-up choice");
    if(weapons.includes("handBlades"))traits.push("Evolved blades drift behind her");
    if(pilot===18)traits.push("Any chest can evolve a ready weapon");
    const growth=[];
    if(base.onEveryLevelUp)growth.push(Object.entries(base.onEveryLevelUp).map(([key,value])=>format(key,value)).join(", ")+" each level");
    const groups=new Map();
    for(const row of milestones){
      const gains=Object.entries(row).filter(([key,value])=>labels[key]&&!(key==="growth"&&Math.abs(value)===1));
      if(!gains.length)continue;
      const text=gains.map(([key,value])=>format(key,value)).join(", ");
      if(!groups.has(text))groups.set(text,[]);
      groups.get(text).push(row.level);
    }
    for(const [text,levels] of groups){
      const fading=["area","cooldown"].find(key=>base[key]!==1&&milestones.some(row=>row[key]&&text===format(key,row[key])&&(base[key]-1)*row[key]<0));
      if(fading){
        let value=base[fading];
        const progression=levels.map(level=>{
          value+=milestones.find(row=>row.level===level&&row[fading])[fading];
          return Math.round(value*100)+"%";
        });
        growth.push(labels[fading]+" becomes "+progression.join(" → ")+" at levels "+levels.join(", "));
      }else growth.push(text+" at "+(levels.length===1?"level ":"levels ")+levels.join(", "));
    }
    if(data.pilotIDs[pilot]==="PINO")growth.splice(0,growth.length,"+10% XP gain every five levels, up to +50% at level 25","Temporary XP boosts at levels 20 and 40");
    return {weapons,hp:base.maxHp,move:Math.round(base.moveSpeed*100),traits,growth};
  }
  const rankStats=new WeakMap();
  function cumulative(rows,rank){
    let cache=rankStats.get(rows);
    if(!cache){cache=new Map();rankStats.set(rows,cache)}
    if(cache.has(rank))return {...cache.get(rank)};
    const stats={...rows[0]};
    for(const row of rows.slice(1,rank))for(const [k,v] of Object.entries(row))if(typeof v==="number")stats[k]=(stats[k]||0)+v;
    cache.set(rank,stats);
    return {...stats};
  }
  class Survivor extends Galaxy.Run{
    constructor(pilot=0,world=0,random=Math.random){
      super(pilot,world,random);
      Object.defineProperty(this,"wallField",{value:stageFields[world],writable:true,configurable:true,enumerable:false});
      this.survivor=true;this.need=5;this.gear={[starter(pilot)]:1};
      this.lightSources=[];this.crates=this.lightSources;this.stageMinute=-1;this.stageEvents=[];
      for(const key of this.character[0].exWeapons||[])this.gear[byWeapon[key]]=1;
      this.lightAt=1;this.fieldBonuses=[];this.doctrineEffects=new Set();this.doctrineSelection=[];this.doctrineAt=0;this.inverse=false;this.endless=false;this.cycle=1;this.seasonOn=false;this.oscPhase=0;this.equip({});
      if(world===14)this.y=-this.tileSize;
      if(this.gear.holdout&&this.gear.dl44)this.timer.holdout=sheet("holdout")[0].interval*this.stats.cooldown/2000;
      if(this.slotCount(true)>1)this.usedMultipleWeapons=true;
      if(this.character[0].exLevels)this.xp=this.need;
    }
    get finalBossRadius(){return this.world===13?referenceBossRadius:super.finalBossRadius}
    get playerRadius(){return .09*worldUnits}
    get bodyOffsetX(){return -.01*worldUnits}
    get bodyOffsetY(){return -.07*worldUnits}
    get tileSize(){return .32*worldUnits}
    get terrainMap(){return data.collisionMaps[data.stageIDs[this.world]]||data.collisionMaps.FOREST}
    tileColumn(x){return Math.floor(x/this.tileSize+this.terrainMap.start[0])}
    tileRow(y){return Math.floor(y/this.tileSize+this.terrainMap.start[1])}
    tileX(col){return (col-this.terrainMap.start[0])*this.tileSize}
    tileY(row){return (row-this.terrainMap.start[1])*this.tileSize}
    wallAt(col,row){
      const field=this.wallField;
      if(field?.periodic)return field.values[((col-field.ox)&field.mask)+(((row-field.oy)&field.mask)<<field.shift)];
      if(this.world>=7&&this.world!==14){
        const x=col-Math.floor(this.terrainMap.start[0]),y=row-Math.floor(this.terrainMap.start[1]);
        const u=((x%16)+16)%16,v=((y%16)+16)%16;
        const bounds=stageBounds[this.world];
        if(bounds)return Math.abs(x)>bounds.halfCols||Math.abs(y)>bounds.halfRows?3:0;
        if(this.world===10)return Math.abs(x%18)>5&&Math.abs(y%18)>5?3:0;
        if(this.world===9)return u>=6&&u<=7&&v>=4&&v<=6?1:0;
        if(this.world===7)return u>=6&&u<=8&&v>=8&&v<=9?1:0;
        return u>=5&&u<=7&&v>=9&&v<=12?1:0;
      }
      const value=field?field.values[(col&63)+((row&63)<<6)]:this.terrainMap.rows[row&63].charCodeAt(col&63)-48;
      if(!value)return 0;
      if(!this.rescue&&!this.secondRescue&&this.world!==6)return value;
      const x=this.tileX(col)+this.tileSize/2,y=this.tileY(row)+this.tileSize/2;
      if(this.world===6&&Math.hypot(x-1920,y)<330)return 0;
      for(const camp of [this.rescue,this.secondRescue]){
        if(!camp)continue;
        if(Math.hypot(x-camp.x,y-camp.y)<300)return 0;
        if(this.stage.axis==="HORIZONTAL"&&Math.abs(x-camp.x)<80&&Math.abs(y-camp.y/2)<Math.abs(camp.y/2)+140)return 0;
        if(this.stage.axis==="VERTICAL"&&Math.abs(y-camp.y)<80&&Math.abs(x-camp.x/2)<Math.abs(camp.x/2)+140)return 0;
      }
      return value;
    }
    shotWall(x,y,dx,dy){
      let col=this.tileColumn(x),row=this.tileRow(y);
      const sx=Math.sign(dx),sy=Math.sign(dy),stepX=this.tileSize/Math.abs(dx),stepY=this.tileSize/Math.abs(dy);
      let tx=sx?(this.tileX(col+(sx>0))-x)/dx:Infinity;
      let ty=sy?(this.tileY(row+(sy>0))-y)/dy:Infinity;
      while(Math.min(tx,ty)<=1){
        const t=Math.min(tx,ty),crossX=tx<=ty,crossY=ty<=tx;
        if(crossX){col+=sx;tx+=stepX}
        if(crossY){row+=sy;ty+=stepY}
        if(this.wallAt(col,row)&1)return {t:Math.max(0,t-.00001),crossX,crossY};
      }
    }
    cell(col,row){
      const cell=super.cell(col,row);cell.rocks.length=0;return cell;
    }
    crossStationBridge(){return false}
    nearWall(col,row){
      const field=this.wallField;
      if(!field)return true;
      if(field.sinking){
        const x=col-field.ox,y=row-field.oy;
        const xn=Math.abs((x-1)%18)>5||Math.abs(x%18)>5||Math.abs((x+1)%18)>5;
        const yn=Math.abs((y-1)%18)>5||Math.abs(y%18)>5||Math.abs((y+1)%18)>5;
        return xn&&yn;
      }
      return !!field.near[((col-field.ox)&field.mask)+(((row-field.oy)&field.mask)<<field.shift)];
    }
    resolveTerrain(actor,radius,arenaSupply=false){
      const arena=this.world===6&&super.resolveTerrain(actor,radius,arenaSupply);
      if(actor.refID&&data.enemies[actor.refID]?.passThroughWalls)return !!arena;
      const hero=actor.survivor?actor:null;
      if(hero){radius=hero.playerRadius;actor={x:hero.x+hero.bodyOffsetX,y:hero.y+hero.bodyOffsetY}}
      const mask=actor.refID||actor.guard?1:3,size=this.tileSize;
      const col=this.tileColumn(actor.x),row=this.tileRow(actor.y);
      if(!this.nearWall(col,row))return arena;
      const field=this.wallField,near=field?.near?field.near[((col-field.ox)&field.mask)+(((row-field.oy)&field.mask)<<field.shift)]:511;
      let blocked=false;
      for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++){
        if(!(near&(1<<(i-col+1+(j-row+1)*3))))continue;
        if(!(this.wallAt(i,j)&mask))continue;
        const left=this.tileX(i),top=this.tileY(j);
        const dx=actor.x-Math.max(left,Math.min(left+size,actor.x));
        const dy=actor.y-Math.max(top,Math.min(top+size,actor.y));
        const d=Math.hypot(dx,dy);
        if(d>=radius)continue;
        blocked=true;
        if(d){actor.x+=dx*(radius/d-1);actor.y+=dy*(radius/d-1)}
        else{
          const sides=[actor.x-left,left+size-actor.x,actor.y-top,top+size-actor.y];
          const nearest=sides.indexOf(Math.min(...sides));
          if(nearest<2)actor.x=nearest===0?left-radius:left+size+radius;
          else actor.y=nearest===2?top-radius:top+size+radius;
        }
      }
      if(blocked&&hero){hero.x=actor.x-hero.bodyOffsetX;hero.y=actor.y-hero.bodyOffsetY}
      return blocked||!!arena;
    }
    openGround(pos,radius){
      const bounds=stageBounds[this.world];
      if(bounds){
        const col=this.tileColumn(0),row=this.tileRow(0);
        pos.x=Math.max(this.tileX(col-bounds.halfCols)+radius,Math.min(pos.x,this.tileX(col+bounds.halfCols+1)-radius));
        pos.y=Math.max(this.tileY(row-bounds.halfRows)+radius,Math.min(pos.y,this.tileY(row+bounds.halfRows+1)-radius));
      }
      const col=this.tileColumn(pos.x),row=this.tileRow(pos.y);
      if(!this.wallAt(col,row)&&!this.resolveTerrain(pos,radius))return pos;
      for(let ring=1;ring<=64;ring++)for(let j=-ring;j<=ring;j++)for(let i=-ring;i<=ring;i++){
        if(Math.max(Math.abs(i),Math.abs(j))!==ring||this.wallAt(col+i,row+j))continue;
        const candidate={x:this.tileX(col+i)+this.tileSize/2,y:this.tileY(row+j)+this.tileSize/2};
        if(!this.resolveTerrain(candidate,radius))return Object.assign(pos,candidate);
      }
      return pos;
    }
    entryPoint(angle,minimum,radius,anchor=this){
      
      for(let i=0;i<48;i++){
        const turn=(i%2?1:-1)*Math.ceil(i/2)*Math.PI/24;
        const edge=this.entryDistance(angle+turn,minimum);
        const x=anchor.x+Math.cos(angle+turn)*edge,y=anchor.y+Math.sin(angle+turn)*edge;
        const pos={x,y};
        if(!this.resolveTerrain(pos,radius))return pos;
      }
      return this.openGround({x:anchor.x+Math.cos(angle)*this.entryDistance(angle,minimum),y:anchor.y+Math.sin(angle)*this.entryDistance(angle,minimum)},radius);
    }
    get stage(){return data.stages[data.stageIDs[this.world]]}
    get character(){return data.characters[data.pilotIDs[this.pilot]]}
    refreshStats(){
      const [base,...levels]=this.character;
      const stats={...base},hp=base.maxHp;
      function apply(row,n=1){
        for(const [k,v] of Object.entries(row||{})){
          if(typeof v!=="number"||k==="level")continue;
          if(k==="maxHp")stats.maxHp*=Math.pow(1+v,n);
          else if(k==="magnet")stats.magnet=(1+(stats.magnet||0))*Math.pow(1+v,n)-1;
          else stats[k]=(stats[k]||0)+v*n;
        }
      }
      apply(base.onEveryLevelUp,this.level-1);
      for(const row of levels)if(row.level<=this.level)apply(row);
      for(const [id,n] of Object.entries(this.perks||{}))apply(data.shop[id]?.stats,n);
      for(const [id,n] of Object.entries(this.gear))if(passiveIDs[id])for(const row of sheet(id).slice(0,n))apply(row);
      stats.luck+=this.foundLuck||0;
      if(this.inverse)stats.luck+=.2;
      if(this.doctrineEffects?.size&&DoctrineRef){
        const mods=DoctrineRef.mods(this);
        stats.power=(stats.power??1)*mods.might;
        stats.cooldown=(stats.cooldown??1)*mods.cooldown;
        stats.area=(stats.area??1)*mods.area;
        stats.duration=(stats.duration??1)*mods.duration;
        stats.speed=(stats.speed??1)*mods.speed;
        stats.greed=(stats.greed??1)*mods.gold;
        stats.growth=(stats.growth??1)*mods.growth;
        stats.luck+=mods.luck;
        if(this.doctrine("revive"))stats.revivals=(stats.revivals||0)+1;
        if(this.seasonOn){stats.growth=(stats.growth??1)*2;stats.luck=(stats.luck??1)*2;stats.greed=(stats.greed??1)*2;stats.curse=(stats.curse??1)*2}
        if(this.reviveBonus){
          stats.maxHp*=1+this.reviveBonus*.1;stats.armor+=this.reviveBonus;
          stats.power*=1+this.reviveBonus*.05;stats.area*=1+this.reviveBonus*.05;
          stats.duration*=1+this.reviveBonus*.05;stats.speed*=1+this.reviveBonus*.05;
        }
        if(this.doctrine("duration"))stats.duration*=1+this.oscPhase*.5;
        if(this.doctrine("area"))stats.area*=1+this.oscPhase*.25;
        if(this.doctrine("speed"))stats.speed*=1+this.oscPhase*.5;
        if(this.doctrine("empty")){stats.rerolls=(stats.rerolls||0)+3;stats.skips=(stats.skips||0)+3;stats.banish=(stats.banish||0)+3}
      }
      this.stats=stats;this.maxHp=Math.max(1,Math.round(stats.maxHp||hp));this.hp=Math.min(this.maxHp,this.hp);
    }
    setDoctrines(ids){
      if(!DoctrineRef)return 0;
      this.doctrineSelection=[...(ids||[])].filter(id=>DoctrineRef.byId.has(id));
      this.doctrineEffects=new Set(this.doctrineSelection.map(id=>DoctrineRef.byId.get(id).effect));
      this.refreshStats();
      this.skips=this.stats.skips||0;this.banishes=this.stats.banish||0;this.redrawsLeft=this.stats.rerolls||0;
      return this.doctrineEffects.size;
    }
    doctrine(effect){return !!this.doctrineEffects?.has?.(effect)}
    tickDoctrines(){
      if(!this.doctrineEffects?.size||this.t<this.doctrineAt)return;
      this.doctrineAt=this.t+1;
      if(this.doctrine("duration")||this.doctrine("area")||this.doctrine("speed"))this.oscPhase=Math.sin(this.t*Math.PI/5);
      if(this.doctrine("season")){const on=Math.floor(this.t/120)%2===1;if(on!==this.seasonOn){this.seasonOn=on;this.notice=on?"Sith Alchemy surges":"Sith Alchemy fades";this.messageUntil=this.t+3}}
      this.refreshStats();
      if(this.doctrine("magnet")&&this.t>=(this.doctrineMagnetAt??120)){
        this.doctrineMagnetAt=this.t+120;
        for(const drop of this.drops)if(!this.senseIgnores(drop))drop.pull=true;
        this.notice="Force Sense calls the field";this.messageUntil=this.t+3;
      }
      if(this.doctrine("zones")&&this.t>=(this.doctrineZoneAt??0)){
        this.doctrineZoneAt=this.t+2;
        const r=64*(1+this.stats.magnet);
        this.zones??=[];this.zones.push({id:"resonance",x:this.x,y:this.y,r,damage:(.8+this.level*.06)*this.stats.power*(1+this.stats.amount*.2),until:this.t+2,interval:.5,tick:this.t});
      }
    }
    senseIgnores(drop){
      return ["relic","doctrine","codeCylinder"].includes(drop.kind)||drop.maraKey||
        drop.kind==="fieldUpgrade"&&(this.sentinelSites?.some(site=>site.id===drop.id)||this.wallAt(this.tileColumn(drop.x),this.tileRow(drop.y))>0);
    }
    checkSurvival(){
      const before=this.revived;
      super.checkSurvival();
      if(this.revived>before&&this.doctrine("revive")){this.reviveBonus=(this.reviveBonus||0)+1;this.refreshStats()}
    }
    equip(perks,sealed=[]){
      this.sealed=[...sealed];for(const id of sealed)if(sheet(id)&&!this.gear[id])this.banned.add(id);
      this.perks={...perks};this.refreshStats();this.hp=this.maxHp;
      this.skips=this.stats.skips||0;this.banishes=this.stats.banish||0;this.redrawsLeft=this.stats.rerolls||0;
    }
    get enemyPace(){return 1}
    get enemyHealthMultiplier(){return (this.inverse?3+Math.max(0,Math.floor(this.stageTime/60))*.05:1)*Math.max(1,this.cycle)}
    get threat(){return this.stats?.curse||1}
    get might(){return this.stats.power}
    get signatureCards(){return null}
    get redrawCost(){return 0}
    get size(){return this.stats.area}
    get speed(){return this.stats.speed}
    get sustain(){return this.stats.duration}
    slotCount(weapon){
      const count=Object.keys(this.gear).filter(k=>!!weaponIDs[k]===weapon&&!this.fieldBonuses.includes(k)).length;
      return weapon&&this.doctrine("pairs")?count-Number(!!this.gear.dl44&&!!this.gear.holdout)-Number(!!this.gear.goldWing&&!!this.gear.redWing):count;
    }
    canUpgrade(k){
      if(k==="handBlades"||this.consumedGear?.[k])return false;
      if(!this.gear[k]&&["darts","flechettes","plasmaDarts"].includes(k)&&["darts","flechettes","plasmaDarts"].some(id=>this.gear[id]))return false;
      if(!this.training&&!this.gear[k]){
        if(sheet(k)?.[0].isSpecialOnly)return false;
        if(!startingDraft.includes(k)&&!this.draftUnlocks?.includes(k)&&!(k==="vault"&&this.vaultUnlocked))return false;
      }
      const union={dl44:"holdout",holdout:"dl44",goldWing:"redWing",redWing:"goldWing"}[k];
      if(union&&this.gear[union]===9)return false;
      if((k==="goldWing"||k==="redWing")&&this.gear[k]===9)return !this.banned.has(k)&&(this.airWingRank||1)<equipment.SILF3.length;
      return !!sheet(k)&&!this.banned.has(k)&&(this.gear[k]||0)<sheet(k).length&&(this.gear[k]||this.slotCount(!!weaponIDs[k])<slotCount)}
    nextRank(k){return this.gear[k]===9&&["redWing","goldWing"].includes(k)?(this.airWingRank||1)+1:(this.gear[k]||0)+1}
    roll(reset=true){if(reset)this.levelRerolls=0;this.drawCards([])}
    drawCards(previous){
      const eligible=Object.keys({...weaponIDs,...passiveIDs}).filter(k=>this.canUpgrade(k));
      const reroll=previous.length>0,pool=eligible.filter(k=>!previous.includes(k));
      const owned=Object.keys(this.gear).sort((a,b)=>Number(!!weaponIDs[b])-Number(!!weaponIDs[a]));
      const synergy=new Set(owned.flatMap(id=>{
        const row=sheet(id)?.[0],form=weaponIDs[id]&&this.gear[id]===9?equipment[row?.evoInto]?.[0]:row;
        return form?.evoSynergy||[];
      }));
      const luck=this.stats.luck,existingChance=luck>0?(this.level%2?.3:.6)+1-1/luck:0;
      const rarity=id=>sheet(id)[0].rarity??1;
      const weight=id=>rarity(id)*Math.trunc((sheet(id)[0].dropRateAffectedByLuck?luck:1)*(synergy.has(weaponIDs[id]||passiveIDs[id])?(reroll?Math.min(5,2+(this.levelRerolls||0)):2):1));
      this.cards=[];
      for(let i=0;i<(reroll?1:2);i++){
        if(this.random()>existingChance)continue;
        const candidates=[...owned];
        while(candidates.length){
          const index=this.random()>.5?0:Math.floor(this.random()*candidates.length);
          const [id]=candidates.splice(index,1);
          if(!eligible.includes(id)||this.nextRank(id)*2.5>this.level)continue;
          if(!this.cards.includes(id))this.cards.push(id);
          break;
        }
      }
      const count=this.random()>1/(luck||-1)?4:3;
      const pick=(items,value)=>{
        const total=items.reduce((n,id)=>n+value(id),0);
        if(total<=0)return;
        let roll=this.random()*total;
        return items.find(id=>(roll-=value(id))<0)??items.at(-1);
      };
      const weaponWeight=id=>rarity(id)*Math.trunc(sheet(id)[0].dropRateAffectedByLuck?luck:1);
      const early=!reroll&&this.level<=3&&this.slotCount(true)<slotCount&&pool.some(id=>weaponIDs[id]&&weaponWeight(id)>0);
      const total=pool.reduce((n,id)=>n+weight(id),0);
      while(this.cards.length<count){
        const remaining=pool.filter(id=>!this.cards.includes(id));
        const duplicateWeight=this.cards.reduce((n,id)=>n+(weaponIDs[id]?weaponWeight(id):0),0);
        const id=pick(remaining,id=>early?(weaponIDs[id]?weaponWeight(id)*total:0)+duplicateWeight*weight(id):weight(id));
        if(!id)break;
        this.cards.push(id);
      }
      this.cards.reverse();
      this.canRedraw=!!this.redrawsLeft&&eligible.some(id=>!this.cards.includes(id));
      if(!this.cards.length){
        if(["heal","credits"].includes(this.autoLevelReward)){
          this.upgrade(this.autoLevelReward);this.inv=Math.max(this.inv,.5);this.mode="play";return;
        }
        this.cards=["heal","credits","autoHeal","autoCredits"];
      }
      this.mode="choice";
    }
    draftAction(action,id){
      if(this.mode!=="choice")return;
      if(action==="skip"&&this.skips){this.inv=Math.max(this.inv,.5);this.xp+=Math.max(0,this.need-this.xp)*.2;}
      if(action==="redraw"){if(this.canRedraw&&this.redrawsLeft){this.redrawsLeft--;this.levelRerolls=(this.levelRerolls||0)+1;this.drawCards(this.cards)}return}
      super.draftAction(action,id);
    }
    upgrade(k){
      if(k==="credits"){this.earnCredits(25);return}
      if(k==="heal"){this.collectBacta();return}
      if(!this.canUpgrade(k))return;
      if(this.gear[k]===9)this.airWingRank=(this.airWingRank||1)+1;else this.gear[k]=this.nextRank(k);this.lastUpgrade=k;if(this.slotCount(true)>1)this.usedMultipleWeapons=true;
      if(this.doctrine("pairs")){
        const pair={dl44:"holdout",holdout:"dl44",goldWing:"redWing",redWing:"goldWing"}[k];
        if(pair&&!this.gear[pair]&&!this.banned.has(pair)&&!this.consumedGear?.[pair])this.gear[pair]=1;
      }
      this.refreshStats();
    }
    choose(i){
      if(this.mode!=="choice"||!this.cards[i])return;
      const chosen=this.cards[i],automatic={autoHeal:"heal",autoCredits:"credits"}[chosen];
      if(automatic)this.autoLevelReward=automatic;
      this.upgrade(automatic||chosen);this.cards=[];this.mode="play";this.inv=Math.max(this.inv,.5);this.checkLevel();
    }
    collectXP(value){
      const gain=value*this.stats.growth*(this.stage.mods.XPBonus+(this.fast?.25:0));
      if(this.t-this.lastPickup>.85){this.pickupXP=0;this.pickupCount=0}
      this.xp+=gain;this.pickupXP+=gain;this.pickupCount++;this.lastPickup=this.t;this.events.add("pickup");
    }
    recover(amount){
      const before=this.hp,total=this.doctrine("heal")?amount*2:amount;
      this.hp=Math.min(this.maxHp,this.hp+total);
      const healed=Math.max(0,this.hp-before);
      this.recoveredHP=(this.recoveredHP||0)+healed;
      if(healed&&this.doctrine("heal")){
        const pending=(this.soresuHeal??0)+healed/10;
        if(pending>=.1){
          this.soresuHeal=0;
          for(const e of this.enemies)if(e.hp>0&&Math.hypot(e.x-this.x,e.y-this.y)<120*this.stats.area+e.r)this.damage(e,pending,Math.atan2(e.y-this.y,e.x-this.x),0,"soresu");
        }else this.soresuHeal=pending;
      }
    }
    collectBacta(){const before=this.hp;this.recover(30);if(this.hp<=before)return false;this.inv=Math.max(this.inv,.3);this.healAmount=this.hp-before;this.lastHeal=this.t;this.events.add("bacta");return true}
    checkLevel(){
      while(!(this.training&&!this.previewXP)&&this.mode==="play"&&this.xp>=this.need){
        this.xp-=this.need;this.levelGoal=this.need;this.level++;const lv=this.level;
        const total=n=>Math.min(8,5+1.5*Math.floor(n/20))*n*n;
        this.need=total(lv)-total(lv-1);this.refreshStats();this.levelAt=this.t;this.events.add("level");if(!this.downed)this.roll();
        if(this.downed)break;
      }
    }
    earnCredits(base){
      const credits=Math.round(base*this.stats.greed*this.stage.mods.GoldMultiplier*(this.inverse?3:1)*100)/100;
      this.credits=Math.round((this.credits+credits)*100)/100;this.onCredit?.(credits);return credits;
    }
    collectCoin(drop,collector=this){
      const value=drop.coinValue??1;
      const credits=this.earnCredits(value);
      if(collector.doctrine("gold")&&credits>0){
        collector.recover(credits);
        if(value>=10)this.takeCommon("creditRush");
      }
      if(this.creditUntil>this.t){
        const seconds=(drop.feverMS??(value===1?data.items.COIN.feverMS:value===10?data.items.COINBAG1.feverMS:value===100?data.items.COINBAGMAX.feverMS:0))/1000;
        this.creditUntil=Math.min(this.t+10,this.creditUntil+seconds);
        this.rushTotal=(this.rushTotal||0)+credits;
      }
      this.events.add("credit");
    }
    tickCreditRush(dt){
      if(!(this.creditUntil>this.t-dt))return;
      const total=this.rushTotal||0;
      const rate=total>20000?1+.15*Math.floor(total/10000):total>10000?1.1:1;
      const frozenTime=Math.max(0,Math.min(dt,(this.rushFreezeUntil||0)-(this.t-dt)));
      this.creditUntil+=dt-rate*(dt-frozenTime*.5);
    }
    openChest(count=1,miniboss=false,elite=miniboss){
      if(miniboss&&!this.scoreOwner?.startsWith("P2/")){
        const base=100*count;
        this.earnCredits(Math.floor(base*(1+this.random())));
      }
      super.openChest(count,miniboss,elite);
    }
    consumeWeapon(id){
      const history=this.consumedGear??={};
      history[id]=Math.max(history[id]||0,this.gear[id]);
      delete this.gear[id];
    }
    chest(miniboss,elite){
      const id=(elite===true||elite==="EVOLUTION"||this.pilot===18)&&Object.keys(this.gear).find(k=>weaponIDs[k]&&sheet(k)[0].evoInto&&this.gear[k]===sheet(k).length&&!this.banned.has(k)&&recipe(k).every(p=>k==="stasisBeam"?this.gear[p]===sheet(p).length:p==="saber"?this.gear.saber===9:weaponIDs[p]?this.gear[p]===sheet(p).length:this.gear[p]));
      if(id){
        const signature=this.pilot===12&&id==="sundering"?"anakinReckoning":this.pilot===10&&id==="lightning"?"quote:unlimited":this.pilot===15&&id==="mind"?"obiHarmony":null;
        this.pendingEvolutionVoice=signature||this.pendingEvolutionVoice||"quote:power";
      }
      if(id==="darts"||id==="flechettes"){
        const next=byWeapon[sheet(id)[0].evoInto];this.consumeWeapon(id);this.gear[next]=1;
        if(Object.keys(weaponIDs).filter(key=>this.gear[key]&&evolvedWeapon(key,this.gear[key])).length>=6)this.vaultUnlocked=true;
        this.notice=Galaxy.gear[next][0]+" evolved";return next;
      }
      if(id){for(const p of recipe(id))if(weaponIDs[p])this.consumeWeapon(p);this.gear[id]=9;
        if(this.doctrine("empty"))this.refreshStats();
        if(Object.keys(weaponIDs).filter(key=>this.gear[key]&&evolvedWeapon(key,this.gear[key])).length>=6)this.vaultUnlocked=true;
        this.notice=Galaxy.gear[id][3]+" evolved";return id}
      const owned=Object.keys(this.gear).filter(k=>this.canUpgrade(k)&&(elite!=="EXISTING_WEAPON"||weaponIDs[k]));
      if(!owned.length){this.notice="+"+this.earnCredits(25)+" Galactic Credits";return "credits"}
      const pick=owned[Math.floor(this.random()*owned.length)];this.upgrade(pick);this.notice=Galaxy.gear[pick][weaponIDs[pick]&&this.gear[pick]===9?3:0]+" upgraded";return pick;
    }
    updateRegion(){if(this.lightSources){this.crates=this.lightSources;return}super.updateRegion()}
    beginRescue(recruits=[]){
      if(this.rescue)return;
      const pod={0:[14,5300,-3900],2:[9,-4300,3700],4:[12,2100,-4700]}[this.world];
      if(pod&&!recruits.includes(pod[0]))this.rescue={pilot:pod[0],x:pod[1],y:pod[2],state:"hidden"};
    }
    advanceMaraTrail(drop){
      if(this.world!==5||this.maraDefeated)return;
      if(drop.maraKey){
        this.maraKeys??=[];
        if(!this.maraKeys.includes(drop.id))this.maraKeys.push(drop.id);
        if(this.maraKeys.length<2){this.notice="Imperial cipher 1/2 · recover the other marked upgrade";this.messageUntil=this.t+5;return}
      }
      const step=this.maraStep||0;
      if(step<3){
        const site=this.openGround({x:drop.x+420,y:drop.y},12);
        this.drops.push({...site,kind:"codeCylinder",v:0});
        this.notice="Follow the stolen code cylinders";this.messageUntil=this.t+5;
      }else this.maraSite=this.openGround({x:drop.x+120,y:drop.y},16);
      this.maraStep=step+1;
    }
    updateLandmark(){
      if(!this.maraSite)return;
      const e=this.spawnUnit("SKETAMARI",true,0,this.maraSite);
      if(!e)return;
      delete e.pathAngle;
      const hp=900*this.enemyHealthMultiplier;
      Object.assign(e,{species:"Mara Jade",mara:true,saberColor:"#d986ff",remainingLives:1,hp,maxHp:hp,contact:18,speed:58,firePeriod:2});
      this.maraSite=null;this.notice="Mara Jade intercepted";this.messageUntil=this.t+4;
    }
    placeRelic(id,x,y){
      if(this.knownRelics?.includes(id)||this.foundRelics?.includes(id)||this.drops.some(d=>d.kind==="relic"&&d.relic===id))return;
      const pos=this.openGround({x,y},14);
      this.drops.push({...pos,v:0,kind:"relic",relic:id,collectRadius:24});
    }
    takeRelic(id){
      if(!(this.foundRelics??=[]).includes(id))this.foundRelics.push(id);
      this.notice="Recovered "+Galaxy.relicNames[id];this.messageUntil=this.t+4;this.events.add("level");
      if(!this.endless&&(this.world===12&&id===7||this.world===4&&id===9&&this.testamentSpawned))this.mode="won";
    }
    takeDoctrine(id){
      if(!DoctrineRef?.byId.has(id)||(this.foundDoctrines||[]).includes(id))return;
      (this.foundDoctrines??=[]).push(id);
      const d=DoctrineRef.byId.get(id);
      this.notice="Doctrine recovered · "+d.name;this.messageUntil=this.t+5;this.events.add("level");
      this.fx.push({k:"pulse",x:this.x,y:this.y,r:110,a:0,arc:Math.PI*2,life:.42});
    }
    get seismicPickup(){return this.world===3?"gunship":"seismic"}
    seedFieldUpgrades(){
      this.seedDoctrines();
      if(this.fieldUpgradesPlaced)return;
      for(const [key,x,y,chance] of stageItems[data.stageIDs[this.world]]||[]){
        if(chance<1&&this.random()>chance*this.stats.luck)continue;
        const id=byPassive[key];
        const kind=id?"fieldUpgrade":{NFT:"flame",GEM:"xp",ROAST:"bacta",COIN:"credits",COINBAG1:"credits",VACUUM:"magnet",ROSARY:this.seismicPickup,OROLOGION:"stun"}[key];
        if(!kind)continue;
        const drop={kind,id,x,y,v:key==="GEM"?5:0,coinValue:key==="COINBAG1"?10:1};
        this.openGround(drop,12);
        this.drops.push(drop);
      }
      if(this.world===5){
        for(const [id,x] of [["cell",-1100],["archive",1100]]){
          this.drops.push({...this.openGround({x,y:0},12),id,kind:"fieldUpgrade",maraKey:true,v:0});
        }
      }
      const sites={1:[[0,-1900,0]],5:[[0,-1900,0]],2:[[1,900,-1400],[2,0,2400]],3:[[3,0,2300],[4,0,-2400]],8:[[5,2100,-1400]],12:[[7,2400,0]]};
      for(const [id,x,y] of sites[this.world]||[])this.placeRelic(id,x,y);
      if(this.knownRelics?.includes(7)&&(this.world<12||this.world===14)){
        const horizontal=this.stage.axis==="HORIZONTAL",vertical=this.stage.axis==="VERTICAL";
        const distance=this.world===11?this.tileSize*16:4500;
        this.sentinelSites=[];
        for(const [id,dx,dy] of [["silverFocus",0,-1],["goldFocus",0,1],["wardShard",-1,0],["wrathShard",1,0]]){
          let x=dx*distance,y=dy*distance;
          if(horizontal&&dy){x=y*1.6;y=0}
          if(vertical&&dx){y=x*1.6;x=0}
          const pos=this.world===11?{x,y}:this.openGround({x,y},14);
          this.drops.push({...pos,id,kind:"fieldUpgrade",v:0});
          this.sentinelSites.push({...pos,id});
        }
      }
      if(this.world===10||this.world===11){
        const radius=this.world===11?this.tileSize*19:240;
        Object.keys(passiveIDs).filter(id=>id!=="vault"&&!sheet(id)[0].isSpecialOnly).forEach((id,i)=>{
          const a=i*tau/16,pos={x:Math.cos(a)*radius,y:Math.sin(a)*radius};
          if(this.world!==11)this.openGround(pos,10);
          this.drops.push({...pos,kind:"fieldUpgrade",id,v:0});
        });
      }
      const heading=this.stage.axis==="VERTICAL"?Math.PI/2:0;
      const opening=this.nearbySupplySite(heading,180);
      this.drops.push({...opening,kind:"credits",v:0,coinValue:1});
      if(this.world<=6){
        for(const angle of [heading+.35,heading+Math.PI-.35])this.placeCache(this.nearbySupplySite(angle,180));
      }
      this.fieldUpgradesPlaced=true;
    }
    seedDoctrines(){
      if(this.doctrineSites)return;
      const owned=new Set(this.knownDoctrines||[]);
      this.doctrineSites=[];
      for(const d of DoctrineRef?.list||[])if(d.world===this.world&&!owned.has(d.id)){
        const pos=this.openGround({x:d.x,y:d.y},18);
        this.drops.push({...pos,kind:"doctrine",doctrine:d.id,v:0,collectRadius:30});
        this.doctrineSites.push({...pos,id:d.id,name:d.name});
      }
    }
    takeFieldItem(id,mission=this){
      const site=mission.sentinelSites?.find(s=>s.id===id);
      if(site)site.collected=true;
      if(!this.gear[id]&&this.slotCount(false)>=slotCount)this.fieldBonuses.push(id);
      this.gear[id]=Math.min(sheet(id).length,(this.gear[id]||0)+1);
      if(id==="ration")this.foundStoneMask=true;
      this.refreshStats();
    }
    revivalSite(survivor,angle,distance){
      if(this.world===11||this.world===13)return this.nearbySupplySite(angle,this.tileSize*12,survivor);
      const horizontal=this.world===12||this.stage.axis==="HORIZONTAL",vertical=this.stage.axis==="VERTICAL";
      const dx=horizontal?Math.sign(Math.cos(angle))||1:vertical?0:Math.cos(angle);
      const dy=horizontal?0:vertical?Math.sign(Math.sin(angle))||1:Math.sin(angle);
      return this.openGround({x:survivor.x+dx*distance,y:survivor.y+dy*distance},18);
    }
    insideDuelRing(){return this.world===6&&this.boss&&Math.hypot(this.x-1920,this.y)<245}
    nearbySupplySite(heading,range,origin=this,arenaSupply=false){
      let best={x:origin.x,y:origin.y},furthest=0;
      for(let i=0;i<16;i++){
        const angle=heading+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;
        for(let distance=12;distance<=range;distance+=12){
          const pos={x:origin.x+Math.cos(angle)*distance,y:origin.y+Math.sin(angle)*distance};
          if(this.resolveTerrain(pos,this.playerRadius,arenaSupply))break;
          if(distance>furthest){best=pos;furthest=distance}
          if(distance+12>range)return pos;
        }
      }
      return best;
    }
    addLight(){
      const stage=this.stage;
      if(this.random()*100>=Math.min(stage.maxChance,stage.baseChance*this.stats.luck))return;
      const h=this.spawnHalfH,w=h*1.6,outer=.75*worldUnits;
      const angle=this.walking?this.facing+(this.random()-.5)*Math.PI/4:this.random()*tau;
      const ahead={x:this.x+Math.cos(angle)*(w+outer)*1.4,y:this.y+Math.sin(angle)*(h+outer)*1.4};
      this.lightSources=this.lightSources.filter(c=>c.hp>0);this.crates=this.lightSources;
      if(this.insideDuelRing()){
        this.placeCache(this.nearbySupplySite(angle,180,this,true));return;
      }
      let pos;
      if(!this.lightSources.some(c=>Math.abs(c.x-this.x)<w&&Math.abs(c.y-this.y)<h)){
        const edge=Math.min(w/Math.abs(Math.cos(angle)),h/Math.abs(Math.sin(angle)));
        pos=this.nearbySupplySite(angle,edge*.86);
      }else if(stage.lightSites?.length){
        const span=64*this.tileSize;
        const col=Math.floor(this.tileColumn(ahead.x)/64),row=Math.floor(this.tileRow(ahead.y)/64);
        let best=Infinity;
        for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++)for(const [x,y] of stage.lightSites){
          const px=i*span+x*worldUnits,py=j*span+y*worldUnits;
          if(Math.abs(px-this.x)<=w&&Math.abs(py-this.y)<=h)continue;
          const score=(px-ahead.x)**2+(py-ahead.y)**2;
          if(score>=best||this.wallAt(this.tileColumn(px),this.tileRow(py))&3)continue;
          if(this.lightSources.some(c=>Math.hypot(c.x-px,c.y-py)<24))continue;
          best=score;pos={x:px,y:py};
        }
      }
      pos=this.openGround(pos||ahead,12);
      this.placeCache(pos);
    }
    placeCache(pos){
      if(this.lightSources.some(c=>c.hp>0&&Math.hypot(c.x-pos.x,c.y-pos.y)<24))return;
      this.lightSources.push({...pos,crate:true,id:"light/"+(++this.serial),r:10,hp:1,maxHp:1,phase:this.random()*tau,rank:0});
      if(this.lightSources.length>this.stage.cap){
        this.lightSources.sort((a,b)=>Math.hypot(a.x-this.x,a.y-this.y)-Math.hypot(b.x-this.x,b.y-this.y));this.lightSources.pop();
      }
      this.crates=this.lightSources;
    }
    breakCache(e){
      this.cachesOpened=(this.cachesOpened||0)+1;
      const roll=this.random(),drop={x:e.x,y:e.y,v:0,collectRadius:(e.r||10)+10};
      if(roll>=.966)this.drops.push({...drop,kind:Galaxy.rareDrop(this.world,this.random,roll<.97)});
      else{
        const table=Object.entries(data.items).filter(([,r])=>r.unlocksAt<=this.level&&!r.requiresItem);
        const weight=([id,r])=>r.rarity*(r.isRare?this.stats.luck:1);
        let n=this.random()*table.reduce((sum,row)=>sum+weight(row),0);
        const [id,r]=table.find(row=>(n-=weight(row))<0)||table[0];
        const kind=this.sealed.includes(id)?"credits":{ROAST:"bacta",VACUUM:"magnet",OROLOGION:"stun",CLOVER:"clover",ROSARY:this.seismicPickup,NFT:"flame",GILDED:"creditRush",GOLDFINGER:"creditRush"}[id]||"credits";
        this.drops.push({...drop,kind,coinValue:this.sealed.includes(id)?1:r.value});
      }
      this.events.add("cache");
    }
    takeSupply(kind,owner){
      if(kind!=="stun")return super.takeSupply(kind,owner);
      this.rushFreezeUntil=this.t+10;
      for(const e of this.enemies)if(e.refID){
        const resistance=e.freezeRes??data.enemies[e.refID]?.res_Freeze??0;
        if(resistance<=0||resistance<1&&this.random()>=resistance)this.freezeEnemy(e,this.t+10);
      }
      this.events.add("ionCharge");this.notice="Ion charge · wave frozen";this.messageUntil=this.t+2;
    }
    defeatByPurge(e,weapon,visual=weapon,owner=this.scoreOwner){
      if(this.coopActive)this.scaleEnemy(e,true);
      e.remainingLives=1;this.damage(e,e.hp,0,0,weapon,visual,owner);
    }
    takeCommon(kind,collector=this){
      if(kind==="clover"){collector.foundLuck=(collector.foundLuck||0)+.1;collector.refreshStats()}
      if(kind==="flame")collector.flameUntil=this.t+10;
      if(kind==="creditRush"){
        if(!(this.creditUntil>this.t)){this.rushTotal=0;this.events.add("creditRush")}
        this.creditUntil=this.t+10;
        for(const g of this.drops)if(g.kind==="credits")g.pull=true;
        return;
      }
      this.events.add("supply");
    }
    rewardKill(e,weapon,owner){
      if((e.prize||e.refID&&e.rank===1)&&(e.remainingLives||1)===1){
        this.events.add("minibossDefeated");
        const pilot=owner?.startsWith("ally/")?Number(owner.slice(5)):owner&&owner===this.wingmate?.scoreOwner?this.wingmate.pilot:this.pilot;
        if(pilot===6&&weapon==="caster")this.events.add("chewieRoar");
        if(pilot===11&&weapon==="rotors")this.events.add("grievousCough");
        if(pilot===3&&!this.enemies.some(other=>(other.prize||other.refID&&other.rank===1)&&other.hp>0))this.events.add("areaSecure");
        if(weapon==="remote"||weapon==="rockets")this.events.add("quote:wilhelm");
      }
      if(!["clone trooper","Sith trooper"].includes(e.species)&&/trooper(?: commander| captain| officer| on speeder)?$/i.test(e.species||""))this.trooperKills=(this.trooperKills||0)+1;
      if(e.mara){this.maraDefeated=true;this.notice="Mara Jade can now be recruited";this.messageUntil=this.t+6;this.events.add("level")}
      if(e.refID==="BUER")this.buerKills=(this.buerKills||0)+1;
      if(e.unlockHyper)this.hyperEarned=true;
      if(e.eclipse){this.eclipseCleared=true;if(!this.endless)this.mode="won";this.notice="The Ilum passage is open";this.messageUntil=this.t+6}
      if(this.endless&&this.boss&&e.rank===2&&(this.world===6||this.world===13)){
        if(this.world===6)this.maulDefeated=true;
        this.boss=false;this.cycle++;this.cycleStart=this.stageTime;this.reaperTime=true;this.stageMinute=-1;this.stageEvents=[];this.spawnAt=0;
        this.notice="Cycle "+this.cycle+" · waves restart, enemies strengthen";this.messageUntil=this.t+6;
      }
      if(e.archiveKeeper)this.placeRelic(8,e.x,e.y);
      if(e.testamentKeeper)this.placeRelic(9,e.x,e.y);
      if(e.remainingLives>1){
        (this.returningEnemies??=[]).push({at:this.t+.8,enemy:{...e,remainingLives:e.remainingLives-1,hp:e.maxHp,kx:0,ky:0}});
      }
      if(this.creditUntil>this.t&&this.random()<=.75){
        const value=(data.enemies[e.refID]?.feverValue||1)*.5;
        this.drops.push({x:e.x,y:e.y,v:0,kind:"credits",coinValue:value,feverMS:10,pull:true});
      }
      const v=Math.floor((.5+this.random())*(e.gemXP??(e.rank?30:1)));
      if(v>0){
        let gems=0;
        for(const g of this.drops)if(!g.kind&&g.v>0)gems++;
        if(gems>=400){
          let far,second,d1=-1,d2=-1;
          for(const g of this.drops){
            if(g.kind||!(g.v>0))continue;
            const distance=(g.x-this.x)**2+(g.y-this.y)**2;
            if(distance>d1){second=far;d2=d1;far=g;d1=distance}
            else if(distance>d2){second=g;d2=distance}
          }
          if(second&&(Math.abs(far.x-this.x)>this.halfW||Math.abs(far.y-this.y)>this.halfH)){
            second.v+=far.v;this.drops.splice(this.drops.indexOf(far),1);
          }else if(gems>400){far.v+=v;return this.rewardChest(e)}
        }
        this.drops.push({x:e.x,y:e.y,v});
      }
      this.rewardChest(e);
    }
    rollChest(prize){
      const [five,three,one]=prize.chances,luck=this.stats.luck;
      return this.random()*100<five*luck?5:this.random()*100<three*luck?3:this.random()*100<one*luck?1:0;
    }
    rewardChest(e){
      if(e.prize&&(e.remainingLives||1)===1){
        const count=e.prize.rewards??this.rollChest(e.prize);
        if(count)this.drops.push({...this.openGround({x:e.x,y:e.y},this.playerRadius),v:-1,rewards:count,prizeTypes:e.prize.prizeTypes});
      }
    }
    updateSupport(dt){
      if(this.world===5)this.updateCourier(dt);
      this.updateAlly("ally",dt);if(this.secondAlly)this.updateAlly("secondAlly",dt);
    }
    get spawnHalfH(){return Math.min(this.halfH||survivorViewHeight/2,(this.halfW||survivorViewHeight*.8)/1.6)}
    regularEntry(){
      if(this.world===11||this.world===13){
        const angle=this.random()*tau;
        return {x:Math.cos(angle)*8*this.tileSize,y:Math.sin(angle)*5*this.tileSize};
      }
      const h=this.halfH||this.spawnHalfH,w=this.spawnHalfH*1.6,inner=.375*worldUnits,outer=.75*worldUnits;
      if(this.world===12){
        const side=this.random()<.5?-1:1,halfRows=stageBounds[12].halfRows;
        const lane=this.tileRow(0)-halfRows+Math.floor(this.random()*(2*halfRows+1));
        return {x:this.x+side*(w+outer),y:this.tileY(lane)+this.tileSize/2};
      }
      if(this.world===14){
        const side=this.random()<.5?-1:1;
        return {x:this.x+side*(w+outer),y:-2*this.tileSize+this.random()*this.tileSize*2};
      }
      const lanes=this.stage.spawnLanes;
      if(lanes){
        const side=this.random()<.5?-1:1,lane=lanes[Math.floor(this.random()*lanes.length)]*worldUnits;
        return this.stage.axis==="HORIZONTAL"?{x:this.x+side*(w+outer),y:lane}:{x:lane,y:this.y+side*(h+outer)};
      }
      const side=Math.floor(this.random()*4),a=this.random(),b=this.random();
      const W=w+outer,H=h+outer,iw=w+inner,ih=h+inner,band=outer-inner;
      if(side===0)return {x:this.x-W+a*(W+iw),y:this.y+H-b*band};
      if(side===1)return {x:this.x-iw+a*(W+iw),y:this.y-ih-b*band};
      if(side===2)return {x:this.x-W+a*band,y:this.y+ih-b*(H+ih)};
      return {x:this.x+iw+a*band,y:this.y+H-b*(H+ih)};
    }
    spawnRegular(id){
      const pos=this.regularEntry();
      if(this.wallAt(this.tileColumn(pos.x),this.tileRow(pos.y))&1)return;
      return this.spawnUnit(id,false,Math.atan2(pos.y-this.y,pos.x-this.x),pos);
    }
    cullRegularEnemies(){
      const n=this.enemies.length;
      if(!n)return;
      const h=this.spawnHalfH,limitX=h*1.6*1.4,limitY=(this.halfH||h)*1.6;
      const near=(e,player)=>Math.abs(e.x-player.x)<=limitX&&Math.abs(e.y-player.y)<=limitY;
      let index=(this.cullIndex||0)%n;
      for(let i=0;i<Math.min(20,n);i++){
        const e=this.enemies[index];
        if(e.refID&&!e.rank&&!e.departAt&&!near(e,this)&&!(this.wingmate&&near(e,this.wingmate)))e.hp=0;
        index=(index+1)%n;
      }
      this.cullIndex=index;
    }
    setEnemyCollider(e){
      const row=data.enemies[e.refID];
      if(!row)return;
      const collider=row.colliderOverride,pixel=(row.scale||1)*worldUnits/100;
      e.bodyR=this.world===13&&e.refID==="DIRECTER"?this.finalBossRadius:row.frameWidth*(collider?.radius??.4)*pixel;
      if(collider){e.bodyX=collider.offsetX*pixel;e.bodyY=-collider.offsetY*pixel}
    }
    setEnemyForm(e,form){
      if(e.reaper){e.species="Imperial Inquisitor";e.voice="acolyte";return}
      if(this.world===7){
        if(e.refID==="MOON_FISHMAN"){e.form=7;e.species="Felucian scout";e.voice="beast";return}
        if(e.rank&&e.refID==="MOLISANO_ANFORA")form=2;
        if(form===5){e.form=5;e.species="Ancient Sith";e.voice="acolyte";return}
      }
      if(this.world===2&&form===3&&data.enemies[e.refID]?.bulletType)form=0;
      if(this.world===14){
        form=({BRIDGE_TRAINEE:0,SKULLINO:2,IMP:0,SKULL2_EASY:2,GHOST2:2,HARPY:2,MEDUSA2_AGGRO:2,BRIDGE_MINION:1,KALI1:1,BRIDGE_TETRA:1,SKELEWING_INO:2,BAT3:2,XLBAT:4,BRIDGE_ARMOR:4,SKELEWING:2,XLCOCKATRICE_GOLD:4,XLSWORDIAN_AGGRO:1,XLSWORDIAN_V:2,BOSS_XLSWORDIAN:5,BOSS_XLSWORDIAN_2:5,BOSS_XLDEATH:5})[e.refID]??form;
      }
      e.form=form;
      e.species=this.world===14?["Sith trooper","Sith elite","security drone","Sith commando","Sith war droid","Dark Jedi"][form]:(species[this.world]||Galaxy.worlds[this.world][5])[species[this.world]?form:form%3];
      e.voice=this.world===14?(["trooper","trooper","seeker","trooper","droid","acolyte"][form]):speciesVoice[e.species]??enemyVoice[Galaxy.sectorTheme(this.world)][form];
      const blade=saberColor(e);if(blade)e.saberColor=blade;
    }
    spawnUnit(id,boss=false,angle=null,position=null){
      const row=data.enemies[id];if(!row||this.enemies.length>=720)return;
      const axis=this.stage.axis;
      const a=angle??(axis==="HORIZONTAL"?(this.random()<.5?0:Math.PI)+(this.random()-.5)*.7:axis==="VERTICAL"?(this.random()<.5?Math.PI/2:-Math.PI/2)+(this.random()-.5)*.7:this.random()*tau);
      const category=boss?5:row.maxHp>=16?4:row.maxHp>=7?2:row.maxHp>=3?1:row.speed>125?0:3;
      this.spawn(category%3,boss?1:0,a,boss?referenceBossRadius:Math.min(15,7+(row.scale||1)*2+category*.5),position);
      const e=this.enemies.at(-1);if(!position)Object.assign(e,this.entryPoint(a,80,e.r));
      e.refID=id;this.setEnemyForm(e,category);
      e.hp=e.maxHp=Math.max(.1,row.maxHp*(row.skills?.includes(0)?this.level:this.threat)*this.stage.mods.EnemyHealthMultiplier);
      e.speed=baseSpeed*.28*(row.speed+(row.maxSpeed>0?this.random()*(row.maxSpeed-row.speed):0))/100*this.stage.mods.EnemySpeed*this.threat;
      const ramp=this.stage.mods.TimeMods;
      if(ramp){
        const minutes=Math.max(0,Math.floor(this.stageTime/60)-ramp.start);
        e.hp=e.maxHp=e.maxHp*(1+minutes*ramp.hpPerMinute);
        e.speed*=1+minutes*ramp.speedPerMinute;
      }
      if(this.inverse){
        const minutes=Math.max(0,Math.floor(this.stageTime/60));
        e.hp=e.maxHp*=(3+minutes*.05);e.speed*=1+minutes*.01;
      }
      if(this.cycle>1){e.hp=e.maxHp*=(1+(this.cycle-1));e.speed*=1+(this.cycle-1)*.15}
      if(row.skills?.includes(1))e.pathAngle=a+Math.PI;
      if(row.skills?.includes(3))e.weave=true;
      if(row.skills?.includes(2))e.explosive=true;
      if(row.bulletType)e.firePeriod=(row.fireDelay||2000)/1000;
      e.harmless=!boss&&!row.res_Defang&&this.stats.defang>0&&this.random()<this.stats.defang;
      this.setEnemyCollider(e);
      e.remainingLives=row.lives||1;e.freezeRes=row.res_Freeze||0;
      e.contact=row.power;e.gemXP=row.xp||0;e.knockback=row.knockback??1;
      return e;
    }
    damage(e,n,a,push,weapon,visualWeapon,owner){
      const actor=this.wingmate&&this.wingmate.scoreOwner===owner?this.wingmate:this;
      if(n>0&&!e.crate&&actor.doctrineEffects?.size){
        if(actor.doctrine("execute")&&e.maxHp&&e.hp<=e.maxHp*.3)n*=1.5;
        if(actor.doctrine("reflect"))n+=(actor.stats.armor||0)/10;
        if(actor.doctrine("crit")&&actor.random()<.12*actor.stats.luck)n*=2;
      }
      if(!e.drowner)return super.damage(e,n,a,push,weapon,visualWeapon,owner);
      if(this.t>=e.departAt||e.retreating||!(weapon==="purge"||weapon==="mind"&&visualWeapon==="evolvedMind"))return;
      e.retreating=true;e.departAt=this.t+1;
      e.prize={chances:[6,66,100],prizeTypes:["EVOLUTION","EXISTING_ANY","EXISTING_ANY","EVOLUTION","EVOLUTION"]};
      this.rewardChest(e);
    }
    advanceEnemy(e,dx,dy,d,dt,target=this){
      if(!e.refID)return super.advanceEnemy(e,dx,dy,d,dt);
      if(e.departAt&&this.t>=e.departAt){e.hp=0;return}
      if(!e.harmless&&!(e.frozen>this.t)){
        if(e.voice==="jawa"&&d<220&&this.t>=(this.nextJawaCall??25)){
          const call=this.random()<.25;
          this.nextJawaCall=this.t+(call?75:10);
          if(call)this.events.add("enemy-jawa-utinni");
        }
        if(e.voice==="rancor"&&!e.roared&&d<330){
          e.roared=true;this.events.add("enemy-rancor");
        }
      }
      if(e.drowner){
        const focus=this.downed&&this.wingmate?this.wingmate:this;
        const halfWidth=this.halfW||this.spawnHalfH*1.6;
        const x=focus.x+(e.retreating?-4*halfWidth:-halfWidth+.96*worldUnits);
        const move=1000*worldUnits*dt;
        e.x+=Math.max(-move,Math.min(move,x-e.x));
        e.y-=Math.min(.06*worldUnits*dt,Math.max(0,e.y-focus.y+.12*worldUnits));
        if(this.t>=e.waterHitAt){
          for(const player of [this,this.wingmate]){
            if(!player||player.downed||player.y<=Math.max(e.y,focus.y-(this.halfH||this.spawnHalfH)))continue;
            player.hurt(10,0,false,false,undefined,e);e.waterHitAt=this.t+.2;
          }
        }
        return;
      }
      if(!e.harmless&&e.firePeriod&&this.t>=e.nextAttack){
        e.nextAttack=this.t+e.firePeriod;
        const shot={k:"bolt",shooter:e.id,deflectable:!e.rank,x:e.x,y:e.y,vx:dx/d*130,vy:dy/d*130,age:0,limit:4,damage:e.shotDamage??e.contact};
        if(e.saberColor)shot.saber=e.saberColor;
        this.hazards.push(shot);
        if(!this.walkerSound(e,"Fire"))this.events.add("enemyBolt");
      }
      if(e.explosive&&d<30){this.fx.push({k:"blast",x:e.x,y:e.y,r:35,life:.3});if(!e.harmless)target.hurt(e.contact,0,false,false,undefined,e);e.hp=0;return}
      if(e.medusaElapsed!==undefined){
        e.fixedDX??=dx/d;
        e.medusaElapsed+=dt*3;
        e.x+=e.fixedDX*e.speed*dt;e.y-=Math.cos(e.medusaElapsed)*e.speed*dt;
        return;
      }
      const a=(e.archiveKeeper?undefined:e.pathAngle)??(e.weave?Math.atan2(dy,dx)+Math.sin(this.t*4+e.phase)*.65:undefined);
      e.x+=(a===undefined?dx/d:Math.cos(a))*e.speed*dt;
      e.y+=(a===undefined?dy/d:Math.sin(a))*e.speed*dt;
    }
    touchEnemy(e){
      if(this.downed)return;
      const dx=e.x+(e.bodyX||0)-this.x-this.bodyOffsetX,dy=e.y+(e.bodyY||0)-this.y-this.bodyOffsetY;
      const reach=(e.bodyR||e.r)+this.playerRadius,d2=dx*dx+dy*dy;
      if(d2>=reach*reach)return;
      const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0;
      e.x+=nx*(reach-d+.00018);e.y+=ny*(reach-d+.00018);
      if(!e.harmless&&!(e.frozen>this.t)){
        const playing=this.mode==="play";
        this.hurt(e.contact,0,false,false,undefined,e);
        if(playing&&e.reaper&&this.mode==="won")this.inquisitorCaught=true;
      }
    }
    resolveSurvivorContacts(){
      for(const e of this.enemies){
        if(!e.refID||e.hp<=0)continue;
        this.touchEnemy(e);
        if(this.mode==="lost")return;
        if(this.wingmate)this.wingmate.touchEnemy(e);
      }
      this.spaceEnemies();
      for(const e of this.enemies)if(e.hp>0&&e.frozen>this.t)this.resolveTerrain(e,e.r*.7);
    }
    spaceEnemies(){
      const {x:px,y:py,bodyX:bx,bodyY:by,radius:rr,column,row,next,members}=spaceBuffers(this.enemies.length),size=80;
      let largest=0,count=0,used=0;
      for(const e of this.enemies){
        if(!e.refID||e.hp<=0||data.enemies[e.refID]?.passThroughWalls)continue;
        const radius=e.bodyR||e.r,bodyX=e.bodyX||0,bodyY=e.bodyY||0,range=radius+largest;
        let x0=e.x,y0=e.y;
        const cx=x0+bodyX,cy=y0+bodyY;
        const minX=Math.floor((cx-range)/size),maxX=Math.floor((cx+range)/size);
        const minY=Math.floor((cy-range)/size),maxY=Math.floor((cy+range)/size);
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
          for(let i=spaceHead[(x&63)|((y&63)<<6)];i>=0;i=next[i]){
            if(column[i]!==x||row[i]!==y)continue;
            let dx=x0+bodyX-px[i]-bx[i],dy=y0+bodyY-py[i]-by[i];
            const gap=radius+rr[i],d2=dx*dx+dy*dy;
            if(d2>=gap*gap)continue;
            const d=Math.sqrt(d2),delta=((gap-d)*.5+.00018)/(d||1);
            if(!d){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4)}
            x0+=dx*delta;y0+=dy*delta;px[i]-=dx*delta;py[i]-=dy*delta;
          }
        }
        const x=Math.floor((x0+bodyX)/size),y=Math.floor((y0+bodyY)/size),slot=(x&63)|((y&63)<<6);
        px[count]=x0;py[count]=y0;bx[count]=bodyX;by[count]=bodyY;rr[count]=radius;column[count]=x;row[count]=y;next[count]=-1;members[count]=e;
        if(spaceHead[slot]<0){spaceHead[slot]=count;spaceUsed[used++]=slot}else next[spaceTail[slot]]=count;
        spaceTail[slot]=count++;
        if(radius>largest)largest=radius;
      }
      for(let i=0;i<count;i++){const e=members[i];e.x=px[i];e.y=py[i];members[i]=null}
      for(let i=0;i<used;i++)spaceHead[spaceUsed[i]]=-1;
    }
    placeArenaFormation(e){
      if(this.world!==11)return;
      const bounds=stageBounds[11];
      const scale=Math.max(1,Math.abs(e.x)/(bounds.halfCols*this.tileSize),Math.abs(e.y)/(bounds.halfRows*this.tileSize));
      const pos=this.openGround({x:e.x/scale,y:e.y/scale},e.r);
      e.x=pos.x;e.y=pos.y;
    }
    waveEvent(event,wave){
      const type=event.eventType;if(type==="CYCLE_COMPLETE")return;
      if(type==="SKELESTREAM"){
        const count=event.moreX??event.moreZ??0,w=this.spawnHalfH*1.6+.75*worldUnits;
        const y=this.y+(Math.sin(this.facing)>0?1:-1)*this.spawnHalfH/2;
        for(let i=0;i<count;i++){
          const side=i%2?1:-1;
          const e=this.spawnUnit(event.moreY||"XLDRAGON3_FLAG",false,side>0?0:Math.PI,{x:this.x+side*w,y:y-(i-(count-1)/2)*.08*worldUnits});
          if(!e)break;
          e.stayOnCourse=true;e.departAt=this.t+(event.duration??20000)/1000;
        }
        return;
      }
      if(type==="TWINS_PILES"){
        const height=2*(this.halfH||this.spawnHalfH),outerH=2*(this.spawnHalfH+.75*worldUnits);
        const rows=3*outerH/(.34*worldUnits);
        (this.pileWalls??=[]).push({start:this.t,end:this.t+(event.duration??30000)/1000,
          x:this.x,y:this.y+1.5*height,step:3*height/rows,rows:Math.floor(rows)-1,
          pairs:event.moreX||0,id:event.moreY||"PILE4_SCALED",emitted:0});
        return;
      }
      if(type==="DROWNER"){
        const e=this.spawnUnit("BOSS_XLDROWNER",true,0,{x:this.x,y:this.y+2*(this.halfH||this.spawnHalfH)});
        if(e){e.drowner=true;e.speed=0;e.stayOnCourse=true;e.departAt=this.t+(event.duration??60000)/1000;e.waterHitAt=this.t+1}
        return;
      }
      if(type==="DRAGONSTREAM"){
        const duration=event.duration??60000,groups=event.moreX;
        const side=Math.sin(this.facing)>0?1:-1;
        (this.dragonStreams??=[]).push({
          id:event.moreY||"XLDRAGON1_FLAG",groups,width:event.moreZ,
          start:this.t,end:this.t+duration/1000,interval:Math.floor(duration/groups)/1000,
          emitted:0,y:this.y+side*(this.halfH||this.spawnHalfH)*.5
        });
        return;
      }
      if(type==="MONSTER_RAIN"&&this.world===14){
        const count=event.moreX||1,W=2*(this.spawnHalfH*1.6+.75*worldUnits),H=2*(this.spawnHalfH+.75*worldUnits);
        for(let i=0;i<count;i++){
          const e=this.spawnUnit(event.moreY,false,Math.PI/2,{x:this.x-W/2+W*i/count,y:this.y-H/2});
          if(!e)break;
          delete e.pathAngle;e.medusaElapsed=this.random()*2;e.stayOnCourse=true;e.departAt=this.t+(event.duration??15000)/1000;
        }
        return;
      }
      if(type==="SHOOTING_STAR"){
        if(this.world===14&&!event.forgeStar){
          for(let i=0;i<(event.moreX||1);i++)this.stageEvents.push({...event,forgeStar:true,moreX:1,realAt:this.t+i*(Number(event.moreY)||0)/1000,left:1});
          return;
        }
        for(let i=0;i<(event.moreX||1);i++){
          const x=this.x+(this.random()-.5)*this.halfW*(event.moreZ||1);
          const y=this.y+(this.random()-.5)*this.halfH*(event.moreZ||1);
          this.hazards.push({k:"aatShell",x,y,fromX:x-100,fromY:y-220,r:.6*baseSpeed/.825,damage:30,age:0,forgeStar:this.world===14,limit:(this.world===14?2.15:1.5)+i*(Number(event.moreY)||0)/1000});
        }
        return;
      }
      const wall=/WALL/.test(type),a=this.random()*tau;
      const ids={STALKER:"BOSS_XLSTALKER",SHADE_BOMB_RED:"DULL1",MINO_RUSH:"MIGNO_3_5SWARM",JELLY_WALL:"JELLYFISH",FLOWER_WALL:"FLOWER",BAT_SWARM:"BATSWARM",GHOST_SWARM:"GHOSTSWARM",JELLY_SWARM:"JELLYFISH2_SWARM",SKULL_SWARM:"SKULL2_SWARM"};
      const swarmIDs={BAT_SWARM:"BATSWARM",GHOST_SWARM:"GHOSTSWARM",JELLY_SWARM:"JELLYFISH2_SWARM",SKULL_SWARM:"SKULL2_SWARM",MINO_RUSH:"MIGNO_3_5SWARM",GENERIC_SWARM:event.moreY};
      const swarm=swarmIDs[type];
      if(swarm&&data.enemies[swarm]){
        const total=type==="BAT_SWARM"?50:type==="GHOST_SWARM"?20:event.moreX||50;
        const spread=type==="SKULL_SWARM"?50:500;
        for(let i=0;i<total;i++){
          const bearing=a+i*Math.PI/spread,x=this.x+Math.cos(bearing)*this.spawnHalfH*1.6*1.44,y=this.y+Math.sin(bearing)*this.spawnHalfH*1.44;
          const e=this.spawnUnit(swarm,false,bearing,{x,y});if(!e)break;
          this.placeArenaFormation(e);
          e.departAt=this.t+(event.duration??(type==="SKULL_SWARM"?15000:10000))/1000;e.stayOnCourse=true;
        }
        return;
      }
      const id=data.enemies[event.moreY]?event.moreY:ids[type]||wave.enemies?.[0];
      const count=(type==="STALKER"?1:Number(event.moreX))||({BAT_SWARM:50,GHOST_SWARM:20}[type])||(/WALL/.test(type)?100:/SWARM|STREAM/.test(type)?30:8);
      for(let i=0;i<count;i++){
        const e=this.spawnUnit(id,false,wall?a+i*tau/count:a);if(!e)break;
        if(type==="MEDUSA_WALL"||type==="MEDUSA_SWARM"||type==="DRAGON_SWARM"){
          const side=Math.cos(a)<0?-1:1,h=this.spawnHalfH,lanes=this.stage.spawnLanes;
          e.x=this.x+side*(1.6*h+.75*worldUnits);
          e.y=type==="MEDUSA_WALL"&&lanes?lanes[i%Math.max(1,lanes.length-1)]*worldUnits:this.y+(i-count*.5)*.8*worldUnits;
          e.pathAngle=side>0?Math.PI:0;e.stayOnCourse=true;
        }else if(type==="STALKER"){e.x=this.x+(this.halfW||280);e.y=this.y;e.pathAngle=undefined}
        else if(type==="PILE_ASSAULT"||type==="SHADE_BOMB_RED"){const az=type==="PILE_ASSAULT"?a+i*tau/count:this.random()*tau;
          const scale=type==="PILE_ASSAULT"?(event.moreZ??.5)*1.8:1.44;
          e.x=this.x+Math.cos(az)*this.spawnHalfH*1.6*scale;e.y=this.y+Math.sin(az)*this.spawnHalfH*scale;e.explosive=type==="SHADE_BOMB_RED"}
        
        else if(wall){
          const az=a+i*tau/count,scale=type==="JELLY_WALL"?1.08:1.44;
          e.x=this.x+Math.cos(az)*this.spawnHalfH*1.6*scale;e.y=this.y+Math.sin(az)*this.spawnHalfH*scale;
        }
        else{const side=(this.random()-.5)*135;e.x+=Math.sin(a)*side;e.y-=Math.cos(a)*side;e.pathAngle=a+Math.PI;e.speed*=1.8}
        this.placeArenaFormation(e);
        e.departAt=this.t+(event.duration??(type==="MEDUSA_WALL"||type==="MEDUSA_SWARM"||type==="DRAGON_SWARM"?15000:wall?60000:10000))/1000;
      }
    }
    advancePileWalls(){
      for(const wall of this.pileWalls){
        if(this.t>=wall.end)continue;
        const due=Math.min(wall.rows,Math.floor((this.t-wall.start)/.03+1e-8));
        while(wall.emitted<due){
          const row=wall.emitted++,side=row%2?1:-1;
          for(let i=0;i<wall.pairs;i++){
            const halfWidth=this.spawnHalfH*1.6+.75*worldUnits;
            const x=(wall.x??this.x)+side*.65*(halfWidth+i*.32*worldUnits);
            const e=this.spawnUnit(wall.id,false,0,{x,y:wall.y-wall.step*row-i*.16*worldUnits});
            if(e){e.speed=0;e.stayOnCourse=true;e.departAt=wall.end;e.nextAttack=this.t+e.firePeriod}
          }
        }
      }
      this.pileWalls=this.pileWalls.filter(w=>this.t<w.end&&w.emitted<w.rows);
    }
    advanceDragonStreams(){
      for(const stream of this.dragonStreams){
        while(stream.emitted<stream.groups&&this.t>=stream.start+(stream.emitted+1)*stream.interval){
          const fromLeft=stream.emitted%2===0;
          stream.emitted++;
          const angle=fromLeft?Math.PI:0,x=this.x+Math.cos(angle)*this.entryDistance(angle,80);
          for(let i=0;i<stream.width;i++){
            const e=this.spawnUnit(stream.id,false,angle);if(!e)break;
            e.x=x;e.y=stream.y-(i-stream.width/2)*.08*worldUnits;
            e.pathAngle=fromLeft?0:Math.PI;e.speed*=1.5;e.stayOnCourse=true;e.departAt=stream.end;
          }
        }
      }
      this.dragonStreams=this.dragonStreams.filter(stream=>stream.emitted<stream.groups);
    }
    director(elapsed=0){
      if(this.training)return;
      if(this.forceRecall&&this.stageTime>=(this.nextRecall||0)){
        this.nextRecall=(Math.floor(this.stageTime/120)+1)*120;
        let index=0;
        const objects=[...this.drops.filter(d=>d.v>=0),...this.lightSources];
        for(const obj of objects){
          const site=obj.kind==="fieldUpgrade"&&this.sentinelSites?.find(p=>p.id===obj.id&&!p.awake);
          const angle=site?tau*(this.sentinelSites.indexOf(site)/4+1/16):index++*2.4,r=site?150:58+index%5*9;
          Object.assign(obj,this.insideDuelRing()?this.nearbySupplySite(angle,r,this,true):this.openGround({x:this.x+Math.cos(angle)*r,y:this.y+Math.sin(angle)*r},10));
          if(site){
            if(!site.recalled){this.notice="Guarded upgrades recalled · stop on one to claim it and wake its sentinel";this.messageUntil=this.t+6}
            Object.assign(site,{x:obj.x,y:obj.y,recalled:true});Object.assign(obj,{guarded:true,pull:false});
          }
        }
      }
      for(const site of this.sentinelSites||[]){
        if(site.awake||!site.collected&&(site.recalled||![this,this.wingmate].some(p=>p&&Math.hypot(p.x-site.x,p.y-site.y)<240)))continue;
        const guard=this.spawnUnit("MASK_"+passiveIDs[site.id],true,0,site);
        if(guard){site.awake=true;guard.species="Ancient Sith sentinel";this.notice="A Sith sentinel awakens";this.messageUntil=this.t+3}
      }
      if(this.t>=this.lightAt){this.lightAt=this.t+this.stage.period/1000;this.addLight()}
      if(this.world===13&&!this.boss){const son=this.spawnUnit("DIRECTER",true);if(son){son.rank=2;son.speed=48;son.shotDamage=22;son.firePeriod=1.8;son.hp=son.maxHp=Math.max(1200*this.enemyHealthMultiplier,son.hp);this.boss=true}}
      if(this.world===10&&this.stageTime>=840&&!this.eclipseSpawned&&!this.knownRelics?.includes(7)){
        const e=this.spawnUnit("MOON_TRINACRIA",true);if(e){e.eclipse=true;this.eclipseSpawned=true}
      }
      if(this.world===9&&!this.archiveSpawned&&[this,this.wingmate].some(p=>p&&!p.downed&&Math.hypot(p.x,p.y-1600)<340)){
        const e=this.spawnUnit("SKETAMARI",true,0,{x:0,y:1600});if(e){e.hp=e.maxHp=Math.max(800,this.level*45)*this.enemyHealthMultiplier;e.speed=28;delete e.pathAngle;e.archiveKeeper=true;this.archiveSpawned=true}
      }
      if(this.world===4&&this.stageTime>=1800&&!this.testamentSpawned&&this.knownRelics?.includes(7)&&!this.knownRelics.includes(9)){
        this.enemies=this.enemies.filter(e=>!e.refID);this.returningEnemies=[];this.hazards=[];
        const e=this.spawnUnit("BOSS_ENDER",true);if(e){e.hp=e.maxHp=Math.max(1200,this.level*55)*this.enemyHealthMultiplier;e.speed=48;e.firePeriod=2;e.testamentKeeper=true;this.testamentSpawned=true}
      }
      if(this.boss)return;
      if(this.testamentSpawned&&!this.knownRelics?.includes(9)&&!this.foundRelics?.includes(9)){
        if(this.enemies.some(e=>e.testamentKeeper&&e.hp>0))return;
        if(!this.endless){this.stageOffset=(this.stageOffset||0)-elapsed;return}
      }
      if(this.returningEnemies?.length){
        for(const entry of this.returningEnemies)if(entry.at<=this.t){entry.enemy.id=++this.serial;this.enemies.push(entry.enemy)}
        this.returningEnemies=this.returningEnemies.filter(entry=>entry.at>this.t);
      }
      this.cullRegularEnemies();
      const limit=this.stage.mods.TimeLimit,base=Number.isFinite(this.cycleStart)?this.cycleStart:(this.cycle-1)*limit;
      if(this.endless&&this.stageTime>=base+limit){
        if(this.world===10&&!this.reaperTime&&this.enemies.some(e=>e.eclipse&&e.hp>0))return;
        this.cycle++;this.cycleStart=this.stageTime<base+limit+60?base+limit:this.stageTime;this.reaperTime=true;this.stageMinute=-1;this.stageEvents=[];
        this.notice="Cycle "+this.cycle+" · waves restart, enemies strengthen";this.messageUntil=this.t+6;
      }
      if(this.world!==6&&!this.endless&&this.stageTime>=limit){
        if(this.world===10&&this.eclipseSpawned&&!this.reaperTime&&this.enemies.some(e=>e.eclipse&&e.hp>0))return;
        const minute=Math.floor(this.stageTime/60);
        if(this.stageMinute!==minute){
          if(!this.reaperTime){this.enemies=this.enemies.filter(e=>!e.refID||e.testamentKeeper);this.reaperTime=true;this.notice=(this.secured?"Sector cleared":"Time limit reached")+" · Imperial Inquisitors inbound";this.messageUntil=this.t+5}
          this.stageMinute=minute;const pursuer=this.spawnUnit("BOSS_XLDEATH",true);
          if(pursuer){pursuer.reaper=true;pursuer.speed*=.8;pursuer.knockback=0;pursuer.gemXP=0;this.setEnemyForm(pursuer,pursuer.form)}
        }
        return;
      }
      if(this.world===7&&this.stageTime>=(this.nextFelucianScouts??0)){
        this.nextFelucianScouts=this.stageTime+15;
        const active=this.enemies.filter(e=>e.refID==="MOON_FISHMAN"&&e.hp>0).length;
        let remaining=Math.min(3,8-active);
        for(let attempt=0;attempt<12&&remaining>0;attempt++){
          if(this.spawnRegular("MOON_FISHMAN"))remaining--;
        }
      }
      const cycleTime=this.endless?Math.max(0,this.stageTime-(Number.isFinite(this.cycleStart)?this.cycleStart:(this.cycle-1)*limit)):this.stageTime;
      const minute=Math.min(29,Math.floor(cycleTime/60));
      if(this.world===8&&minute!==this.stageMinute)this.acresStage=["FOREST","LIBRARY","WAREHOUSE","TOWER","CHAPEL"][Math.floor(this.random()*5)];
      const waves=this.acresStage?data.stages[this.acresStage].waves:this.stage.waves;
      const wave=waves.findLast(w=>w.minute<=minute)||waves[0];
      const opening=minute===0&&this.stageMinute!==0;
      if(this.stageMinute!==minute){
        this.stageMinute=minute;
        this.stageEvents=this.stageEvents.filter(ev=>ev.left>0);
        for(const ev of wave.events||[])this.stageEvents.push({...ev,realAt:this.t-(cycleTime-minute*60)/(this.fast?2:1)+(ev.delay||0)/1000,left:1+(ev.repeat||0),minute});
        let carrier,rewards=0;
        for(const id of wave.bosses||[]){
          const e=this.spawnUnit(id,true);
          if(!e)continue;
          carrier??=e;
          if(this.world===11&&wave.treasure&&!rewards)rewards=this.rollChest(wave.treasure);
          if(minute===25&&this.world<=6)e.unlockHyper=true;
        }
        if(this.world===14&&wave.arcanaHolder){
          const holder=this.spawnUnit(wave.arcanaHolder,true);
          if(holder)holder.prize={...wave.arcanaTreasure,prizeTypes:wave.arcanaTreasure.prizeTypes.map(id=>id==="EVO_ARCANA"?"EVOLUTION":id)};
        }
        if(carrier&&wave.treasure){
          if(this.world!==11)carrier.prize=wave.treasure;
          else if(rewards)carrier.prize={...wave.treasure,rewards};
        }
        this.spawnAt=0;
      }
      for(const event of this.stageEvents)if(event.left&&(event.realAt===undefined?this.stageTime>=event.at:this.t>=event.realAt)){
        if((event.eventType==="STALKER"||this.enemies.length<500)&&(!event.chance||this.random()*100<=event.chance/this.stats.luck))this.waveEvent(event,waves.findLast(w=>w.minute<=(event.minute??minute))||waves[0]);event.left--;event.realAt=(event.realAt??this.t)+Math.max(.1,(event.delay||1000)/1000);
      }
      if(this.pileWalls?.length)this.advancePileWalls();
      if(this.dragonStreams?.length)this.advanceDragonStreams();
      if(this.t<this.spawnAt||!wave.enemies?.length)return;
      const cycleBoost=1+(this.cycle-1)*.5;
      this.spawnAt=this.t+(wave.frequency||1000)/1000/this.threat/cycleBoost;
      const charm=this.stats.charm||0,maximum=300+charm;
      const min=Math.min(maximum,Math.ceil(((wave.minimum||0)+charm)*this.threat*cycleBoost));
      let count=this.enemies.filter(e=>e.refID&&!e.departAt&&e.hp>0).length;
      if(this.world===12){
        const groupSize=Math.ceil((opening?12:2)*this.threat);
        for(let i=0;i<Math.min(groupSize,min-count);i++)this.spawnRegular(wave.enemies[i%wave.enemies.length]);
        return;
      }
      if(this.world===14){
        const target=opening?Math.max(this.stage.starting,min):min;
        while(count<target){
          if(!this.spawnRegular(wave.enemies[count%wave.enemies.length]))break;
          count++;
        }
        return;
      }
      const passes=opening?this.stage.starting:1;
      for(let pass=0;pass<passes;pass++){
        if(count>=min&&this.stage.spawnLanes)return;
        let attempts=0;
        do{
          let spawned=false;
          for(const id of wave.enemies){
            if(count>=maximum||this.enemies.length>=720)return;
            if(this.spawnRegular(id)){count++;spawned=true}
          }
          if(!spawned&&attempts===0)break;
          attempts++;
        }while(count<min&&attempts<maximum);
      }
    }
    weaponStats(id){
      const rank=this.gear[id],rows=sheet(id);
      if((id==="disc"||id==="booma")&&rank===9)return cumulative(rows,8);
      return rank===9&&rows[0].evoInto?cumulative(equipment[rows[0].evoInto],rows[0].evoInto==="SILF3"?(this.airWingRank||1):1):cumulative(rows,rank);
    }
    volleyCooldown(id,w,walking=this.walking){
      const interval=Math.max(.04,(w.interval||100)/1000*Math.max(.1,this.stats.cooldown))+(w.intervalDependsOnDuration?(w.duration||0)/1000:0);
      return id==="mind"?Math.max(15,interval*(this.doctrine("move")&&walking?.75:1)):interval*(this.doctrine("move")&&walking?.75:1);
    }
    strideRate(id){return id==="staff"?1+6*this.stats.moveSpeed:id==="sundering"?1+this.stats.moveSpeed:1}
    doctrineCopies(id){
      if(!this.doctrine("amount")||singleCast.has(id))return 0;
      const first=starter(this.pilot);
      return id===first||first==="darts"&&["flechettes","plasmaDarts"].includes(id)?3:1;
    }
    volleyCopies(id,w){
      if(singleCast.has(id)||((id==="dl44"||id==="holdout")&&this.gear[id]===9))return 1;
      return Math.max(1,Math.floor((w.amount||1)+Math.min(10,this.stats.amount)+this.doctrineCopies(id)));
    }
    describeRank(id){
      if(!sheet(id))return "";
      if(passiveIDs[id])return describe(sheet(id)[this.gear[id]||0]||{})||Galaxy.gear[id][1];
      const union=this.gear[id]===9&&["redWing","goldWing"].includes(id),ranks=union?equipment.SILF3:sheet(id),rank=Math.min(8,this.nextRank(id));
      const next=cumulative(ranks,rank),last=this.gear[id]?cumulative(ranks,rank-1):next,stats=this.stats;
      const change=(read,unit,digits=1)=>{
        const [from,to]=[last,next].map(w=>Number(read(w).toFixed(digits)));
        return (from===to?"":from+" → ")+to+unit;
      };
      const gains=[
        ["power",w=>10*w.power*Math.min(10,stats.power)," damage"],
        ["area",w=>100*w.area*Math.min(10,stats.area),"% area"],
        ["speed",w=>100*w.speed*Math.min(5,stats.speed),"% speed"],
        ["duration",w=>w.duration*Math.min(5,stats.duration)/1000," s duration",2],
        ["penetrating",w=>w.penetrating," pierce"],
        ["chance",w=>Math.min(100,100*w.chance*stats.luck),id==="mind"?"% chance to keep XP":"% vent chance"]
      ].filter(([key])=>last[key]!==next[key]).map(([,...gain])=>change(...gain));
      const moving=w=>this.volleyCooldown(id,w,true)/this.strideRate(id);
      const cooldown=id==="staff"?change(moving," s cooldown while moving",2):
        id==="sundering"?change(w=>this.volleyCooldown(id,w,false)," s cooldown",2)+", "+change(moving," s while moving",2):
        change(w=>this.volleyCooldown(id,w)," s cooldown",2);
      const bolts=id==="dl44"||id==="holdout"?4:1,count=singleCast.has(id)?[]:[change(w=>bolts*this.volleyCopies(id,w),union?" per zone":" per attack")];
      return equipmentText[union?"airWing":id]+" "+[...gains,cooldown,...count].join(" · ")+".";
    }
    shotGrid(targets){
      let grid=shotStores.get(this);
      if(!grid){
        grid={head:new Int32Array(4096).fill(-1),used:new Int32Array(4096),usedCount:0,size:96};
        shotStores.set(this,grid);
      }
      for(let i=0;i<grid.usedCount;i++)grid.head[grid.used[i]]=-1;
      grid.usedCount=0;
      if(!grid.next||grid.next.length<targets.length){
        const count=Math.max(1024,targets.length*2);
        grid.next=new Int32Array(count);grid.column=new Float64Array(count);grid.row=new Float64Array(count);grid.mask=new Uint32Array(Math.ceil(count/32));
      }
      const {head,next,column,row,size}=grid;let radius=0;
      for(let i=0;i<targets.length;i++){
        const e=targets[i];if(e.hp<=0)continue;
        const x=Math.floor((e.x+(e.bodyX||0))/size),y=Math.floor((e.y+(e.bodyY||0))/size);
        radius=Math.max(radius,e.bodyR||e.r);
        const slot=(x&63)|((y&63)<<6);
        column[i]=x;row[i]=y;next[i]=head[slot];
        if(head[slot]<0)grid.used[grid.usedCount++]=slot;
        head[slot]=i;
      }
      grid.targets=targets;grid.radius=radius;
      return grid;
    }
    shotCandidates(grid,fromX,fromY,s){
      const {head,next,column,row,size,targets,mask}=grid;
      if(!head)return targets;
      const r=(s.radius||7)*s.size+grid.radius;
      const minX=Math.floor((Math.min(fromX,s.x)-r)/size),maxX=Math.floor((Math.max(fromX,s.x)+r)/size);
      const minY=Math.floor((Math.min(fromY,s.y)-r)/size),maxY=Math.floor((Math.max(fromY,s.y)+r)/size);
      if((maxX-minX+1)*(maxY-minY+1)>targets.length)return targets;
      mask.fill(0);
      let count=0;
      for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)
        for(let i=head[(x&63)|((y&63)<<6)];i>=0;i=next[i]){
          if(column[i]!==x||row[i]!==y)continue;
          if(++count>targets.length/3)return targets;
          mask[i>>>5]|=1<<(i&31);
        }
      const candidates=[];
      for(let i=0;i<Math.ceil(targets.length/32);i++){
        for(let bits=mask[i];bits;bits&=bits-1){
          const lowest=31-Math.clz32(bits&-bits);
          candidates.push(targets[i*32+lowest]);
        }
      }
      return candidates;
    }
    advanceWeapons(dt){
      this.tickDoctrines();
      if(this.pendingEvolutionVoice&&!this.chestReveals?.length){
        this.events.add(this.pendingEvolutionVoice);this.pendingEvolutionVoice=null;
      }
      if(this.gear.sundering){
        if(this.walking){this.bladeTravel=(this.bladeTravel||0)+baseSpeed*this.stats.moveSpeed*dt;this.bladeStop=0}
        else if((this.bladeStop=(this.bladeStop||0)+dt)>.5)this.bladeTravel=0;
      }
      if(this.flameUntil>this.t&&this.t>=(this.flameAt||0)){this.blast("flame",this.x,this.y,flameReach,5,"line",this.facing);this.flameAt=this.t+.1}
      this.volleyQueue??=[];this.zones??=[];
      for(const f of this.fx)if(f.k==="forceDominion"){f.x=this.x;f.y=this.y}
      if(this.stormEchoes){for(const hit of this.stormEchoes)if(hit.at<=this.t){this.blast("lightning",hit.x,hit.y,hit.r,hit.power,"circle");this.fx.push({k:"lightning",tick:hit.at,charge:2,evolved:true,x:hit.x+12,y:hit.y-100,tx:hit.x,ty:hit.y,life:.24})}this.stormEchoes=this.stormEchoes.filter(hit=>hit.at>this.t)}
      for(const id of Object.keys(this.gear)){
        if(!weaponIDs[id])continue;
        if(id==="staff"&&!this.walking)continue;
        if((id==="goldWing"||id==="redWing")&&this.squadronRest?.[id]>this.t)continue;
        this.timer[id]=(this.timer[id]||0)-dt*(this.walking?this.strideRate(id):1);if(this.timer[id]>0)continue;
        const w=this.weaponStats(id),copies=this.volleyCopies(id,w);
        if(id==="goldWing"||id==="redWing"){
          this.squadronStart??={};this.squadronRest??={};
          if(this.squadronStart[id]===undefined||this.squadronRest[id]>0&&this.squadronRest[id]<=this.t){
            this.squadronStart[id]=this.t;this.squadronRest[id]=0;
            if(this.gear[id]===9)this.events.add("airWing");
          }
          if(this.t-this.squadronStart[id]>=w.duration*this.stats.duration/1000){
            this.squadronRest[id]=this.t+Math.max(.1,this.stats.cooldown)*2;continue;
          }
        }
        this.timer[id]=this.volleyCooldown(id,w);
        for(let i=0;i<copies;i++)this.volleyQueue.push({id,i,count:copies,at:this.t+i*(w.repeatInterval||0)/1000});
      }
      for(const v of this.volleyQueue)if(v.at<=this.t&&this.gear[v.id])this.attack(v);
      this.volleyQueue=this.volleyQueue.filter(v=>v.at>this.t);
      const targets=this.enemies.concat(this.crates);
      let references=0;
      if(targets.length>=64)for(const s of this.shots)if(s.reference&&++references===8)break;
      const shotGrid=references===8?this.shotGrid(targets):{targets};
      let orbitSpeed,returnStats;
      for(const s of this.shots){
        if(!s.reference)continue;
        const fromX=s.x,fromY=s.y;
        s.life-=dt;
        if(s.planted){
          if(this.walking){s.stopTime=0;s.angle=this.facing}
          else if((s.stopTime=(s.stopTime||0)+dt)>=.04+(s.index||0)*.05){
            this.events.add("staffPivot@"+this.pilot);s.planted=false;
            const multiplier=Math.min(5,this.stats.speed);
            const flight=multiplier===0?s.life:.15/Math.abs(multiplier);
            const speed=10*worldUnits*s.size*multiplier;
            s.vx=Math.cos(s.angle)*speed;s.vy=Math.sin(s.angle)*speed;s.hit.clear();s.life=flight;s.max=flight;
          }
        }
        if(s.id==="staff"&&s.evolved&&!s.planted&&this.t>=(s.trailAt||0)){this.zones.push({id:"staff",trail:true,x:s.x,y:s.y,r:20*s.size,damage:s.damage,until:this.t+.7,interval:.25,tick:this.t});s.trailAt=this.t+.15}

        const nativeBounce=["caster","disc","booma"].includes(s.id);
        const doctrineBounce=!nativeBounce&&this.doctrine("bounce");
        if(s.id==="choke"){
          orbitSpeed??=this.weaponStats("choke").speed||1;
          s.angle+=dt*(35/16)*this.stats.speed*orbitSpeed;s.x=this.x+Math.cos(s.angle)*s.orbit;s.y=this.y+Math.sin(s.angle)*s.orbit;
        }else{
          if(s.id==="rotors"&&!s.evolved)s.vy+=dt*6.25*worldUnits;
          if(s.id==="throw"){
            if(s.aimX===undefined){s.launchFactor=s.evolved?2:1.5;s.aimX=s.vx*(s.reversed?-1:1);s.aimY=s.vy*(s.reversed?-1:1)}
            const u=Math.min(1,s.max-s.life),factor=s.evolved?2-4*u:s.launchFactor+(-2-s.launchFactor)*u;
            s.vx=s.aimX*factor;s.vy=s.aimY*factor;
            if(factor<=0&&!s.reversed){s.reversed=true;s.hit.clear()}
          }
          s.x+=s.vx*dt;s.y+=s.vy*dt;
          if(s.id==="throw"&&s.reversed&&!s.catchCue&&Math.hypot(s.x-this.x,s.y-this.y)<24){s.catchCue=true;this.events.add("saberCatch@"+this.pilot)}
          let bounced=false;
          const bounces=nativeBounce||doctrineBounce;
          const nativeWall=nativeBounce||s.id==="bolt"||s.id==="handBlades"||s.id==="twins"||s.id==="rockets"&&!s.evolved;
          if(nativeWall){
            const wall=this.shotWall(fromX,fromY,s.x-fromX,s.y-fromY);
            if(wall){
              s.x=fromX+(s.x-fromX)*wall.t;s.y=fromY+(s.y-fromY)*wall.t;
              if(bounces&&(!doctrineBounce||(s.bounces||0)<3)){
                bounced=true;
                if(wall.crossX)s.vx*=-1;
                if(wall.crossY)s.vy*=-1;
                if(s.id==="disc")this.discImpact(s);
              }else s.life=0;
            }
          }
          if(bounces&&s.life>0){
            if((!doctrineBounce||(s.bounces||0)<3)&&Math.abs(s.x-this.x)>this.halfW&&s.vx*(s.x-this.x)>0){this.ricochet(s,Math.sign(this.x-s.x),0);bounced=true}
            if((!doctrineBounce||(s.bounces||0)<3)&&Math.abs(s.y-this.y)>this.halfH&&s.vy*(s.y-this.y)>0){this.ricochet(s,0,Math.sign(this.y-s.y));bounced=true}
            if(bounced&&doctrineBounce)s.bounces=(s.bounces||0)+1;
            if(bounced&&s.id==="caster"&&s.evolved){
              s.hit.clear();
              if(this.t>=(s.burstAt||0)){this.casterBurst(s.x,s.y,s.size,s.damage);s.burstAt=this.t+.2}
            }
          }
        }
        const dx=s.x-fromX,dy=s.y-fromY,d2=dx*dx+dy*dy;
        const hits=[];
        for(const e of this.shotCandidates(shotGrid,fromX,fromY,s)){
          if(e.hp<=0||s.hit.has(e.id)&&(!s.rehit||this.t<(s.lastHits?.[e.id]??-Infinity)+s.rehit))continue;
          const ex=e.x+(e.bodyX||0)-fromX,ey=e.y+(e.bodyY||0)-fromY;
          const r=(e.bodyR||e.r)+(s.radius||7)*s.size,along=dx*ex+dy*ey;
          const nearest=Math.max(0,Math.min(1,along/(d2||1)));
          if((ex-nearest*dx)**2+(ey-nearest*dy)**2>r*r)continue;
          const entry=d2?Math.max(0,(along-Math.sqrt(Math.max(0,along*along-d2*(ex*ex+ey*ey-r*r))))/d2):0;
          hits.push({e,entry});
        }
        if(hits.length>1)hits.sort((a,b)=>a.entry-b.entry);
        for(const {e,entry} of hits){
          if(s.pierce<=0&&!(doctrineBounce&&(s.bounces||0)<3))break;
          if(e.hp<=0)continue;
          if(s.rehit)(s.lastHits??={})[e.id]=this.t;
          if(s.id==="choke"&&!e.crate&&this.t>=(s.markAt||0)){
            this.fx.push({k:"gripMark",victim:e.id,x:e.x,y:e.y-e.r*.55,r:e.r,life:.28,evolved:s.evolved});s.markAt=this.t+.12;
          }
          if(s.id==="rockets"){this.fx.push({k:"blast",rocket:true,evolved:s.evolved,x:e.x,y:e.y,r:24,life:.28});this.events.add("rocketImpact")}
          if(doctrineBounce&&(s.bounces||0)<3&&s.pierce<=1){
            s.hit.add(e.id);
            s.x=fromX+entry*dx;s.y=fromY+entry*dy;
            const heading=Math.atan2(s.vy,s.vx);
            this.ricochet(s,s.x-e.x-(e.bodyX||0),s.y-e.y-(e.bodyY||0));
            s.bounces=(s.bounces||0)+1;
            this.damage(e,s.damage,heading,s.push,s.id);
            break;
          }
          s.hit.add(e.id);s.pierce--;
          if(s.id==="disc"||s.id==="booma"){
            s.x=fromX+entry*dx;s.y=fromY+entry*dy;
            if(s.id==="disc")this.discImpact(s);
            const heading=Math.atan2(s.vy,s.vx);
            this.ricochet(s,s.x-e.x-(e.bodyX||0),s.y-e.y-(e.bodyY||0));
            this.damage(e,s.damage,heading,s.push,s.id);break;
          }
          const w=s.evolved&&s.id==="throw"&&!e.crate?(returnStats??=this.weaponStats(s.id)):null;
          const crit=w&&this.random()<w.critChance*this.stats.luck;
          this.damage(e,crit?s.damage*w.critMul:s.damage,Math.atan2(s.vy,s.vx),s.push,s.id);
        }
      }
      for(const s of this.shots){
        if(s.id==="plasmaDarts"&&(s.life<=0||s.pierce<=0))this.zones.push({id:s.id,x:s.x,y:s.y,r:19*s.size,damage:s.damage,until:this.t+.7,interval:.25,tick:this.t});
        if(s.id==="booma"&&s.life<=0&&s.detonates){
          this.blast("booma",s.x,s.y,worldUnits*.48*s.size,s.damage*2,"circle");
          this.events.add("dioxisVent");
        }
      }
      const reference=this.shots.filter(s=>s.reference&&s.life>0&&s.pierce>0);
      this.shots=this.shots.filter(s=>!s.reference);
      if(this.shots.length)this.advanceShots(dt);
      this.shots.push(...reference);
      for(const z of this.zones){
        if(z.corridor){
          z.x=this.x;z.y=this.y;z.r=z.rMax*(.5-.5*Math.cos(Math.PI*Math.min(2,this.t-z.start)));
          for(const e of this.enemies){
            if(e.hp<=0||z.hit[e.id]||(data.enemies[e.refID]?.res_Corridor||0)>=1||Math.hypot(e.x+(e.bodyX||0)-z.x,e.y+(e.bodyY||0)-z.y)>z.r+(e.bodyR||e.r))continue;
            z.hit[e.id]=true;this.damage(e,e.hp*.5,Math.atan2(e.y-z.y,e.x-z.x),0,z.id);
          }
          continue;
        }
        if(z.until<this.t||z.tick>this.t)continue;
        if(z.follow){z.r=Math.min(z.rMax||z.r,z.r+2);const a=Math.atan2(this.y-z.y,this.x-z.x);z.x+=Math.cos(a)*8;z.y+=Math.sin(a)*8}
        z.tick=this.t+z.interval;
        if(z.cut){this.blast(z.id,z.x,z.y,z.r,z.damage,"cut",z.angle,z);continue}
        if(z.beam){
          const a=z.angle+this.t*1.8*this.stats.speed,c=Math.cos(a),s=Math.sin(a),push=this.weaponStats(z.id).knockback??1;
          for(const e of targets){
            const dx=e.x+(e.bodyX||0)-this.x,dy=e.y+(e.bodyY||0)-this.y,r=e.bodyR||e.r;
            const along=dx*c+dy*s;
            if(e.hp>0&&along>=-r&&along<=z.reach+r&&Math.abs(dx*s-dy*c)<r+z.r)this.damage(e,z.damage,a,push,z.id);
          }
          this.fx.push({k:"crossfire",x:this.x,y:this.y,a,r:z.reach,life:.17,tint:"#fb7e96"});continue;
        }
        this.blast(z.id,z.id==="fault"?this.x:z.x,z.id==="fault"?this.y:z.y,z.r,z.damage,z.id==="fault"?"column":z.trail?"trail":"circle");
      }
      this.zones=this.zones.filter(z=>z.until>this.t);
      if(shotGrid.head)shotGrid.targets=null;
    }
    blast(id,x,y,r,power,shape,a=0,cut=null){
      const evolved=this.gear[id]===9,draining=evolved&&(id==="saber"||id==="sundering");
      const weapon=this.gear[id]&&sheet(id)?this.weaponStats(id):null;
      const whipCut=id==="saber"&&shape==="cut",halfHeight=r*11/147;
      const line=shape==="line",directional=line||shape==="cut",lineCos=directional?Math.cos(a):0,lineSin=directional?Math.sin(a):0;
      let shock=null;
      const enemies=this.enemies,crates=this.crates,count=enemies.length,total=count+crates.length;
      for(let i=0;i<total;i++){
        const e=i<count?enemies[i]:crates[i-count];
        if(e.hp<=0||cut?.hit[e.id])continue;
        const dx=e.x+(e.bodyX||0)-x,dy=e.y+(e.bodyY||0)-y,body=e.bodyR||e.r;
        const along=line?dx*lineCos+dy*lineSin:0,across=line?dy*lineCos-dx*lineSin:0;
        const hit=whipCut?Math.hypot(Math.max(0,Math.abs(dx-lineCos*r/2)-r/2),Math.max(0,Math.abs(dy)-halfHeight))<=body:
          shape==="cut"?dx*lineCos+dy*lineSin>-body&&dx*lineCos+dy*lineSin<r+body&&Math.abs(dx*lineSin-dy*lineCos)<(cut?.width??18)+body:
          line?along>-body&&along<r+body&&Math.abs(across)<flameHalfWidth+body:
          shape==="column"?Math.abs(dx)<r+body&&Math.abs(dy)<(this.halfH||240):Math.abs(dx)<r+body&&Math.abs(dy)<r+body&&Math.hypot(dx,dy)<r+body;
        if(hit){
          if(cut)cut.hit[e.id]=true;
          const wasAlive=e.hp>0;
          const crit=(draining||id==="sundering")&&weapon&&!e.crate&&this.random()<weapon.critChance*this.stats.luck;
          if(crit&&draining){
            const healAt=id==="saber"?"drainAt":"reckoningHealAt";
            if(this.t>=(this[healAt]||0)){
              this.recover(8);this[healAt]=this.t+(id==="saber"?1:.5);
            }
            if(id==="sundering"&&shape==="cut"&&this.t>=(this.reckoningBurstAt||0)){
              this.reckoningBurstAt=this.t+.5;shock={x:e.x,y:e.y};
            }
          }
          this.damage(e,crit?power*weapon.critMul:power,Math.atan2(dy,dx),shape==="trail"?0:weapon?.knockback??(id==="remote"||id==="flame"||id==="pulse"?0:1),id);
          const row=data.enemies[e.refID];
          if(e.hp>0&&row&&!(row.res_Debuffs>=1)){
            if(id==="pulse"){
              if(e.knockback<(row.maxKnockback??1))e.knockback=Math.min(row.maxKnockback??1,e.knockback+.3);
              if(e.freezeRes>0)e.freezeRes=Math.max(0,e.freezeRes-.1);
            }
            if(id==="fault"&&evolved&&(e.slowFactor??1)>.2){
              e.baseSlowSpeed??=e.speed;e.slowFactor=Math.max(.2,(e.slowFactor??1)-.05);e.speed=e.baseSlowSpeed*e.slowFactor;
            }
          }
          if(this.gear.pulse===9&&id==="pulse"&&wasAlive&&e.hp<=0&&this.random()<.1*this.stats.luck){const hp=this.hp;this.recover(1);this.soulHeals=(this.soulHeals||0)+this.hp-hp}
        }
      }
      if(shock)this.blast(id,shock.x,shock.y,.28*worldUnits*weapon.area*Math.min(10,this.stats.area),power,"shock");
      if(cut?.shown)return;
      if(cut)cut.shown=true;
      if(shape==="shock"){this.fx.push({k:"blast",x,y,r,life:.28,evolved});return}
      if(["lightning","goldWing","redWing"].includes(id))return;
      if(["disc","caster","booma"].includes(id)){this.fx.push({k:id==="disc"?"flechetteBurst":id==="booma"?"dioxisVent":"ricochetBurst",x,y,r,life:.28,tint:id==="disc"?"#b9eaff":"#93ff74",evolved});return}
      if(shape==="line"){this.fx.push({k:"flame",x,y,r,a,width:flameHalfWidth,life:.25});return}
      if(shape==="column"){this.fx.push({k:"forceColumn",x,y,r,h:this.halfH||240,life:.32,evolved});return}
      if(whipCut){this.fx.push({k:"saber",ownerPilot:this.pilot,x,y,r,a,halfHeight,life:.2,evolved,tint:"#c685ff"});return}
      this.fx.push({ownerPilot:["saber","sundering"].includes(id)?this.pilot:undefined,k:id==="sundering"?"sundering":shape==="cut"?"saber":id==="remote"||id==="flame"||shape==="trail"?"blast":"pulse",x,y,r,a,width:.43,arc:shape==="cut"?.55:Math.PI,tint:id==="saber"?"#c685ff":id==="pulse"?"#a0ee83":undefined,life:.25,evolved:evolved&&shape!=="trail"});
    }
    burnIncendiary(f,targets){
      if(!f.reference)return super.burnIncendiary(f,targets);
      if(f.max-f.life<f.flight||f.life<=0)return;
      if(!f.landed){f.landed=true;this.events.add("grenadeBurst")}
      if(this.t<f.nextTick)return;
      f.nextTick=this.t+f.interval;
      const patch=f.patches[0];
      if(f.link){
        const dx=this.x-f.x-patch.x,dy=this.y-f.y-patch.y,d=Math.hypot(dx,dy);
        const step=Math.min(d,4.5*this.stats.moveSpeed+3.5*this.stats.speed);
        if(d){patch.x+=dx/d*step;patch.y+=dy/d*step}
        f.r=Math.min(f.rMax,f.r+this.stats.moveSpeed+this.stats.speed);
      }
      for(const e of targets){
        const dx=e.x+(e.bodyX||0)-f.x-patch.x,dy=e.y+(e.bodyY||0)-f.y-patch.y;
        const reach=f.r+(e.bodyR||e.r);
        if(e.hp>0&&Math.abs(dx)<=reach&&Math.abs(dy)<=reach&&Math.hypot(dx,dy)<=reach)this.damage(e,f.damage,Math.atan2(dy,dx),0,"remote","incendiary");
      }
    }
    casterBurst(x,y,area,power){
      this.blast("caster",x,y,.5*worldUnits*area,power,"circle");
    }
    hurt(...args){
      const hp=this.hp,guard=this.guardCharges,revived=this.revived;
      if(this.doctrineEffects?.size||this.endless)args[0]=(args[0]||0)*(this.doctrine("fury")?1.15:1)*(1+(this.cycle-1)*.25);
      super.hurt(...args);
      const taken=hp-this.hp;
      if(taken>0&&this.doctrine("reflect")){
        const source=args[5];
        const attacker=source&&typeof source==="object"?(source.hp>0?source:null):typeof source==="number"?this.enemies.find(e=>e.id===source&&e.hp>0):null;
        if(attacker)this.damage(attacker,taken*.025,Math.atan2(attacker.y-this.y,attacker.x-this.x),40,"djemSo");
        else if(source===undefined){
          const r=110*this.stats.area;
          for(const e of this.enemies)if(e.hp>0&&Math.hypot(e.x-this.x,e.y-this.y)<r+e.r)this.damage(e,taken*.025,Math.atan2(e.y-this.y,e.x-this.x),40,"djemSo");
        }
      }
      if(this.gear.caster!==9||this.t<(this.casterRetaliateAt||0))return;
      if(this.hp<hp||this.guardCharges<guard||this.revived>revived){
        const w=this.weaponStats("caster");
        this.casterRetaliateAt=this.t+.5;
        this.casterBurst(this.x,this.y,w.area*Math.min(10,this.stats.area),w.power*Math.min(10,this.stats.power));
      }
    }
    ricochet(s,nx,ny){
      const length=Math.hypot(nx,ny)||1,dot=(s.vx*nx+s.vy*ny)/length;
      if(dot>=0)return;
      s.vx-=2*dot*nx/length;s.vy-=2*dot*ny/length;
      if(s.id==="throw"){const aim=(s.aimX*nx+s.aimY*ny)/length;s.aimX-=2*aim*nx/length;s.aimY-=2*aim*ny/length}
    }
    discImpact(s){
      if(s.evolved)this.blast("disc",s.x,s.y,32*s.size,s.damage,"circle");
      this.events.add(s.evolved?"shrapnelBurst":"discRebound");
    }
    squadronStrike(id,i,power,area,evolved){
      const direction=id==="goldWing"?1:-1;
      const zones=evolved?[direction,-direction]:[direction];
      for(const side of zones){
        const a=this.t*1.4*this.stats.speed*side+side*Math.PI/2;
        const offset=this.random()*tau,r=Math.sqrt(this.random())*worldUnits*.20;
        const x=this.x+Math.cos(a)*worldUnits*.78+Math.cos(offset)*r;
        const y=this.y+Math.sin(a)*worldUnits*.78+Math.sin(offset)*r;
        this.blast(id,x,y,.13*worldUnits*area,power,"circle");
        this.fx.push({k:"strafe",evolved,flyby:i===0,gold:side===1,x,y,a:a+Math.PI/3,life:.22,tint:side===1?"#ffd775":"#ff8877",r:.13*worldUnits*area});
      }
      if(!i&&!evolved)this.events.add(id==="goldWing"?"goldStrike":"redStrike");
    }
    castStasis(evolved,w){
      this.stasisTick=((this.stasisTick??8)+1)%12;
      const a=this.stasisTick*tau/12,r=.32*worldUnits,duration=w.duration*this.stats.duration/1000;
      for(const e of this.enemies){
        if(e.hp<=0||e.frozen>this.t||(data.enemies[e.refID]?.res_Freeze||0)>1)continue;
        for(let i=1;i<=6;i++){
          const x=this.x+Math.cos(a)*.5*worldUnits*i,y=this.y+Math.sin(a)*.5*worldUnits*i;
          if(Math.hypot(e.x+(e.bodyX||0)-x,e.y+(e.bodyY||0)-y)>r+(e.bodyR||e.r))continue;
          this.freezeEnemy(e,this.t+duration);e.stasisUntil=e.frozen;break;
        }
      }
      this.fx.push({k:"stasisRay",ownerPilot:this.pilot,x:this.x,y:this.y,a,r:3*worldUnits,life:.7,evolved});
      this.events.add("forceStasis");
      if(evolved&&this.stasisTick===9){
        (this.zones??=[]).push({id:"stasisBeam",corridor:true,x:this.x,y:this.y,r:0,rMax:this.halfW||660,damage:0,until:this.t+2,start:this.t,hit:{}});
        this.fx.push({k:"forceDominion",ownerPilot:this.pilot,x:this.x,y:this.y,r:this.halfW||660,life:2});
        this.events.add("forceDominion");
      }
    }
    attack({id,i,count}){
      const w=this.weaponStats(id),evolved=this.gear[id]===9||id==="handBlades";
      let saberIndex;
      if([12,20].includes(this.pilot)&&["saber","throw","rotors"].includes(id)){
        const casts=this.saberCasts??={};
        if(!i)casts[id]=(casts[id]||0)+1;
        saberIndex=(casts[id]||1)-1+i;
      }
      if(id==="stasisBeam"){this.castStasis(evolved,w);return}
      const limit=w.poolLimit*2;
      const pool=id==="remote"?this.fields:id==="fault"?this.zones:this.shots;
      if(pool?.length>=limit){
        let count=0,oldest;
        for(const obj of pool){
          const matches=id==="remote"?obj.reference&&obj.k==="incendiary"&&!!obj.link===evolved:
            obj.id===id&&!!obj.evolved===evolved&&(id==="fault"||obj.reference);
          if(matches){oldest??=obj;count++}
        }
        if(count>=limit){
          if(id!=="staff")return;
          pool.splice(pool.indexOf(oldest),1);
        }
      }
      const walkingBonus=id==="sundering"?Math.min(this.gear[id]*.5,(this.bladeTravel||0)/2000):0;
      const power=((w.power||1)+walkingBonus+(id==="pulse"&&evolved?Math.min(6,(this.soulHeals||0)/60):0))*Math.min(10,this.stats.power),area=Math.max(.25,w.area*Math.min(10,this.stats.area));
      let eligible;
      const targets=()=>eligible??=(this.enemies.concat(this.crates).filter(e=>e.hp>0));
      const closest=()=>targets().reduce((best,e)=>!best||(e.x-this.x)**2+(e.y-this.y)**2<(best.x-this.x)**2+(best.y-this.y)**2?e:best,null);
      const target=["rockets","lightning","remote","caster","darts","flechettes","plasmaDarts"].includes(id)?targets()[Math.floor(this.random()*targets().length)]:["bolt","throw","choke"].includes(id)?closest():null;
      let a=target?Math.atan2(target.y-this.y,target.x-this.x):this.facing;
      if(id==="mind"){
        const keep=evolved||this.random()<w.chance*this.stats.luck;
        for(const e of targets()){
          if(!e.refID||Math.abs(e.x-this.x)>this.halfW||Math.abs(e.y-this.y)>this.halfH||data.enemies[e.refID].res_Rosary)continue;
          this.defeatByPurge(e,id,evolved&&e.drowner?"evolvedMind":id);
          if(evolved&&e.hp<=0)this.drops.push({x:e.x,y:e.y,v:1});
        }
        for(const g of this.drops){
          if(!(g.v>0))continue;
          if(evolved)g.pull=true;
          else if(!keep&&Math.abs(g.x-this.x)<=this.halfW&&Math.abs(g.y-this.y)<=this.halfH)g.gone=true;
        }
        for(let j=this.drops.length-1;j>=0;j--)if(this.drops[j].gone)this.drops.splice(j,1);
        this.fx.push({k:"mindWave",x:this.x,y:this.y,r:Math.hypot(this.halfW,this.halfH),life:.55,tint:evolved?"#ffdf9e":"#9db9ff"});
        this.events.add(evolved?"forceHarmony":"mindTrick");return;
      }
      if(id==="goldWing"||id==="redWing"){this.squadronStrike(id,i,power,area,evolved);return}
      if((id==="dl44"||id==="holdout")&&evolved){
        const revivals=Math.min(10,Math.max(0,this.stats.revivals-(this.revived||0)));
        const beams=Math.max(1,w.amount+this.stats.amount+revivals+this.doctrineCopies(id));
        const reach=Math.hypot(this.halfW,this.halfH);
        for(let j=0;j<beams;j++)this.zones.push({id,beam:true,evolved:true,angle:j*tau/beams,r:9*area,reach,damage:power+revivals*.1*Math.min(10,this.stats.power),until:this.t+1,interval:w.hitBoxDelay/1000,tick:this.t});
        this.events.add("crossfireVolley");return;
      }
      const sound={darts:"holdoutShot",flechettes:"hanBlaster",plasmaDarts:"crossfireVolley",dl44:"hanBlaster",holdout:"holdoutShot",disc:"discThrow",booma:"dioxisLaunch",saber:"saber",staff:"staff",sundering:"sundering",throw:"saberFlight",pulse:"pulse",choke:evolved?"crimsonCyclone":"voltaicOrbit",fault:"forcePush",rotors:"rotorSweep",lightning:"arc",bolt:"bolt",handBlades:"handBladeCast",twins:"fulcrumCut",caster:"caster",rockets:"rocketLaunch",remote:"grenadeToss"}[id];
      if(!i)this.events.add(["saber","saberFlight","rotorSweep","staff","sundering","handBladeCast","fulcrumCut"].includes(sound)?sound+"@"+this.pilot:sound);
      if(id==="staff"){
        if(!this.walking)return;
        this.shots.push({id,ownerPilot:this.pilot,reference:true,k:"throw",radius:.08*worldUnits,index:i,x:this.x-Math.cos(this.facing)*18,y:this.y-Math.sin(this.facing)*18,vx:0,vy:0,angle:this.facing,planted:true,life:(w.duration||1000)*Math.min(5,this.stats.duration)/1000,max:(w.duration||1000)*Math.min(5,this.stats.duration)/1000,size:area,damage:power,pierce:999,hit:new Set(),push:1,rehit:w.hitBoxDelay/1000,refresh:this.t+w.hitBoxDelay/1000,evolved});
        return;
      }
      if(["saber","sundering"].includes(id)){
        a=id==="sundering"?this.facing:(this.walkLeft?Math.PI:0)+(i%2?Math.PI:0);
        const reach=id==="saber"?1.47*worldUnits*area:75*area*Math.min(5,Math.max(1,this.stats.speed));
        const x=id==="saber"?this.x+Math.cos(a)*(.64*worldUnits-reach/2):this.x;
        const y=id==="saber"?this.y-.16*worldUnits*(1+i):this.y-Math.floor(i/2)*8;
        if(id==="sundering"){
          const cut={id,x,y,r:reach,width:18*area,angle:a,cut:true,hit:{},damage:power,until:this.t+w.duration*Math.min(5,this.stats.duration)/1000,interval:.05,tick:this.t+.05};
          (this.zones??=[]).push(cut);
          this.blast(id,x,y,reach,power,"cut",a,cut);
        }else{
          this.blast(id,x,y,reach,power,"cut",a);
          const effect=this.fx.at(-1);
          if(saberIndex!==undefined&&effect?.k==="saber")effect.saberIndex=saberIndex;
        }
        return;
      }
      if(id==="pulse"){this.blast(id,this.x,this.y,(.32*worldUnits)*area,power,"circle");return}
      if(id==="lightning"){
        if(target){if(evolved){(this.stormEchoes??=[]).push({x:target.x,y:target.y,at:this.t+.8,r:.16*worldUnits*area,power})}this.fx.push({k:"lightning",tick:this.t,charge:evolved?2:1,evolved,x:target.x-12,y:target.y-90,tx:target.x,ty:target.y,a:0,r:35,life:.25});this.blast(id,target.x,target.y,.16*worldUnits*area,power,"circle")}
        return;
      }
      if(id==="remote"||id==="fault"){
        const dist=60+this.random()*100;
        const x=id==="fault"?this.x:this.x+Math.cos(a)*dist,y=id==="fault"?this.y:this.y+Math.sin(a)*dist;
        if(id==="remote"){
          const firstTarget=count<4&&i===0?closest():null;
          const flight=.75,max=flight+w.duration*Math.min(5,this.stats.duration)/1000;
          this.fields.push({k:"incendiary",reference:true,x:this.x,y:this.y,patches:[{x:(firstTarget?.x??x)-this.x,y:(firstTarget?.y??y)-this.y}],r:.16*worldUnits*area,rMax:.24*worldUnits*area,damage:power,flight,max,life:max,link:evolved?max:0,interval:(w.hitBoxDelay||500)/1000,nextTick:this.t+flight});
          return;
        }
        this.zones.push({id,x,y,evolved,r:.16*worldUnits*area,damage:power,until:this.t+w.duration*Math.min(5,this.stats.duration)/1000,interval:(w.hitBoxDelay||500)/1000,tick:this.t});
        return;
      }
      if(id==="dl44"||id==="holdout"){
        a=id==="holdout"?0:Math.PI/4;
      }
      if(id==="disc"||id==="booma")a=this.random()*tau;
      if(id==="twins"||id==="handBlades")a=this.facing+(this.random()-.5)*.09;
      if(id==="caster"&&!target)a=this.random()*tau;
      if(id==="rotors")a=evolved?i*tau/count:-Math.PI/2+(this.random()-.5)*1.1;
      const speed=worldUnits*(evolved?1:shotSpeed[id]||1)*(w.speed||1)*Math.min(5,this.stats.speed)*this.stage.mods.ProjectileSpeed,life=["choke","caster","disc","booma","darts","flechettes","plasmaDarts"].includes(id)?(w.duration||3000)*Math.min(5,this.stats.duration)/1000:2.6;
      const radius=(evolved&&["rockets","rotors"].includes(id)?16:shotRadius[id]||8)*worldUnits/100;
      const s={id,ownerPilot:["throw","rotors","twins","handBlades"].includes(id)?this.pilot:undefined,radius,reference:true,k:["throw","rotors","choke","twins","handBlades"].includes(id)?"throw":id==="caster"?"caster":"bolt",x:this.x,y:this.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life,max:life,hit:new Set(),pierce:w.penetrating||(["throw","choke","caster"].includes(id)||evolved?999:1),angle:i*tau/count,orbit:.5*worldUnits*Math.min(4.5,area),size:area,damage:power,push:w.knockback??1,evolved,rehit:(w.hitBoxDelay||0)/1000,refresh:this.t+(w.hitBoxDelay||0)/1000};
      if(saberIndex!==undefined)s.saberIndex=saberIndex;
      if(id==="throw"){
        s.launchFactor=evolved?2:1.5+.1*i;s.aimX=s.vx;s.aimY=s.vy;
        if(evolved&&i){s.x+=(this.random()-.5)*i*.2*worldUnits*area;s.y-=(this.random()-.5)*i*.2*worldUnits*area}
      }
      if(id==="disc"||id==="booma"){s.pierce=999;s.rehit=.22;s.refresh=this.t+.22;s.detonates=id==="booma"&&(evolved||this.random()<w.chance*this.stats.luck)}
      if(id==="choke"){s.size=1+.3*area;s.x+=Math.cos(s.angle)*s.orbit;s.y+=Math.sin(s.angle)*s.orbit}
      if(id==="dl44"||id==="holdout"){
        for(let j=0;j<4;j++){
          const angle=a+j*Math.PI/2;
          this.shots.push({...s,hit:new Set(),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed});
        }
      }else this.shots.push(s);
    }
  }
  return {Survivor,evolvedWeapon,startingDraft,survivorViewScale,spritePixel:worldUnits/100,data,starter,operativeIntel,recipe,describe,sheet,equipmentText,species};
}
if(typeof module!=="undefined")module.exports=createSurvivorRules;
