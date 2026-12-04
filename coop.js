const Coop=(()=>{
  const token=new URLSearchParams(location.hash.slice(1)).get("join");
  let ws=null,url="",mate=null,returning=null,identity="",partner=null,mx=0,my=0,inputAt=0,lastFrame=0,lastInput="",round=0,lastLevel=0,ui="";
  const guest=!!token;
  function guestId(){
    const key="outer-rim-wingmate-"+token;
    let id=sessionStorage.getItem(key);
    if(!id){id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join(".");sessionStorage.setItem(key,id)}
    return id;
  }
  const send=data=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
  function status(message){
    const bar=document.getElementById("coop-status");
    if(bar.textContent!==message){bar.hidden=!message;bar.textContent=message}
  }
  function scale(r,active){
    for(const e of r.enemies)r.scaleEnemy(e,active);
  }
  function detach(){
    if(mate&&run){scale(run,false);delete run.wingmate;delete run.coopActive}
    mate=null;partner=null;mx=my=0;ui="";screen="";
  }
  function disconnect(){
    const old=ws;ws=null;old?.close();detach();returning=null;url="";status("");
  }
  function connect(join){
    const endpoint=new URL("room",location.href);
    endpoint.protocol=location.protocol==="https:"?"wss:":"ws:";endpoint.hash="";
    if(join)endpoint.searchParams.set("join",join);
    const sock=new WebSocket(endpoint);ws=sock;
    sock.onopen=()=>{if(join)send({type:"join",pilot,id:guestId()})};
    sock.onclose=()=>{
      if(sock!==ws)return;
      ws=null;detach();url="";
      if(guest){if(run)home();$("launch").disabled=false;$("launch").textContent="Retry invitation"}
      status(guest?"Connection closed · ask the host for an active invitation":"Co-op room closed");
    };
    sock.onmessage=e=>{
      if(sock!==ws)return;
      const msg=JSON.parse(e.data);
      if(guest){if(msg.type==="frame")receive(msg);return}
      if(msg.type==="room"){url=location.origin+location.pathname+"#join="+msg.token;inviteField();return}
      if(msg.type==="left"){if(mate)returning=mate;detach();status("Wingmate left · solo difficulty restored");return}
      if(msg.type==="join"&&!mate&&run&&!["lost","won"].includes(run.mode)&&Number.isInteger(msg.pilot)&&pilots[msg.pilot]&&typeof msg.id==="string"&&msg.id.length<=64){
        const resume=returning&&identity===msg.id&&returning.mode!=="lost";
        mate=resume?returning:new Run(msg.pilot,world);returning=null;identity=msg.id;
        if(!resume)mate.equip({});
        if(mate.mode==="choice"&&(mate.level<run.level||run.mode!=="choice"))mate.choose(0);
        mate.chestReveals=[];mate.x=run.x+32;mate.y=run.y;run.resolveTerrain(mate,10);
        mate.t=run.t;mate.fast=run.fast;mate.stageOffset=run.stageOffset;
        for(let lv=mate.level+1;lv<=run.level;lv++){mate.level=lv;mate.roll();if(lv!==run.level||run.mode!=="choice")mate.choose(0)}
        mate.damage=(...args)=>run.damage(...args);
        Object.defineProperty(run,"wingmate",{value:mate,configurable:true});
        for(const actor of [mate,run])Object.defineProperty(actor,"coopActive",{value:true,configurable:true});
        scale(run,true);round++;lastLevel=run.level;mx=my=0;lastFrame=0;
        screen="";status("Co-op · "+pilots[mate.pilot].name+" joined");return
      }
      if(!mate)return;
      if(msg.type==="move"&&Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
        mx=Math.max(-1,Math.min(1,msg.x));my=Math.max(-1,Math.min(1,msg.y));inputAt=performance.now();
      }
      if(msg.type==="pick"&&msg.round===round&&mate.mode==="choice"&&Number.isInteger(msg.index)&&mate.cards[msg.index]){mate.choose(msg.index);round++}
      if(msg.type==="chest"&&msg.round===round&&mate.chestReveals?.length){mate.chestReveals.shift();round++}
    };
  }
  function inviteField(){
    if(!url)return;
    let field=$("coop-invite");
    if(!field){field=document.createElement("input");field.id="coop-invite";field.readOnly=true;field.setAttribute("aria-label","Share this invite link");$("modal").querySelector(".actions")?.after(field)}
    field.value=url;field.focus();field.select();navigator.clipboard?.writeText(url).catch(()=>{});
    status("Invite ready · share the link");
  }
  function invite(){if(url)inviteField();else if(!ws)connect(null)}
  function join(){if(ws)return;$("launch").disabled=true;status("Connecting to host…");connect(token)}
  function prepare(dt){
    if(!mate)return;
    mate.enemies=run.enemies;mate.crates=run.crates;mate.t=run.t;mate.boss=run.boss;
    mate.hurtGlow=Math.max(0,mate.hurtGlow-dt);
    const age=performance.now()-inputAt,dx=age<700?mx:0,dy=age<700?my:0;
    mate.cells=run.cells;mate.rubble=run.rubble;
    mate.moveOperative(dt,dx,dy,true);mate.crates=run.crates;
    const dist=Math.hypot(mate.x-run.x,mate.y-run.y),limit=Math.max(100,Math.min(340,run.halfW*.8,run.halfH*.8));
    if(dist>limit){mate.x=run.x+(mate.x-run.x)*limit/dist;mate.y=run.y+(mate.y-run.y)*limit/dist}
    run.resolveTerrain(mate,10);
    for(const crate of run.crates)if(crate.hp>0&&Math.hypot(mate.x-crate.x,mate.y-crate.y)<crate.r+10)run.damage(crate,crate.hp);
    mate.updateFields(dt);mate.advanceWeapons(dt);
    for(const f of mate.fx)f.life-=dt;mate.fx=mate.fx.filter(f=>f.life>0);
    for(const ev of mate.events)run.events.add(ev);mate.events.clear();
  }
  function after(){
    if(!mate)return;
    scale(run,true);
    if(mate.mode==="lost"){run.mode="lost";return}
    if(run.level!==lastLevel&&mate.mode!=="choice"){lastLevel=run.level;mate.level=run.level;mate.roll();round++}
  }
  const blocked=()=>!!mate&&(mate.mode==="choice"||!!mate.chestReveals?.length);
  function other(){
    const a=guest?partner:mate;
    return a||null;
  }
  function snapshot(now){
    if(!mate||now-lastFrame<70||ws.bufferedAmount>220000)return;
    lastFrame=now;after();
    const state={};
    for(const k of ["t","fast","stageOffset","world","phaseIndex","xp","need","kills","level","levelGoal","boss","notice","messageUntil","supply","rubble","landmark","rescue","secondRescue","ally","secondAlly","courier","fambaaShield","enemies","drops","hazards","crates"])state[k]=run[k];
    for(const k of ["pilot","x","y","facing","walkLeft","walkCycle","walking","hp","maxHp","gear","cards","signature","credits","inv","hurtGlow","squad","lastUpgrade"])state[k]=mate[k];
    for(const k of ["shots","fields","fx"])state[k]=run[k].concat(mate[k]);
    state.mode=["lost","won"].includes(run.mode)?run.mode:mate.mode==="choice"?"choice":run.mode==="paused"?"paused":"play";
    state.chestReveals=mate.chestReveals||[];
    const wait=state.mode==="play"&&!state.chestReveals.length&&(run.mode==="choice"||!!run.chestReveals?.length);
    send({type:"frame",round,wait,state,partner:{x:run.x,y:run.y,pilot:run.pilot,hp:run.hp,maxHp:run.maxHp,walkCycle:run.walkCycle,walkLeft:run.walkLeft,walking:run.walking,facing:run.facing},events:[...run.events]});
  }
  function receive(msg){
    if(!run){
      pilot=msg.state.pilot;world=msg.state.world;run=new Run(pilot,world);MenuMusic.stop();$("menu").hidden=true;$("game").hidden=false;$("lab").hidden=true;resize();screen="";
    }
    partner=msg.partner;round=msg.round;
    Object.assign(run,msg.state);run.updateRegion();run.crates=msg.state.crates;
    const id=[run.mode,run.level,run.cards.join(),JSON.stringify(run.chestReveals),round].join("/");
    if(ui!==id){ui=id;screen=""}
    if(sound&&audio)for(const ev of msg.events)CombatAudio.play(audio,ev,run);
    status(msg.wait?"Waiting for host…":"Co-op · P2 "+pilots[pilot].name);
    hud();dialog();
  }
  function guestInput(now,pad){
    if(!guest||!run)return;
    let x=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),y=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"));
    if(stick){x+=stick.dx/35;y+=stick.dy/35}
    if(pad){const axes=pad.axes,offset=Math.hypot(axes[2]||0,axes[3]||0)>Math.hypot(axes[0]||0,axes[1]||0)?2:0;x+=Math.abs(axes[offset])>.15?axes[offset]:0;y+=Math.abs(axes[offset+1])>.15?axes[offset+1]:0}
    const key=x+","+y;
    if(key!==lastInput||now-inputAt>220){send({type:"move",x,y});lastInput=key;inputAt=now}
  }
  function leave(){
    if(!guest||!run)return;
    disconnect();home();location.hash="";location.reload();
  }
  window.addEventListener("pagehide",disconnect);
  return {guest,join,invite,leave,disconnect,prepare,after,blocked,other,snapshot,guestInput,status,
    pick:index=>send({type:"pick",round,index}),chest:()=>send({type:"chest",round})};
})();
