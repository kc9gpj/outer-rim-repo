const CombatAudio=(()=>{
  const cues={
    roar:["sawtooth",105,32,.55,.12,650],
    choke:["sawtooth",116,59,.38,.055,480],crush:["noise",1,1,.15,.1,880],
    cleave:["sawtooth",310,54,.22,.08,1450],gauntlet:["sine",155,233,.22,.08,1800],parry:["triangle",660,105,.23,.12,2300],
    elite:["triangle",392,588,.22,.08,2500],
    shatter:["noise",1,1,.12,.055,5400],
    splat:["noise",1,1,.12,.095,820],scrap:["triangle",860,112,.11,.055,2500],
    cache:["noise",1,1,.16,.11,2700],supply:["triangle",490,760,.21,.075,3200],
    arc:["sawtooth",620,101,.16,.075,3200],cryo:["noise",1,1,.32,.073,4600],siphon:["sine",230,68,.3,.10,1800],
    saber:["sawtooth",240,52,.24,.043,1800],throw:["triangle",620,90,.24,.08,2600],
    bolt:["square",1050,78,.11,.06,2300],caster:["sawtooth",440,51,.19,.09,1500],
    pulse:["sine",156,36,.34,.18,1600],remote:["sine",830,1280,.13,.055,2600],
    thermal:["triangle",820,940,.08,.055,2000],well:["sawtooth",120,47,.45,.05,660],
    echo:["sine",290,560,.38,.085,1600],fault:["sawtooth",200,52,.24,.055,850],
    impact:["noise",1,1,.045,.028,1700],
    hit:["noise",1,1,.055,.05,3100],
    blast:["noise",1,1,.32,.17,1300],break:["square",720,92,.17,.065,1700],
    revive:["triangle",250,980,.5,.11,2600],
    evolve:["triangle",330,1320,.65,.105,3000]
  };
  let bus,mapBus,noise,master,context,quiet=false,muted=false,mapPlayback=false;
  const clipLUFS={
    "saber-sith-flight":-12.2,"saber-sith-swing1":-13.4,"saber-sith-swing2":-12.5,"saber-sith-swing3":-11.1,"saber-catch":-25.6,
    "atat-step-1":-18.4,"atat-step-2":-18.9,"atat-step-3":-18.9,"atat-destroy":-18.4,"atst-step-1":-19.8,"atst-step-2":-19.1,"atst-step-3":-19.2,"atst-destroy":-18.4,"atat-fire":-18.4,"atst-fire-2":-20.3,"atst-fire-3":-18.4,
    "reflect-1":-20.4, "reflect-2":-16.2, "reflect-3":-16.6, "fc1-volley":-13.0, "air-wing-flyby":-18.3,
    "aat-cannon":-18.4, "air-wing-pass":-33.7, "arc-eaw":-16.6, "arc":-15.4,
    "bacta-use":-18.4, "battle-blaster":-18.4, "blast-eaw":-20.4, "blast":-15.3,
    "boba-pain25":-14.5, "boba-pain50":-15.9, "boba-pain75":-12.6, "boba-rocket-impact":-14.1,
    "boba-rocket-launch":-11.9, "bolt-eaw":-16.1, "bolt-jka":-20.4, "bolt":-15.4,
    "booma-plasma-bounce":-20.0, "booma-plasma-impact":-15.0, "break-eaw":-22.7, "break":-15.4,
    "cache":-15.5, "caster-eaw":-18.9, "caster-jka":-20.4, "caster":-15.4,
    "chewie-victory":-10.2, "choke":-15.4, "credit-counter":-37.3, "crossfire-shot":-18.4,
    "crush":-15.5, "cryo-eaw":-20.8, "cryo":-15.8, "deflect-eaw":-19.4,
    "desann-arrival":-18.4, "divided-cut":-18.4, "echo":-15.5, "enemy-acolyte-1":-35.9,
    "enemy-acolyte-2":-19.4, "enemy-acolyte-3":-19.4, "enemy-acolyte-4":-20.4, "enemy-beast-1":-19.4,
    "enemy-beast-2":-19.4, "enemy-beast-3":-19.5, "enemy-droid-1":-19.4, "enemy-droid-2":-19.4,
    "enemy-droid-3":-19.4, "enemy-droid-4":-20.4, "enemy-galak-1":-18.7, "enemy-raider-1":-19.4,
    "enemy-jawa-1":-13.5, "enemy-jawa-2":-12.7, "enemy-raider-2":-19.4, "enemy-seeker-1":-21.4, "enemy-trooper-1":-19.4, "enemy-trooper-2":-19.4,
    "jawa-utinni":-4.4, "jka-rancor-roar":-9.1,
    "enemy-trooper-3":-19.4, "enemy-trooper-4":-20.5, "enemy-wampa-1":-19.4, "enemy-wampa-2":-19.4,
    "enemy-wampa-3":-19.5, "enemy-wampa-4":-20.4, "enemy-womprat-1":-20.2, "enemy-womprat-2":-22.0,
    "enemybolt-eaw":-16.9, "evolve-eaw":-16.9, "evolve":-15.7, "fambaa-shield":-14.7,
    "fault":-15.4, "fc1-bounce1":-32.1, "fc1-bounce2":-31.9, "fc1-burst":-13.5,
    "fc1-fire":-13.4, "force-harmony":-18.4, "force-stasis":-19, "force-dominion":-24, "fulcrum-cut":-18.4, "gauntlet":-15.4,
    "gold-pass":-18.4, "grievous-cough":-21.1, "gungan-call1":-18.4, "gungan-call2":-18.4,
    "gungan-call3":-18.4, "gungan-call4":-18.4, "gungan-call5":-18.4, "gungan-call6":-18.4,
    "han-dl44":-18.4, "han-ready":-18.4, "hit":-15.4, "holdout-shot":-18.4,
    "hurt-ahsoka-1":-17.8, "hurt-ahsoka-2":-17.9, "hurt-ahsoka-3":-17.8, "hurt-anakin":-18.4,
    "hurt-chewie-1":-17.9, "hurt-chewie-2":-17.9, "hurt-chewie-3":-17.9, "hurt-han":-18.4,
    "hurt-kit":-18.4, "hurt-leia-1":-17.9, "hurt-leia-2":-17.9, "hurt-leia-3":-17.9,
    "hurt-luke-1":-19.7, "hurt-luke-2":-17.9, "hurt-luke-3":-17.9, "hurt-mace-1":-18.4,
    "hurt-mace-2":-17.9, "hurt-mace-3":-17.8, "hurt-maul":-18.5, "hurt-obi":-18.4,
    "hurt-sidious":-18.4, "hurt-trooper-1":-16.6, "hurt-trooper-2":-17.9, "hurt-trooper-3":-17.9,
    "hurt-vader-1":-17.9, "hurt-vader-2":-17.9, "hurt-vader-3":-17.9, "hurt-yoda-1":-17.2,
    "hurt-yoda-2":-17.9, "hurt-yoda-3":-17.8, "ion-discharge":-18.4, "bossk-hurt":-17.1,
    "bossk-ready":-18.4, "dioxis-vent":-7.1, "jka-cache":-12.1, "jka-credit":-18.1, "jka-force-push":-12.8,
    "jka-grenade-burst":-12.9, "jka-grenade-toss":-20.5, "jka-impact":-18.2, "jka-menu":-20.4,
    "jka-rank":-12.3, "jka-sand-creature":-11.3, "kyber-pickup":-13.6, "kyle-pain25":-13.3,
    "kyle-pain50":-14.0, "kyle-pain75":-12.2, "kyle-ready1":-15.2, "kyle-ready2":-14.6,
    "leia-rescue":-18.9, "level":-14.3, "lightning-impact":-11.1, "lightning-storm":-13.4,
    "mara-cast":-14.6, "mara-hurt":-13.0, "mara-ignite":-10.1, "maul-ignition":-18.4,
    "maul-spin1":-18.4, "maul-spin2":-30.3, "maul-spin3":-18.4, "mind-trick":-18.4,
    "mouse-courier":-17.7, "obi-ready":-18.4, "oom-command1":-18.4, "oom-command3":-18.4,
    "parry-eaw":-12.4, "parry":-15.4, "proton-impact":-33.7, "pulse-eaw":-16.9,
    "pulse":-15.5, "quote-fun":-20.7, "quote-ground":-21.4, "quote-hello":-20.4,
    "quote-landing":-20.6, "quote-odds":-20.4, "quote-podracing":-21.5, "quote-power":-20.5,
    "quote-sand":-20.4, "quote-trap":-20.4, "quote-unlimited":-21.4, "quote-wilhelm":-20.5,
    "r2d2-chest":-11.3, "red-laser":-25.4, "remote":-15.4, "revive-eaw":-16.3,
    "revive":-14.5, "rotor-sweep":-18.4, "saber-eaw":-16.9, "saber-flight":-18.4,
    "saber-swing2":-20.4, "saber-swing5":-20.4, "saber":-15.4, "scrap-eaw":-26.9,
    "scrap":-15.7, "seismic":-15.2, "shatter-jka":-16.8, "shatter":-15.4,
    "sidious-cackle-clean":-31.5, "sidious-cackle-2":-32.5, "siphon-jka":-16.8, "siphon":-15.4,
    "splat":-12.3, "stationCannon":-12.2, "superlaser":-20.4, "tavion-arrival":-14.9,
    "thermal":-15.4, "throw":-15.5, "tiebomber":-18.9, "tk421-post":-19.9,
    "tractor-power-down":-20.8, "vader-breath":-17.2, "well-jka":-13.2, "well":-15.4,
    "yoda-pulse":-16.5, "ywing":-20.3
  };
  const gainFor=(name,level)=>Math.min(4,10**((level-(clipLUFS[name]??-18))/20));
  const mapEvents=new Set(["atatStep","atstStep","atatFire","atstFire","atatDestroy","atstDestroy","enemyBolt","stationCannon","iceStomp","roar","elite","aatCannon","fambaaShield","boomaLaunch","boomaImpact","gunganCall","oomCommand","battleBlaster","maulIgnition","mouseCourier","tavion-arrival","desann-arrival"]);
  function output(audio){
    if(!master){master=audio.createGain();master.gain.value=muted?0:1;master.connect(audio.destination)}
    return master;
  }
  function setMuted(value){
    muted=value;
    if(master)master.gain.value=value?0:1;
    for(const list of Object.values(clips))for(const el of list){
      el.muted=value||quiet&&el.mapEffect;
      if(value)el.pause();
      if(el.route)el.route.gain.value=el.muted?0:el.level;
    }
  }
  function setQuiet(value){
    if(value===quiet)return;
    quiet=value;
    if(mapBus)mapBus.gain.value=value?0:1;
    if(value)pool("seismic");
    for(const list of Object.values(clips))for(const el of list)if(el.mapEffect){el.muted=muted||value;if(el.route)el.route.gain.value=el.muted?0:el.level}
  }
  const lightningClips=["lightning-impact","lightning-storm"];
  const lightningSamples=[],lightningLoads=[];
  let lightningVoice,nextLightning=0;
  function loadLightning(audio){
    lightningClips.forEach((name,index)=>{
      if(lightningLoads[index])return;
      lightningLoads[index]=fetch("audio/sfx/"+name+".mp3").then(response=>{
        if(!response.ok)throw new Error("Lightning sample unavailable");
        return response.arrayBuffer();
      }).then(bytes=>audio.decodeAudioData(bytes)).then(buffer=>{lightningSamples[index]=buffer}).catch(()=>{lightningLoads[index]=null});
    });
  }
  function syncLightning(audio,level){
    if(!level||!audio){
      if(lightningVoice){
        const {source,gain}=lightningVoice,t=gain.context.currentTime;
        gain.gain.cancelAndHoldAtTime ? gain.gain.cancelAndHoldAtTime(t) : gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(.0001,t,.008);
        source.stop(t+.045);lightningVoice=null;
      }
      return;
    }
    if(lightningVoice){
      if(level!==lightningVoice.level){
        lightningVoice.gain.gain.setTargetAtTime(lightningVoice.volume*level,audio.currentTime,.012);
        lightningVoice.level=level;
      }
      return;
    }
    const t=audio.currentTime,gain=audio.createGain();
    let lightningSample,lightningName;
    for(let offset=0;offset<lightningClips.length;offset++){
      const index=(nextLightning+offset)%lightningClips.length;
      if(lightningSamples[index]){
        lightningSample=lightningSamples[index];lightningName=lightningClips[index];nextLightning=(index+1)%lightningClips.length;break;
      }
    }
    const source=lightningSample?audio.createBufferSource():audio.createOscillator();
    if(lightningSample){
      source.buffer=lightningSample;source.loop=true;
    }else{
      source.type="sawtooth";source.frequency.value=140;
    }
    const volume=lightningSample?gainFor(lightningName,-28):.085;
    gain.gain.setValueAtTime(.0001,t);gain.gain.setTargetAtTime(volume*level,t,level<1?.014:.004);
    source.connect(gain);gain.connect(output(audio));
    source.onended=()=>{source.disconnect();gain.disconnect()};
    source.start(t);lightningVoice={source,gain,volume,level};
  }
  const saberHumNames=["saber-hum-jedi","saber-hum-sith"],saberHumSamples=[],saberHumLoads=[],saberHumVoices=[],saberHumRetryAt=[];
  function saberMix(actors){
    const mix=[0,0],weapons=["saber","throw","rotors","twins","handBlades","sundering","staff"];
    for(const actor of actors){
      if(!actor||actor.downed)continue;
      const colors=weapons.filter(id=>actor.gear?.[id]).flatMap(id=>CombatArt.saberColors(actor.pilot,id));
      if([0,1,2,4,8,9,11,12,13,15,16,19,20].includes(actor.pilot))colors.push(...CombatArt.saberColors(actor.pilot,"saber"));
      const red=colors.includes("#ff3d48")||colors.includes("#ff566f"),other=colors.some(color=>color!=="#ff3d48"&&color!=="#ff566f");
      const level=red&&other ? .5 : 1;
      if(other)mix[0]=Math.max(mix[0],level);
      if(red)mix[1]=Math.max(mix[1],level);
    }
    return mix;
  }
  function syncSabers(audio,actors=[],active=false){
    if(!active)saberEpoch++;
    const mix=active?saberMix(actors):[0,0];
    if(audio&&mix.some(Boolean))saberHumNames.forEach((name,i)=>{
      if(saberHumLoads[i]||audio.currentTime<(saberHumRetryAt[i]||0))return;
      saberHumLoads[i]=fetch("audio/sfx/"+name+".wav").then(response=>{
        if(!response.ok)throw Error("Saber hum unavailable");
        return response.arrayBuffer();
      }).then(bytes=>audio.decodeAudioData(bytes)).then(buffer=>{saberHumSamples[i]=buffer}).catch(()=>{saberHumLoads[i]=null;saberHumRetryAt[i]=audio.currentTime+5});
    });
    for(let i=0;i<2;i++){
      const current=saberHumVoices[i],level=audio?mix[i]:0;
      if(!level){
        if(current){
          const t=current.gain.context.currentTime;
          current.gain.gain.cancelAndHoldAtTime?current.gain.gain.cancelAndHoldAtTime(t):current.gain.gain.cancelScheduledValues(t);
          current.gain.gain.setTargetAtTime(.0001,t,.015);current.source.stop(t+.08);saberHumVoices[i]=null;
        }
        continue;
      }
      if(current){
        if(current.level!==level){current.gain.gain.setTargetAtTime(current.volume*level,audio.currentTime,.06);current.level=level}
        continue;
      }
      if(!saberHumSamples[i])continue;
      const source=audio.createBufferSource(),gain=audio.createGain(),t=audio.currentTime,volume=i?.1:.14;
      source.buffer=saberHumSamples[i];source.loop=true;
      gain.gain.setValueAtTime(.0001,t);gain.gain.setTargetAtTime(volume*level,t,.09);
      source.connect(gain);gain.connect(output(audio));source.onended=()=>{source.disconnect();gain.disconnect()};
      source.start(t+(i&&mix[0] ? .045 : 0));saberHumVoices[i]={source,gain,volume,level};
    }
  }
  const saberEvents={saber:"saber",throw:"throw",rotors:"rotors",cleave:"saber",saberFlight:"throw",saberCatch:"throw",rotorSweep:"rotors",staff:"staff",staffPivot:"staff",sundering:"sundering",handBladeCast:"handBlades",fulcrumCut:"twins"};
  let saberEpoch=0;
  function playSaber(audio,id,pilot){
    const weapon=saberEvents[id];
    if(!weapon)return false;
    const palette=CombatArt.saberColors(pilot,weapon),colors=["sundering","rotorSweep","rotors"].includes(id)?palette:palette.slice(0,1);
    const red=colors.includes("#ff3d48")||colors.includes("#ff566f"),mixed=red&&colors.some(c=>c!=="#ff3d48"&&c!=="#ff566f");
    if(!red&&id!=="saberCatch")return false;
    const key="saber:"+id+":"+pilot,gap=id==="saberCatch"?.45:["saberFlight","rotorSweep","staffPivot"].includes(id)?.38:.32;
    if(audio.currentTime-(last[key]??-10)<gap)return true;
    last[key]=audio.currentTime;
    const flight=["throw","saberFlight","rotors","rotorSweep","staffPivot"].includes(id);
    const samples=id==="saberCatch"?["saber-catch"]:flight?["saber-sith-flight"]:["saber-sith-swing1","saber-sith-swing2","saber-sith-swing3"];
    const take=(battleTake[key]=(battleTake[key]??-1)+1)%samples.length,rate=id==="saberCatch"&&red?.84:.97+Math.random()*.04;
    if(mixed){
      const normal=flight?"saber-flight":id==="sundering"?"divided-cut":"saber-swing2",epoch=saberEpoch;
      fire(normal,-31,1);
      const play=()=>{if(epoch===saberEpoch)fire(samples[take],-31,rate)};
      if(globalThis.setTimeout)globalThis.setTimeout(play,45);else play();
    }else fire(samples[take],id==="saberCatch"?-31:-28,rate);
    return true;
  }
  const last={};
  function voice(audio,kind,from,to,time,volume,cutoff,delay=0){
    const t=audio.currentTime+delay,amp=audio.createGain(),filter=audio.createBiquadFilter();
    const src=kind==="noise"?audio.createBufferSource():audio.createOscillator();
    if(kind==="noise"){src.buffer=noise;src.loop=true}else{src.type=kind;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+time)}
    filter.type="lowpass";filter.frequency.setValueAtTime(cutoff,t);filter.frequency.exponentialRampToValueAtTime(cutoff*.4,t+time);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(volume,t+.008);amp.gain.exponentialRampToValueAtTime(.0001,t+time);
    src.connect(filter);filter.connect(amp);amp.connect(mapPlayback?mapBus:bus);src.start(t);src.stop(t+time+.01);
    src.onended=()=>{src.disconnect();filter.disconnect();amp.disconnect()};
  }
  const hurtVoices=[
    {name:"Mace",pitch:108,tract:.93,rasp:.12,lines:["mum","ahu","umm"]},
    {name:"Luke",pitch:155,tract:1.04,rasp:.08,lines:["eah","uh","ayi"]},
    {name:"Yoda",pitch:242,tract:1.23,rasp:.38,lines:["ieh","yam","iii"]},
    {name:"Stormtrooper",pitch:133,tract:1,rasp:.19,radio:true,lines:["hut","ak","ekt"]},
    {name:"Ahsoka",pitch:202,tract:1.13,rasp:.10,lines:["yah","eik","hau"]},
    {name:"Leia",pitch:183,tract:1.08,rasp:.06,lines:["ahm","eh","aik"]},
    {name:"Chewbacca",pitch:76,tract:.76,rasp:.65,lines:["wou","rau","urr"]},
    {name:"Boba",pitch:96,tract:.84,rasp:.28,radio:true,lines:["hom","ruh","oum"]},
    {name:"Vader",pitch:67,tract:.72,rasp:.32,lines:["hum","ogh","haa"]},
    null,null,
    {name:"Grievous",pitch:78,tract:.78,rasp:.48,radio:true,lines:["hom","ruh","oum"]}
  ];
  const vowels={a:[800,1350],e:[570,1940],i:[300,2220],o:[480,900],u:[340,770],m:[235,1020],h:[610,1430],y:[350,2020],w:[280,690],r:[470,1150],g:[390,1060],t:[370,1800],k:[440,1610]};
  const lastReaction=[];
  function reactionTake(pilot){
    const previous=lastReaction[pilot];
    const take=previous===undefined?Math.floor(Math.random()*3):(previous+1+Math.floor(Math.random()*2))%3;
    lastReaction[pilot]=take;return take;
  }
  function hurtVoice(audio,pilot,take){
    const v=hurtVoices[pilot]||hurtVoices[0];
    const line=v.lines[take],start=audio.currentTime,length=[.23,.34,.28][take]*(110/v.pitch)**.18,end=start+length;
    const throat=audio.createOscillator(),growl=audio.createOscillator(),vibrato=audio.createGain();
    throat.type="sawtooth";growl.frequency.value=v.pitch*(v.rasp>.5?.48:.11);
    vibrato.gain.value=v.pitch*v.rasp*.42;growl.connect(vibrato);vibrato.connect(throat.frequency);
    const base=v.pitch*(.94+Math.random()*.12);
    throat.frequency.setValueAtTime(base*[1.12,.85,1.4][take],start);
    throat.frequency.exponentialRampToValueAtTime(base*[.96,1.55,1.12][take],start+length*.38);
    throat.frequency.exponentialRampToValueAtTime(base*[.65,.86,.59][take],end);
    const envelope=audio.createGain(),nodes=[throat,growl,vibrato,envelope];
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(.44,start+.024);
    envelope.gain.setValueAtTime(.36,start+length*.58);
    envelope.gain.exponentialRampToValueAtTime(.0001,end);
    if(v.radio){
      const radio=audio.createBiquadFilter();radio.type="bandpass";radio.frequency.value=1300;radio.Q.value=.85;
      envelope.connect(radio);radio.connect(bus);nodes.push(radio);
    }else envelope.connect(bus);
    for(let band=0;band<3;band++){
      const filter=audio.createBiquadFilter(),mix=audio.createGain();
      filter.type="bandpass";filter.Q.value=band===0?4:6;mix.gain.value=[1.65,1.05,.46][band];
      for(let i=0;i<line.length;i++){
        const hz=(band===2?2650:vowels[line[i]][band])*v.tract;
        if(!i)filter.frequency.setValueAtTime(hz,start);
        else filter.frequency.exponentialRampToValueAtTime(hz,start+length*.84*i/(line.length-1));
      }
      throat.connect(filter);filter.connect(mix);mix.connect(envelope);nodes.push(filter,mix);
    }
    voice(audio,"noise",1,1,length*.64,.025+v.rasp*.06,v.radio?3400:1800);
    growl.start(start);throat.start(start);growl.stop(end);throat.stop(end);
    throat.onended=()=>nodes.forEach(node=>node.disconnect());
  }
  const xpSteps=[0,2,4,7,9,12];
  function pickupRate(run){
    const fill=Math.max(0,(run?.xp||0)/(run?.need||1));
    return 2**(xpSteps[Math.min(5,Math.floor(fill*5.5))]/12);
  }
  function chime(audio,pitch,delay,volume=.085,length=.19){
    voice(audio,"sine",pitch*1.006,pitch,length,volume,6000,delay);
    voice(audio,"triangle",pitch*2,pitch*2,length*.42,volume*.3,5400,delay);
  }
  const clips={},alias={rotors:"saber",cleave:"saber"},files={orbital:"stationCannon",rocketLaunch:"boba-rocket-launch",rocketImpact:"boba-rocket-impact",saber:"saber-eaw",bolt:"bolt-eaw",enemyBolt:"enemybolt-eaw",parry:"parry-eaw",blast:"blast-eaw",arc:"arc-eaw",caster:"caster-eaw",pulse:"pulse-eaw",cryo:"cryo-eaw",siphon:"siphon-jka",revive:"revive-eaw",evolve:"evolve-eaw",scrap:"scrap-eaw",break:"break-eaw",well:"well-jka",deflect:"deflect-eaw",shatter:"shatter-jka"},gains={
    orbital:-23,rocketLaunch:-27,rocketImpact:-25,stationCannon:-23,"tavion-arrival":-20,"desann-arrival":-20,seismic:-15,tiebomber:-20,ywing:-20,superlaser:-20,"proton-impact":-28,"r2d2-chest":-22,bolt:-28,enemyBolt:-29,blast:-25,thermal:-25,crush:-25,well:-25,siphon:-27,arc:-27,pulse:-26,
    saber:-28,throw:-27,caster:-28,parry:-25,deflect:-26,
    cryo:-27,echo:-28,remote:-28,evolve:-21,elite:-24,
    revive:-21,scrap:-31,break:-29,shatter:-27
  },hurtClips=[
    {clips:["hurt-mace-1","hurt-mace-2","hurt-mace-3"],rate:.9},
    {clips:["hurt-luke-1","hurt-luke-2","hurt-luke-3"],rate:1},
    {clips:["hurt-yoda-1","hurt-yoda-2","hurt-yoda-3"],rate:1.22},
    {clips:["hurt-trooper-1","hurt-trooper-2","hurt-trooper-3"],rate:1},
    {clips:["hurt-ahsoka-1","hurt-ahsoka-2","hurt-ahsoka-3"],rate:1.1},
    {clips:["hurt-leia-1","hurt-leia-2","hurt-leia-3"],rate:1.03},
    {clips:["hurt-chewie-1","hurt-chewie-2","hurt-chewie-3"],rate:.95},
    {clips:["boba-pain25","boba-pain50","boba-pain75"],rate:1},
    {clips:["hurt-vader-1","hurt-vader-2","hurt-vader-3"],rate:1},
    {clip:"hurt-kit"}, {clip:"hurt-sidious"},
    {clips:["enemy-droid-1","enemy-droid-2","enemy-droid-3"],rate:.86},
    {clip:"hurt-anakin"}, {clip:"hurt-maul"}, {clip:"hurt-han"},
    {clip:"jka-impact",level:-35}, {clip:["kyle-pain25","kyle-pain50","kyle-pain75"]}, {clip:"bossk-hurt"}, {clips:["boba-pain25","boba-pain50","boba-pain75"],rate:1}, {clip:"mara-hurt"}, {clip:"hurt-maul",rate:.96}
  ];
  const enemyTakes={jawa:2,galak:1,seeker:1,womprat:2,beast:3,raider:2,droid:4,trooper:4,wampa:4,acolyte:4},lastEnemyTake={};
  const variants={saber:["saber-eaw","saber-swing2","saber-swing5"],bolt:["bolt-eaw","bolt-jka"],caster:["caster-eaw","caster-jka"]},lastVariant={};
  const synthDefaults=new Set(["enemyBolt","shatter"]);
  const unavailable=new Set();
  function pool(name){
    if(!clips[name]){
      const size=name.startsWith("enemy-")?1:["bolt","enemybolt","hit","saber","throw","arc","pulse","deflect"].includes(name.split("-")[0])?5:3;
      clips[name]=Array.from({length:size},()=>{
        const el=new Audio("audio/sfx/"+name+".mp3");
        el.preload="auto";return el;
      });
    }
    return clips[name];
  }
  function fire(name,targetLoudness,rate=1,onFailure,position){
    if(typeof Audio==="undefined"||unavailable.has(name))return false;
    const list=pool(name);
    let el=list.find(node=>node.paused||node.ended);
    if(!el)el=list[Math.floor(Math.random()*list.length)];
    el.mapEffect=mapPlayback;el.muted=muted||quiet&&mapPlayback;el.level=gainFor(name,targetLoudness);
    if(!el.route&&context?.createMediaElementSource&&(el.level>1.122||position)){
      el.route=context.createGain();el.pan=context.createStereoPanner?.();
      context.createMediaElementSource(el).connect(el.route).connect(el.pan||output(context));
      el.pan?.connect(output(context));
    }
    if(el.pan)el.pan.pan.value=position?.pan||0;
    if(el.route)el.route.gain.value=el.muted?0:el.level;
    try{el.pause();el.currentTime=0;el.volume=el.route?1:Math.min(1,el.level);if(name==="kyber-pickup"||name==="saber-catch"||name.startsWith("saber-sith-"))el.preservesPitch=false;el.playbackRate=rate;el.play().catch(error=>{
        if(error.name==="NotSupportedError"||el.error){unavailable.add(name);onFailure?.()}
      })}
    catch{return false}
    return true;
  }
  const quotes={rescue:"hello",evolve:"power",minibossDefeated:"boss",revive:"odds"};
  const bossQuotes=["ground","hello","odds","landing","power"];
  let lastBossQuote;
  function nextBossQuote(){
    if(lastBossQuote===undefined){
      try{lastBossQuote=localStorage.getItem("outerrim.lastBossQuote")}catch{lastBossQuote=null}
    }
    const pool=bossQuotes.filter(name=>name!==lastBossQuote);
    return pool[Math.floor(Math.random()*pool.length)];
  }
  const characterClips={nabooPodracing:"quote-podracing",chewieRoar:"chewie-victory",grievousCough:"grievous-cough",anakinReckoning:"quote-fun",yodaYell:"yoda-pulse",areaSecure:"tk421-post",leiaRescue:"leia-rescue",obiHarmony:"quote-ground"};
  const operativeReady=[
    "menu-mace","menu-luke","menu-yoda","menu-trooper","fulcrum-cut",
    "leia-rescue","chewie-victory","menu-boba","menu-vader","jka-force-push",
    "menu-sidious","grievous-cough","quote-fun","menu-maul","han-ready",
    "quote-hello",["kyle-ready1","kyle-ready2"],"bossk-ready","menu-jango","mara-ignite","saber-orbit"
  ];
  const readyClips={hanReady:"han-ready",obiReady:"quote-hello",kyleReady:["kyle-ready1","kyle-ready2"],maraReady:"mara-ignite",bosskReady:"bossk-ready",...Object.fromEntries(operativeReady.map((clip,id)=>["operativeReady"+id,clip]))};
  const battleSounds={
    atatStep:[["atat-step-1","atat-step-2","atat-step-3"],-33,1.4],
    atstStep:[["atst-step-1","atst-step-2","atst-step-3"],-34,1.05],
    atatFire:[["atat-fire"],-27,.75],atstFire:[["atst-fire-2","atst-fire-3"],-29,.65],
    atatDestroy:[["atat-destroy"],-25,1.5],atstDestroy:[["atst-destroy"],-26,1.5],

    saberFlight:[["saber-flight"],-27,.38],rotorSweep:[["rotor-sweep"],-27,.4],
    handBladeCast:[["mara-cast"],-28,.55],fulcrumCut:[["fulcrum-cut","saber-swing2"],-28,.32],sundering:[["divided-cut","saber-swing5"],-27,.32],
    hanBlaster:[["han-dl44"],-28,.24],holdoutShot:[["holdout-shot"],-29,.25],
    crossfireVolley:[["crossfire-shot"],-27,.55],
    mindTrick:[["mind-trick"],-25,1],forceHarmony:[["force-harmony"],-24,1],
    deflect:[["reflect-1","reflect-2","reflect-3"],-26,.15],
    discThrow:[["fc1-volley"],-28,0],discRebound:[["fc1-bounce1","fc1-bounce2"],-32,.65],shrapnelBurst:[["fc1-burst"],-26,.60],
    dioxisLaunch:[["jka-grenade-toss"],-29,.42],dioxisVent:[["dioxis-vent"],-25,.55],
    goldStrike:[["gold-pass"],-25,2.1],redStrike:[["red-laser"],-26,.8],airWing:[["air-wing-pass","air-wing-flyby"],-24,0],
    aatCannon:[["aat-cannon"],-24,.38],fambaaShield:[["fambaa-shield"],-24,2],
    boomaLaunch:[["booma-plasma-bounce"],-29,.48],
    boomaImpact:[["booma-plasma-impact"],-25,.62],
    gunganCall:[["gungan-call1","gungan-call2","gungan-call3","gungan-call4","gungan-call5","gungan-call6"],-28,5],
    oomCommand:[["oom-command1","oom-command3"],-24,5],
    battleBlaster:[["battle-blaster","enemybolt-eaw"],-29,.50],
    staff:[["saber-swing5","saber-swing2"],-27,.33],
    "enemy-gungan":[["gungan-call1","gungan-call3","gungan-call6"],-32,3],
    "enemy-jawa-utinni":[["jawa-utinni"],-23,75],
    "enemy-rancor":[["jka-rancor-roar"],-24,4],
    forceStasis:[["force-stasis"],-24,.8],forceDominion:[["force-dominion"],-33,2],
    forcePush:[["jka-force-push"],-25,.48],voltaicOrbit:[["arc-eaw"],-28,.65],crimsonCyclone:[["lightning-impact"],-25,.75],
    grenadeToss:[["jka-grenade-toss"],-29,.35],grenadeBurst:[["jka-grenade-burst"],-25,.58],
    staffPivot:[["maul-spin1","maul-spin2","maul-spin3"],-27,.5],
    maulIgnition:[["maul-ignition"],-22,2]
  };
  const battleTake={};
  function play(audio,id,run){
    if(!audio||muted)return;
    context=audio;
    const isMap=mapEvents.has(id)||id.startsWith("enemy-");
    if(quiet&&isMap)return;
    mapPlayback=isMap;
    try{playEvent(audio,id,run)}finally{mapPlayback=false}
  }
  function playEvent(audio,id,run){
    const [event,owner]=id.split("@"),saberPilot=owner!==undefined&&Number.isInteger(Number(owner))&&Number(owner)>=0&&Number(owner)<21?Number(owner):run?.pilot;
    id=event;
    if(playSaber(audio,id,saberPilot))return;
    if(["elite","meter"].includes(id))return;
    if(id==="navigation"||readyClips[id]){
      for(const name of Object.values(readyClips).flat())for(const el of clips[name]||[])if(!el.paused)el.pause();
      if(readyClips[id]){const options=[readyClips[id]].flat();fire(options[(battleTake[id]=(battleTake[id]??-1)+1)%options.length],-21);return}
    }
    if(id==="navigation"){fire("jka-menu",-33);return}
    if(run?.survivor&&(id==="impact"||id==="hit"||id==="enemyHit")){
      if(audio.currentTime-(last.impact??-5)>.15){last.impact=audio.currentTime;fire("jka-impact",id==="enemyHit"?-32:-36,.91+Math.random()*.18)}
      return;
    }
    const interfaceClips={level:["jka-rank",-23],credit:["jka-credit",-34],cache:["jka-cache",-25],supply:["jka-cache",-25],bacta:["bacta-use",-26],ionCharge:["ion-discharge",-26],creditRush:["credit-counter",-28],"enemy-sand":["jka-sand-creature",-29]};
    if(id==="pickup"){
      if(audio.currentTime-(last.pickup??-10)<.17)return;
      last.pickup=audio.currentTime;
      const fallback=()=>synthesize(audio,id,run);
      if(!fire("kyber-pickup",-31,pickupRate(run),fallback))fallback();
      return;
    }
    if(interfaceClips[id]){
      const gap=id==="credit"?.35:.22;
      if(audio.currentTime-(last[id]??-10)>=gap){
        last[id]=audio.currentTime;
        fire(...interfaceClips[id]);
      }
      return;
    }
    if(battleSounds[id]){
      const [samples,volume,delay]=battleSounds[id];
      const walkerStep=id==="atatStep"||id==="atstStep";
      const walkerImpact=["atatFire","atstFire","atatDestroy","atstDestroy"].includes(id);
      if(walkerStep&&audio.currentTime<(last.walkerStepUntil??0))return;
      const gunganVoice=run?.world===6&&(id==="gunganCall"||id==="enemy-gungan");
      if(gunganVoice&&audio.currentTime<(last.gunganVoiceUntil??0))return;
      if(last[id]===undefined||audio.currentTime-last[id]>=delay){
        if(walkerStep)last.walkerStepUntil=audio.currentTime+delay;
        if(walkerImpact)last.walkerStepUntil=Math.max(last.walkerStepUntil||0,audio.currentTime+(id.endsWith("Destroy")?1.2:.65));
        if(gunganVoice)last.gunganVoiceUntil=audio.currentTime+45+Math.random()*30;
        last[id]=audio.currentTime;
        const previous=battleTake[id];
        const take=id==="deflect"?((previous??-1)+1)%samples.length:previous===undefined?Math.floor(Math.random()*samples.length):(previous+1+Math.floor(Math.random()*Math.max(1,samples.length-1)))%samples.length;
        battleTake[id]=take;fire(samples[take],volume,(walkerStep||walkerImpact)? .985+Math.random()*.03:.96+Math.random()*.08);
      }
      return;
    }
    if(id==="mouseCourier"){
      if(run.courier)fire("mouse-courier",-23,1,null,{audio,pan:Math.max(-.9,Math.min(.9,(run.courier.x-run.x)/240))});
      return;
    }
    if(id==="gunship"){fire("laat-engine",-23);return}
    if(id==="gunshipBeam"){fire("laat-ball-turret",-23);return}
    if(characterClips[id]){fire(characterClips[id],-20);return}
    if(id==="tractorBeacon"){fire("tractor-power-down",-22);return}
    if(id==="vaderBreath"){fire("vader-breath",-23);return}
    if(id==="sidiousCackle"){
      if(!run.events.has("quote:unlimited"))fire(Math.random()<.5?"sidious-cackle-clean":"sidious-cackle-2",-21);
      return;
    }
    const quoteOnly=id.startsWith("quote:");
    let quote=quoteOnly?id.slice(6):quotes[id];
    if(quote&&run&&!run.training&&!Object.keys(characterClips).some(key=>run.events.has(key))){
      if(quote==="unlimited"){
        fire("quote-unlimited",-20);
        run.nextQuoteAt=run.t+120;
      }else if(!run.events.has("quote:unlimited")&&run.t>=(run.nextQuoteAt||0)&&!run.heardQuotes?.includes(quote)){
        const scream=quote==="wilhelm";
        if(!scream)run.memeMap??=Math.random()<.5;
        const eligible=scream||run.memeMap&&!run.memePlayed;
        if(eligible&&Math.random()<(scream?.005:.5)){
          if(id==="minibossDefeated")quote=nextBossQuote();
          if(!fire("quote-"+quote,-20))return;
          if(id==="minibossDefeated"){
            lastBossQuote=quote;
            try{localStorage.setItem("outerrim.lastBossQuote",quote)}catch{}
          }
          if(!scream)run.memePlayed=true;
          (run.heardQuotes??=[]).push(quote);
          run.nextQuoteAt=run.t+120;
        }
      }
    }
    if(quoteOnly||id==="minibossDefeated")return;
    if(id.startsWith("enemy-")){
      const now=audio.currentTime;
      if(now-(last.enemyHit??-5)<2)return;
      const kind=id.slice(6),count=enemyTakes[kind],previous=lastEnemyTake[kind];
      if(!count)return;
      const take=previous===undefined?Math.floor(Math.random()*count):(previous+1+Math.floor(Math.random()*(count-1)))%count;
      lastEnemyTake[kind]=take;last.enemyHit=now;
      const fallback=()=>synthesize(audio,"hit",run,0,0);
      if(!fire(id+"-"+(take+1),-29,.95+Math.random()*.1,fallback))fallback();
      return;
    }
    const now=audio.currentTime,gap=id==="pickup"?.065:id==="enemyBolt"?.24:id==="scrap"?.18:["meter","level","bacta"].includes(id)?.12:id==="impact"?.16:id==="hit"?.085:.055;
    if(now-(last[id]??-5)<gap)return;
    last[id]=now;
    const pilot=id.startsWith("hurt:")?Number(id.slice(5)):run?.pilot??0;
    if(id.startsWith("hurt:"))id="hurt";
    const voice=hurtClips[pilot];
    const personalHurt=voice?.clip;
    if(id==="hurt"&&personalHurt){
      const key="voice:"+pilot;
      if(now-(last[key]??-20)>=8){
        last[key]=now;
        if(fire(Array.isArray(personalHurt)?personalHurt[(battleTake[key]=(battleTake[key]??-1)+1)%personalHurt.length]:personalHurt,voice.level??-22,1,()=>fire("jka-impact",-35)))return;
      }
      fire("jka-impact",-35);return;
    }
    if(id==="hurt"&&pilot===8){
      if(run.t<(run.vaderHurtVoiceAt||0)){synthesize(audio,"impact",run,pilot,0);return}
      run.vaderHurtVoiceAt=run.t+20;
    }
    if(id==="hurt"&&pilot!==8){
      if(now-(last["voice:"+pilot]??-20)<2.5){fire("jka-impact",-35);return}
      last["voice:"+pilot]=now;
    }
    const take=id==="hurt"?reactionTake(pilot):0;
    if(id==="hurt"){
      const set=hurtClips[pilot]||hurtClips[0];
      if(fire(set.clips[take],pilot===8?-23:-22,set.rate,()=>synthesize(audio,id,run,pilot,take)))return;
    }
    const name=alias[id]||id,volume=gains[name];
    const rate=1+(Math.random()-.5)*.05;
    const fallback=()=>{
      if(volume&&!synthDefaults.has(name)&&fire(name,volume,rate,()=>synthesize(audio,id,run,pilot,take)))return;
      synthesize(audio,id,run,pilot,take);
    };
    let clip=files[name];
    if(variants[name]){
      const list=variants[name],previous=lastVariant[name];
      const index=previous===undefined?Math.floor(Math.random()*list.length):(previous+1+Math.floor(Math.random()*(list.length-1)))%list.length;
      lastVariant[name]=index;clip=list[index];
    }
    if(clip&&fire(clip,volume,rate,fallback))return;
    fallback();
  }
  function prepareBus(audio){
    if(!bus){bus=audio.createDynamicsCompressor();bus.connect(output(audio));mapBus=audio.createGain();mapBus.gain.value=quiet?0:1;mapBus.connect(bus);noise=audio.createBuffer(1,audio.sampleRate*.5,audio.sampleRate);
      const samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1}
  }
  function synthesize(audio,id,run,pilot,take){
    prepareBus(audio);
    if(id==="pickup"||id==="meter"||id==="level"||id==="bacta"){
      if(id==="pickup"){
        const note=330*pickupRate(run);
        voice(audio,"sine",note,note,.13,.07,1800);
      }else if(id==="meter"){
        const note=330*pickupRate(run);
        chime(audio,note,0,.07);chime(audio,note*1.25,.072,.055);
      }else if(id==="level"){
        voice(audio,"triangle",523.25,523.25,.1,.11,4200);
        voice(audio,"triangle",783.99,783.99,.12,.1,4600,.05);
        voice(audio,"triangle",1046.5,1046.5,.16,.1,5000,.1);
        voice(audio,"sine",2093,3136,.16,.04,6200,.11);
      }else{chime(audio,349.23,0,.09,.24);chime(audio,523.25,.11,.095,.29)}
      return;
    }
    if(id==="defeat"){chime(audio,220,0,.07,.22);chime(audio,146.83,.16,.06,.38);return}
    if(id==="courierPaid"){chime(audio,660,0,.075,.12);chime(audio,990,.09,.08,.24);return}
    if(id==="rescue"){[440,554,659].forEach((pitch,i)=>chime(audio,pitch,i*.09));return}
    if(id==="enemyBolt"){voice(audio,"sawtooth",590,93,.12,.04,1750);return}
    if(id==="r2d2-chest"){chime(audio,587,0);chime(audio,784,.12);return}
    if(id==="iceStomp"){voice(audio,"noise",1,1,.25,.14,1800);voice(audio,"sine",84,35,.28,.15,550);return}
    if(id==="deflect"){voice(audio,"triangle",1840,470,.13,.12,4600);voice(audio,"noise",1,1,.05,.07,6200);return}
    if(id==="collapse"){voice(audio,"sine",160,48,.3,.055,520);voice(audio,"noise",1,1,.22,.028,700);return}
    if(id==="hurt"){hurtVoice(audio,pilot,take);return}
    if(!cues[id])return;
    voice(audio,...cues[id]);
    if(id==="elite")voice(audio,"sine",784,988,.26,.085,3200,.09);
    if(id==="shatter")voice(audio,"triangle",1900,710,.13,.04,4200,.025);
    if(id==="pulse")voice(audio,"sine",115,46,.23,.085,700);
    if(id==="splat")voice(audio,"sine",108,36,.09,.075,520);
    if(id==="saber")voice(audio,"noise",1,1,.13,.067,1800);
    if(id==="blast"||id==="break")voice(audio,"sine",125,33,.31,.17,1200);
    if(id==="evolve"||id==="echo"||id==="revive")voice(audio,"sine",480,980,.28,.053,1900,.12);
  }
  return {play,output,setQuiet,setMuted,loadLightning,syncLightning,saberMix,syncSabers};
})();
const CombatArt=(()=>{
 const tints={dl44:"#ff4a32",holdout:"#4fb8ff",bolt:"#ff3a3a",caster:"#86ff52",throw:"#5dff98",twins:"#b8f4ff",handBlades:"#a65cff",rotors:"#6dff9c",staff:"#ff2e4c",rockets:"#ff8a2a",disc:"#8fdcff",booma:"#b7d94f",darts:"#4fd2ff",flechettes:"#ffbb52",plasmaDarts:"#9c86ff",echo:"#6cc2ff",choke:"#ff1f3d"};
 const saberPalettes={0:["#d99aff"],1:["#80efae"],2:["#5aec50"],4:["#ffffff"],8:["#ff3d48"],9:["#9cff98"],10:["#ff3d48"],11:["#82ff73","#62bdff"],12:["#78bfff","#ff566f"],13:["#ff3d48"],15:["#4b8fe6"],16:["#79abeb"],19:["#d99aff"],20:["#ff3d48","#ae79ed"]};
 const saberWeapons=["saber","throw","rotors","twins","handBlades","sundering","staff"];
  function saberColors(pilot,id){
   if(pilot===2&&saberWeapons.includes(id))return saberPalettes[2];
   if(pilot===10&&["saber","throw","rotors","twins","handBlades","sundering"].includes(id))return ["#ff3d48"];
   if(id==="staff")return ["#ff3d48"];
  if(id==="sundering")return saberPalettes[pilot]||["#78bfff","#ff566f"];
  if(id==="twins")return ["#ffffff"];
  if(id==="handBlades")return ["#a65cff"];
  return saberPalettes[pilot]||["#80efae"];
 }
 function saberTint(id,owner,fallback,index=0){
  if(fallback===undefined)return fallback;
   const pilot=owner.ownerPilot??owner.allyPilot;
   if(pilot===2&&saberWeapons.includes(id))return saberPalettes[2][0];
   if(pilot===10&&["saber","throw","rotors","twins","handBlades","sundering"].includes(id))return "#ff3d48";
    if(pilot===4&&id==="twins")return "#ffffff";
    if(id==="sundering")return pilot===12?fallback:saberPalettes[pilot]?.[0]||fallback;
   if(!["saber","throw","rotors"].includes(id))return fallback;
  const palette=saberPalettes[pilot];
  return palette?.[((owner.saberIndex||0)+index)%palette.length]||fallback;
 }
 function saberCore(owner,fallback="#fffcff"){
  const id=owner.id||owner.weapon||owner.k;
   return (owner.ownerPilot??owner.allyPilot)===15&&["saber","throw","rotors","sundering"].includes(id)?"#bcd7ff":fallback;
 }
 const sparks={dl44:"#ff4a32",holdout:"#4fb8ff",bolt:"#ff3a3a",caster:"#86ff52",choke:"#ff1f3d",staff:"#ff2e4c",cleave:"#ff2e55",arc:"#b98aff",remote:"#5fe4ff",rotors:"#6dff9c",twins:"#b8f4ff",sundering:"#c89cff",echo:"#6cc2ff"};
 const sprites=new Map();
 function glow(g,x,y,r,color,alpha){
  let sprite=sprites.get(color);
  if(!sprite){
   sprite=document.createElement("canvas");sprite.width=sprite.height=64;
   const c=sprite.getContext("2d"),fill=c.createRadialGradient(32,32,0,32,32,32);
   fill.addColorStop(0,color);fill.addColorStop(.35,color+"88");fill.addColorStop(1,color+"00");
   c.fillStyle=fill;c.fillRect(0,0,64,64);sprites.set(color,sprite);
  }
  g.save();g.globalCompositeOperation="lighter";g.globalAlpha=alpha;g.drawImage(sprite,x-r,y-r,r*2,r*2);g.restore();
 }
 function stroke(g,points,layers){
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  for(const [color,width] of layers){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 }
 function laser(g,x0,y0,x1,y1,color,width){
  g.lineCap="round";
  stroke(g,[x0,y0,x1,y1],[["#1a0408c0",width+3],[color+"70",width*2.2],[color,width],["#fff4ea",width*.42]]);
 }
 function choke(g,b,t,reduce){
  const growth=Math.min(1,Math.max(0,(b.max-b.life)*2)),r=b.radius*b.size*(1-(1-growth)**2);
  if(r<=.5)return;
  const cx=b.x-Math.cos(b.angle)*b.orbit,cy=b.y-Math.sin(b.angle)*b.orbit,red=b.evolved?"#ff1450":"#ff1f3d";
  g.save();g.lineCap="round";g.lineJoin="round";
  if(b.orbit>0)for(let i=0;i<4;i++){
   g.strokeStyle=red+["16","2a","44","66"][i];g.lineWidth=r*(.5+i*.18);
   g.beginPath();g.arc(cx,cy,b.orbit,b.angle-.62+i*.13,b.angle-.06);g.stroke();
  }
  glow(g,b.x,b.y,r*2.1,red,b.evolved?.95:.8);
  g.translate(b.x,b.y);
  g.strokeStyle="#ff6a7a5c";g.lineWidth=1;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  g.rotate(b.angle+Math.PI/2);
  const seed=reduce?0:Math.floor(t*22+b.angle*7),jag=i=>reduce?0:Math.sin(seed*12.9898+i*78.233)*r*.18;
  const s=r/8,bolt=[1.4*s,-7.6*s,-2.8*s+jag(1),-1.2*s,2.6*s+jag(2),.2*s,-1.2*s,7.6*s];
  stroke(g,bolt,[["#22030bd0",4.6*s+2],[red+"aa",4.2*s+1],[red,2.6*s+.6],["#ffd2c8",1.3*s+.3],["#ffffff",.55*s+.2]]);
  if(b.evolved)for(const side of [-1,1])stroke(g,[-2.8*s+jag(1),-1.2*s,side*5.4*s,(-3+side)*s+jag(3),side*7*s,-4.6*s],[[red,1.6*s],["#ffe2da",.6*s]]);
  g.restore();
 }
 function projectileGlow(g,b,t,reduce){
  if(b.delay>0||!b.reference)return false;
  if(b.id==="choke"){choke(g,b,t,reduce);return true}
  const tint=saberTint(b.id,b,b.id==="disc"&&b.evolved?"#ff9a43":tints[b.id]);
  if(tint)glow(g,b.x,b.y,Math.max(9,Math.min(34,(b.radius||8)*(b.size||1)*1.7))*(b.evolved?1.25:1),tint,b.id==="bolt"||b.id==="dl44"?.75:.5);
  return false;
 }
 function strafe(g,f,reduce){
  const phase=Math.max(0,Math.min(1,1-f.life/.22)),red="#ff2638",fade=1-phase;
  g.save();g.translate(f.x,f.y);
  g.fillStyle=red+"1c";g.strokeStyle=red+"b0";g.lineWidth=1.6;g.setLineDash(reduce?[]:[7,5]);
  g.beginPath();g.arc(0,0,f.r,0,Math.PI*2);g.fill();g.stroke();g.setLineDash([]);
  glow(g,0,0,Math.min(f.r,40)*(.6+.7*phase),red,.85*fade+.15);
  const side=f.gold?1:-1,dx=f.evolved?-side:-Math.cos(f.a),dy=f.evolved?-.65:-Math.sin(f.a),n=Math.hypot(dx,dy);
  const ux=dx/n,uy=dy/n,px=-uy,py=ux,travel=reduce?0:Math.max(0,1-phase*3)*60,length=reduce?26:22+30*fade;
  for(const lane of [-1,1]){
   const ox=px*lane*Math.min(6,f.r*.2),oy=py*lane*Math.min(6,f.r*.2);
   const hx=ox+ux*travel,hy=oy+uy*travel;
   laser(g,hx+ux*length,hy+uy*length,hx,hy,red,f.evolved?3.4:2.8);
  }
  if(phase>.3){g.globalAlpha=fade;g.strokeStyle="#fff0e0";g.lineWidth=2;g.beginPath();g.arc(0,0,Math.min(f.r,30)*(.3+.6*phase),0,Math.PI*2);g.stroke()}
  g.restore();
 }
 function effectGlow(g,f,reduce){
  if(f.k==="strafe")strafe(g,f,reduce);
  else if(f.k==="saber"&&f.halfHeight){
   const distance=f.r*(reduce?.78:1-Math.min(1,f.life/.2)*.7);
   glow(g,f.x+Math.cos(f.a)*distance,f.y,f.halfHeight*1.5,saberTint("saber",f,f.tint||"#c685ff"),.8);
  }else if((f.k==="pulse"&&f.tint)||f.k==="mindWave"){
   const age=1-Math.min(1,f.life/(f.k==="mindWave"?.55:.25));
   const reach=f.r*(reduce?.65:.3+.62*age);
   g.save();g.strokeStyle=f.tint;g.globalAlpha=.55*(1-age);g.lineWidth=2;
   for(let i=0;i<4;i++){
    const angle=i*Math.PI/2+(reduce?0:age*.3);
    g.beginPath();g.arc(f.x,f.y,reach,angle,angle+.32);g.stroke();
   }
   g.restore();
  }else if(f.k==="forceColumn"){
   const y=f.h*(reduce?.7:1-Math.min(1,f.life/.32));
   for(const sign of [-1,1])glow(g,f.x,f.y+sign*y,Math.min(22,f.r),f.evolved?"#97ffe2":"#8cdfe5",.55);
  }
  else if(f.k==="crossfire")glow(g,f.x+Math.cos(f.a)*24,f.y+Math.sin(f.a)*24,22,"#ff3d6e",Math.min(1,f.life/.17)*.6);
   else if(f.k==="spark"&&sparks[f.weapon])glow(g,f.x,f.y,Math.max(10,(f.r||8)*(f.evolved?2.6:2)),f.weapon==="sundering"||f.ownerPilot===2||f.ownerPilot===4&&f.weapon==="twins"?saberTint(f.weapon,f,sparks[f.weapon]):sparks[f.weapon],Math.min(1,f.life/.18)*.7);
  else if(f.k==="gripMark")glow(g,f.x,f.y,Math.max(12,f.r*1.4),"#ff1f3d",Math.min(1,f.life/.28)*.55);
 }
  function line(g,x,y,endX,endY,color,width){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(endX,endY);g.stroke();
  }
  const shells={
    dart:[".....aa........","..aaaaldd......","stttlllstttttls","..sssldss......",".....ss........"],
    flechette:["..aa.....s.....","..llaa..stl....",".sslttttlllls..","sttatttattttlls",".sssaaasssss...","..aa....ssa...."],
    plasma:["...aa....aa.....","..alla..alls....","sttttattttttll..","slaallalllllllls","sttttattttttss..","..assa..asss....","...ss....ss....."],
    rocket:[".ss..............",".aas.............","..aatssstttts....",".stllltalllllls..","sdsttttattsttllls","sdsttttattsttss..",".sssssasssss.....","..aas............",".sss............."],
    barrage:[".aass....a.......","..alla..ala......","..sattttllttts...",".stllltallllllls.","sdstttaatttttllls","sdstttaatttttsss.",".sssssastsssss...","..asss..asa......",".aass....s......."],
    slug:["...............","..ssssssss.....",".stlltalllts...","sdtaatattlllls.","sdttstasttttlls",".stsstastttss..","..sssssssss...."],
    cluster:[".ss.......s....",".tllss...ats...","..stallttllls..","sdtttattttlllls","sdtaaalalllllss","..ssttastttss..",".tllss...ass...",".ss.......s...."],
    gas:["...ssssssss...","..slltttllls..",".stlatttattts.","sdslaaddadttds","sdslaalladttds",".stlaaddattts.","..ssstttssss..","...ssssssss..."],
    flask:["....slllss....","....sttsts....","...stllltss...","..sltttttalts.","..stalaatasts.","..sttaddatsts.","..sttallatsts.","..sttaaaatsts.","..ssstttttss..","...ssssssss..."],
    orb:["....stllts....","..slltttttts..",".sltttttsssts.",".sttddddddsts.","slltttttttttts","ssdddddaaaddss",".stttttaaatts.",".sstttttttsss.","..sssttttsss..","....ssssss...."],
    hilt:["........ss..","..stststlls.","slttststasss","ssttststtsts","..sssssssss.","........ss.."],
    drone:["....sssssss....","..sstllllltss..",".stlltttttttts.","sttstllttstttts","stttsssssttttts","stltttttttttsts","stttttsttttttts",".stttsssstttss.","..ssstttttsss..","....sssssss...."],
    bomb:["..ass..","..ltt..",".stlts.","staltss",".sttts.","..sss.."]
  };
  const ordnance=typeof Image==="function"?new Image():null;
  if(ordnance)ordnance.src="media/ordnance.png";
  const ordnanceCells={dart:0,flechette:1,plasma:2,rocket:3,barrage:4,slug:5,cluster:6,gas:7,flask:8,orb:9,hilt:10,drone:11,bomb:12};
  const shellCache=new Map();
  function shell(g,id,metal,accent,width,height,x=-width/2,y=-height/2,evolved=false){
    if(ordnance?.naturalWidth){
      const cell=evolved&&id==="gas"?13:evolved&&id==="flask"?14:evolved&&id==="orb"?15:ordnanceCells[id];
      g.drawImage(ordnance,cell%4*64,(cell>>2)*64,64,64,x,y,width,height);
      return;
    }
    const key=id+metal+accent;
    let tile=shellCache.get(key);
    if(!tile){
      const rows=shells[id],ink={s:"#202932",d:"#35444c",t:metal,l:"#dee2d6",a:accent};
      tile=document.createElement("canvas");tile.width=Math.max(...rows.map(row=>row.length));tile.height=rows.length;
      const c=tile.getContext("2d");
      rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(ink[row[i]]){c.fillStyle=ink[row[i]];c.fillRect(i,j,1,1)}});
      shellCache.set(key,tile);
    }
    g.drawImage(tile,x,y,width,height);
  }
  function blade(g,length,color,owner){
    g.lineCap="round";line(g,5,0,length,0,color+"45",10);line(g,5,0,length,0,color,5);line(g,5,0,length,0,saberCore(owner),2);
    shell(g,"hilt","#819199","#c79969",12,5,-7,-2.5);
  }
  const craftTiles=new Map();
  function drawCraft(g,kind,size=1){
    let tile=craftTiles.get(kind);
    if(!tile){
      tile=document.createElement("canvas");tile.width=88;tile.height=72;
      const c=tile.getContext("2d");c.translate(42,36);
      const plate=(colour,...pts)=>Art.poly(c,colour,pts);
      const bar=(colour,x,y,w,h)=>{c.fillStyle=colour;c.fillRect(x,y,w,h)};
      const steel="#78858b",light="#c8c9b6",cream="#e7e1bf",shade="#444e58",ink="#232b36",red="#934643";
      if(kind==="gunship"){
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          plate(shade,-20,6,-8,5,5,12,-20,32,-28,32,-24,18);
          plate(light,-19,7,-5,6,1,12,-21,29,-25,29,-22,17);
          plate(red,-19,22,-12,17,-15,23,-23,29,-25,29);
          plate(steel,-28,26,-21,26,-16,28,-17,31,-28,31,-31,29);
          bar(cream,-28,26,8,1);bar("#7fb49e",-20,28,4,2);
          c.restore();
        }
        plate(shade,-38,-10,-31,-13,3,-13,18,-9,27,-6,37,-2,37,5,29,10,10,14,-19,14,-32,8);
        plate(light,-32,-9,-23,-12,2,-12,18,-8,31,-3,35,1,30,5,10,8,-20,8,-29,4);
        plate(cream,-26,-10,-15,-13,1,-12,8,-8,-9,-6,-26,-5);
        plate(red,-34,-9,-26,-12,-25,-3,-29,4,-34,2);
        plate(red,-24,4,7,3,16,0,31,1,28,5,8,9,-19,10);
        plate(ink,-20,-2,-15,-5,1,-5,6,-2,4,5,-18,6);
        bar(steel,-14,-4,2,8);bar("#676e68",-9,0,10,1);bar("#a5b4a4",-7,3,7,1);
        for(const [x,y] of [[1,-9],[12,-7]]){
          plate(shade,x,y+1,x+3,y-4,x+8,y-4,x+13,y+1,x+12,y+4,x+2,y+4);
          plate("#365567",x+2,y,x+4,y-3,x+8,y-3,x+11,y,x+9,y+2,x+3,y+2);
          bar("#9cb8b6",x+4,y-2,4,1);
        }
        for(const y of [-9,8]){
          plate(steel,-34,y-2,-30,y-4,-11,y-4,-4,y-1,-5,y+2,-30,y+2);
          bar(cream,-27,y-3,14,1);bar(red,-22,y-3,3,5);bar("#e8af76",-34,y-1,3,2);
        }
        for(const y of [-3,5]){bar(shade,28,y,13,2);bar(light,32,y,9,1)}
        plate(shade,-4,6,0,3,5,4,8,8,6,12,1,13,-4,10);
        plate("#83aeb1",-2,6,1,4,4,5,6,8,4,10,0,10);
        bar("#dceac9",0,5,3,2);
      }else if(kind==="ywing"){
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          plate(steel,-14,4,-4,4,4,16,-8,18,-13,12);
          bar("#e49b64",-38,17,6,3);
          bar(shade,-35,13,32,11);bar(ink,-30,15,19,7);
          for(const y of [13,22])bar(light,-34,y,27,2);
          bar(steel,-35,14,3,8);bar(steel,-20,15,2,7);
          plate(light,-13,14,-8,11,5,11,13,15,14,19,9,23,-9,24,-13,21);
          bar("#c09743",3,12,4,11);bar(cream,-5,12,8,2);bar(shade,-10,19,8,3);
          c.restore();
        }
        plate(shade,-22,-5,4,-6,17,-4,17,5,4,7,-22,5);
        for(const y of [-3,1,4])bar(y===1?"#8e7664":light,-20,y,26,1);
        for(let x=-16;x<2;x+=5)bar(steel,x,-4,2,8);
        for(const y of [-3,3])bar(light,20,y,19,1);
        plate(cream,2,-4,14,-8,23,-6,30,-2,30,2,22,7,13,8,2,4);
        plate("#c19c43",10,-5,20,-5,28,-2,27,0,17,-2);
        plate("#314c60",7,-2,14,-4,20,-1,17,3,10,4);
        bar("#b9d6d4",11,-2,4,1);
      }else{
        bar(steel,-4,-23,6,46);
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          plate(light,-22,16,-14,26,12,26,22,15,18,13,9,20,-11,20,-18,13);
          plate("#283240",-19,16,-13,24,11,24,18,16,9,22,-12,22);
          bar(steel,-10,23,19,1);c.restore();
        }
        for(const y of [-7,7]){
          plate(shade,-19,y-3,-14,y-7,9,y-7,17,y-3,18,y+3,10,y+7,-14,y+6,-19,y+3);
          plate(steel,-17,y-3,-12,y-5,8,y-5,13,y-2,11,y+3,-13,y+4);
          bar(light,-12,y-5,17,1);bar("#303d4a",-13,y-2,7,4);
          for(let x=-11;x<-5;x+=3)bar(steel,x,y-2,1,4);
        }
        plate(ink,5,-10,9,-12,14,-10,16,-7,13,-3,8,-3,4,-6);
        line(c,7,-10,13,-4,"#7e919a",1);line(c,7,-4,13,-10,"#7e919a",1);
        bar(ink,8,4,6,6);bar("#a65a4c",9,5,4,2);
      }
      craftTiles.set(kind,tile);
    }
    g.save();g.imageSmoothingEnabled=false;g.drawImage(tile,-42*size,-36*size,88*size,72*size);g.restore();
  }
  function drawYwing(g){drawCraft(g,"ywing")}
  function drawTieBomber(g){drawCraft(g,"tiebomber")}
  function facets(g,count,inner,outer,halfWidth,rotation,tint){
    g.save();g.rotate(rotation);
    for(let i=0;i<count;i++){
      Art.poly(g,tint,[inner,0,(inner+outer)*.5,-halfWidth,outer,0,(inner+outer)*.5,halfWidth]);
      g.rotate(Math.PI*2/count);
    }
    g.restore();
  }
  function seismicDrop(g,f,reduce){
    const age=f.max-f.life;
    if(age>=Galaxy.seismicBlastAt)return;
    const u=Math.min(1,age/.52),handX=f.releaseX??f.x,handY=f.releaseY??f.y;
    const x=handX+(f.x-handX)*u,y=handY+(f.y-handY)*u;
    const height=19*(1-u)+(reduce?0:11*Math.sin(Math.PI*u));
    g.save();g.translate(x,y);
    g.fillStyle="#12182088";g.beginPath();g.ellipse(0,1,7,2.8,0,0,Math.PI*2);g.fill();
    g.translate(0,-height);g.rotate(reduce?0:(1-u)*1.8-.09);
    TerrainArt.seismicCanister(g,age>.5);g.restore();
  }
  function airborneCanisters(g,f,reduce){
    const u=Math.min(1,Math.max(0,(f.max-f.life)/f.flight));
    if(u>=1)return;
    for(const p of f.patches){
      const hand=p.x<0?-7:7;
      const x=f.x+hand+(p.x-hand)*u;
      const y=f.y+p.y*u-15*(1-u)-4*52*u*(1-u);
      g.save();
      if(!reduce&&u>.01){
        const v=Math.max(0,u-.18);
        const tailX=f.x+hand+(p.x-hand)*v,tailY=f.y+p.y*v-15*(1-v)-4*52*v*(1-v);
        g.strokeStyle="rgba(255,177,65,.75)";g.lineWidth=3;
        g.beginPath();g.moveTo(tailX,tailY);
        g.quadraticCurveTo((tailX+x)/2,(tailY+y)/2-104*(u-v)**2,x,y);g.stroke();
      }
      g.translate(x,y);g.rotate(reduce?.25:(p.x<0?-1:1)*(.3+u*7));
      shell(g,"flask",f.link?"#9e6946":"#8b8072",f.link?"#ffbd57":"#da7236",14,21,-7,-12,!!f.link);g.restore();
    }
  }
  function field(g,f,t,reduce,halfHeight){
    const phase=reduce?0:t,remaining=Math.max(0,f.life/f.max);
    g.save();g.translate(f.x,f.y);
    if(f.k==="wristRocket"){
      const u=Math.max(0,1-f.life/f.flight),dx=f.tx-f.x,dy=f.ty-f.y;
      const arc=reduce?12:Math.min(65,20+Math.hypot(dx,dy)*.12);
      g.strokeStyle=f.evolved?"#ffc76b":"#e8a05f";g.lineWidth=1.4;g.setLineDash([5,5]);
      g.beginPath();g.ellipse(dx,dy,12+8*(1-u),6+4*(1-u),0,0,7);g.stroke();g.setLineDash([]);
      if(f.life<=f.flight){
        g.translate(dx*u,dy*u-arc*Math.sin(u*Math.PI));g.rotate(Math.atan2(dy-arc*Math.PI*Math.cos(u*Math.PI),dx));
        Art.poly(g,"#ff7d27",[-4,-2,-18,0,-4,2]);Art.poly(g,"#fff1aa",[-4,-1,-11,0,-4,1]);
        shell(g,f.evolved?"barrage":"rocket","#839384",f.evolved?"#ebae4d":"#b7604a",15,8,-7,-4);
      }
      g.restore();return;
    }
    if(f.k==="incendiary"){
      const age=f.max-f.life,progress=Math.min(1,age/f.flight);
      const [a,b]=f.patches;
      const burning=age-f.flight;
      if(b&&burning>=0&&burning<f.link){
        g.save();
        g.globalAlpha*=Math.min(1,(f.link-burning)*4);
        g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
        const span=Math.hypot(b.x-a.x,b.y-a.y);
        line(g,0,0,span,0,"#962b20",f.width*2);
        for(let j=0;j<12;j++){
          const x=span*(j+.5)/12;
          const crest=Math.sin(phase*7-j*.8)*.24+.76;
          g.fillStyle=j%2?"#ff6224":"#ff9d30";g.beginPath();
          g.moveTo(x-span/14,0);g.quadraticCurveTo(x,-4,x+5,-f.width*crest);
          g.quadraticCurveTo(x+2,-2,x+span/14,2);g.fill();
        }
        const sweep=reduce?1:Math.min(1,burning/.28),reach=span*.5*sweep;
        line(g,0,0,reach,0,"#ffcc4a",3);
        line(g,span,0,span-reach,0,"#ffcc4a",3);
        if(!reduce&&burning<.55){
          const flare=9*(1-Math.max(0,burning-.28)/.27);
          for(const x of [reach,span-reach]){
            line(g,x-flare,0,x+flare,0,"#fff2ad",2);
            line(g,x,flare*.7,x,-flare*1.3,"#fff2ad",2);
          }
        }
        g.restore();
      }
      for(const [i,p] of f.patches.entries()){
        g.save();g.translate(p.x,p.y);
        g.globalAlpha*=Math.min(1,f.life*3);
        g.beginPath();g.arc(0,0,f.r,0,Math.PI*2);
        if(progress<1){
          g.setLineDash([4,5]);g.lineWidth=1.5;g.strokeStyle="#ffb760";g.stroke();
          g.setLineDash([]);g.fillStyle="rgba(33,19,11,.38)";g.beginPath();
          g.ellipse(p.x*(progress-1),p.y*(progress-1),6,2.5,0,0,Math.PI*2);g.fill();
        }else if(f.link){
          g.fillStyle="rgba(109,32,27,.68)";g.fill();
          g.strokeStyle="#ff7431";g.lineWidth=2;g.stroke();
          const ignition=reduce?0:Math.max(0,1-burning/.45);
          if(ignition){
            g.beginPath();g.arc(0,0,f.r*(1-ignition),0,Math.PI*2);
            g.strokeStyle="#ffdc83";g.lineWidth=1+ignition*4;g.stroke();
          }
          for(let j=0;j<9;j++){
            const angle=j*2.4+i,dist=f.r*Math.sqrt((j+.5)/10);
            const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist;
            const curl=Math.sin(phase*5+j),height=(13+4*curl+ignition*13)*(1-dist/f.r*.38);
            g.save();g.translate(x,y);g.rotate(.35*curl);
            g.fillStyle=j%2?"#ff5928":"#ff792c";g.beginPath();
            g.moveTo(-7,3);g.bezierCurveTo(-12,-4,1,-9,-3,-height);
            g.quadraticCurveTo(3,-height*.75,4,-5);g.lineTo(8,-9);
            g.quadraticCurveTo(10,4,1,5);g.fill();
            g.fillStyle="#ffda68";g.beginPath();g.moveTo(-3,2);
            g.quadraticCurveTo(-4,-2,1,-height*.58);g.quadraticCurveTo(1,-4,4,1);g.fill();
            g.restore();
            if(!reduce){
              const rise=(burning*.95+j*.37)%1;
              g.fillStyle=rise<.55?"#ffe79e":"#ff933f";
              g.fillRect(x+6*curl,y-height-rise*11,2.3-rise,3-rise);
            }
          }
        }else{
          g.fillStyle="rgba(185,63,13,.54)";g.fill();g.lineWidth=2;g.strokeStyle="#df722d";g.stroke();
          for(let j=0;j<14;j++){
            const angle=j*2.4+i,dist=f.r*Math.sqrt((j+.3)/15);
            const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist,wave=Math.sin(phase*8+j*2);
            const h=7+3*wave;
            g.fillStyle=j%3?"#ff8632":"#ffce61";g.beginPath();
            g.moveTo(x-4,y+2);g.quadraticCurveTo(x-4,y-2,x+wave*3,y-h);
            g.quadraticCurveTo(x+6,y-1,x+3,y+2);g.fill();
          }
        }
        if(burning>=0&&f.reference){
          const sweep=reduce?.4:(burning*.7)%1;
          g.strokeStyle=f.link?"#ffe79b99":"#ffae6c80";g.lineWidth=f.link?2:1.2;
          for(let arm=0;arm<3;arm++){
            const a=arm*Math.PI*2/3+sweep;
            g.beginPath();g.arc(0,0,f.r*(.65+sweep*.23),a,a+.85);g.stroke();
          }
        }
        if(burning>=0&&!reduce){
          for(let j=0;j<(f.link?8:5);j++){
            const beat=burning*1.45+j*.618;
            const hop=beat%1,angle=j*2.4+i*1.2+Math.floor(beat)*1.7;
            const radius=f.r-3+hop*(f.link?22:15);
            const dx=Math.cos(angle),dy=Math.sin(angle);
            const x=dx*radius,y=dy*radius-24*hop*(1-hop);
            g.save();g.globalAlpha*=1-hop;
            line(g,x-dx*5,y-dy*5+2,x,y,"#ff8a35",2.6);
            g.fillStyle="#ffdf78";g.fillRect(x-1,y-1,2,2);g.restore();
          }
        }
        g.restore();
      }
    }else if(f.k==="seismic"){
      const age=f.max-f.life;
      g.rotate(-.09);
      if(age<Galaxy.seismicBlastAt){
        const charge=age/Galaxy.seismicBlastAt;
        if(!reduce){
          g.globalAlpha=.3+.55*charge;
          for(let i=0;i<8;i++){
            const a=i*Math.PI/4,r=8+30*(1-charge);
            line(g,r*Math.cos(a),r*Math.sin(a),r*.78*Math.cos(a),r*.78*Math.sin(a),"#78caff",1.4);
          }
        }
      }else{
        const progress=Math.min(1,(age-Galaxy.seismicBlastAt)/.55);
        const radius=reduce?Galaxy.seismicRadius:30+(Galaxy.seismicRadius-30)*(1-(1-progress)**3);
        g.globalAlpha=(1-progress)*(reduce?.48:1);
        g.save();g.scale(1,.12);
        const disc=g.createRadialGradient(0,0,0,0,0,radius);
        disc.addColorStop(0,"#4895ff27");disc.addColorStop(.70,"#112f7f08");
        disc.addColorStop(.84,"#305eff57");disc.addColorStop(.96,"#8adfffdb");disc.addColorStop(1,"#edffff");
        g.fillStyle=disc;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();g.restore();
        const streak=g.createLinearGradient(-radius,0,radius,0);
        streak.addColorStop(0,"#68a4ff00");streak.addColorStop(.22,"#79bbff");streak.addColorStop(.5,"#f5ffff");
        streak.addColorStop(.78,"#79bbff");streak.addColorStop(1,"#68a4ff00");
        line(g,-radius,0,radius,0,streak,reduce?2:3);
        if(!reduce){
          for(let i=0;i<16;i++){
            const a=i*2.4,r=radius*(.65+(i%5)*.1),x=Math.cos(a)*r,y=Math.sin(a)*r*.23;
            line(g,x*.94,y*.90,x,y,i%3?"#67afff":"#d6faff",1.5);
          }
          const core=4+22*(1-progress)**3;
          g.fillStyle="#beefff";g.beginPath();g.ellipse(0,0,core,core*.32,0,0,Math.PI*2);g.fill();
        }
      }
    }else if(f.k==="rotors"){
      g.rotate(f.a);
      const phase=reduce?.7:(1-remaining)*Math.PI*4;
      for(const front of (f.evolved?[1,-1]:[1]))for(const side of [-1,1]){
        const x=front*f.r*.48,y=side*f.r*.32,blade=f.r*.58;
        const tint=saberTint("rotors",f,side*front<0?"#7aff9d":"#72b9ff",side*front<0?0:1);
        const elbow=x*.46,hinge=y*.68-side*4;
        line(g,0,side*3,elbow,hinge,"#697370",3.4);
        line(g,elbow,hinge,x,y,"#b9bbab",2.6);
        g.save();g.translate(x,y);g.rotate(phase*side+front*.65);
        g.lineWidth=reduce?2:5;g.strokeStyle=tint+"79";g.beginPath();g.arc(0,0,blade,-1.8,0);g.stroke();
        line(g,0,0,blade,0,tint,4);line(g,2,0,blade,0,"#efffff",1.6);
        shell(g,"hilt","#7e9297","#d5c9a8",7,3,-5,-1.5);g.restore();
      }
    }else if(f.k==="gunship"){
      const age=f.max-f.life;
      for(let i=0;i<4;i++){
        const p=Galaxy.gunshipPass(f,age,i);if(!p)continue;
        if(p.firing){
          for(const side of [-1,1]){
            const x=p.x+p.dir*43,y=p.y+side*4;
            line(g,x,y,p.tx,p.ty+side*2,"#39ff6538",14);
            line(g,x,y,p.tx,p.ty+side*2,"#64ff87",5);
            line(g,x,y,p.tx,p.ty+side*2,"#e8ffd6",1.8);
          }
          const pulse=reduce?6:7+3*Math.sin(age*26+i);
          g.save();g.translate(p.tx,p.ty);facets(g,7,pulse*.5,pulse*1.8,2,reduce?i:age+i,"#bcff9b");g.restore();
        }
        g.save();g.translate(p.x,p.y);g.scale(p.dir,1);drawCraft(g,"gunship",1.18);g.restore();
      }
    }else if(f.k==="orbital"){
      if(f.aimed){
        const flight=Math.max(0,1-((1-remaining)*32-f.ticks)/.6);
        const height=reduce?26:(halfHeight||300)+80;
        const y=-flight*height,x=-y*.22;
        const tail=reduce?23:height*.48;
        line(g,x+tail*.22,y-tail,x,y,"#f533397d",9);
        line(g,x+tail*.22,y-tail,x,y,"#ff3548",5);
        line(g,x+tail*.22,y-tail,x,y,"#ffe8d9",1.8);
      }
    }else if(f.k==="superlaser"){
      const h=halfHeight||300;
      line(g,0,-h,0,h,"#41ff613b",52);
      line(g,0,-h,0,h,"#46fa77",reduce?18:20+4*Math.sin(phase*8));
      line(g,0,-h,0,h,"#ddffd7",6);
      g.imageSmoothingEnabled=false;
      g.drawImage(Art.orb(5,true),-32,-h+14,64,64);
      for(const y of [30,37,44])line(g,-8,-h+y,0,-h+82,"#afffab",1.8);
    }else if(Galaxy.bomberLanes[f.k]){
      const age=f.max-f.life,along=Galaxy.bomberPosition(f,age),vertical=f.k==="tiebomber";
      for(const lane of Galaxy.bomberLanes[f.k]){
        g.save();g.translate(vertical?lane:along,vertical?along:lane);
        if(vertical)g.rotate(Math.PI/2);
        g.translate(16,-12);
        if(vertical)drawTieBomber(g);else drawYwing(g);
        const fall=(age/.48)%1;
        shell(g,"bomb","#819398",vertical?"#a5e698":"#ffd285",5,6,-9-fall*10,3+fall*9);
        g.restore();
      }
    }else if(f.k==="well"){
      const radius=f.r,arms=f.lv===5?5:3;
      if(f.lv===5){
        g.save();g.rotate(-.38);g.scale(1,.45);
        for(const side of [-1,1]){
          g.strokeStyle=side>0?"#e7b8ff":"#9464db";g.lineWidth=3;
          g.beginPath();g.ellipse(0,0,radius*.96,radius*.9,0,side>0?0:Math.PI,side>0?Math.PI:2*Math.PI);g.stroke();
        }
        g.restore();
        facets(g,8,radius*.67,radius*.92,2,phase*.5,"#c78cf1ad");
      }
      const gradient=g.createRadialGradient(0,0,0,0,0,radius);
      gradient.addColorStop(0,"#1c0f31e0");gradient.addColorStop(.25,"#7344a867");gradient.addColorStop(1,"#6c46c015");
      g.fillStyle=gradient;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();
      for(let i=0;i<arms;i++){
        g.save();g.rotate(phase*(1.4+1-remaining)+i*Math.PI*2/arms);
        g.strokeStyle="#c2a7ff9c";g.lineWidth=2;g.beginPath();g.moveTo(radius,0);
        g.bezierCurveTo(radius*.82,radius*.48,-radius*.28,radius*.37,0,0);g.stroke();
        const q=1-((phase*.85+i/arms)%1);
        g.rotate((1-q)*2.7);Art.poly(g,"#c6acf0",[radius*q,-2,radius*q+5,0,radius*q,3]);g.restore();
      }
      g.strokeStyle="#e5c9ff";g.lineWidth=2;g.beginPath();g.ellipse(0,0,7+remaining*6,4+remaining*3,-.4,0,7);g.stroke();
    }else{
      const sweep=(phase*36)%28;
      if(f.lv===5){g.globalAlpha=.22;Art.operative(g,0,-7,17,.78);Art.operative(g,0,7,17,.78)}
      g.globalAlpha=.72;Art.operative(g,0,0,17,.78);
      g.strokeStyle="#94edff";g.lineWidth=1.6;
      g.beginPath();g.ellipse(0,13,17,5,0,0,7);g.stroke();
      for(let i=0;i<4;i++)line(g,-10,-16+(sweep+i*7)%28,10,-16+(sweep+i*7)%28,"#b9ffffa0",1);
      if(f.lv===5&&remaining<.24){
        g.globalAlpha=(.24-remaining)*2.5;g.setLineDash([6,8]);
        g.beginPath();g.arc(0,0,f.r,0,7);g.stroke();
      }
    }
    g.restore();
  }
  function shot(g,b,t,color,reduce=false){
    if(b.delay>0||projectileGlow(g,b,t,reduce))return;
    g.save();g.translate(b.x,b.y);
    if(b.reference&&!reduce&&b.id!=="choke"&&(b.vx||b.vy)){
      const tail=saberTint(b.id,b,({dl44:"#ff714d",holdout:"#80cfff",rockets:"#ff942e",caster:"#95fc69",disc:b.evolved?"#ff9138":"#a7dcef",throw:"#77ffab",bolt:"#fc624d",twins:"#c8faff",rotors:"#9be7ac",staff:"#ff4958"})[b.id]);
      if(tail){
        g.save();g.rotate(Math.atan2(b.vy,b.vx));
        const w=Math.min(8,3*b.size),length=Math.min(52,17*b.size)*(b.evolved?1.35:1);
        Art.poly(g,tail+"55",[3,0,-7,-w,-length,0,-7,w]);
        line(g,-length*.65,0,-6,0,tail+"bc",1.5);g.restore();
      }
    }
    const coreScale=(b.size||1)*(b.reference&&b.radius?b.radius/8:1);
    if(["darts","flechettes","plasmaDarts"].includes(b.id)){
      g.rotate(Math.atan2(b.vy,b.vx));g.scale(coreScale,coreScale);
      const tip=b.id==="darts"?"dart":b.id==="flechettes"?"flechette":"plasma";
      const accent=tip==="dart"?"#31d8ef":tip==="flechette"?"#ff9e32":"#bd79ff";
      shell(g,tip,"#8796a0",accent,16,5,-10,-2.5);
      g.fillStyle=accent;g.fillRect(tip==="dart"?-7:0,-1,4,2);g.restore();return;
    }
    if(b.id==="disc"){
      g.rotate(Math.atan2(b.vy,b.vx));g.scale(coreScale,coreScale);
      shell(g,b.evolved?"cluster":"slug","#788d99",b.evolved?"#ff9c54":"#8ecad6",b.evolved?19:17,b.evolved?10:8);
      g.restore();return;
    }
    if(b.id==="booma"){
      if(b.vx||b.vy){
        g.save();g.rotate(Math.atan2(b.vy,b.vx));g.scale(coreScale,coreScale);
        const count=reduce?3:b.evolved?7:5,phase=reduce?0:t*2.8+(b.index||0)*.31;
        const opacity=g.globalAlpha;
        for(let i=0;i<count;i++){
          const drift=((i+phase)%count)/count;
          const spread=2+3*drift,offset=Math.sin(drift*8+(reduce?0:t*4))*spread;
          g.globalAlpha=opacity*(1-drift)*.5;
          g.fillStyle=b.evolved?"#d3ef65":"#aed36c";
          g.beginPath();g.ellipse(-5-drift*(b.evolved?29:22),offset,spread*1.45,spread,0,0,Math.PI*2);g.fill();
        }
        g.restore();
      }
      g.rotate(reduce?Math.atan2(b.vy,b.vx):t*6);g.scale(coreScale,coreScale);
      shell(g,"gas",b.evolved?"#ad9358":"#818867",b.evolved?"#e1ec7a":"#a6ce73",16,10,-8,-5,!!b.evolved);
      g.restore();return;
    }
    if(b.reference&&(b.id==="twins"||b.id==="handBlades")){
      g.rotate(Math.atan2(b.vy,b.vx));g.scale(b.size,b.size);
      const violet=b.id==="handBlades",tip=18;
      Art.poly(g,saberTint(b.id,b,violet?"#8951cd":"#9de7f6"),[0,-2,tip-3,-1.4,tip,0,tip-3,1.4,0,2]);
      line(g,0,0,tip-1,0,(b.ownerPilot??b.allyPilot)===10?"#fff4f1":saberCore(b,violet?"#ebc9ff":"#ffffff"),1.5);
      shell(g,"hilt","#87959c",violet?"#b694c9":"#cedad4",6,3,-5,-1.5);
      g.restore();return;
    }
    if(b.reference&&["staff","rotors"].includes(b.id)){
      g.rotate(reduce?.6:t*14);g.scale(b.size,b.size);
      const count=b.id==="rotors"&&b.evolved?4:2;
      for(let i=0;i<count;i++){
        const tint=saberTint(b.id,b,b.id==="staff"?"#ff3d48":i%2?"#62bdff":"#82ff73",i);
        g.strokeStyle=b.id==="staff"?saberTint("staff",b,"#ff435a")+"75":saberTint("rotors",b,"#81e4a8",i)+"85";
        g.lineWidth=b.evolved?4:2;g.beginPath();g.arc(0,0,b.evolved?19:16,-1.28,-.07);g.stroke();
        blade(g,16,tint,b);
        g.rotate(Math.PI*2/count);
      }
      g.restore();return;
    }
    if(b.reference){color=({dl44:"#ff745d",holdout:"#88caff",throw:"#74e981",bolt:"#ff5855",caster:"#a0fc72"})[b.id]||color}
    color=saberTint(b.id||b.k,b,b.k==="throw"?"#74e981":color);
    if(b.id==="rockets"){
      g.rotate(Math.atan2(b.vy,b.vx));
      const scale=b.reference&&!b.radius?(b.evolved?16:12)*Galaxy.spritePixel*b.size/8:coreScale;
      g.scale(scale,scale);
      const exhaust=(b.evolved?35:23)*(reduce?1:.92+.08*Math.cos(t*30));
      Art.poly(g,"#fa752cb0",[-5,-3,-exhaust,0,-5,3]);
      Art.poly(g,"#fff2aa",[-5,-1.6,-exhaust*.66,0,-5,1.6]);
      shell(g,b.evolved?"barrage":"rocket",b.evolved?"#a18b67":"#82927d",b.evolved?"#e6ac53":"#ad6656",15,10,-7,-5);
      g.restore();return;
    }
    if(b.k==="thermal"){
      const progress=Math.min(1,(b.max-b.life)/(b.flight||b.max));
      const lift=Math.sin(Math.PI*progress)*30;
      if(b.flight){
        if(b.allyPilot===5){
          g.strokeStyle="#ffcc875c";g.lineWidth=1.4;
          for(let i=0;i<4;i++){
            const a=i*Math.PI/2;g.beginPath();g.arc(b.landX-b.x,b.landY-b.y,b.blast,a-.2,a+.2);g.stroke();
          }
        }
        g.strokeStyle="#ffb27199";g.lineWidth=1.5;g.beginPath();g.ellipse(b.landX-b.x,b.landY-b.y,8+6*(1-progress),4+3*(1-progress),0,0,Math.PI*2);g.stroke();
      }
      g.fillStyle="#10152066";g.beginPath();g.ellipse(0,3,8*b.size,3*b.size,0,0,7);g.fill();g.translate(0,-lift);
    }
    g.rotate(b.k==="throw"?t*17:b.k==="thermal"?t*6:b.k==="remote"?Math.sin(b.angle)*.21:Math.atan2(b.vy,b.vx));g.scale(b.size,b.size);
    if(b.k==="throw"){
      g.rotate(b.angle||0);g.lineCap="round";
      for(let i=0;i<3;i++){
        g.strokeStyle=color+["25","50","99"][i];g.lineWidth=5-i;
        g.beginPath();g.arc(0,0,16+i*.4,-2.6+i*.7,-1.8+i*.7);g.stroke();
      }
      if(b.evolved){
        facets(g,4,7,23,2.8,0,color);
        g.save();g.rotate(Math.PI);blade(g,18,color,b);g.restore();
        g.strokeStyle=color;g.lineWidth=1.4;g.beginPath();g.ellipse(0,0,22,10,-.45,0,Math.PI*1.65);g.stroke();
      }
      blade(g,19,color,b);
    }
    else if(b.k==="remote"){
      const gold=b.evolved,lit=b.aimUntil>t,signal=gold?"#68f3ff":"#ff7865";
      if(gold){
        for(const side of [-1,1]){
          g.save();g.scale(1,side);
          Art.poly(g,"#192936",[-10,2,-21,11,-20,16,-8,14,3,5]);
          Art.poly(g,"#e6ae54",[-9,4,-18,11,-18,13,-9,11,1,5]);
          Art.poly(g,"#54e4ff99",[-17,10,-29,17,-20,11,-24,10]);
          line(g,-17,11,-12,9,"#a5fcff",1.8);g.restore();
        }
      }
      shell(g,"drone",gold?"#bc9d65":"#87949b",signal,24,24);
      const aim=(b.aimAngle??0)-Math.sin(b.angle)*.21;
      const lensX=5*Math.cos(aim),lensY=5*Math.sin(aim);
      for(const [x,y,r] of [[-6,-3,2.9],[-1,7,2.2],[lensX,lensY,4.4]]){
        g.fillStyle="#34424a";g.beginPath();g.arc(x,y,r,0,7);g.fill();
        g.fillStyle="#101d26";g.beginPath();g.arc(x+.3,y,r*.67,0,7);g.fill();
        g.fillStyle=r>4?signal:"#c8d8d4";g.fillRect(x-.7,y-.8,r>4?2.7:1.4,1.7);
      }
      if(lit){g.rotate(aim);line(g,6,0,14,0,signal,3);line(g,8,0,12,0,"#fff8db",1.2)}
    }else if(b.k==="thermal"){
      shell(g,"orb",b.evolved?"#9f885f":"#89939b",b.life<.18?"#fff7b3":b.evolved?"#ffca65":"#fa7857",14,14,-7,-7,!!b.evolved);
    }else if(b.squadVolley){
      for(const y of [-3,3])line(g,-34,y,0,y*.4,"#439fff",1.5);
      Art.poly(g,"#3384ff66",[-34,0,-9,-4,6,-2,9,0,6,2,-9,4]);
      line(g,-19,0,6,0,"#67cfff",4);line(g,-9,0,6,0,"#f6ffff",1.8);
    }else if(b.k==="caster"){
      const length=b.evolved?26:18;
      Art.poly(g,"#82ef5745",[-length-8,0,-5,-4,7,0,-5,4]);
      Art.poly(g,"#c8ff93",[-length,0,-6,-2,5,0,-6,2]);
      Art.poly(g,"#8bc467",[-9,0,-15,-4,-10,-4,-4,0,-10,4,-15,4]);
      if(b.evolved){
        for(const side of [-1,1])Art.poly(g,"#c4ff789e",[-4,0,-12,side*7,-25,side*8,-16,side*3]);
        line(g,-length+2,0,5,0,"#fffbd9",2);
      }
    }else{
      const length=b.evolved?23:15;g.lineCap="round";
      const tint=b.id==="holdout"?"#71caff":b.id==="dl44"?"#ff5f43":"#ff7762";
      line(g,-length,0,4,0,tint+"50",7);line(g,-length*.8,0,5,0,tint,4);line(g,-5,0,5,0,"#fff6d9",2);
      if(b.evolved){Art.poly(g,"#ff713caa",[-41,0,-17,-3,1,-2,7,0,1,2,-17,3]);line(g,-14,0,5,0,"#fff3bb",2);line(g,-length-3,-2,-length+2,-2,"#ff976c",1.5);line(g,-length-3,2,-length+2,2,"#ff976c",1.5)}
    }
    g.restore();
  }
  const flares=new Map();
  function flare(g,x,y,r,cool){
    let sprite=flares.get(cool);
    if(!sprite){
      sprite=document.createElement("canvas");sprite.width=sprite.height=80;
      const ctx=sprite.getContext("2d"),glow=ctx.createRadialGradient(40,40,0,40,40,40);
      glow.addColorStop(0,"#fff6d9");glow.addColorStop(.17,cool?"#ecddff":"#ffdf91");
      glow.addColorStop(.43,cool?"#af7cffbf":"#ff823abb");glow.addColorStop(1,cool?"#723fff00":"#e83a1800");
      ctx.fillStyle=glow;ctx.fillRect(0,0,80,80);flares.set(cool,sprite);
    }
    g.drawImage(sprite,x-r,y-r,r*2,r*2);
  }
  function explosion(g,f,reduce){
    const boss=f.k==="rupture",p=Math.min(1,f.life/(boss?.72:.32)),age=1-p;
    const front=f.r*(reduce?.8:.15+.85*(1-p*p)),core=Math.min(boss?58:38,f.r*.52);
    const cool=!!f.evolved;
    g.globalAlpha=p*(reduce?.55:.9);
    flare(g,0,0,core*(.45+p*.8),cool);
    g.strokeStyle=cool?"#dfbaff":"#ffcf82";g.lineWidth=1+3*p;
    g.beginPath();g.ellipse(0,0,front,front*.9,0,0,Math.PI*2);g.stroke();
    if(reduce)return;
    g.rotate((f.a||0)+f.x*.17+f.y*.12);
    for(let i=0;i<(boss?13:8);i++){
      g.rotate(2.39996);
      const spread=.48+.5*(i%5)/4,tip=front*spread;
      g.globalAlpha=p;
      Art.poly(g,i%3===0?"#fff4d4":cool?"#c499ff":"#ff944d",[tip-4-10*p,-2*p,tip+4,0,tip-5,2*p]);
      if(i<5){
        const d=Math.min(front*.43,core*1.25)*spread;
        g.globalAlpha=p*.78;flare(g,d,0,core*(.22+.43*p),cool);
      }
      if(boss){
        const d=front*(.65+.38*spread);
        g.save();g.translate(d,0);g.rotate(age*(i%2?5:-4));
        Art.poly(g,"#5c4549",[-5,-3,5,-2,3,3,-3,4]);line(g,-5,-3,5,-2,"#ffcd83",1.5);g.restore();
      }
    }
  }
  const impacts={
    dl44:["tracer","#ff8969"],holdout:["tracer","#a5ddff"],disc:["shards","#d4f2ff"],booma:["shards","#c6da72"],rotors:["cut","#94edab"],staff:["cut","#ff6574"],sundering:["cut","#d4abff"],twins:["cut","#bfefff"],saber:["cut"],throw:["cut"],cleave:["cut","#ff496b"],caster:["tracer","#a6ff76"],
    bolt:["tracer","#ff975b"],echo:["tracer","#90cfff"],remote:["electric","#7ceaff"],
    arc:["electric","#ce9aff"],cryo:["shards","#a9f6ff"],fault:["burst","#b4deff"],
    thermal:["wave","#ffa261"],pulse:["wave","#89deff"],gauntlet:["wave","#ff797d"],
    choke:["inward","#ff586b"],well:["inward","#c19aff"],siphon:["inward","#88ffc3"]
  };
  function weaponImpact(g,f,color,reduce){
    const [shape,base=color]=impacts[f.weapon],tint=f.weapon==="sundering"||f.ownerPilot===2||f.ownerPilot===4&&f.weapon==="twins"||f.ownerPilot===15&&["saber","throw","rotors"].includes(f.weapon)?saberTint(f.weapon,f,base):base,fade=Math.min(1,f.life/.18);
    const spread=reduce?.45:1-fade,r=f.r*(f.evolved?1.6:1.15);
    const core=r*(.45+spread);
    g.save();g.rotate(f.a||0);g.globalAlpha=fade*.9;
    if(f.evolved&&["gauntlet","choke","fault"].includes(f.weapon)){
      facets(g,f.weapon==="gauntlet"?6:4,core*.6,core*1.55,2.5,spread,tint);
    }
    if(shape==="cut"){
      for(let i=0;i<(f.evolved?2:1);i++){
        g.strokeStyle=tint;g.lineWidth=2.5-i;g.beginPath();
        g.arc(-r*.25,i*4,core+i*3,-1.25,.9);g.stroke();
      }
    }else if(shape==="inward"){
      const d=r*(.28+fade);
      for(let i=0;i<3;i++){
        g.rotate(2.094);g.strokeStyle=tint;g.lineWidth=1.8;g.beginPath();
        g.moveTo(d*1.4,-4);g.quadraticCurveTo(d,5,d*.36,0);g.stroke();
      }
    }else if(shape==="wave"){
      g.strokeStyle=tint;g.lineWidth=1+2*fade;g.beginPath();
      g.ellipse(0,0,core*1.3,core*.66,0,0,2*Math.PI);g.stroke();
    }else{
      for(let i=0;i<(f.evolved?5:3);i++){
        g.save();g.rotate(shape==="tracer"?(i-(f.evolved?2:1))*.37:i*2.4);
        if(shape==="electric"){
          g.strokeStyle=tint;g.lineWidth=1.5;g.beginPath();g.moveTo(2,0);
          g.lineTo(core*.54,-3);g.lineTo(core*.48,2);g.lineTo(core+4,-1);g.stroke();
        }else if(shape==="shards"){
          Art.poly(g,tint,[core-4,0,core,-3,core+6,-1,core+1,2]);
        }else line(g,core*.6,0,core+5,0,tint,2);
        g.restore();
      }
    }
    g.restore();
  }
  function grippedEnemy(g,world,e,mark,reduce){
    const squeeze=Math.sin(Math.PI*Math.max(0,Math.min(1,mark.life/.28)));
    const lift=reduce?0:3*squeeze;
    g.save();g.translate(e.x,e.y-lift);if(!reduce)g.rotate(-.08*squeeze);
    g.translate(-e.x,-e.y);Art.enemy(g,world,e);g.restore();
    g.save();g.translate(e.x-mark.x,e.y-e.r*.55-lift-mark.y);
    effect(g,mark,"#d47a90",reduce);g.restore();
  }
  function effect(g,f,color,reduce=false){
    if(f.k==="electricDeath"||f.k==="saberDeath")return;
    drawEffect(g,f,color,reduce);effectGlow(g,f,reduce);
  }
  function drawEffect(g,f,color,reduce){
    const p=Math.min(1,f.life/.32),age=1-p;g.save();g.translate(f.x,f.y);
    color=f.k==="strafe"?"#ff2638":f.k==="saber"?saberTint("saber",f,f.tint||"#c685ff"):f.tint||color;
    if(f.k==="stasisRay"){
      g.rotate(f.a);g.globalAlpha=Math.min(1,f.life/.5);
      line(g,0,0,f.r,0,"#a2d8ff45",4);
      Art.poly(g,"#eaf6ff",[0,-.4,f.r*.97,-1.7,f.r,0,f.r*.97,1.7,0,.4]);
      g.restore();return;
    }else if(f.k==="forceDominion"){
      const phase=1-Math.min(1,f.life/2),r=f.r*(.5-.5*Math.cos(Math.PI*phase*2));
      if(r>0){
        const fill=g.createRadialGradient(0,0,0,0,0,r);fill.addColorStop(0,"#f4f8ff");fill.addColorStop(.65,"#dfd3ff");fill.addColorStop(.9,"#acbfff");fill.addColorStop(1,"#e8b5f500");
        g.globalAlpha=(reduce?.2:1)*r/f.r;g.fillStyle=fill;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();
      }
      g.restore();return;
    }else if(f.k==="strafe"&&f.evolved){
      const phase=Math.max(0,Math.min(1,1-f.life/.22));
      const side=f.gold?1:-1;
      if(f.flyby&&!reduce){
        g.save();g.translate(side*(-44+phase*30),-18);g.scale(side*.45,.45);
        Art.poly(g,"#182332a8",[-17,-13,-2,-5,15,-1,19,0,15,1,-2,5,-17,13,-12,3,-18,2,-18,-2,-12,-3]);g.restore();
      }
      for(const offset of [-1,1]){
        const x=offset*Math.min(4,f.r*.18),y=-Math.abs(offset)*2;
        const distance=reduce?0:Math.max(0,1-phase*4)*22;
        const length=reduce?12:Math.max(0,1-phase)*28;
        line(g,x-side*(distance+length),y-(distance+length)*.65,x-side*distance,y-distance*.65,"#ff343e90",4);
        line(g,x-side*(distance+length),y-(distance+length)*.65,x-side*distance,y-distance*.65,"#ffe2cb",1.4);
      }
      g.globalAlpha=1-phase;facets(g,reduce?3:6,2,Math.min(f.r,23)*(.25+.65*phase),1.6,.3,"#ff9d73");
      g.restore();return;
    }
    if(f.k==="crossfire"||f.k==="strafe"){
      g.rotate(f.a);g.globalAlpha=p;
      if(f.k==="strafe"){
        if(f.flyby&&!reduce){g.save();g.translate(-45+42*age,-16);g.scale(.32,.32);
          if(f.gold)drawYwing(g);else{Art.poly(g,"#a9bac9",[-20,-13,1,-4,17,0,1,4,-20,13,-14,3,-21,0,-14,-3]);line(g,-12,0,12,0,"#ab4939",3)}g.restore()}
        facets(g,reduce?3:6,3,Math.min(23,f.r)*(.5+age),2,.2,color);
      }else{line(g,0,0,f.r,0,color+"48",8);line(g,0,0,f.r,0,"#fff4dc",1)}
      g.strokeStyle=color;g.lineWidth=2;
      g.beginPath();g.moveTo(f.k==="crossfire"?0:-52,-1);g.lineTo(f.k==="crossfire"?f.r:0,0);g.stroke();
      g.restore();return;
    }
    if(f.k==="mindWave"){
      g.strokeStyle=color;g.globalAlpha=.65*Math.min(1,f.life/.32);g.lineWidth=2;
      const radius=f.r*(reduce?.65:Math.min(1,.1+1-f.life/.55));
      g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke();
      for(let i=0;i<6;i++){
        g.rotate(Math.PI/3);g.beginPath();g.arc(0,0,radius*.84,-.22,.22);g.stroke();
        line(g,radius*.84,0,radius*.92,0,color,2);
      }
      g.restore();return;
    }
    if(f.k==="dioxisVent"){
      const count=reduce?4:f.evolved?9:6;
      for(let i=0;i<count;i++){
        const a=i*2.4,d=f.r*(.12+.43*age)*(1-i/(2*count));
        g.fillStyle=i%2?"#a8cf54":"#dbe57a";g.globalAlpha=p*(reduce?.22:.32);
        g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,f.r*(.2+.18*age),0,Math.PI*2);g.fill();
      }
    }else if(f.k==="flechetteBurst"){
      const radius=f.r*(.35+.65*age);
      g.globalAlpha=p;
      facets(g,reduce?5:9,radius*.43,radius,1.8,.24,"#ffae59");
      facets(g,reduce?5:9,radius*.62,radius,.8,.24,"#fff1cc");
      g.strokeStyle="#ffa453";g.lineWidth=2*p;g.beginPath();g.arc(0,0,radius*.48,0,7);g.stroke();
    }else if(f.k==="ricochetBurst"){
      g.globalAlpha=p;facets(g,reduce?4:8,f.r*.18,f.r*(.48+.52*age),3,.3,color);
      g.strokeStyle=color;g.lineWidth=2;g.beginPath();g.arc(0,0,f.r*(.2+.6*age),0,7);g.stroke();
    }else if(f.k==="forceColumn"){
      g.globalAlpha=p;const reach=f.h*(reduce?1:.72+.28*age);
      for(const side of [-1,1])for(let i=1;i<=5;i++){
        const y=side*reach*i/5;
        if(!reduce)Art.poly(g,f.evolved?"#74eac833":"#68bede28",[-f.r,y-side*13,0,y,f.r,y-side*13,0,y+side*10]);
        g.strokeStyle=f.evolved?"#97ffe2":"#8cdfe5";g.lineWidth=1+2*p;
        g.beginPath();g.moveTo(-f.r,y-side*10);g.quadraticCurveTo(0,y+side*14,f.r,y-side*10);g.stroke();
      }
    }else if(f.k==="gripMark"){
      g.globalAlpha=p;
      for(const side of [-1,1]){
        const pinch=reduce?.6:1-.58*Math.sin(age*Math.PI);
        const x=side*f.r*pinch,y=-2;
        line(g,side*(f.r+5),y-4,x,y,f.evolved?"#ff708e":"#d47a90",2);
        line(g,x,y,x-side*3,y+3,"#ffe3db",1.5);
        g.strokeStyle="#ec8198";g.lineWidth=1.3;g.beginPath();g.ellipse(0,y,f.r*.55*pinch,2.3,0,side<0?0:Math.PI,side<0?Math.PI:2*Math.PI);g.stroke();
      }
    }
    if(f.k==="spark"&&impacts[f.weapon])weaponImpact(g,f,color,reduce);
    if(f.k==="spark"&&f.heavy&&!reduce){
      g.save();g.rotate(f.a||0);g.globalAlpha=f.life/.18;
      const r=f.r*1.8;
      Art.poly(g,"#fff2a9",[-r,0,-3,-2,0,-r*.64,2,-3,r,0,2,2,0,r*.64,-3,2]);
      g.restore();
    }
    if(f.k==="staff"&&f.pivot){
      const progress=1-Math.min(1,f.life/.43),turn=reduce?.42:1-(1-progress)**2;
      g.rotate(f.a+turn*Math.PI);g.globalAlpha=Math.min(1,f.life/.13);
      for(let end=0;end<2;end++){
        g.rotate(Math.PI);
        const tail=reduce?.85:1.12+turn*.85;
        for(const [inset,tint] of [[0,saberTint("staff",f,"#bb193b")+"94"],[.06,saberTint("staff",f,"#ff4b4c")+"d9"],[.12,"#ffe6d7"]]){
          const radius=f.r*(1-inset);
          g.fillStyle=tint;g.beginPath();g.arc(0,0,radius,-tail*(1-inset*4),0);
          g.quadraticCurveTo(radius*.68,-radius*.47,radius*Math.cos(-tail*(1-inset*4)),radius*Math.sin(-tail*(1-inset*4)));g.fill();
        }
        g.strokeStyle=saberTint("staff",f,"#ff5353");g.lineWidth=5;g.beginPath();g.moveTo(10,0);g.lineTo(f.r*.89,0);g.stroke();
        g.strokeStyle="#fff0db";g.lineWidth=1.6;g.stroke();
      }
    }else if(f.k==="staffRupture"){
      const fade=Math.min(1,f.life/.23);g.rotate(f.a);g.globalAlpha=fade;
      const r=f.r*(reduce?.8:1.2-fade*.45);
      Art.poly(g,saberTint("staff",f,"#ff6451"),[-r,0,-3,-2,-1,-r*.58,2,-2,r,0,3,2,1,r*.58,-2,2]);
      g.fillStyle="#fff0ba";g.fillRect(-2,-2,4,4);
    }else if(f.k==="booma"||f.k==="staff"){
      g.globalAlpha=p;g.rotate(f.a||0);const burst=f.k==="booma";
      for(const [line,tint] of [[f.evolved?9:6,burst?(f.tank?"#ff753e":"#5c80fd"):saberTint("staff",f,"#ef3d3b")],[2,burst?(f.tank?"#ffe2a8":"#c5edff"):"#ffd4be"]]){
        g.strokeStyle=tint;g.lineWidth=line;g.beginPath();
        if(burst)g.arc(0,0,f.r*(.35+age*.65),0,Math.PI*2);
        else for(const dir of [-1,1]){g.moveTo(dir*10,dir*5);g.quadraticCurveTo(dir*f.r*.6,-dir*12,dir*f.r,-dir*4)}
        g.stroke();
      }
    }else if(f.k==="allyCast"){
      const fade=Math.min(1,f.life/.38),sweep=reduce?.5:1-fade*fade;
      g.rotate(f.a);g.globalAlpha=fade*.8;
      if(f.pilot===4){
        for(const side of [-1,1]){
          g.save();g.scale(1,side);g.translate(sweep*21,4);
          g.beginPath();g.moveTo(-20,4);g.quadraticCurveTo(0,32,38,9);
          g.quadraticCurveTo(6,26,-20,4);g.fillStyle="#98eaff";g.fill();
          line(g,24,14,39,8,"#f5ffff",2);g.restore();
        }
      }else if(f.pilot===6){
        for(const side of [-1,1]){
          Art.poly(g,"#85ff9c",[6,side*3,15,side*12,8+sweep*28,side*7,18,side*4]);
        }
        line(g,7,0,24+sweep*24,0,"#dcffc7",3);
      }else{
        const length=Math.hypot(f.tx-f.x,f.ty-f.y);
        for(let i=0;i<3;i++){
          const u=(1-sweep+i/3)%1;
          g.strokeStyle=i===0?"#f8b7df":"#c95589";g.lineWidth=2;
          g.beginPath();g.ellipse(length*u,0,3+5*u,5+9*u,-.3,0,Math.PI*2);g.stroke();
        }
      }
    }else if(f.k==="damage"){
      const life=f.life/.46,y=-11*(1-life);
      g.globalAlpha=Math.min(1,life*3);g.textAlign="center";g.font="bold "+(f.heavy?14:11)+"px monospace";
      const label=(f.chain?"Chain ":"")+Math.round(f.amount*10);
      g.lineWidth=3;g.strokeStyle="#19202c";g.strokeText(label,0,y);
      g.fillStyle=f.chain?"#e3cbff":f.heavy?"#ffcf71":"#fff0d0";g.fillText(label,0,y);
    }else if(f.k==="elite"){
      const q=1-f.life/.55;g.globalAlpha=1-q;
      for(let i=0;i<6;i++){g.rotate(Math.PI/3);line(g,11+q*15,0,17+q*23,0,"#ffdb83",2.5)}
    }else if(f.k==="cleave"){
      g.rotate(f.a);g.globalAlpha=p;const end=f.r*(.76+.24*age),start=f.evolved?-end:0;
      Art.poly(g,"#fa344770",[start,-2,end*.72,-f.width*.55,end+5,0,end*.72,f.width*.55,start,2]);
      if(f.evolved)for(const side of [-1,1])Art.poly(g,"#ff5b859e",[start*.8,0,-end*.15,side*f.width*.7,end*.9,0,0,side*f.width*.22]);
      line(g,start,0,end,0,"#ff4459",6);line(g,start,0,end,0,"#fff5e9",2);
    }else if(f.k==="deflect"){
      g.rotate(f.a);g.globalAlpha=Math.min(1,f.life/.1);g.strokeStyle="#9affb5";g.lineWidth=4;
      g.beginPath();g.arc(0,0,24,-.72,.72);g.stroke();line(g,17,-12,26,7,"#f4fff4",2.5);
    }else if(f.k==="forcePush"){
      g.rotate(f.a);g.globalAlpha=p;
      const front=f.r*(reduce?.82:1-p*p),w=f.width;
      for(let i=0;i<(reduce?1:3);i++){
        const x=front-i*8;
        g.beginPath();g.moveTo(x-12,-w);g.quadraticCurveTo(x+9,0,x-12,w);
        g.strokeStyle=i?"#9ed8ff99":"#e6f7ff";g.lineWidth=i?2:4;g.stroke();
      }
    }else if(f.k==="parry"){
      g.globalAlpha=p;g.strokeStyle="#ffab94";g.lineWidth=2+3*p;g.beginPath();g.arc(0,0,f.r*(.2+age*.8),0,7);g.stroke();
      for(let i=0;i<8;i++){g.rotate(Math.PI/4);line(g,f.r*age,0,f.r*(age+.15),-2,"#fff0cf",2)}
    }else if(f.k==="flame"){
      g.rotate(f.a||0);g.globalAlpha=p;
      const length=f.r*(reduce?.78:.62+.38*(1-age)),width=f.width||52,wobble=reduce?0:Math.sin(age*18)*.1;
      for(const [tint,scale,taper] of [["#ff5f2440",1,.45],["#ff9a3a70",.66,.35],["#ffe39b99",.3,.25]]){
        const w=width*scale;
        Art.poly(g,tint,[0,-w*.35,length*.1,-w,length*.32,-w*(1+wobble*scale),length*.58,-w*(.72+wobble*scale),length*.82,-w*.5,length,-w*taper,Math.min(length+18,width*.35),0,length,w*taper,length*.82,w*.5,length*.58,w*(.72+wobble*scale),length*.32,w*(1+wobble*scale),length*.1,w,0,w*.35]);
      }
      if(!reduce)for(let i=0;i<5;i++){
        const x=length*(.22+i*.15),side=i%2?1:-1;
        Art.poly(g,"#fff0b5a0",[x-12,side*width*.18,x+18,side*width*.42,x+34,side*width*.2,x+8,side*width*.08]);
      }
    }else if(f.k==="blast"||f.k==="rupture"){
      explosion(g,f,reduce);
      if(f.rocket&&!reduce){
        g.globalAlpha=p*.85;facets(g,f.evolved?14:9,f.r*age*.5,f.r*(.65+.55*age),3,.3,"#ffc370");
      }
      if(f.evolved){
        g.globalAlpha=p*.8;facets(g,9,f.r*age*.55,f.r*(.35+.65*age),3,-.22,"#deb6ff");
        g.strokeStyle="#ac87ff";g.beginPath();g.ellipse(0,0,f.r*(.3+.7*age),f.r*(.08+.23*age),-.22,0,Math.PI*2);g.stroke();
      }
    }else if(f.k==="collapse"){
      const radius=Math.max(2,f.r*(reduce?.65:p*p));
      g.globalAlpha=p*.9;g.strokeStyle="#dbaaff";g.lineWidth=1+3*p;
      for(let i=0;i<3;i++){
        g.rotate(Math.PI*2/3);g.beginPath();g.arc(0,0,radius,age,age+1.7);g.stroke();
        if(!reduce)line(g,radius*Math.cos(age),radius*Math.sin(age),radius*.48,0,"#b381ff",2*p);
      }
      flare(g,0,0,Math.min(45,f.r*.4)*(.3+Math.sin(Math.PI*age)),true);
    }else if(f.k==="guardPike"){
      g.rotate(f.a);g.globalAlpha=p;line(g,0,0,f.r,0,"#ffb95e",3);
      line(g,f.r-10,0,f.r,0,"#fff1b2",2);
    }else if(f.k==="sundering"){
      g.rotate(f.a);g.globalAlpha=p;
      for(const side of [-1,1]){
        const center=side*.33,r=f.r*(side===1?.94:1),start=center-f.width,end=center+f.width;
        const tip=side===1?start+(end-start)*age:end-(end-start)*age;
        g.fillStyle=saberTint("sundering",f,side===1?"#eb425b":"#429cff")+"38";g.beginPath();g.moveTo(0,0);g.arc(0,0,r,start,end);g.closePath();g.fill();
        g.strokeStyle=saberTint("sundering",f,side===1?"#ff566f":"#6dbdff");g.lineWidth=f.evolved?6:3;g.beginPath();g.arc(0,0,r,start,end);g.stroke();
        line(g,0,side*4,Math.cos(tip)*r,Math.sin(tip)*r,saberCore(f,"#f5faff"),2);
        if(f.evolved){g.lineWidth=1;g.beginPath();g.arc(0,0,r*.78,start,end);g.stroke()}
      }
    }else if(f.k==="twins"){
      g.rotate(f.a);g.globalAlpha=p;
      const tip=f.r*(reduce?1:Math.min(1,.45+age*2));
      if(f.evolved)facets(g,4,3,Math.min(f.crossing,30),3,Math.PI/4,saberTint("twins",f,"#e5ffff"));
      for(const direction of (f.evolved?[1,-1]:[1])){
        for(const side of [-1,1]){
          const start=-side*f.crossing*.38,end=side*(tip-f.crossing)*.38;
          if(f.evolved)Art.poly(g,saberTint("twins",f,"#68d3ff")+"75",[0,start,direction*tip*.55,(start+end)*.5+side*9,direction*tip,end]);
          line(g,0,start,direction*tip,end,saberTint("twins",f,"#8de4ff")+"99",8);
          line(g,0,start,direction*tip,end,"#f4ffff",2.5);
        }
      }
    }else if(f.k==="saber"&&f.halfHeight){
      const reach=f.r,h=f.halfHeight,phase=1-Math.min(1,f.life/.2);
      g.rotate(f.a);g.globalAlpha=Math.min(1,f.life/.1);
      g.beginPath();g.rect(0,-h,reach,2*h);g.clip();
      g.fillStyle=color+"46";g.beginPath();g.moveTo(0,h*.3);
      g.quadraticCurveTo(reach*.36,-h*1.9,reach*.78,-h*.7);
      g.lineTo(reach,0);g.quadraticCurveTo(reach*.52,h*1.8,0,h*.3);g.fill();
      const bow=h*(reduce?0:(.55-phase)*.85);
      for(const [width,tint] of [[h*.62,color+"9c"],[h*.28,color],[h*.11,saberCore(f,"#fff8ff")]]){
        g.strokeStyle=tint;g.lineWidth=Math.max(1,width);g.beginPath();g.moveTo(0,0);
        g.quadraticCurveTo(reach*.55,bow,reach,0);g.stroke();
      }
      if(f.evolved){
        for(const side of [-1,1]){
          g.strokeStyle=color;g.lineWidth=Math.max(1,h*.08);g.beginPath();
          g.moveTo(reach*.28,0);g.lineTo(reach*.53,side*h*.73);
          g.lineTo(reach*.61,side*h*.30);g.lineTo(reach*.86,side*h*.50);g.stroke();
        }
      }
    }else if(f.k==="saber"){
      const swing=1-(1-age)**3,tip=f.a-f.arc+2*f.arc*swing;
      const tail=Math.max(f.a-f.arc,tip-(f.evolved?2.25:1.45));
      g.globalAlpha=p;g.fillStyle=color+"52";g.beginPath();g.arc(0,0,f.r,tail,tip);
      g.arc(0,0,f.r*.48,tip,tail,true);g.closePath();g.fill();
      if(f.evolved)facets(g,9,f.r*.63,f.r*.98,3,tip,color+"b0");
      for(const fraction of [.76,.94,1]){
        g.strokeStyle=fraction===1?saberCore(f,"#f4ffff"):color;g.lineWidth=fraction===1?2:3;
        g.beginPath();g.arc(0,0,f.r*fraction,tail+(tip-tail)*(1-fraction),tip);g.stroke();
      }
      if(!reduce){
        const span=tip-tail;
        line(g,Math.cos(tip)*f.r,Math.sin(tip)*f.r,Math.cos(tip+.04)*f.r*1.03,Math.sin(tip+.04)*f.r*1.03,saberCore(f,"#fff0fe"),2);
        for(let i=0;i<(f.evolved?8:4);i++){
          const a=tip-span*(i+.5)/8,r=f.r*(.81+(i%3)*.065);
          g.save();g.rotate(a);g.translate(r,0);
          Art.poly(g,i%2?color:saberCore(f,"#f7edff"),[-2,-4-age*7,2,-1,0,5+age*5]);g.restore();
        }
      }
      g.rotate(tip);g.translate(8,0);blade(g,f.r-8,color,f);
    }else if(f.k==="pulse"){
      const front=f.r*(1-(1-age)**3);
      g.globalAlpha=p;
      if(f.tint&&!reduce)facets(g,8,front*.75,front,2,age*.45,f.tint+"88");
      if(f.evolved)for(let arm=0;arm<6;arm++){
        const a=arm*Math.PI/3+age;g.strokeStyle="#8bb8ff";g.lineWidth=2;g.beginPath();
        g.moveTo(0,0);g.quadraticCurveTo(front*.7*Math.cos(a-.7),front*.7*Math.sin(a-.7),front*Math.cos(a),front*Math.sin(a));g.stroke();
      }
      for(let i=0;i<(f.evolved?3:2);i++){
        const r=Math.max(1,front-i*13);g.strokeStyle=f.tint?(i?f.tint+"99":f.tint):i?"#73bcee99":"#ccf9ff";g.lineWidth=i?2:3;
        g.beginPath();g.ellipse(0,0,r,r*.92,0,0,Math.PI*2);g.stroke();
      }
      for(let i=0;i<12;i++){g.rotate(Math.PI/6);Art.poly(g,"#b6eeff",[front-9,0,front+5,-1,front-5,3])}
    }else if(f.k==="volleyImpact"){
      const fade=Math.min(1,f.life/.22),distance=reduce?8:5+(1-fade)*22;
      g.rotate(f.a);g.globalAlpha=fade;
      for(let i=-2;i<=2;i++){
        g.save();g.rotate(i*.49);
        Art.poly(g,i%2?"#6bd4ff":"#d5fbff",[distance*.45,-1.4,distance+5,0,distance*.45,1.4]);g.restore();
      }
      g.strokeStyle="#65cfff";g.lineWidth=2*fade;g.beginPath();g.arc(0,0,distance*.8,-1.35,1.35);g.stroke();
    }else if(f.k==="remoteZap"){
      const tint=f.evolved?"#6cefff":"#ff886d";
      g.globalAlpha=Math.min(1,f.life/.09);g.lineCap="round";
      if(f.evolved){
        const dx=f.tx-f.x,dy=f.ty-f.y,length=Math.hypot(dx,dy)||1;
        for(const side of [-1,1]){
          g.strokeStyle="#66e4ff99";g.lineWidth=2;g.beginPath();g.moveTo(0,0);
          g.quadraticCurveTo(dx*.5-side*dy/length*12,dy*.5+side*dx/length*12,dx,dy);g.stroke();
        }
      }
      line(g,0,0,f.tx-f.x,f.ty-f.y,tint,3.8);
      line(g,0,0,f.tx-f.x,f.ty-f.y,"#fff7e4",1.4);
    }else if(f.k==="gripCollapse"){
      const radius=f.r*(reduce?.65:.12+.88*p*p);
      g.globalAlpha=p;
      for(const tilt of [-.65,.65]){
        g.strokeStyle="#ff6591";g.lineWidth=2+p;g.beginPath();g.ellipse(0,0,radius,radius*.42,tilt,0,Math.PI*2);g.stroke();
      }
      facets(g,reduce?4:8,radius*.5,radius*1.2,2.5,.35,"#ffafcd");
      flare(g,0,0,3+f.r*.45*Math.sin(age*Math.PI),false);
    }else if(f.k==="reckoningBolt"){
      const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy)||1;
      g.globalAlpha=Math.min(.74,f.life*4.4);g.beginPath();g.moveTo(0,0);
      for(let j=1;j<8;j++){
        const bend=Math.sin(j*4.1+f.tx*.06)*Math.min(6,len*.09);
        g.lineTo(dx*j/8-dy/len*bend,dy*j/8+dx/len*bend);
      }
      g.lineTo(dx,dy);
      for(const [width,tint] of [[3.5,"#317be166"],[1.5,"#82beff"]]){
        g.lineWidth=width;g.strokeStyle=tint;g.stroke();
      }
      flare(g,dx,dy,4,true);
    }else if(f.k==="lightning"){
      const dx=f.tx-f.x,dy=f.ty-f.y,len=Math.hypot(dx,dy)||1;
      const phase=reduce?0:f.tick*2+age*5;
      g.globalAlpha=Math.min(1,f.life*12);
      for(let hand=0;hand<2;hand++){
        g.beginPath();g.moveTo(hand?5:-4,-1);
        for(let j=1;j<10;j++){
          const t=j/10,bend=Math.sin(Math.PI*t)*((hand?6:-6)+Math.sin(j*3.7+phase+hand)*(f.evolved?13:6));
          g.lineTo(dx*t-dy/len*bend,dy*t+dx/len*bend);
        }
        g.lineTo(dx,dy);
        for(const [width,color] of [[f.evolved?14+f.charge:6+f.charge,f.evolved?"#665aff77":"#2166e96e"],[f.evolved?4.5:2.8,"#5bbaff"],[f.evolved?2:1,"#e8ffff"]]){
          g.lineWidth=width;g.strokeStyle=color;g.stroke();
        }
      }
      if(f.evolved){
        for(let j=1;j<=(reduce?2:4);j++){
          const t=.18+j*.14,side=j%2?1:-1,bend=side*(9+f.charge*2);
          g.beginPath();g.moveTo(dx*t,dy*t);
          g.lineTo(dx*(t+.05)-dy/len*bend,dy*(t+.05)+dx/len*bend);
          g.lineTo(dx*(t+.12)-dy/len*bend*.7,dy*(t+.12)+dx/len*bend*.7);
          g.lineTo(dx*(t+.17)-dy/len*bend*1.6,dy*(t+.17)+dx/len*bend*1.6);
          g.strokeStyle="#adbbff";g.lineWidth=1.8;g.stroke();
        }
        g.translate(dx,dy);
        facets(g,reduce?4:8,4,13+f.charge*4,2,phase,"#9ccfff");
        flare(g,0,0,10+f.charge*3,true);
      }else flare(g,dx,dy,5+f.charge*2,true);
    }else if(f.k==="ionNova"){
      const r=f.r*(reduce?.65:.25+age);
      g.globalAlpha=p;g.strokeStyle="#f8abff";g.lineWidth=2;
      for(let i=0;i<3;i++){
        g.beginPath();g.ellipse(0,0,r,r*.36,i*Math.PI/3,0,Math.PI*2);g.stroke();
      }
      facets(g,8,r*.54,r*1.2,2,age,"#e2b1ff");flare(g,0,0,8+p*12,true);
    }else if(f.k==="arc"){
      const dx=f.tx-f.x,dy=f.ty-f.y,length=Math.hypot(dx,dy)||1,phase=reduce?0:Math.floor(age*5);
      g.globalAlpha=Math.min(1,p*2);g.lineJoin="bevel";
      for(const [width,tint] of [[8,"#8857f04d"],[4,"#aa8dff"],[1.6,"#f4faff"]]){
        g.beginPath();g.moveTo(0,0);
        for(let j=1;j<7;j++){
          const bend=Math.sin(j*7.8+f.x+phase)*Math.min(10,length*.16);
          const x=dx*j/7-dy/length*bend,y=dy*j/7+dx/length*bend;
          g.lineTo(x,y);
          if(j===4){g.lineTo(x+dx*.09-dy*.13,y+dy*.09+dx*.13);g.moveTo(x,y)}
        }
        g.lineTo(dx,dy);g.strokeStyle=tint;g.lineWidth=width;g.stroke();
      }
      if(f.r===5){
        const u=reduce?.5:Math.min(1,1-f.life/.24);flare(g,dx*u,dy*u,6,true);
      }
      if(f.r===5)for(const sign of [-1,1]){
        const x=dx*.48-sign*dy*.24,y=dy*.48+sign*dx*.24;
        line(g,dx*.3,dy*.3,x,y,"#db99ff",2);line(g,x,y,dx*.85,dy*.85,"#a9d7ff",1.4);
      }
      g.translate(dx,dy);g.rotate(Math.atan2(dy,dx));g.globalAlpha=Math.min(1,f.life/.24);
      flare(g,0,0,reduce?8:9+f.r*1.6,true);
      if(!reduce){
        for(let i=0;i<4;i++){
          g.rotate(1.57);const r=6+(i%2)*4+age*9;
          Art.poly(g,"#e6d8ff",[3,0,r-2,-3,r+5,-1,r,0,r+1,2]);
        }
      }
    }else if(f.k==="tether"){
      const dx=f.tx-f.x,dy=f.ty-f.y,bend=Math.sin(f.a)*.26;
      const cx=dx*.5-dy*bend,cy=dy*.5+dx*bend;
      g.globalAlpha=p;g.strokeStyle="#70de9cb0";g.lineWidth=2;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(cx,cy,dx,dy);g.stroke();
      const u=p;g.fillStyle="#d4ffd6";g.beginPath();g.arc(2*(1-u)*u*cx+u*u*dx,2*(1-u)*u*cy+u*u*dy,3,0,7);g.fill();
    }else if(f.k==="cryo"||f.k==="siphon"){
      const ice=f.k==="cryo";g.rotate(f.a);g.globalAlpha=p*.85;
      if(f.evolved){
        const radius=f.r*(ice?.5+.5*age:1-age*.73);
        if(ice)facets(g,14,radius*.6,radius,4,0,"#bdf5ff");
        else for(let j=0;j<6;j++){
          g.rotate(Math.PI/3);g.strokeStyle="#77ffb2";g.lineWidth=2.4;g.beginPath();
          g.moveTo(radius,0);g.bezierCurveTo(radius*.55,-radius*.5,radius*.15,radius*.3,0,0);g.stroke();
        }
      }
      for(let i=0;i<18;i++){
        const a=-f.arc+2*f.arc*i/17,r=f.r*(ice?.3+age*.7:1-age*.9);
        const x=r*Math.cos(a),y=r*Math.sin(a);
        if(ice){line(g,x-3,y,x+3,y,"#abf4ff",2);line(g,x,y-3,x,y+3,"#e2ffff",1)}
        else{line(g,x,y,x*.77-y*.09,y*.77+x*.09,"#83ffc0",2)}
      }
    }else if(f.k==="muzzle"){
      g.rotate(f.a);g.translate(7,3);g.fillStyle="#293643";g.fillRect(0,-3,21,6);g.fillRect(3,2,4,5);
      if(f.weapon==="caster"){line(g,14,-9,20,0,"#bac8bd",2);line(g,20,0,14,9,"#bac8bd",2)}
      const charge=Math.min(1,f.life/.14),bow=f.weapon==="caster";
      const tint=bow?"#a7ff6a":"#ff985b",reach=reduce?33:26+22*charge;
      g.globalAlpha=charge;
      Art.poly(g,tint,[20,0,24,-6,29,-2,reach,0,28,3,23,6]);
      Art.poly(g,"#ffffdb",[19,-2,reach-5,0,20,2]);
      if(!reduce){
        const drift=(1-charge)*14;
        for(const side of [-1,1])line(g,25+drift,side*(3+drift*.35),31+drift,side*(5+drift*.4),tint,1.5);
      }
    }else if(f.k==="evolve"){
      const remaining=Math.min(1,f.life/.72),phase=1-remaining;
      const radius=f.r*(reduce?.55:.18+.82*(1-remaining*remaining));
      const tint="#ffe09c";
      g.globalAlpha=Math.min(1,remaining*2);g.strokeStyle=tint;g.lineWidth=1+2*remaining;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+(reduce?0:phase*.35);
        g.beginPath();g.arc(0,0,radius,a+.08,a+.55);g.stroke();
        g.save();g.rotate(a);
        Art.poly(g,tint,[radius-4,0,radius+2,-2,radius+12*remaining+3,0,radius+2,2]);
        g.restore();
      }
      if(!reduce){
        for(let i=0;i<10;i++){
          const a=i*2.39996,r=(15+(i%4)*7)*(1+phase);
          const x=Math.cos(a)*r,y=Math.sin(a)*r*.5-phase*(36+i*3);
          Art.poly(g,i%2?"#fff6d0":color,[x,y-5,x+2,y,x,y+5,x-2,y]);
        }
      }
    }else if(f.k==="fracture"){
      g.globalAlpha=p;g.rotate(f.a||0);
      if(f.evolved){
        const front=f.r*(.35+.65*age);
        facets(g,8,front*.48,front,4,age*.2,"#ffbc517d");
        g.strokeStyle="#ffe4a4";g.lineWidth=1.7;
        for(let i=0;i<6;i++){const a=i*Math.PI/3;g.beginPath();g.arc(0,0,front,a+.08,a+.51);g.stroke()}
      }
      for(let i=0;i<6;i++){
        const r=f.r*(.28+age*.72);g.rotate(2.39996);
        const end=r*(i%2?.76:1);
        g.strokeStyle="#ffc665";g.lineWidth=1+p*2;g.beginPath();g.moveTo(0,0);g.lineTo(r*.32,-5);
        g.lineTo(r*.49,4);g.lineTo(end,-3);g.stroke();
        line(g,r*.49,4,r*.64,10,"#fff0bd",1.5);
      }
    }else if(f.k==="shatter"){
      const spread=reduce?.35:1-p*p;
      g.rotate(f.a);g.globalAlpha=p;
      g.beginPath();g.ellipse(0,1,f.r*(.35+spread),f.r*(.15+spread*.43),0,0,Math.PI*2);
      g.strokeStyle="#b8efffac";g.lineWidth=1+2*p;g.stroke();
      for(let i=0;i<(reduce?4:9);i++){
        g.rotate(2.39996);const r=f.r*(.23+spread*(i%2?1.55:1));
        Art.poly(g,"#5daecb",[r-5,0,r,-3,r+8,0,r,4]);
        Art.poly(g,"#ecfdff",[r-5,0,r,-3,r+8,0,r,1]);
        if(!reduce)line(g,r*.45,1,r*.8,0,"#a1deee",1.2);
      }
    }else if(f.k==="spark"&&["saber","throw","bolt","caster","arc"].includes(f.weapon)){
      const slash=f.weapon==="saber"||f.weapon==="throw",tint=slash?(f.ownerPilot===2?saberTint(f.weapon,f,color):color):f.weapon==="arc"?"#cba8ff":f.weapon==="caster"?"#abfc7b":"#ffb389";
      const hit=Math.max(0,f.life/.18),r=f.r*(1.6-hit*.5);g.globalAlpha=hit;g.rotate(f.a+(slash?-.7:0));
      Art.poly(g,tint,[-r*.8,0,0,-3,r*1.7,-1,3,3]);
      line(g,-r*.45,0,r*1.3,0,"#fffde9",1.8);
      for(let i=-1;i<=1;i+=2)line(g,3,i*3,r*.8,i*r*.57,tint,2);
    }else if(f.k==="spark"){
      g.globalAlpha=Math.min(1,p*2);g.rotate(f.a||0);
      for(let j=0;j<4;j++){g.rotate(Math.PI/2);line(g,f.r*age*.6,0,f.r*(.55+age*.45),-2,"#fff3bd",2)}
    }else{
      const radius=f.k==="collapse"?f.r*p:f.r*(.15+.85*age);
      g.globalAlpha=p*.9;g.strokeStyle=f.k==="evolve"?"#ffe799":f.k==="blast"?"#ffb263":f.k==="collapse"?"#df9cff":"#8aeaff";g.lineWidth=2+p*5;
      g.beginPath();g.arc(0,0,Math.max(1,radius),0,7);g.stroke();g.globalAlpha=p*.18;g.fillStyle=g.strokeStyle;g.fill();
    }
    g.restore();
  }
  function seismicFlash(g,fields,width,height){
    let opacity=0;
    for(const f of fields){
      if(f.k!=="seismic")continue;
      const age=f.max-f.life;
      const phase=(age-Galaxy.seismicFlashAt)/(Galaxy.seismicBlastAt-Galaxy.seismicFlashAt);
      if(phase>0&&phase<1)opacity=Math.max(opacity,.18*Math.sin(Math.PI*phase));
    }
    if(opacity>0){
      g.fillStyle="rgba(207,234,255,"+opacity+")";g.fillRect(0,0,width,height);
    }
  }
  const hurtRimWindow=.5,hurtRimHold=.22,hurtRimRise=1.5,hurtRimFall=1.1;
  function hurtRimAlpha(state,glow,time){
    if(!(time>=state.time))Object.assign(state,{time,glow:0,level:0,hitAt:-Infinity,sustained:false});
    const dt=time-state.time,since=time-state.hitAt;
    if(glow>state.glow+1e-6){state.sustained=since<hurtRimWindow;state.hitAt=time}
    else if(state.sustained&&glow>.2)state.hitAt=time;
    if(state.sustained){
      const target=time-state.hitAt<hurtRimWindow?hurtRimHold:0;
      state.level+=Math.max(-hurtRimFall*dt,Math.min(hurtRimRise*dt,target-state.level));
      if(!target&&state.level<=0)state.sustained=false;
    }else state.level=Math.max(0,Math.min(.3,glow*1.1));
    state.time=time;state.glow=glow;
    return state.level;
  }
  return {shot,effect,field,drawCraft,grippedEnemy,airborneCanisters,seismicDrop,seismicFlash,saberColors,hurtRimAlpha};
})();
