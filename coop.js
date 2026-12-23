const Coop=(()=>{
  const token=new URLSearchParams(location.hash.slice(1)).get("join");
  let connection=null,url="",mate=null,returning=null,identity="",partner=null,mx=0,my=0,inputAt=0,lastFrame=0,lastInput="",round=0,ui="";
  let statusMessage="";
  let encode=CoopSync.encoder(),decode=CoopSync.decoder();
  let relativeMotion=false,binaryFrames=false,compressFrames=false,pendingFrame=null;
  let guest=!!token,browsedRoom="",requestedInvite=false,listing=null,lastListed=0,retryAt=0;
  const rewardTimers=new Map();
  let guestSeconds=0,waiting=false,receivedAt=0,frameGap=80,correctionX=0,correctionY=0;
  let movingActors=[],motionHistory=[],inputStamp=0,appliedSeconds=0,guestWidth=960,guestHeight=600;
  let visualTime=0,baseTime=0,mission=0;
  let nextPlanet=null,nextPilot=null,wingPilot=null,crewRecruits=null;
  const networkEvents=new Set();
  function pendingReward(actor){
    return actor.chestReveals?.[0]??(actor.mode==="choice"?actor.level:null);
  }
  function visibleReward(actor){
    if(actor?.chestReveals?.length)return {pilot:actor.pilot,prizes:actor.chestReveals[0]};
    if(actor?.mode==="choice")return {pilot:actor.pilot,level:actor.level,cards:actor.cards};
    return null;
  }
  function watchedReward(){
    if(!run?.downed||run.mode!=="play")return null;
    return guest?run.partnerReward:visibleReward(mate);
  }
  function clearRewardTimer(actor){
    clearTimeout(rewardTimers.get(actor)?.timeout);
    rewardTimers.delete(actor);
  }
  function updateRewardTimer(actor){
    const reward=pendingReward(actor);
    let timer=rewardTimers.get(actor);
    if(reward!==(timer?.reward??null)){
      clearRewardTimer(actor);
      if(reward===null)return;
      timer={reward,remaining:15000};rewardTimers.set(actor,timer);
    }
    if(!timer)return;
    if(run.mode==="paused"){
      if(timer.timeout){clearTimeout(timer.timeout);timer.remaining=Math.max(0,timer.deadline-performance.now());timer.timeout=null}
      return;
    }
    if(timer.timeout)return;
    timer.deadline=performance.now()+timer.remaining;
    timer.timeout=setTimeout(()=>{
      if(run.mode==="paused"){timer.timeout=null;timer.remaining=0;return}
      clearRewardTimer(actor);
      if(!mate||["lost","won"].includes(run.mode)||pendingReward(actor)!==reward)return;
      if(actor.chestReveals?.length)actor.chestReveals.shift();
      else actor.choose(0);
      if(actor===mate)round++;
      else{banishMode=false;screen="";if(Array.isArray(reward))syncCampaign(true)}
    },timer.remaining);
  }
  function seconds(actor){
    const timer=rewardTimers.get(actor);
    return timer?Math.max(0,Math.ceil((timer.timeout?timer.deadline-performance.now():timer.remaining)/1000)):0;
  }
  function guestId(){
    const key="outer-rim-wingmate-"+(token||browsedRoom);
    let id=sessionStorage.getItem(key);
    if(!id){id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join(".");sessionStorage.setItem(key,id)}
    return id;
  }
  const send=data=>{connection?.send(JSON.stringify(data))};
  function status(message){
    if(run?.mode==="won"||run?.mode==="lost"||run?.mode==="paused"&&other())message="";
    statusMessage=message;
    const bar=document.getElementById("coop-status");
    if(bar.textContent!==message){bar.hidden=!message;bar.textContent=message}
  }
  function scale(r,active){
    for(const e of r.enemies)r.scaleEnemy(e,active);
    for(const entry of r.returningEnemies||[])r.scaleEnemy(entry.enemy,active);
  }
  function detach(){
    if(mate&&run){delete run.onCredit;if(run.downed&&run.mode!=="won")run.mode=run.reaperTime?"won":"lost";delete run.downed;delete run.reviveChest;delete run.outsideArena;scale(run,false);delete run.wingmate;delete run.coopActive}
    for(const actor of rewardTimers.keys())clearRewardTimer(actor);
    encode=CoopSync.encoder();decode=CoopSync.decoder();
    nextPlanet=nextPilot=wingPilot=null;pendingFrame=null;networkEvents.clear();motionHistory=[];inputStamp=appliedSeconds=0;receivedAt=0;movingActors.length=0;correctionX=correctionY=0;guestSeconds=0;mate=null;partner=null;mx=my=0;ui="";screen="";
  }
  function rewards(force=false){
    const share=mate.share;
    share.credits=Math.floor(mate.creditCents/100);
    for(const camp of [run.rescue,run.secondRescue]){
      if(camp?.state==="rescued"&&!mate.priorRescues.has(camp.pilot)&&!share.recruits.includes(camp.pilot)){
        share.recruits.push(camp.pilot);
        if(crewRecruits&&!crewRecruits.includes(camp.pilot))crewRecruits.push(camp.pilot);
      }
    }
    if(run.survivor&&(force||run.t>=(mate.nextEvidence||0)||!share.evidence||run.mode==="won"||run.mode==="lost")){
      mate.nextEvidence=run.t+5;
      const personal=Campaign.evidence(mate);
      personal.credits=share.credits;
      personal.counts[0]=run.kills;
      personal.counts[2]=run.trooperKills||0;personal.counts[3]=run.buerKills||0;personal.counts[4]=run.cachesOpened||0;
      share.evidence={...personal,time:run.stageTime,fast:run.fast===true,cleared:run.mode==="won"||![6,12,13].includes(world)&&run.reaperTime===true,inverse:run.inverse===true,cycle:run.cycle||1,doctrines:run.foundDoctrines||[],vader:world===4&&share.recruits.includes(8),mara:!!run.maraDefeated,hyper:!!run.hyperEarned,eclipse:!!run.eclipseCleared,maul:world===6&&(run.mode==="won"||run.maulDefeated===true),pod:[run.rescue,run.secondRescue].find(c=>c?.state==="rescued")?.pilot,relics:run.foundRelics||[]};
    }
    share.won=run.mode==="won";
    share.route=!run.survivor&&world<5&&(share.won||world!==4&&mate.beforeFinale&&run.stageTime>=Galaxy.duration||share.route);
    return share;
  }
  function attach(resume,redraw=0,doctrines=[],doctrineSlots=null){
    if(crewRecruits)run.beginRescue(crewRecruits);
    mate.priorRescues=new Set([run.rescue,run.secondRescue].filter(c=>c?.state==="rescued").map(c=>c.pilot));
    mate.beforeFinale=run.stageTime<Galaxy.duration;
    if(!resume){
      const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
      mate.share={world,id:"wing-"+nonce,credits:0,recruits:[],won:false,route:false};
      mate.creditCents=0;
    }
    run.onCredit=amount=>{mate.creditCents+=Math.round(amount*100)};
    mate.onCredit=amount=>{run.credits=Math.round((run.credits+amount)*100)/100;run.onCredit(amount)};

    if(run.survivor){mate.inverse=run.inverse;mate.endless=run.endless;mate.cycle=run.cycle;mate.cycleStart=run.cycleStart}
    if(!resume)mate.equip(redraw?{redraw}:{});
    if(!resume&&run.survivor){
      const cap=Array.isArray(doctrineSlots)?doctrineSlots[run.inverse?1:0]:run.inverse?4:3;
      mate.setDoctrines([...new Set(Array.isArray(doctrines)?doctrines:[])].filter(id=>Doctrine.byId.has(id)).slice(0,cap));
    }
    mate.setViewport(guestWidth,guestHeight);
    mate.x=run.x+32;mate.y=run.y;run.resolveTerrain(mate,10);
    if(run.survivor)mate.lightSources=run.lightSources;
    mate.region="";mate.cells=run.cells;mate.rubble=run.rubble;mate.updateRegion();
    mate.t=run.t;mate.fast=run.fast;mate.stageOffset=run.stageOffset;
    if(!resume&&mate.survivor)mate.checkLevel();
    advanceGuestLevel();
    mate.scoreOwner="P2/"+mate.pilot;
    mate.damage=(enemy,damage,angle,push,weapon,visual)=>run.damage(enemy,damage,angle,push,weapon,visual,mate.scoreOwner);
    Object.defineProperty(run,"wingmate",{value:mate,configurable:true});
    for(const actor of [mate,run])Object.defineProperty(actor,"coopActive",{value:true,configurable:true});
    scale(run,true);round++;mx=my=0;lastFrame=0;
  }
  function validUnlocks(keys){return Array.isArray(keys)?Object.keys({...Galaxy.data.weaponIDs,...Galaxy.data.passiveIDs}).filter(k=>keys.includes(k)):[]}
  function redeploy(){
    const {planet:destination,pilot:operative}=nextCrew();
    if(!mate){disconnect();world=destination;pilot=operative;start();return}
    send({type:"rewards",reward:rewards(true)});
    const redraw=mate.perks?.redraw||0,nextWing=wingPilot??mate.pilot,vaultUnlocked=mate.vaultUnlocked,draftUnlocks=mate.nextDraftUnlocks||mate.draftUnlocks,doctrines=mate.doctrineSelection;
    detach();returning=null;mission++;
    world=destination;pilot=operative;start();
    mate=new run.constructor(nextWing,world);mate.vaultUnlocked=vaultUnlocked;mate.draftUnlocks=draftUnlocks;attach(false,redraw,doctrines);
    snapshot(performance.now());
  }
  function selectNext(key,id){
    if(!["won","lost"].includes(run.mode))return;
    if(key==="planet"&&!guest&&Campaign.sectorUnlocked(id,profile))nextPlanet=id;
    if(key==="pilot"&&pilots[id]&&!Campaign.unlockHint(id,profile)){
      nextPilot=id;
      if(guest)send({type:"move",mission,x:0,y:0,nextPilot:id});
    }
  }
  function nextCrew(){
    return {planet:guest?(run?.nextPlanet??world):Campaign.playableSector(nextPlanet??world,profile),pilot:nextPilot??pilot,wing:wingPilot??other()?.pilot};
  }
  function disconnect(){
    if(mate&&run)send({type:"rewards",reward:rewards(true)});
    const old=connection;connection=null;listing=null;retryAt=0;requestedInvite=false;old?.close();detach();returning=null;url="";status("");
  }
  function advertise(now){
    if(guest||testing||!run)return;
    const open=!mate&&!connection?.session&&profile.publicGame&&!["lost","won"].includes(run.mode);
    if(!connection){
      if(open&&now>=retryAt&&/^https?:$/.test(location.protocol)){retryAt=now+15000;connect(null)}
      return;
    }
    if(!url||listing===open&&(!open||now-lastListed<15000))return;
    listing=open;lastListed=now;
    connection.list(open?[world,!!run.fast,Math.floor(run.stageTime/(run.fast?2:1))]:null).catch(()=>status("Unable to update the public lobby"));
  }
  function connect(join){
    const sock=new FirebaseGame.Connection(join);connection=sock;
    sock.onroom=token=>{url=new URL("#join="+token,location.href).href;if(statusMessage==="Co-op room closed")status("");advertise(performance.now());if(requestedInvite)inviteField()};
    sock.onseat=()=>advertise(performance.now());
    sock.onleft=()=>{if(mate){rewards();returning=mate;detach();status("Wingmate left · solo difficulty restored")}advertise(performance.now())};
    sock.onopen=()=>{if(join)send({type:"join",pilot,redraw:Campaign.bank().ranks.redraw||0,draftUnlocks:profile.journal.draftUnlocks||[],vaultUnlocked:!!profile.journal.vaultUnlocked,doctrines:Doctrine.chosen(profile,true),doctrineSlots:[Doctrine.slots(profile.journal,false),Doctrine.slots(profile.journal,true)],recruits:profile.recruits,id:guestId(),relativeMotion:true,binaryFrames:true,deflate:typeof DecompressionStream==="function"})};
    sock.onclose=()=>{
      if(sock!==connection)return;
      connection=null;listing=null;retryAt=performance.now()+15000;if(mate)returning=mate;if(guest||mate)detach();url="";
      if(browsedRoom){
        const playing=!!run;
        browsedRoom="";
        if(playing)home();
        guest=false;select();
        $("pause").textContent="Ⅱ";$("pause").setAttribute("aria-label","Pause game");
        openLobby("Room closed or filled. Choose another game.");return;
      }
      if(guest){if(run)home();$("launch").disabled=false;$("launch").textContent="Retry invitation"}
      status(guest?"Connection closed · ask the host for an active invitation":"Co-op room closed");
    };
    let incoming=Promise.resolve();
    sock.onmessage=e=>{
      if(sock!==connection)return;
      if(guest){
        incoming=incoming.then(async()=>{
          if(sock!==connection)return;
          const msg=JSON.parse(await CoopSync.unpack(e.data));
          if(sock!==connection)return;
          if(msg.type==="frame")receive(msg);
          if(msg.type==="rewards"&&msg.reward)Campaign.guestRewards(profile,msg.reward);
        }).catch(()=>sock.fail());
        return;
      }
      let msg;try{msg=JSON.parse(e.data)}catch{sock.dropPeer();return}
      if(!msg||typeof msg!=="object")return;
      if(msg.type==="join"&&run&&["lost","won"].includes(run.mode)){sock.dropPeer();return}
      if(msg.type==="join"&&!mate&&run&&!["lost","won"].includes(run.mode)&&Number.isInteger(msg.pilot)&&pilots[msg.pilot]&&typeof msg.id==="string"&&msg.id.length<=64){
        relativeMotion=msg.relativeMotion===true;
        binaryFrames=msg.binaryFrames===true;
        compressFrames=msg.deflate===true&&typeof CompressionStream==="function";
        crewRecruits=Array.isArray(msg.recruits)?msg.recruits:null;
        const resume=returning&&identity===msg.id&&returning.mode!=="lost";
        mate=resume?returning:new run.constructor(msg.pilot,world);returning=null;identity=msg.id;
        if(!resume)mate.draftUnlocks=validUnlocks(msg.draftUnlocks);
        mate.vaultUnlocked=mate.vaultUnlocked||msg.vaultUnlocked===true;attach(resume,Number.isInteger(msg.redraw)?Math.max(0,Math.min(Galaxy.data.shop.redraw.max,msg.redraw)):0,msg.doctrines,msg.doctrineSlots);
        screen="";status("Co-op · "+pilots[mate.pilot].name+" joined");return
      }
      if(!mate||(msg.mission??0)!==mission)return;
      if(msg.type==="unlocks")mate.nextDraftUnlocks=validUnlocks(msg.draftUnlocks);
      if(msg.type==="move"&&Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
        if(["won","lost"].includes(run.mode)&&Number.isInteger(msg.nextPilot)&&pilots[msg.nextPilot])wingPilot=msg.nextPilot;
        mx=Math.max(-1,Math.min(1,msg.x));my=Math.max(-1,Math.min(1,msg.y));inputAt=performance.now();
        inputStamp=Number.isFinite(msg.at)?msg.at:0;appliedSeconds=0;
        if(Number.isFinite(msg.w)&&Number.isFinite(msg.h)){
          const width=Math.max(320,Math.min(8192,msg.w)),height=Math.max(240,Math.min(8192,msg.h));
          if(width!==guestWidth||height!==guestHeight){guestWidth=width;guestHeight=height;mate.setViewport(width,height)}
        }
      }
      if(run.mode!=="paused"&&msg.type==="redraw"&&msg.round===round&&mate.mode==="choice"&&mate.survivor&&mate.canRedraw&&mate.redrawsLeft>0){mate.draftAction("redraw");round++}
      if(run.mode!=="paused"&&msg.type==="pick"&&msg.round===round&&mate.mode==="choice"&&Number.isInteger(msg.index)&&mate.cards[msg.index]){mate.choose(msg.index);round++}
      if(run.mode!=="paused"&&msg.type==="chest"&&msg.round===round&&mate.chestReveals?.length){mate.chestReveals.shift();round++}
    };
  }
  function inviteField(){
    const trigger=$("modal").querySelector('[data-act="invite"]');
    if(!url||mate||!trigger||$("modal").hidden)return;
    let field=$("coop-invite");
    if(!field){
      const group=document.createElement("div");
      group.className="invite-link";group.setAttribute("role","group");group.setAttribute("aria-label","Mission invite");
      field=document.createElement("input");field.id="coop-invite";field.readOnly=true;field.setAttribute("aria-label","Share this invite link");
      const copy=document.createElement("button");copy.className="secondary";copy.id="coop-copy";copy.textContent="Copy link";
      copy.onclick=async e=>{
        e.stopPropagation();
        let copied;
        try{await navigator.clipboard.writeText(field.value);copied=true}catch{field.focus();field.select();copied=document.execCommand("copy")}
        copy.textContent=copied?"Link copied":"Copy link";
        status(copied?"Invite link copied":"Select and copy the invite link");
      };
      group.append(field,copy);trigger.after(group);
    }
    field.value=url;field.focus();field.select();status("Invite ready · share the link");
  }
  function invite(){requestedInvite=true;if(url)inviteField();else{status("Preparing invite link…");if(!connection)connect(null)}}
  function join(){if(connection)return;$("launch").disabled=true;status("Connecting to host…");connect(token)}
  function prepare(dt){
    if(!mate||mate.downed)return;
    mate.enemies=run.enemies;mate.t=run.t;mate.stageOffset=run.stageOffset;mate.boss=run.boss;
    if(run.survivor){mate.cycle=run.cycle;mate.cycleStart=run.cycleStart}
    mate.hurtGlow=Math.max(0,mate.hurtGlow-dt);
    const age=performance.now()-inputAt,dx=age<700?mx:0,dy=age<700?my:0;
    if(mate.cells!==run.cells){mate.cells=run.cells;mate.region="";mate.updateRegion()}
    mate.rubble=run.rubble;if(run.survivor){mate.lightSources=run.lightSources;mate.crates=run.crates;mate.drops=run.drops}
    mate.reviveChest=run.reviveChest;
    appliedSeconds+=dt;
    mate.moveOperative(dt,dx,dy,true);
    if(mate.downed)return;
    for(const crate of mate.crates)if(crate.hp>0&&Math.hypot(mate.x-crate.x,mate.y-crate.y)<crate.r+10)run.damage(crate,crate.hp);
    mate.updateFields(dt);mate.advanceWeapons(dt);
    for(const f of mate.fx)f.life-=dt;mate.fx=mate.fx.filter(f=>f.life>0);
    for(const ev of mate.events)run.events.add(ev);mate.events.clear();
  }
  function after(){
    if(!mate||run.mode==="paused")return;
    run.updateCoopRevival();
    advanceGuestLevel();
  }
  function advanceGuestLevel(){
    const target=run.level+Number(!!mate.character?.[0].exLevels&&!run.character?.[0].exLevels);
    if(mate.level>=target||mate.mode!=="play"||["lost","won"].includes(run.mode))return;
    mate.level=mate.downed?target:mate.level+1;
    if(mate.survivor)mate.refreshStats();
    if(!mate.downed)mate.roll();
    round++;
  }
  const blocked=()=>guest?waiting:!!mate&&(mate.mode==="choice"||!!mate.chestReveals?.length);
  function other(){
    const a=guest?partner:mate;
    return a||null;
  }
  function snapshot(now){
    advertise(now);
    if(!mate)return;
    after();
    if(!["lost","won"].includes(run.mode)){
      updateRewardTimer(run);updateRewardTimer(mate);
    }
    for(const ev of run.events)networkEvents.add(ev);
    if(pendingFrame||now-lastFrame<105||connection.bufferedAmount>32768)return;
    lastFrame=now;
    const state={reward:rewards()};
    for(const k of ["survivor","inverse","endless","cycle","cycleStart","lightSources","t","fast","stageOffset","world","phaseIndex","xp","pickupXP","lastPickup","levelAt","need","kills","levelGoal","boss","notice","messageUntil","supply","rubble","landmark","rescue","secondRescue","ally","secondAlly","courier","fambaaShield","reviveChest","enemies","drops","hazards"])state[k]=run[k];
    for(const k of ["level","stats","doctrineSelection","fieldBonuses","airWingRank","redrawsLeft","canRedraw","skips","banishes","revived","pilot","x","y","facing","walkLeft","walkCycle","walkWeight","walking","hp","maxHp","gear","cards","signature","credits","inv","hurtGlow","squad","lastUpgrade","downed","perks","outsideArena"])state[k]=mate[k];
    state.credits=state.reward.credits;
    if(mate.mode==="choice"&&!state.levelGoal)state.levelGoal=mate.levelGoal;
    state.shots=run.shots;state.fields=mate.fields.length?run.fields.concat(mate.fields):run.fields;state.fx=run.fx;
    state.cacheDamage=run.survivor?[]:(mate.downed?run.crates:mate.crates).filter(c=>c.hp<c.maxHp).map(c=>[c.id,c.hp]);
    if(mate.downed){state.x=run.x;state.y=run.y}
    const near=e=>Math.abs(e.x-state.x)<guestWidth/2+220&&Math.abs(e.y-state.y)<guestHeight/2+220;
    state.mode=["lost","won"].includes(run.mode)?run.mode:run.mode==="paused"?"paused":mate.mode==="choice"?"choice":"play";
    state.inquisitorCaught=run.inquisitorCaught===true;
    if(["won","lost"].includes(state.mode)){state.nextPlanet=nextCrew().planet;state.nextHost=nextPilot??pilot;state.scorecard=run.scorecard;state.partialScore=!!run.partialScore;state.missionCredits=state.reward.credits}
    state.chestReveals=mate.chestReveals||[];
    const wait=state.mode==="play"&&!state.chestReveals.length&&(run.mode==="choice"||!!run.chestReveals?.length);
    state.partnerReward=mate.downed?visibleReward(run):null;
    state.partner={downed:!!run.downed,x:run.x,y:run.y,pilot:run.pilot,hp:run.hp,maxHp:run.maxHp,walkCycle:run.walkCycle,walkWeight:run.walkWeight,walkLeft:run.walkLeft,walking:run.walking,facing:run.facing};
    const frame={type:"frame",mission,round,wait,seconds:seconds(mate),ack:Math.round(inputStamp+appliedSeconds*1000),world:encode(state,relativeMotion,near,mate),events:[...networkEvents]};
    if(compressFrames){
      const text=JSON.stringify(frame),job=CoopSync.pack(text,binaryFrames).catch(()=>text);
      pendingFrame=job;
      job.then(payload=>{
        if(pendingFrame!==job)return;
        pendingFrame=null;
        connection?.send(payload);
      });
    }else send(frame);
    networkEvents.clear();
  }
  function interpolateFrom(actor,x,y){
    if(x===actor.x&&y===actor.y)return;
    actor.toX=actor.x;actor.toY=actor.y;
    actor.fromX=x;actor.fromY=y;actor.x=x;actor.y=y;
    movingActors.push(actor);
  }
  function receive(msg){
    if((msg.mission??0)!==mission){
      detach();partner=null;run=null;kitKey="";lastVitals="";keys.clear();stick=null;
      lastInput="";inputAt=0;mission=msg.mission;
    }
    const now=performance.now(),previousX=run?.x,previousY=run?.y,previousDown=run?.downed;
    const previousPartner=partner&&{x:partner.x,y:partner.y};
    msg.state=decode(msg.world);
    if(msg.world.d?.reward){
      const before=profile.journal.draftUnlocks?.length||0;
      Campaign.guestRewards(profile,msg.world.d.reward);
      if((profile.journal.draftUnlocks?.length||0)>before)send({type:"unlocks",mission,draftUnlocks:profile.journal.draftUnlocks});
    }
    if(run?.mode!==msg.state.mode&&["lost","won"].includes(msg.state.mode))window.dispatchEvent(new Event("campaignchange"));
    if(!run){
      if(browsedRoom){closeLobby();$("pause").textContent="Leave";$("pause").setAttribute("aria-label","Leave co-op mission")}
      pilot=msg.state.pilot;world=msg.state.world;run=msg.state.survivor?new Galaxy.Survivor(pilot,world):new Run(pilot,world);run.coopActive=true;MenuMusic.stop();$("menu").hidden=true;$("game").hidden=false;$("lab").hidden=true;resize();screen="";
    }
    nextPlanet=msg.state.nextPlanet??null;wingPilot=msg.state.nextHost??null;
    partner=Object.assign(partner||{},msg.state.partner);round=msg.round;guestSeconds=msg.seconds;
    Object.assign(run,msg.state);
    if(run.survivor)run.doctrineEffects=new Set((run.doctrineSelection||[]).map(id=>Doctrine.byId.get(id)?.effect).filter(Boolean));
    if(!receivedAt)TerrainArt.prepare(run);
    run.shots=msg.state.shots.map(shot=>({...shot}));
    run.hazards=msg.state.hazards.map(hazard=>({...hazard}));
    run.updateRegion();
    for(const [id,hp] of msg.state.cacheDamage||[]){
      const [,col,row]=id.split("/");run.cell(Number(col),Number(row)).crate.hp=hp;
    }
    waiting=msg.wait;
    movingActors.length=0;
    if(receivedAt){
      frameGap=.75*frameGap+.25*Math.max(70,Math.min(200,now-receivedAt));
      if(run.mode!=="paused"){
        if(previousPartner&&partner&&Math.hypot(partner.x-previousPartner.x,partner.y-previousPartner.y)<96)
          interpolateFrom(partner,previousPartner.x,previousPartner.y);
        for(const e of run.enemies){
          if(Number.isFinite(e.fromX)&&Math.abs(e.fromX-e.x)+Math.abs(e.fromY-e.y)<96)interpolateFrom(e,e.fromX,e.fromY);
        }
      }
      motionHistory=motionHistory.filter(m=>m.end>Math.max(msg.ack||0,now-600));
      if(!waiting&&!run.downed&&!previousDown&&run.mode==="play"&&!showingChest()&&Math.hypot(run.x-previousX,run.y-previousY)<72){
        correctionX=run.x-previousX;correctionY=run.y-previousY;
        for(const m of motionHistory){
          const fraction=Math.min(1,Math.max(0,(m.end-(msg.ack??now))/(m.end-m.start)));
          correctionX+=m.dx*fraction;correctionY+=m.dy*fraction;
        }
        run.x=previousX;run.y=previousY;
      }else{correctionX=correctionY=0;motionHistory=[]}
    }
    baseTime=run.t;
    visualTime=receivedAt&&run.mode==="play"&&!waiting&&!showingChest()?Math.max(visualTime,baseTime):baseTime;
    run.t=visualTime;receivedAt=now;
    const id=[run.mode,run.level,run.cards.join(),JSON.stringify(run.chestReveals),round].join("/");
    if(ui!==id){ui=id;screen=""}
    setSeismicQuiet(run.fields.some(f=>f.k==="seismic"&&!f.sounded));
    if(sound&&audio&&!showingChest()){
      for(const ev of msg.events)run.events.add(ev);
      for(const ev of run.events)CombatAudio.play(audio,ev,run);
      run.events.clear();
    }
    status(run.downed?"Operative down · spectating wingmate":run.reviveChest?"Recover the revive chest":msg.wait?"Waiting for host…":"Co-op · P2 "+pilots[pilot].name);
    hud();dialog();
  }
  function guestInput(now,pad,dt){
    if(!guest||!run)return;
    let x=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),y=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"));
    if(stick){x+=stick.dx/35;y+=stick.dy/35}
    if(pad){const axes=pad.axes,offset=Math.hypot(axes[2]||0,axes[3]||0)>Math.hypot(axes[0]||0,axes[1]||0)?2:0;x+=Math.abs(axes[offset])>.15?axes[offset]:0;y+=Math.abs(axes[offset+1])>.15?axes[offset+1]:0}
    x=Math.round(Math.max(-1,Math.min(1,x))*32)/32;y=Math.round(Math.max(-1,Math.min(1,y))*32)/32;
    if(!waiting&&run.mode==="play"&&!showingChest()){
      const t=Math.max(visualTime,baseTime+Math.min(.2,Math.max(0,(now-receivedAt)/1000)));
      const elapsed=Math.max(0,t-visualTime);
      for(const e of run.enemies)if(e.hit>0)e.hit=Math.max(0,e.hit-elapsed);
      for(const f of run.fx)f.life=Math.max(0,f.life-elapsed);
      for(const shot of run.shots){
        if(shot.delay>0||shot.k==="thermal")continue;
        if(Number.isFinite(shot.vx)&&Number.isFinite(shot.vy)){shot.x+=shot.vx*elapsed;shot.y+=shot.vy*elapsed}
        shot.life=Math.max(0,shot.life-elapsed);
      }
      for(const h of run.hazards){
        if(h.wait>0||!Number.isFinite(h.vx)||!Number.isFinite(h.vy))continue;
        h.x+=h.vx*elapsed;h.y+=h.vy*elapsed;
      }
      visualTime=run.t=t;
    }
    const blend=Math.max(0,Math.min(run.mode==="play"&&!run.downed&&!waiting&&!showingChest()?1.35:1,(now-receivedAt)/frameGap));
    for(const actor of movingActors){
      actor.x=actor.fromX+(actor.toX-actor.fromX)*blend;
      actor.y=actor.fromY+(actor.toY-actor.fromY)*blend;
    }
    if(run.downed&&partner&&!partner.downed){run.x=partner.x;run.y=partner.y}
    if(run.mode!=="play"||waiting||showingChest()||run.downed){x=y=0}
    else{
      const mag=Math.hypot(x,y),pace=run.onPatch()?Galaxy.sectors[Galaxy.sectorTheme(world)].pace:1;
      const speed=run.survivor?150*run.stats.moveSpeed*run.stage.mods.PlayerPxSpeed:pilots[pilot].speed*pace*(1+(run.perks?.stride||0)*.05+(run.gear.boots||0)*.12-(run.gear.badge||0)*.05);
      const adjust=1-Math.exp(-dt*7);
      const dx=x/Math.max(1,mag)*speed*dt,dy=y/Math.max(1,mag)*speed*dt;
      if(dt>0)motionHistory.push({start:now-dt*1000,end:now,dx,dy});
      if(motionHistory.length>120)motionHistory.shift();
      const oldX=run.x,oldY=run.y;
      run.x+=dx+correctionX*adjust;run.y+=dy+correctionY*adjust;
      correctionX*=1-adjust;correctionY*=1-adjust;
      run.resolveTerrain(run,10);
      const travelled=mag?Math.min(Math.hypot(dx,dy),Math.max(0,((run.x-oldX)*x+(run.y-oldY)*y)/mag)):0;
      run.walking=travelled>.02;
      Galaxy.advanceGait(run,dt,travelled,Galaxy.strideLength(run.pilot));
      if(mag){run.facing=Math.atan2(y,x);if(run.walking&&Math.abs(x)>.08)run.walkLeft=x<0}
    }
    const key=x+","+y;
    if(key!==lastInput||now-inputAt>350){send({type:"move",mission,x,y,at:Math.round(now),w:Math.round(run.halfW*2),h:Math.round(run.halfH*2)});lastInput=key;inputAt=now}
  }
  function leave(){
    if(!guest||!run)return;
    disconnect();home();location.hash="";location.reload();
  }
  window.addEventListener("hashchange",()=>{
    const invite=new URLSearchParams(location.hash.slice(1)).get("join");
    if(!run&&invite&&invite!==token)location.reload();
  });
  window.addEventListener("pagehide",disconnect);
  function joinPublic(id){
    if(connection||run)return;
    guest=true;browsedRoom=id;connect(id);
  }
  function cancelPublic(){
    if(!browsedRoom||run)return;
    disconnect();browsedRoom="";guest=false;
  }
  return {joinPublic,cancelPublic,selectNext,nextCrew,rewardSeconds:()=>guest?guestSeconds:seconds(run),get guest(){return guest},join,invite,leave,disconnect,redeploy,prepare,after,blocked,other,snapshot,guestInput,status,watchedReward,
    redraw:()=>send({type:"redraw",mission,round}),pick:index=>send({type:"pick",mission,round,index}),chest:()=>send({type:"chest",mission,round})};
})();
