const $=id=>document.getElementById(id),{pilots,worlds,gear,Run}=Galaxy;
let testing=false,testPower="saber",testRank=1,kitKey="";
const profile=Campaign.profile();
function unlockSnapshot(p){
  const journal=p.journal||{},bank=Campaign.bank(),items=new Map(),list=value=>Array.isArray(value)?value:[],owned=new Set(list(journal.owned)),crew=new Set([...list(p.recruits),...list(bank.crew)]);
  const add=(type,id,label)=>items.set(type+":"+id,label);
  for(const id of list(journal.draftUnlocks))if(gear[id])add("draft",id,gear[id][0]);
  for(const id of list(journal.eligible))if(pilots[id]&&!owned.has(id)&&!crew.has(id))add("eligible",id,pilots[id].name+" available");
  for(const id of owned)if(id&&pilots[id])add("operative",id,pilots[id].name+" unlocked");
  for(const id of crew)if(pilots[id])add("crew",id,pilots[id].name+" joined your crew");
  for(const id of new Set([...list(journal.maps),...list(p.routes)]))if(id&&worlds[id])add("sector",id,worlds[id][0]+" sector");
  for(const id of list(journal.relics))add("relic",id,(Campaign.relicNames[id]||"Relic")+" recovered");
  const honorNames={forceRecall:"Force Recall",prism:"Jedi mastery",redraw:"Tactical redraw",skip:"Reserve orders"};
  for(const id of list(journal.shopHonors))add("shop",id,(honorNames[id]||Campaign.upgrades[id]?.name||id)+" unlocked");
  const banishRanks=Array.isArray(journal.collection)&&Array.isArray(journal.relics)?Campaign.shopCap("banish",journal):0;
  for(let rank=1;rank<=banishRanks;rank++)add("shop","banish"+rank,"Target exclusion rank "+rank);
  if(journal.vaultUnlocked)add("vault","sith","Sith Vault unlocked");
  return items;
}
function newUnlocks(previous,current){return [...current].filter(([key])=>!previous.has(key)).map(([,label])=>label)}
let knownUnlocks=unlockSnapshot(profile),unlockCheckQueued=false,unlockToastTimer=0,unlockToastHideTimer=0;
function showUnlockToast(labels){
  if(!labels.length)return;
  let node=$("achievement-toast");
  if(!node){
    node=document.createElement("div");node.id="achievement-toast";node.className="achievement-toast";
    node.setAttribute("role","status");node.setAttribute("aria-live","polite");node.setAttribute("aria-atomic","true");document.body.append(node);
  }
  node.textContent=labels.length===1?"UNLOCKED · "+labels[0]:labels.length+" NEW UNLOCKS · "+labels.slice(0,2).join(" · ")+(labels.length>2?" +"+(labels.length-2):"");
  node.hidden=false;node.classList.add("visible");
  clearTimeout(unlockToastTimer);clearTimeout(unlockToastHideTimer);
  unlockToastTimer=setTimeout(()=>{
    node.classList.remove("visible");
    unlockToastHideTimer=setTimeout(()=>{node.hidden=true;unlockToastTimer=unlockToastHideTimer=0},180);
  },4200);
}
function checkUnlocks(){
  const current=unlockSnapshot(profile),added=newUnlocks(knownUnlocks,current);
  knownUnlocks=current;showUnlockToast(added);
}
window.addEventListener("campaignchange",()=>{
  if(unlockCheckQueued)return;
  unlockCheckQueued=true;
  Promise.resolve().then(()=>{unlockCheckQueued=false;checkUnlocks()});
});
let sessionMs=0,activeSince=null,lastTimeSave=0;
function trackPlayTime(active){
  const now=performance.now();
  if(activeSince!==null)sessionMs+=Math.max(0,now-activeSince);
  activeSince=active?now:null;
  if(sessionMs>lastTimeSave&&(!active||sessionMs-lastTimeSave>=10000)){
    if(Campaign.savePlayTime(sessionMs))lastTimeSave=sessionMs;
  }
}
function showPlayTime(){
  const seconds=Math.floor(Campaign.playTime(sessionMs)/1000),minutes=Math.floor(seconds/60);
  $("play-time").textContent=minutes>=60?Math.floor(minutes/60)+"h "+minutes%60+"m":minutes+"m "+String(seconds%60).padStart(2,"0")+"s";
}
function resetPlayTime(){
  sessionMs=lastTimeSave=0;
  if(activeSince!==null)activeSince=performance.now();
  showPlayTime();
}
window.addEventListener("playtimerestore",resetPlayTime);
window.addEventListener("storage",event=>{if(event.key==="outerrim.v2.playtime.cloud")resetPlayTime()});
let savedMission=Campaign.restore(),finished=false;
window.addEventListener("storage",event=>{
  if(event.key!=="outerrim.mission.v2")return;
  savedMission=Campaign.restore();
  if(!run)select();
});
let pilot=profile.pilot,world=profile.world,run=null,screen="",sound=profile.sound,audio=null,stick=null,previous=0,carry=0,previousPadButtons=[],previousPadX=0,previousPadY=0,padMoveAt=0;
let renderQuality=1,renderQualityMax=1,renderQualityInitialized=false,renderQualityAvg=0,renderQualityAt=0,resolutionMode="auto";
const keys=new Set(), arena=$("arena"),ctx=arena.getContext("2d");
function menuCue(cue="navigation"){if(sound&&audio)CombatAudio.play(audio,cue,run)}
function pilotCue(id){
  unlockAudio();
  menuCue("operativeReady"+id);
}
function unlockAudio(){if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});CombatAudio.loadLightning(audio);prepareInquisitorOutro()}catch{}}
function toggleSound(){sound=!sound;CombatAudio.setMuted(!sound);if(!sound){SectorMusic.stop();MenuMusic.stop();stopInquisitorOutro()}profile.sound=sound;Campaign.saveProfile(profile);unlockAudio();menuCue()}
function shop(){
  const account=Campaign.bank();
  $("balance").textContent=account.credits.toLocaleString();
  $("wallet").textContent=account.credits.toLocaleString()+" CR";$("title-wallet").textContent=$("wallet").textContent;
  let refund=0;
  for(const [id,item] of Object.entries(Campaign.upgrades)){
    let button=$("buy-"+id);
    if(!button){
      button=document.createElement("button");
      button.id="buy-"+id;
      button.className="stock-item"+(item.tradeoff?" tradeoff":"");
      button.innerHTML=powerIcon(item.icon)+'<span class="stock-copy"><strong>'+item.name+(item.tradeoff?' <em class="stock-tag">Tradeoff</em>':'')+'</strong><small>'+item.effect+'</small><small class="stock-requirement"></small></span><span class="stock-pips" aria-hidden="true">'+'<i></i>'.repeat(item.max)+'</span><b class="stock-price"></b>';
      button.onclick=()=>{if(button.getAttribute("aria-disabled")!=="true"&&Campaign.buy(id)){menuCue();shop()}};
      $(Galaxy.gear[id]?"stock-passives":"stock-core").append(button);
    }
    const rank=account.ranks[id]||0,maxed=rank>=item.max,cost=maxed?0:Campaign.cost(id,rank,account),short=cost-account.credits;
    refund+=account.spent[id]||0;
    const locked=rank>=Campaign.shopCap(id,profile.journal)&&!maxed;
    button.setAttribute("aria-disabled",locked||maxed||short>0);
    button.classList.toggle("owned",rank>0);
    button.classList.toggle("maxed",maxed);
    button.querySelectorAll(".stock-pips i").forEach((pip,i)=>pip.classList.toggle("on",i<rank));
    const requirement=locked?Campaign.shopRequirement(id,rank):"";
    button.querySelector(".stock-requirement").textContent=requirement;
    const status=locked?"Locked":maxed?"Maxed":cost.toLocaleString()+" CR";
    button.title=!locked&&!maxed&&short>0?"Need "+short.toLocaleString()+" more credits":"";
    button.querySelector(".stock-price").textContent=status;
    button.setAttribute("aria-label",item.name+(item.tradeoff?", tradeoff":"")+". "+item.effect+". Rank "+rank+" of "+item.max+". "+(locked?requirement:maxed?"Fully upgraded":"Costs "+cost.toLocaleString()+" credits"+(short>0?", need "+short.toLocaleString()+" more":"")+"."));
  }
  const capacity=(account.ranks.seal1||0)+(account.ranks.seal2||0),seals=$("shop-seals");
  seals.hidden=!capacity;
  if(capacity){
    $("seal-count").textContent=account.sealed.length+" / "+capacity;
    const labels={COIN:"Single credit",COINBAG1:"Credit pouch",COINBAGMAX:"Credit cache",ROAST:"Bacta",VACUUM:"Tractor beacon",ROSARY:"Bonus seismic charge",NFT:"Flamethrower",OROLOGION:"Ion charge",GILDED:"Credit rush",CLOVER:"Lucky charm"};
    for(const id of [...Object.keys(Galaxy.data.weaponIDs),...Object.keys(Galaxy.data.passiveIDs),...Object.keys(labels)]){
      let button=$("seal-"+id);
      if(!button){button=document.createElement("button");button.id="seal-"+id;button.className="secondary";button.textContent=gear[id]?.[0]||labels[id];button.onclick=()=>{Campaign.seal(id);shop()};$("seal-options").append(button)}
      const selected=account.sealed.includes(id);button.setAttribute("aria-pressed",selected);button.disabled=!selected&&account.sealed.length>=capacity;
    }
  }
  $("refund").disabled=!refund;
  $("refund").textContent=refund?"Refund all upgrades · +"+refund.toLocaleString()+" CR":"Refund all upgrades";
}
function menuKey(e){
  const key=e.key.toLowerCase();
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.("input,textarea,select,[contenteditable]"))return key;
  if(run?.mode==="play"&&["unlocks","lobby","shop"].every(id=>$(id).hidden))return key;
  return {w:"arrowup",a:"arrowleft",s:"arrowdown",d:"arrowright"}[key]||key;
}
function navCells(scope){
  return [...scope.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[data-scroll]")].filter(el=>el.getClientRects().length>0&&(!el.hasAttribute?.("data-scroll")||el.scrollHeight>el.clientHeight));
}
function navStep(scope,dx,dy){
  const cells=navCells(scope);
  if(!cells.length)return null;
  const from=cells.includes(document.activeElement)?document.activeElement:null;
  if(!from)return cells[0];
  const box=from.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
  let best=null;
  for(const el of cells){
    if(el===from)continue;
    const r=el.getBoundingClientRect(),ex=r.left+r.width/2,ey=r.top+r.height/2;
    const forward=dx?(ex-cx)*dx:(ey-cy)*dy;
    if(forward<=1)continue;
    if(dx&&Math.abs(ey-cy)>Math.max(9,Math.min(box.height,r.height)*.6))continue;
    const across=dx?Math.abs(ey-cy):Math.abs(ex-cx);
    const score=forward+across*2.5;
    if(!best||score<best.score)best={el,score};
  }
  return best?.el||null;
}
function navFlat(scope,axis){
  const cells=navCells(scope);
  if(cells.length<2)return true;
  const values=cells.map(el=>{const r=el.getBoundingClientRect();return axis==="x"?r.left+r.width/2:r.top+r.height/2});
  return Math.max(...values)-Math.min(...values)<4;
}
function navLinear(scope,step){
  const cells=navCells(scope),index=cells.indexOf(document.activeElement);
  if(!cells.length)return null;
  return cells[index<0?(step>0?0:cells.length-1):(index+step+cells.length)%cells.length];
}
function navMove(scope,dx,dy){
  const active=document.activeElement;
  if(dy&&active?.hasAttribute?.("data-scroll")&&scope.contains(active)){
    const top=active.scrollTop;
    active.scrollTop+=dy*Math.max(40,Math.floor(active.clientHeight*.7));
    if(active.scrollTop!==top)return active;
  }
  const region=active?.closest?.("[data-nav-region]");
  if(region&&scope.contains(region))return navStep(region,dx,dy)||(navFlat(region,dx?"x":"y")?navLinear(region,dx||dy):null);
  return navStep(scope,dx,dy)||(navFlat(scope,dx?"x":"y")?navLinear(scope,dx||dy):null);
}
function screenKey(e,k,scope,back){
  if(k==="escape"){e.preventDefault();back();return}
  if(e.target.tagName==="SELECT")return;
  const dx=k==="arrowright"?1:k==="arrowleft"?-1:0,dy=k==="arrowdown"?1:k==="arrowup"?-1:0;
  if(!dx&&!dy)return;
  e.preventDefault();
  navMove($(scope),dx,dy)?.focus();
}
let onlineRequest=null;
function showPlayersOnline(rooms){
  const count=rooms.length,node=$("players-online");
  node.classList.toggle("active",count>0);
  const text=count+" player"+(count===1?"":"s")+" online";
  if(node.lastElementChild.textContent!==text)node.lastElementChild.textContent=text;
}
async function refreshPlayersOnline(){
  if(onlineRequest||document.hidden||$("menu").hidden||!atTitle())return;
  const request=FirebaseGame.listings();onlineRequest=request;
  try{showPlayersOnline(await request)}
  catch{showPlayersOnline([])}
  finally{if(onlineRequest===request)onlineRequest=null}
}
setInterval(refreshPlayersOnline,15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshPlayersOnline()});
window.addEventListener("online",refreshPlayersOnline);
let lobbyPoll=null,lobbyRequest=null;
async function refreshLobby(){
  if(lobbyRequest||$("lobby").hidden||Coop.guest)return;
  const controller=new AbortController();lobbyRequest=controller;
  try{
    const rooms=await FirebaseGame.listings();
    showPlayersOnline(rooms);
    if(controller.signal.aborted||Coop.guest)return;
    if(rooms.length)FirebaseGame.prepareOffer();else FirebaseGame.discardOffer();
    const list=$("lobby-rooms"),focused=document.activeElement?.dataset.room;
    list.replaceChildren();
    for(const room of rooms){
      if(!worlds[room.world])continue;
      const button=document.createElement("button");button.className="secondary lobby-room";button.dataset.room=room.id;
      const orb=document.createElement("canvas"),part=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
      orb.width=orb.height=40;orb.setAttribute("aria-hidden","true");orb.getContext("2d").drawImage(Art.orb(room.world),0,0,40,40);
      button.append(orb,part("strong",worlds[room.world][0]),part("small",(room.fast?"Hurry":"Normal")+" · "+timer(room.elapsed)+" in"),part("b","Join ▸"));
      button.setAttribute("aria-label","Join "+worlds[room.world][0]+", "+(room.fast?"Hurry":"Normal")+" mode, "+timer(room.elapsed)+" elapsed");
      button.onclick=()=>{unlockAudio();$("lobby-status").textContent="Joining mission…";for(const b of list.children)b.disabled=true;Coop.joinPublic(room.id)};
      list.append(button);if(room.id===focused)button.focus({preventScroll:true});
    }
    if(!$("lobby-status").textContent.startsWith("Room closed"))$("lobby-status").textContent=rooms.length?"":"No open games right now. Deploy with Public game on to host one.";
  }catch{if(!controller.signal.aborted)$("lobby-status").textContent="Lobby unavailable. Retrying…"}
  finally{if(lobbyRequest===controller)lobbyRequest=null}
}
function atTitle(){return $("menu").classList.contains("at-title")}
function menuView(title){
  $("menu").classList.toggle("at-title",title);
  if(title)$("new-mission").before($("continue"));
  else{document.querySelector(".briefing").before($("continue"));showOperativeIntel(pilot)}
  phoneSetup(false);
  if(title)refreshPlayersOnline();
  const button=title?($("continue").hidden?$("new-mission"):$("continue")):$("pilots").children[rosterOrder.indexOf(pilot)];
  button.focus({preventScroll:true});
  window.dispatchEvent(new Event("menuview"));
}
$("new-mission").onclick=()=>menuView(false);
$("menu-back").onclick=()=>menuView(true);
$("title-lobby").onclick=()=>openLobby();
$("title-shop").onclick=()=>openShop();
function openLobby(message=""){
  $("lobby-back").textContent=atTitle()?"Back to main menu":"Back to briefing";
  closeLobby();$("menu").hidden=true;$("lobby").hidden=false;
  $("lobby-pilot").textContent="Joining as "+pilots[pilot].name;
  $("lobby-status").textContent=message||"Finding games…";$("lobby-back").focus();
  refreshLobby();lobbyPoll=setInterval(refreshLobby,5000);
}
function closeLobby(){
  FirebaseGame.discardOffer();
  clearInterval(lobbyPoll);lobbyRequest?.abort();lobbyRequest=null;
  $("lobby").hidden=true;$("lobby-rooms").replaceChildren();
}
$("browse-games").onclick=()=>openLobby();
$("lobby-back").onclick=()=>{Coop.cancelPublic();closeLobby();$("menu").hidden=false;$(atTitle()?"title-lobby":"browse-games").focus()};
$("public-game").checked=profile.publicGame;
$("public-game").onchange=()=>{profile.publicGame=$("public-game").checked;Campaign.saveProfile(profile)};
function openShop(){
  shop();$("menu").hidden=true;$("game").hidden=true;
  $("shop-back").textContent=run?["won","lost"].includes(run.mode)?"Main menu":"Back to results":atTitle()?"Main menu":"Back to briefing";
  $("shop").hidden=false;
  document.querySelector(".shop-scroll").scrollTop=0;$("shop-back").focus();
}
function closeShop(){
  $("shop").hidden=true;
  if(run&&["won","lost"].includes(run.mode)){home();menuView(true)}
  else if(run){$("game").hidden=false;resize();$("modal").querySelector('[data-act="shop"]')?.focus()}
  else{$("menu").hidden=false;$(atTitle()?"title-shop":"shop-launch").focus()}
}
$("shop-launch").onclick=openShop;
$("shop-back").onclick=closeShop;
$("refund").onclick=()=>{Campaign.refund();shop();if($("refund").disabled)$("shop-back").focus({preventScroll:true})};
const sectorGroups=[["Campaign",[0,6,1,5,2,3,4]],["Bonus",[7,10]],["Challenge",[8,9,11,14]],["Hidden",[12]],["Special",[13]]];
const sectorOrder=sectorGroups.flatMap(([,ids])=>ids);
const rosterOrder=[0,1,9,4,13,5,2,6,3,7,11,8,12,10,14,15,16,17,18,19,20];
function operativeDescription(id){
  const {weapons,hp,move,traits,growth}=Galaxy.operativeIntel(id);
  const starter=weapons.map(w=>gear[w][0]).join(" + ");
  const behavior=weapons.map(w=>Galaxy.equipmentText[w]).join(" ");
  return '<div class="intel-base"><b>'+hp+' HP</b><b>Move speed '+move+'%</b><small>Base stats · 100% is standard speed</small></div>'+
    '<div>'+powerIcon(weapons[0])+' <strong>'+starter+'</strong> · '+behavior+'</div>'+
    (traits.length?'<div>'+traits.join(" · ")+'</div>':'')+
    (growth.length?'<div><strong>With levels</strong> · '+growth.join(" · ")+'</div>':'');
}
for(const id of rosterOrder){

  const panel=document.createElement("div");
  panel.dataset.id=String(id);
  panel.setAttribute("aria-hidden","true");
  panel.innerHTML='<strong class="intel-name">'+pilots[id].name+'</strong>'+operativeDescription(id)+'<small class="intel-unlock"></small>';
  $("trait").append(panel);
}
function showOperativeIntel(id){
  Art.portrait($("operative-portrait"),id,true);
  for(const panel of $("trait").children)panel.setAttribute("aria-hidden",String(panel.dataset.id!==String(id)));
  $("intel-preview").textContent=id!==pilot?"Preview only · "+pilots[pilot].name+" is selected":"";
}
function sectorTask(entry,done=false){
  const row=document.createElement("li");
  row.className=done?"earned":entry.kind==="relic"?"relic-task":"pending";
  const icon=document.createElement("span"),text=document.createElement("span");
  icon.className="sector-task-icon";icon.textContent=done?"✓":entry.kind==="relic"?"!":"○";
  icon.setAttribute("aria-hidden","true");text.textContent=entry.name;
  if(done||!entry.hint){row.append(icon,text);return row}
  const detail=document.createElement("details"),summary=document.createElement("summary");
  summary.append(icon,text);detail.append(summary);
  if(entry.steps){
    const steps=document.createElement("ul");
    steps.className="sector-task-steps";
    steps.append(...entry.steps.map(step=>sectorTask({name:step.text},step.done)));
    detail.append(steps);
  }else{
    const hint=document.createElement("p");hint.textContent=entry.hint;detail.append(hint);
  }
  row.append(detail);return row;
}
function renderSectorIntel(id,objectives,preview){
  const intel=$("sector-detail"),records=$("sector-records"),briefing=$("sector-briefing");
  if(intel.dataset.sector!==String(id)){records.open=false;briefing.open=false;intel.dataset.sector=id}
  const journal=profile.journal,retired=id===12&&journal.relics.includes(7);
  const locked=preview&&!retired;
  let {pending,completed}=objectives,objective="",progress="";
  $("sector-title").textContent=worlds[id][0];
  $("sector-kind").textContent=Campaign.sectorType(id);
  $("sector-task-title").textContent=locked?"How to unlock":"To do";
  briefing.hidden=preview||retired;
  if(retired){
    objective="Kyber Signet recovered.";
  }else if(locked){
    const plan=Campaign.sectorUnlockPlan(id,journal);
    progress=plan.progress;
    objective=plan.checklist?plan.steps[0]:plan.steps.length?"Recover the remaining relics.":Campaign.sectorProgress(id,journal);
    pending=plan.checklist?plan.checklist.filter(entry=>!entry.done):plan.steps.map(step=>{
      const [name,hint]=step.split(" · ");return {name,hint,kind:"relic"};
    });
    completed=plan.checklist?.filter(entry=>entry.done)||[];
  }else{
    const special={6:"Defeat Darth Maul in the eastern generator.",12:"Follow the passage east and recover the Kyber Signet.",13:"Defeat the Son at the altar."};
    const keeper=id===4&&journal.relics.includes(7)&&!journal.relics.includes(9);
    objective=special[id]||"Survive "+missionTime(Galaxy.data.stages[Galaxy.data.stageIDs[id]].mods.TimeLimit,profile.fast)+(keeper?", then defeat the Testament Keeper and take its relic.":".");
    const missingRelic=(relic,text)=>journal.relics.includes(relic)?"":text;
    const salvage=!journal.draftUnlocks?.includes("ration")?"The Salvage Contract field pickup lies far east.":"";
    const keeperTime=missionTime(1800,profile.fast);
    const podPilot={0:14,2:9,4:12}[id],rescue=podPilot!==undefined&&!profile.recruits.includes(podPilot)?"Follow the signal to the guarded rescue pod.":"";
    const brief={
      1:missingRelic(0,"The Field manual lies west of spawn. ")+salvage,
      2:missingRelic(1,"The Quartermaster cipher lies northeast of spawn. ")+missingRelic(2,"The Galactic atlas lies south. ")+rescue,
      3:missingRelic(4,"The Jedi Star Chart lies north of spawn. ")+missingRelic(3,"The Force chronometer lies south."),
      4:(journal.relics.includes(9)?"":journal.relics.includes(7)?"The Testament Keeper appears at "+keeperTime+". ":"The Testament Keeper appears at "+keeperTime+" only after you recover the Kyber Signet from Ilum. ")+rescue,
      5:missingRelic(0,"The Field manual lies west of spawn. ")+salvage,
      6:"Enter the generator whenever you’re ready. Stay outside it to keep surviving without starting the duel.",
      7:"Clear a path through stationary spore colonies.",
      8:"Patrols from a different normal sector arrive each minute. "+missingRelic(5,"The Signal amplifier lies northeast of spawn."),
      9:journal.relics.includes(8)?"Hunt the ossuary guardian south of spawn.":"Hunt the ossuary guardian south of spawn to recover the Forbidden archive.",
      10:"Walk up to the merchant near spawn."+(journal.relics.includes(6)?"":" Buy the Merchant transponder for 10,000 credits.")+(journal.relics.includes(7)?"":" Defeat the Eclipse Sentinel at "+missionTime(840,profile.fast)+" to unlock Ilum."),
      11:"Face waves of arena bosses. Force Recall draws field upgrades inside the arena.",
      12:"Recover the Kyber Signet at the east end of the passage to complete Ilum."
    }[id];
    $("brief").textContent=(brief||"Break supply containers for bacta and Galactic Credits. "+rescue).trim();
  }
  $("objective").textContent=objective;
  $("sector-task-count").textContent=progress||(!locked&&pending.length?pending.length+" left":"");
  $("sector-rewards").replaceChildren(...pending.map(entry=>sectorTask(entry)));
  $("sector-task-empty").hidden=locked||pending.length>0;
  $("sector-completion").replaceChildren(...completed.map(entry=>sectorTask(entry,true)));
  records.hidden=completed.length===0;
  $("sector-records-title").textContent="Completed ("+completed.length+")";
}
function doctrineLimit(){return Doctrine.slots(profile.journal,profile.inverse===true)}
function updateDoctrineButton(){
  const owned=Doctrine.selectable(profile),button=$("doctrine-button");
  button.hidden=!owned.length||Coop.guest;
  if(button.hidden)return;
  const chosen=Doctrine.chosen(profile,profile.inverse===true),limit=doctrineLimit();
  const names=chosen.map(id=>Doctrine.byId.get(id)?.name).filter(Boolean);
  $("doctrine-button-label").textContent=names.length?names.join(" · "):"Choose doctrine";
  $("doctrine-button-count").textContent=chosen.length+" / "+limit;
}
function doctrineCards(){
  const chosen=new Set(Doctrine.chosen(profile,profile.inverse===true)),limit=doctrineLimit();
  $("doctrine-picker-hint").textContent="Carry up to "+limit+" into this mission"+(profile.inverse===true?" · Inverse adds an extra slot":"")+". A new pick at the limit replaces the oldest.";
  const list=$("doctrine-picker-list"),cards=Doctrine.selectable(profile);
  list.replaceChildren(...cards.map(d=>{
    const card=document.createElement("button");
    card.type="button";card.className="doctrine-card";card.setAttribute("aria-pressed",String(chosen.has(d.id)));
    const body=document.createElement("div");
    const tag=document.createElement("span");tag.className="doctrine-tag";tag.textContent=d.subtitle;
    const name=document.createElement("strong");name.textContent=d.name;
    const text=document.createElement("span");text.textContent=d.text;
    body.append(tag,name,text);card.append(DoctrineArt.icon(d.id,64),body);
    card.onclick=()=>{
      profile.doctrines=Doctrine.toggleSelection(profile,d.id,profile.inverse===true);
      const set=new Set(profile.doctrines);Campaign.saveProfile(profile);
      for(const [i,button] of [...list.children].entries())button.setAttribute("aria-pressed",String(set.has(cards[i].id)));
      updateDoctrineButton();
    };
    return card;
  }));
}
function openDoctrinePicker(){
  if(!Doctrine.selectable(profile).length)return;
  doctrineCards();
  const picker=$("doctrine-picker"),cards=[...$("doctrine-picker-list").children];picker.hidden=false;document.documentElement.classList.add("doctrine-open");$("menu").inert=true;
  (cards.find(card=>card.getAttribute?.("aria-pressed")==="true")||cards[0]||$("doctrine-picker-close")).focus();
}
function closeDoctrinePicker(){
  $("doctrine-picker").hidden=true;document.documentElement.classList.remove("doctrine-open");$("menu").inert=false;updateDoctrineButton();
  $("doctrine-button").focus();
}
function updateModeSummary(){
  const limit=Galaxy.data.stages[Galaxy.data.stageIDs[sectorPreview??world]]?.mods.TimeLimit||1800;
  const minutes=limit/(profile.fast?120:60)+" min",special={12:"recover the Signet, Inquisitors from "+minutes,13:"boss duel, no time limit"}[sectorPreview??world];
  const parts=[(profile.fast?"Hurry":"Normal")+" · "+(special||minutes)];
  if(profile.inverse)parts.push("Inverse · 3× credits, enemy HP from 3× and rising, +20% luck, +1 doctrine slot");
  if(profile.endless)parts.push("Endless · stronger enemies each cycle");
  $("mode-summary").textContent=parts.join(" · ");
}
function select(){
  showPlayTime();shop();
  if(Coop.guest||sectorPreview!==null&&Campaign.sectorUnlocked(sectorPreview,profile))sectorPreview=null;
  $("fast-mode").checked=profile.fast;
  $("recall-option").hidden=!(profile.journal.shopHonors?.includes("forceRecall")&&profile.journal.relics.includes(4));
  $("force-recall").checked=profile.recall;
  $("inverse-mode").checked=profile.inverse===true;
  $("endless-mode").checked=profile.endless===true;
  updateDoctrineButton();updateModeSummary();
  const p=pilots[pilot],viewedSector=sectorPreview??world;
  $("target").textContent=worlds[viewedSector][0].toUpperCase();Art.banner($("space"),viewedSector);
  [...$("pilots").children].forEach((b,index)=>{const i=rosterOrder[index];b.tabIndex=i===pilot?0:-1;b.classList.toggle("on",i===pilot);b.setAttribute("aria-pressed",i===pilot)});
  Art.portrait($("title-portrait"),pilot,true);$("title-pilot").textContent=p.name;
  $("new-mission").className=savedMission?"secondary":"primary";
  for(const panel of $("trait").children){
    const hint=Campaign.unlockHint(Number(panel.dataset.id),profile)||"";
    if(panel.lastElementChild.textContent!==hint)panel.lastElementChild.textContent=hint;
  }
  showOperativeIntel(pilot);
  for(const [index,button] of [...$("pilots").children].entries()){
    const id=rosterOrder[index],hint=Campaign.unlockHint(id,profile);
    button.dataset.recruit=String(!!hint&&profile.journal.eligible.includes(id));
    button.classList.toggle("unrecruited",!!hint);
    button.querySelector(".role").textContent=hint?(button.dataset.recruit==="true"?"Recruit · "+Campaign.crewPrice(id)+" CR":"Locked"):pilots[id].role;
  }
  let viewedObjectives;
  for(const button of $("sectors").querySelectorAll(".sector")){
    const id=Number(button.dataset.id),journal=profile.journal;
    const playable=Campaign.sectorUnlocked(id,profile),retired=id===12&&journal.relics.includes(7);
    const viewed=id===viewedSector;
    button.disabled=Coop.guest&&!playable;
    button.classList.toggle("locked",!playable&&!retired);
    button.classList.toggle("on",viewed);
    button.tabIndex=viewed?0:-1;
    button.setAttribute("aria-pressed",String(viewed));
    button.firstChild.getContext("2d").drawImage(Art.orb(id,playable||retired),0,0,48,48);
    const objectives=playable||viewed?Campaign.sectorObjectives(id,profile):null;
    if(viewed)viewedObjectives=objectives;
    const left=objectives?.pending.length||0,relics=playable?objectives.relics:0;
    const done=retired||playable&&left===0;
    const inverseCleared=journal.inverseClears?.includes(id)===true;
    const status=done?"✓ Complete":!playable?"Locked":left+" left";
    button.classList.toggle("all-done",done);
    button.querySelector(".sector-progress").textContent=status+(inverseCleared?" ◈":"");
    button.querySelector(".sector-relic-flag").hidden=!relics;
    button.setAttribute("aria-label",worlds[id][0]+", "+(done?"complete":status)+(inverseCleared?", inverse cleared":"")+(relics?", "+relics+" missing "+(relics===1?"relic":"relics"):""));
  }
  renderSectorIntel(viewedSector,viewedObjectives,sectorPreview!==null);
  const deployable=sectorPreview===null&&Campaign.sectorUnlocked(viewedSector,profile);
  $("launch").disabled=!deployable;
  if(!Coop.guest)$("launch").textContent=deployable?(savedMission?"Start new mission":"Deploy")+" · "+worlds[world][0]:"Select an unlocked sector to deploy";
  $("launch").className=savedMission&&!Coop.guest?"secondary":"primary";
  $("continue").hidden=!savedMission;
  if(Coop.guest)$("continue").hidden=true;
  if(savedMission)$("continue").textContent="Resume "+pilots[savedMission.pilot].name+" · "+worlds[savedMission.world][0]+" · "+missionTime(savedMission.stageTime,savedMission.fast)+(savedMission.fast?" · HURRY":"");
}
rosterOrder.forEach(i=>{const p=pilots[i],b=document.createElement("button");b.className="pilot";b.innerHTML='<canvas aria-hidden="true"></canvas><strong>'+p.name+'</strong><span class="role">'+p.role+'</span>';Art.portrait(b.firstChild,i);b.onclick=()=>{if(Campaign.unlockHint(i,profile)&&!Campaign.recruit(profile,i)){showOperativeIntel(i);return}profile.pilot=pilot=i;Campaign.saveProfile(profile);select();pilotCue(i)};$("pilots").append(b)});
let sectorPreview=null;
sectorGroups.forEach(([name,ids])=>{
  const section=document.createElement("section"),heading=document.createElement("h3"),grid=document.createElement("div");
  section.className="sector-group";
  section.style.setProperty("--sector-count",ids.length);
  heading.id="sector-group-"+name.toLowerCase();heading.textContent=name;
  section.setAttribute("aria-labelledby",heading.id);
  grid.className="sector-group-grid";
  section.append(heading,grid);$("sectors").append(section);
  ids.forEach(id=>{
  const button=document.createElement("button");
  button.className="sector";button.dataset.id=id;
  button.innerHTML='<canvas width="48" height="48" aria-hidden="true"></canvas><span class="sector-relic-flag" aria-hidden="true" hidden>!</span><span class="sectorname">'+worlds[id][0]+'</span><small class="sector-progress"></small>';
  button.onclick=()=>{
    if(Campaign.sectorUnlocked(id,profile)){
      sectorPreview=null;profile.world=world=id;Campaign.saveProfile(profile);
    }else sectorPreview=id;
    select();menuCue();
    if(window.matchMedia("(max-width:959px)").matches&&!button.matches(":focus-visible"))$("mode-chips").scrollIntoView({block:"nearest"});
  };
  grid.append(button);
  });
});
 $("force-recall").onchange=()=>{profile.recall=$("force-recall").checked;Campaign.saveProfile(profile)};
 $("inverse-mode").onchange=()=>{profile.inverse=$("inverse-mode").checked;if(!profile.inverse)profile.doctrines=Doctrine.chosen(profile,false);Campaign.saveProfile(profile);select()};
 $("endless-mode").onchange=()=>{profile.endless=$("endless-mode").checked;Campaign.saveProfile(profile);updateModeSummary()};
$("fast-mode").onchange=()=>{profile.fast=$("fast-mode").checked;Campaign.saveProfile(profile);select()};
$("doctrine-button").onclick=openDoctrinePicker;
$("doctrine-picker-close").onclick=closeDoctrinePicker;
$("doctrine-picker").onclick=e=>{if(e.target===$("doctrine-picker"))closeDoctrinePicker()};
function doctrinePickerKey(e){
  const picker=$("doctrine-picker");
  if(picker.hidden)return;
  const k=menuKey(e);
  if(k==="tab"){
    const items=[...picker.querySelectorAll("button:not(:disabled),#doctrine-picker [href]")].filter(el=>el.getClientRects().length);
    if(!items.length)return;
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    return;
  }
  const dx=k==="arrowright"?1:k==="arrowleft"?-1:0,dy=k==="arrowdown"?1:k==="arrowup"?-1:0;
  if(!dx&&!dy)return;
  e.preventDefault();e.stopPropagation();
  navMove(picker,dx,dy)?.focus();
}
document.addEventListener("keydown",doctrinePickerKey,true);
select();
menuView(!Coop.guest);
if(sound&&profile.music)MenuMusic.start();
function showKeyboardFocus(){
  $("keyboard-focus-hint").hidden=document.hasFocus?.()===true;
}
showKeyboardFocus();
window.addEventListener("focus",showKeyboardFocus);
window.addEventListener("blur",showKeyboardFocus);
function phoneSetup(sector){
  if(!sector&&sectorPreview!==null){sectorPreview=null;select()}
  $("menu").classList.toggle("choose-sector",sector);
  document.querySelector(".briefing").scrollTop=0;
  $("phone-operative").setAttribute("aria-pressed",!sector);
  $("phone-sector").setAttribute("aria-pressed",sector);
}
$("phone-operative").onclick=()=>phoneSetup(false);
$("phone-sector").onclick=()=>phoneSetup(true);
$("next-sector").onclick=()=>{
  phoneSetup(true);
  (Coop.guest?$("launch"):$("sectors").querySelectorAll(".sector")[sectorOrder.indexOf(world)]).focus();
};
function fullscreenActive(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function fullscreenSupported(){
  const root=document.documentElement;
  return !!(root.requestFullscreen||root.webkitRequestFullscreen)&&!!(document.exitFullscreen||document.webkitExitFullscreen);
}
function fullscreenButton(){
  const active=fullscreenActive(),available=fullscreenSupported();
  return '<button class="secondary" data-act="fullscreen" aria-pressed="'+active+'"'+(available?'':' disabled')+'>'+(available?(active?"Exit":"Enter")+' full screen':'Full screen unavailable')+'</button>';
}
function resolutionPicker(){
  return '<label class="pause-resolution" title="Auto adapts to frame rate. Native renders at full resolution. Low saves performance."><span>Resolution</span><select id="pause-resolution">'+RESOLUTION_MODES.map(mode=>'<option value="'+mode+'"'+(mode===resolutionMode?' selected':'')+'>'+RESOLUTION_LABEL[mode]+'</option>').join("")+'</select></label>';
}
function syncFullscreenButton(){
  const button=$("modal").querySelector('[data-act="fullscreen"]');
  if(!button)return;
  const active=fullscreenActive(),available=fullscreenSupported();
  button.disabled=!available;button.setAttribute("aria-pressed",String(active));
  button.textContent=available?(active?"Exit":"Enter")+" full screen":"Full screen unavailable";
}
async function toggleFullscreen(){
  try{
    if(fullscreenActive()){
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      if(exit)await exit.call(document);
    }else{
      const root=document.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
      if(request)await request.call(root,{navigationUI:"hide"});
    }
  }catch{}
  syncFullscreenButton();resize();
}
function start(restored=null){stopInquisitorOutro();
  const restart=!restored&&run?.restartSolo?run:null;
  const settings=restart||profile;
  renderQuality=resolutionMode==="low"?LOW_QUALITY_START:1;renderQualityInitialized=false;renderQualityAvg=0;renderQualityAt=performance.now();if(testing)showLabPanel("");if(!testing&&!restored)world=Campaign.playableSector(world,profile);unlockAudio();MenuMusic.stop();SectorMusic.stop();kitKey="";$("kit").hidden=testing;$("lab").hidden=!testing;run=restored||(testing?new Run(pilot,Galaxy.sectorTheme(world)):new Galaxy.Survivor(pilot,world));if(!restored)run.fast=!testing&&settings.fast;run.merchantPosition=merchantLocation(run,run.survivor&&Campaign.bank().transponder);
  if(!restored&&!testing){
    run.forceRecall=restart?restart.forceRecall:profile.recall&&!$("recall-option").hidden;
    run.missionId=crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
    const account=Campaign.bank();run.equip(account.ranks,account.sealed);
    run.inverse=settings.inverse===true;
    run.endless=settings.endless===true;
    run.setDoctrines(restart?.doctrineSelection??Doctrine.chosen(profile,run.inverse));
  }
  if(!testing){
    const receipt=Campaign.bank().merchant;
    if(restored&&run.merchantVisited)run.merchantClosed=true;
    if(restored&&receipt.mission===run.missionId){
      for(const id of receipt.items||[])if(!run.gear[id])run.gear[id]=1;
      run.refreshStats?.();
    }
    run.draftUnlocks??=[...new Set([...(profile.journal.draftUnlocks||[]),...(restored?.cards||[])])];
    run.vaultUnlocked=run.vaultUnlocked||!!profile.journal.vaultUnlocked;
    run.knownRelics=profile.journal.relics.slice();run.knownDoctrines=profile.journal.doctrines.slice();run.seedFieldUpgrades();
  }
  if(!testing)run.beginRescue(profile.recruits);finished=false;screen="";previous=performance.now();carry=0;stick=null;keys.clear();$("game").hidden=false;$("menu").hidden=true;$("modal").hidden=true;$("zone").textContent=worlds[world][0]+" / "+worlds[world][1];document.activeElement?.blur();menuCue();resize();TerrainArt.prepare(run);previous=performance.now();hud();syncCampaign(true);if(restored)dialog()}
$("launch").onclick=()=>{const old=Campaign.restore();
  if(old){
    const cleared=Campaign.evidence?.(old)?.cleared===true;
    if(!Campaign.settle(old)||!Campaign.clear())return;
    if(typeof queueLeaderboardSubmit==="function")queueLeaderboardSubmit(old,cleared);
    savedMission=null;window.dispatchEvent(new Event("missionchange"));
  }
  start()};
$("continue").onclick=()=>{const mission=Campaign.restore();if(mission){pilot=mission.pilot;world=mission.world;start(mission)}};
function syncCampaign(force=false){
  if(!run||testing||finished||Coop.guest)return;
  let changed=false;
  if(force||run.mode==="won"||run.mode==="lost"||run.t>=(run.nextProgressCheck||0)){
    run.nextProgressCheck=run.t+5;
    changed=Campaign.record(profile,run.missionId,world,Campaign.evidence(run));
    run.vaultUnlocked=run.vaultUnlocked||!!profile.journal.vaultUnlocked;
  }
  for(const camp of [run.rescue,run.secondRescue])if(camp?.state==="rescued"&&!profile.recruits.includes(camp.pilot)){profile.recruits.push(camp.pilot);changed=true}
  if(run.mode==="won"&&!profile.wins.includes(world)){profile.wins.push(world);changed=true}
  if(changed)Campaign.saveProfile(profile);
  if(run.mode==="lost"||run.mode==="won"){
    if(!Campaign.settle(run))return;
    if(!run.leaderboardSubmitted&&typeof queueLeaderboardSubmit==="function")queueLeaderboardSubmit(run)
    finished=true;Campaign.clear(run.missionId);savedMission=Campaign.restore();window.dispatchEvent(new Event("missionchange"));
    if(world===10&&run.eclipseCleared&&run.mode==="won"){Coop.selectNext("planet",12);Coop.redeploy()}
  }
}
const pendingScores=[];
let scoreFlushBusy=false,scoreRetryTimer=0;
function scheduleScoreRetry(){
  if(scoreRetryTimer)return;
  scoreRetryTimer=setTimeout(()=>{scoreRetryTimer=0;flushPendingScores()},3000);
}
function flushPendingScores(){
  if(scoreFlushBusy||!pendingScores.length)return;
  const target=pendingScores[0];
  if(target.leaderboardSubmitted){pendingScores.shift();return flushPendingScores()}
  if(!window.Leaderboard?.submit)return;
  scoreFlushBusy=true;
  let pending;
  try{pending=Promise.resolve(window.Leaderboard.submit(target))}
  catch{pending=Promise.reject()}
  pending.then(ok=>{
    if(ok||target.leaderboardSubmitted||target.partialScore||target.wingmate||Coop.guest||Coop.other()||!target.leaderboardFailed)pendingScores.shift();
    else scheduleScoreRetry();
  },()=>{target.leaderboardFailed=true;scheduleScoreRetry()}).finally(()=>{
    scoreFlushBusy=false;
    if(pendingScores.length&&!scoreRetryTimer&&!pendingScores[0].leaderboardSubmitted)flushPendingScores();
  });
}
function queueLeaderboardSubmit(target,cleared=false){
  if(!target||target.partialScore||target.leaderboardSubmitted||target.wingmate)return;
  if(!window.Leaderboard?.submit)return;
  if(cleared)target.cleared=true;
  if(!pendingScores.includes(target))pendingScores.push(target);
  flushPendingScores();
}
window.addEventListener("online",()=>{
  if(!pendingScores.length||scoreFlushBusy)return;
  if(scoreRetryTimer){clearTimeout(scoreRetryTimer);scoreRetryTimer=0}
  flushPendingScores();
});
function restartPausedMission(){
  if(!run||run.mode!=="paused"||testing||Coop.guest)return;
  syncCampaign(true);
  if(!Campaign.settle(run)||!Campaign.clear(run.missionId))return;
  if(typeof queueLeaderboardSubmit==="function")queueLeaderboardSubmit(run,Campaign.evidence?.(run)?.cleared===true);
  if(run.survivor&&!run.wingmate)run.restartSolo=true;
  savedMission=Campaign.restore();window.dispatchEvent(new Event("missionchange"));Coop.redeploy();
}
function checkpointMission(){
  if(testing||Coop.guest||!["choice","paused"].includes(run.mode)||!run.missionId)return;
  const draft=JSON.stringify([run.cards,run.redrawsLeft,run.levelRerolls,run.redraws,run.banishes,run.skips,[...run.banned]]);
  if(run.mode==="choice"&&savedMission?.missionId===run.missionId&&savedMission.level===run.level&&savedMission.draft===draft)return;
  if(Campaign.checkpoint(run)){
    savedMission={missionId:run.missionId,pilot,world,level:run.level,stageTime:run.stageTime,fast:run.fast,draft};
    window.dispatchEvent(new Event("missionchange"));
  }
}
window.addEventListener("pagehide",()=>{CombatAudio.syncLightning(audio,false);CombatAudio.syncSabers(audio);trackPlayTime(false);SectorMusic.stop();syncCampaign(true)});
document.addEventListener("visibilitychange",()=>{previous=performance.now();carry=0;if(document.hidden){CombatAudio.syncLightning(audio,false);CombatAudio.syncSabers(audio);trackPlayTime(false);SectorMusic.pause();syncCampaign(true)}else restorePhone()});
function home(){stopInquisitorOutro();pauseMapObserver?.disconnect();if(run?.merchantVisited)run.merchantClosed=true;Coop.disconnect();CombatAudio.syncLightning(audio,false);CombatAudio.syncSabers(audio);setSeismicQuiet(false);trackPlayTime(false);SectorMusic.stop();syncCampaign(true);pilot=profile.pilot;world=profile.world=Campaign.playableSector(profile.world,profile);choiceRun=null;testing=false;$("lab").hidden=true;run=null;frozenDraft=null;stick=null;$("game").hidden=true;$("menu").hidden=false;$("modal").hidden=true;select();menuView(false);if(sound&&profile.music)MenuMusic.start()}
function pause(){if(Coop.watchedReward())return;if(run&&["lost","won"].includes(run.mode))return;if(Coop.guest){Coop.leave();return}if(!run||showingChest())return;if(run.mode==="play")run.mode="paused";else if(run.mode==="paused"){if(run.merchantVisited)run.merchantClosed=true;run.mode="play";previous=performance.now();carry=0}else return;keys.clear();stick=null;SectorMusic.pause();syncCampaign(true);if(run.mode==="paused")checkpointMission();dialog()}
$("pause").onclick=pause;
function missionTime(stage,fast=run.fast){return timer(stage/(fast?2:1))}
function timer(t){return String(Math.floor(t/60)).padStart(2,"0")+":"+String(Math.floor(t)%60).padStart(2,"0")}
function waveHint(){
  if(run.world===6&&!run.maulDefeated)return "Challenge Maul in the eastern generator.";
  if(run.world===13)return "Defeat the Son at the altar.";
  if(run.world===12)return "Follow the passage east and recover the Kyber Signet.";
  const limit=run.stage.mods.TimeLimit,base=run.endless?(Number.isFinite(run.cycleStart)?run.cycleStart:(run.cycle-1)*limit):0,time=run.stageTime-base;
  if(time>=limit)return run.reaperTime?"Sector cleared · Imperial Inquisitors inbound.":run.testamentSpawned?"Defeat the Testament Keeper and take the Imperial testament.":"Defeat the remaining boss.";
  return "Next wave at "+missionTime(base+Math.min(limit,(Math.floor(time/60)+1)*60))+".";
}
let lastVitals="";
function hudLabel(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
function hud(){
  const limit=Galaxy.data.stages[Galaxy.data.stageIDs[world]].mods.TimeLimit;
  const cycle=run.endless?(run.cycle||1)-1:0,shown=run.endless?run.stageTime-(Number.isFinite(run.cycleStart)?run.cycleStart:(run.cycle-1)*limit):run.stageTime;
  hudLabel("clock",testing?"Test Run":missionTime(shown)+" / "+missionTime(limit)+(run.fast?" · HURRY":"")+(cycle?" · CYCLE "+(cycle+1):""));
  const waveTime=Math.min(shown,limit-1);
  if(!testing)hudLabel("zone",worlds[world][0]+" / "+(world===6&&run.boss?"Duel of the Fates":run.boss?"Boss engagement":run.survivor?"Wave "+(Math.min(29,Math.floor(waveTime/60))+1):Galaxy.sectorPhases[Galaxy.sectorTheme(world)][run.phaseIndex].name));
  const choosing=run.mode==="choice",xp=choosing?run.levelGoal:run.xp,goal=choosing?run.levelGoal:run.need;
  const health=Math.ceil(run.hp),critical=run.hp<=run.maxHp*.3,recent=run.t-run.lastPickup<.85;
  const levelGlow=choosing||run.t-run.levelAt<.65,practiceXP=run.training&&!run.previewXP;
  const vitalsKey=[health,run.maxHp,run.level,Math.floor(xp*100),goal,critical,recent,levelGlow,choosing,practiceXP,run.kills,Math.floor(run.credits),Number(run.pickupXP.toFixed(2))].join("|");
  if(vitalsKey!==lastVitals){
    lastVitals=vitalsKey;
    $("hud").classList.toggle("level-choice",choosing);
    hudLabel("condition",run.kills+" KILLS");
    hudLabel("run-credits",Math.floor(run.credits).toLocaleString()+" CR");
    hudLabel("hp-count",health+" / "+run.maxHp);hudLabel("hp-state",critical?"LOW HP":"HEALTH");$("vitals").classList.toggle("critical",critical);
    hudLabel("lvl","LEVEL "+run.level);hudLabel("xp-count",practiceXP?Number(xp.toFixed(2))+" XP collected":Number(xp.toFixed(2))+" / "+goal+" XP");
    hudLabel("xp-gain",levelGlow?"LEVEL UP":recent?"+"+Number(run.pickupXP.toFixed(2))+" XP":"");
    $("xp-track").classList.toggle("charging",recent);$("xp-track").classList.toggle("full",choosing);
    $("health").style.width=100*run.hp/run.maxHp+"%";$("xp").style.width=Math.min(100,100*xp/(goal||1))+"%";
    for(const [id,value,max] of [["hp-track",health,run.maxHp],["xp-track",Math.min(goal,Math.floor(xp)),goal]]){
      const track=$(id);track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",max);track.setAttribute("aria-valuenow",value);
    }
  }
  const signature=Object.entries(run.gear).join("|");
  if(signature!==kitKey){
    kitKey=signature;
    $("kit").innerHTML=loadout();
  }

  const phase=Galaxy.sectorPhases[Galaxy.sectorTheme(world)][run.phaseIndex];
  hudLabel("alert",testing?"":run.t<(run.messageUntil||0)?run.notice:run.t<4?"Collect kyber crystals to level up":!run.survivor&&run.stageTime-run.phaseAt(run.phaseIndex)<4?phase.name:"");
}
let choiceReadyAt=0,choiceRun=null,choiceLevel=0,banishMode=false;
function pauseIconLabel(text){
  return String(text).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
function pauseGearEffect(id,evolved=false){
  if(!run.survivor)return gear[id][1];
  const evolution={choke:"Red lightning continuously orbits you and damages enemies it passes through.",stasisBeam:"A rotating ray freezes enemies. Each cycle also sends out a wave that cuts enemy health in half.",goldWing:Galaxy.equipmentText.airWing,redWing:Galaxy.equipmentText.airWing};
  return (evolved&&evolution[id])||Galaxy.equipmentText[id]||Galaxy.describe(Galaxy.sheet(id)?.[0]||{})||gear[id][1];
}
function pauseIconAttrs(label,effect){
  return ' type="button" aria-label="'+pauseIconLabel(label)+'" aria-description="'+pauseIconLabel(effect)+'" data-pause-tip';
}
function loadout(paused=false){
  const entries=Object.entries(run.gear);
  return '<div class="loadout" role="group" aria-label="Current loadout">'+[true,false].map(weapon=>{
    const items=entries.filter(([id])=>Boolean(Galaxy.partners[id])===weapon&&run.fieldRank(id)>0);
    const label=weapon?"Weapons":"Upgrades";
    const slots=Array.from({length:Math.max(items.length,(run.survivor?6:Galaxy.slotLimit))},(_,i)=>{
      if(!items[i])return '<span class="loadslot vacant" role="img" aria-label="Empty '+(weapon?'weapon':'upgrade')+' slot">·</span>';
      const [id,rank]=items[i],evolved=weapon&&(run.survivor?Galaxy.evolvedWeapon(id,rank):rank===7),name=gear[id][evolved&&(!run.survivor||rank===9)?3:0];
      const detail=name+' · '+(evolved?'Evolved':'Rank '+rank);
      const contents=powerIcon(id,evolved)+'<b class="loadrank">'+(evolved?'★':rank)+'</b><span class="loadname">'+name+'</span>';
      const classes=' class="loadslot filled '+(run.lastUpgrade===id?"upgraded":"")+'"';
      if(paused)return '<button'+classes+pauseIconAttrs(detail,pauseGearEffect(id,evolved))+'>'+contents+'</button>';
      return '<span'+classes+' role="img" aria-label="'+detail+'" title="'+detail+'">'+contents+'</span>';
    }).join("");
    return '<div class="loadrow" style="--slots:'+Math.max(items.length,(run.survivor?6:Galaxy.slotLimit))+'" role="group" aria-label="'+label+'"><span class="loadlabel">'+label+'<small>'+run.slotCount(weapon)+' / '+(run.survivor?6:Galaxy.slotLimit)+(!weapon&&run.landmark.partner?' + bonus':'')+'</small></span>'+slots+'</div>';
  }).join("")+'</div>';
}
function characterStats(kind="pause"){
  const stats=run.stats||{};
  const number=n=>Number((Number(n)||0).toFixed(2));
  const bonus=n=>{const v=Math.round(((n??1)-1)*100);return (v>0?"+":"")+v+"%"};
  const amount=number(stats.amount??run.extraShots),seam=run.doctrineCopies?.("")||0;
  const starter=seam&&run.doctrineCopies(Galaxy.starter(run.pilot));
  const copies="+"+number(amount+seam)+(starter>seam?" · starter +"+number(amount+starter):"");
  const rows=[
    ["HP",Math.ceil(run.hp)+" / "+Math.ceil(run.maxHp)],
    ["Recovery",number(stats.regen)+" / s"],["Armor",number(stats.armor)],
    ["Move speed",bonus(stats.moveSpeed)],["Damage",bonus(run.might??stats.power)],
    ["Area",bonus(run.size??stats.area)],["Projectile speed",bonus(run.speed??stats.speed)],
    ["Duration",bonus(run.sustain??stats.duration)],["Extra projectiles",copies],
    ["Cooldown",bonus(Math.max(.1,stats.cooldown??1))],["Pickup range",number(150/.825*.30*(1+(stats.magnet||0)))],
    ["XP gain",bonus(stats.growth)],["Credit gain",bonus(stats.greed)],
    ["Luck",bonus(stats.luck)],["Enemy strength",bonus(stats.curse)],
    ["Revives left",Math.max(0,(stats.revivals||0)-(run.revived||0))],
    ["Re-rolls left",run.redrawsLeft||0],["Skips left",run.skips||0],["Banishes left",run.banishes||0]
  ];
  const title=(kind==="upgrade"?pilots[run.pilot].name+" · ":"")+"Current stats";
  return '<section class="'+kind+'-stats" aria-labelledby="'+kind+'-stats-title"><h3 id="'+kind+'-stats-title">'+title+'</h3><dl>'+rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join("")+'</dl></section>';
}
function pauseLoadout(){
  return '<section class="pause-loadout" data-nav-region aria-label="Equipped weapons and passives">'+loadout(true)+'</section>';
}
function recipe(k){
  if(run.survivor){
    if(["darts","flechettes"].includes(k))return "Rank VI + chest → "+gear[k][3];
    if(k==="plasmaDarts")return "Final form · maximum rank VI";
    if(k==="stasisBeam")return gear[k][3]+" · Rank VII + "+Galaxy.recipe(k).map(p=>gear[p][0]+" IX").join(" + ");
    if(Galaxy.data.weaponIDs[k]&&!Galaxy.sheet(k)[0].evoInto)return "Final form · maximum rank "+Galaxy.sheet(k).length;
    if(Galaxy.data.weaponIDs[k])return gear[k][3]+" · Rank VIII + "+Galaxy.recipe(k).map(p=>gear[p][p==="saber"?3:0]+(Galaxy.data.weaponIDs[p]&&p!=="saber"?" VIII":"")).join(" + ");
    return Object.keys(Galaxy.data.weaponIDs).filter(w=>Galaxy.recipe(w).includes(k)).map(w=>gear[w][0]+" → "+gear[w][3]).join(" · ");
  }
  if(Galaxy.partners[k]){
    const matched=Galaxy.partners[k].find(p=>run.gear[p]);
    if(matched)return gear[k][3]+" · Paired with "+gear[matched][0];
    const available=Galaxy.partners[k].filter(p=>!run.banned.has(p));
    if(!available.length)return gear[k][3]+" · All partners banished";
    if(run.slotCount(false)>=(run.survivor?6:Galaxy.slotLimit))return gear[k][3]+" · Missing "+available.map(p=>gear[p][0]).join(" or ")+(run.landmark.partner?"":" · Guarded partner at "+(world===6?"palace cache west of generator":Galaxy.landmarks[world].name));
    return gear[k][3]+" · Needs "+available.map(p=>gear[p][0]).join(" or ");
  }
  const links=Object.keys(Galaxy.partners).filter(w=>Galaxy.partners[w].includes(k));
  const held=links.filter(w=>run.gear[w]&&run.gear[w]<7);
  let warning="";
  if(!run.fieldRank(k)&&run.slotCount(false)===(run.survivor?6:Galaxy.slotLimit)-1){
    const stranded=Object.keys(run.gear).filter(w=>Galaxy.partners[w]&&run.gear[w]<7&&!run.banned.has(w)&&!links.includes(w)&&!Galaxy.partners[w].some(p=>run.gear[p]));
    warning="Final passive slot"+(stranded.length?" · Leaves unpaired: "+stranded.map(w=>gear[w][0]).join(", "):"")+" · ";
  }
  return warning+(held.length?held:links).map(w=>gear[w][0]+" → "+gear[w][3]).join(" · ");
}
function drawChoiceMenu(){
  screen="";dialog();
  if(run.mode!=="play"){hud();return}
  previous=performance.now();carry=0;
  run.shake=0;
}
function pickCard(i){
  if(choiceLocked()||!run.cards[i])return;
  if(banishMode){run.draftAction("banish",run.cards[i]);choiceReadyAt=performance.now()+350;banishMode=false}
  else if(Coop.guest){Coop.pick(i);return}
  else run.choose(i);
  drawChoiceMenu();
}
function choiceLocked(){return run?.mode==="choice"&&performance.now()<choiceReadyAt}
function showingChest(){return run?.chestReveals?.length>0&&!["paused","won","lost"].includes(run.mode)}
function chestFlyby(tier){
  const colors=["#79e8ff","#ffb769","#ff8197","#b5ff96","#c6a0ff"];
  const beams=Array.from({length:10+tier*3},(_,i)=>{
    const angle=-166+(i*137%150),delay=.4+(i%7)*.095+Math.floor(i/7)*.28;
    return `<g transform="translate(220 128) rotate(${angle})"><g class="chest-laser" style="--delay:${delay}s" stroke-linecap="round"><path d="M0 0h34" stroke="${colors[i%5]}" stroke-width="5"/><path d="M7 0h25" stroke="white" stroke-width="1.5"/></g></g>`;
  }).join("");
  const lanes=[-155,-28,-105,-61,-171,-13,-128];
  const racers=lanes.slice(0,tier+2).map((angle,i)=>
    `<g transform="translate(220 128) rotate(${angle})"><g class="chest-racer" style="--delay:${.56+i*.14}s;color:${colors[i%5]}"><use href="#chest-pod"/></g></g>`
  ).join("");
  return `<svg class="chest-stage" viewBox="0 0 440 170" aria-hidden="true"><defs>
    <radialGradient id="chest-light"><stop stop-color="var(--metal)" stop-opacity=".6"/><stop offset="1" stop-color="var(--metal)" stop-opacity="0"/></radialGradient>
    <g id="chest-pod" stroke-linejoin="round">
      <path d="M-15 0 5-7M-15 0 5 7" fill="none" stroke="#b8c5cd" stroke-width="1.5"/>
      <path d="m6-6-3 4 5 2-5 3 4 3" fill="none" stroke="#9adbff" stroke-width="2"/>
      <path d="m0-10-17 2 17 2m0 9-17 3 17 1" fill="#81e4ff"/>
      <path d="m-2-12 14 1 8 4-8 2-14-1zm0 14 14 1 8 4-8 2-14-1z" fill="currentColor" stroke="#172331" stroke-width="1.4"/>
      <path d="m1-10 11 1m-11 14 11 1" stroke="white" stroke-width="1.6"/>
      <path d="m-23-2 6-3 9 4-3 4-11 1z" fill="currentColor" stroke="#172331"/><path d="m-18-2 4-1 3 2-6 1z" fill="#263b4d"/>
    </g></defs>
    <ellipse cx="220" cy="132" rx="112" ry="54" fill="url(#chest-light)" class="chest-aura"/>
    <ellipse cx="220" cy="159" rx="52" ry="5" fill="#070e15"/>
    <g class="vault-lid"><path d="m180 124 5-15h70l5 15-5 4h-70z" fill="#344955" stroke="var(--metal)" stroke-width="2"/><path d="M191 114h58" stroke="#94a6ae" stroke-width="2"/></g>
    ${beams}${racers}
    <path d="m180 126 8-5h64l8 5-5 29-6 4h-58l-7-5z" fill="#253541" stroke="var(--metal)" stroke-width="2"/>
    <path d="M184 128h72" stroke="#fff0c4" stroke-width="3"/><path d="m193 131 2 22h8l-1-22m35 0-1 22h8l2-22" fill="var(--metal)"/>
    <path d="M211 132h18v10l-9 5-9-5z" fill="#0d1d28"/><path d="M215 137h10" stroke="var(--metal)" stroke-width="3"/>
  </svg>`;
}
function closeChest(){
  if(!showingChest()||!$("modal").querySelector('[data-act="close-chest"]:enabled'))return;
  if(Coop.guest){Coop.chest();return}
  run.chestReveals.shift();screen="";syncCampaign(true);dialog();
}
function missionResults(){
  const mate=Coop.other(),p1=Coop.guest?mate?.pilot:run.pilot,p2=Coop.guest?run.pilot:mate?.pilot;
  const card=run.scorecard||{},ids=new Set(["P1/"+p1,...(p2===undefined?[]:["P2/"+p2]),...Object.keys(card)]);
  const number=n=>Math.round(n||0).toLocaleString();
  const coop=p2!==undefined||Object.keys(card).some(id=>id.startsWith("P2/"));
  const rows=[],breakdown=[];
  for(const id of ids){
    const [slot,operative]=id.split("/"),field=id==="field";
    if(!field&&(!["P1","P2","ally"].includes(slot)||!pilots[operative]))continue;
    const name=field?"Battlefield":(slot==="ally"?"Rescue · ":coop?slot+" · ":"")+pilots[operative].name;
    const row=card[id]||{};
    rows.push('<tr><th scope="row">'+name+'</th><td>'+number(row.kills)+'</td><td>'+number(row.damage*10)+'</td><td>'+number(row.bosses)+'</td>'+(coop?'<td>'+number(row.revives)+'</td>':'')+'</tr>');
    const weapons=Object.entries(row.weapons||{}).sort((a,b)=>b[1]-a[1]);
    if(weapons.length&&!field)breakdown.push('<section class="weapon-results"><strong>'+name+' · weapon damage</strong><dl>'+weapons.map(([id,dmg])=>'<div><dt>'+(gear[id]?.[0]||Galaxy.rareSupplies[id]||(id==="flame"?"Flamethrower":typeof Doctrine!=="undefined"?Doctrine.byId?.get(id)?.name:null)||"Other")+'</dt><dd>'+number(dmg*10)+'</dd></div>').join("")+'</dl></section>');
  }
  const score=typeof Leaderboard!=="undefined"&&Leaderboard.score?Leaderboard.score(run):0;
  const stats=[["Score",number(score)],["Time survived",missionTime(run.stageTime)],["Level",number(run.level)],[coop?"Team kills":"Kills",number(run.kills)],["Galactic Credits",number(Coop.guest?run.missionCredits:Math.floor(run.credits))]];
  return '<section class="mission-results"><dl class="result-totals">'+stats.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join("")+'</dl><table><thead><tr><th>Operative</th><th>Kills</th><th>Damage</th><th>Bosses¹</th>'+(coop?'<th>Revives</th>':'')+'</tr></thead><tbody>'+rows.join("")+'</tbody></table><small>¹ Includes minibosses.</small>'+breakdown.join("")+(run.partialScore?'<small>Combat breakdown starts when this older save was resumed.</small>':'')+'</section>';
}
function redeployOptions(){
  const next=Coop.nextCrew();
  const buttons=(key,ids,selected,name)=>ids.map(id=>'<button class="secondary" data-next="'+key+'" data-id="'+id+'" aria-pressed="'+(id===selected)+'">'+name(id)+'</button>').join("");
  const planets=Coop.guest?'':'<fieldset><legend>Next planet</legend>'+buttons("planet",sectorOrder.filter(i=>Campaign.sectorUnlocked(i,profile)),next.planet,i=>worlds[i][0])+'</fieldset>';
  return '<section class="redeploy-options">'+planets+'<fieldset><legend>Your operative</legend>'+buttons("pilot",rosterOrder.filter(i=>!Campaign.unlockHint(i,profile)),next.pilot,i=>pilots[i].name)+'</fieldset><small data-next-crew></small></section>';
}
function refreshRedeploy(){
  const summary=$("modal").querySelector("[data-next-crew]");
  if(!summary)return;
  const next=Coop.nextCrew();
  const description=(Coop.guest?"Host controls redeployment. ":"")+(pilots[next.wing]?"Wingmate: "+pilots[next.wing].name:"");
  if(summary.textContent!==description)summary.textContent=description;

}
function dialog(){
  if(!run)return;
  if(inquisitorHold()){$("modal").hidden=true;$("hud").inert=true;return}
  const watched=Coop.watchedReward();
  const mode=watched?(watched.prizes?"chest":"choice"):showingChest()?"chest":run.mode;
  const dialogKey=watched?JSON.stringify(watched):mode;
  trackPlayTime(mode==="play"&&!document.hidden);
  const rewardTime=watched?0:Coop.rewardSeconds();
  const countdown=rewardTime?(mode==="chest"?"Auto-continue":"Auto-pick first upgrade")+" in "+rewardTime+"s":"";
  if(screen===dialogKey){
    if(mode==="won"||mode==="lost")refreshRedeploy();
    const clock=$("reward-countdown");
    if(clock&&clock.textContent!==countdown)clock.textContent=countdown;
    return;
  }
  screen=dialogKey;
  pauseMapObserver?.disconnect();
  const modal=$("modal");modal.hidden=mode==="play";$("hud").inert=!modal.hidden;
  if(testing){
    $("lab").hidden=mode!=="play";
    for(const control of $("lab").querySelectorAll("button,select"))control.disabled=mode!=="play";
  }
  if(mode!=="choice")banishMode=false;
  if(mode==="play")return;
  let title,body,tag,buttons="";
  if(mode==="chest"){
    const prizes=watched?.prizes||run.chestReveals[0];
    keys.clear();stick=null;carry=0;syncCampaign(true);
    tag="SUPPLY RECOVERY";title=prizes[0]?.bonusPartner?"Evolution partner recovered":"Upgrade chest";body=prizes[0]?.bonusPartner?"Equipped in a bonus passive slot.":"";
    buttons='<div class="chest-reveal" data-tier="'+prizes.length+'">'+chestFlyby(prizes.length)+'<ul>'+prizes.map(({id,rank,credits,airWingRank},i)=>{
      const evolved=run.survivor?Galaxy.evolvedWeapon(id,rank):!!Galaxy.partners[id]&&rank===7,label=gear[id]?.[evolved&&(!run.survivor||rank===9)?3:0]||(id==="heal"?"Bacta recovered":"+"+Number((credits||0).toFixed(2))+" Galactic Credits");
      return '<li style="--i:'+i+'">'+(gear[id]?powerIcon(id,evolved):'<b aria-hidden="true">✦</b>')+'<span>'+label+'</span>'+(gear[id]?'<small>'+(airWingRank?'Rank '+airWingRank:evolved&&(!run.survivor||rank===9||rank===1)?'Evolved':'Rank '+Number(rank))+'</small>':'')+'</li>';
    }).join("")+'</ul>'+(watched?"":'<button class="primary" data-act="close-chest" disabled>Continue</button>')+'</div>';
    if(watched){tag="SPECTATING · "+pilots[watched.pilot].name;body="Your wingmate opened this chest."}
    if(sound)CombatAudio.play(audio,"r2d2-chest",run);
  }else if(watched){
    tag="SPECTATING · LEVEL "+watched.level;
    title=pilots[watched.pilot].name+" is choosing an upgrade";
    const rewards={autoHeal:"Auto-pick Field bacta",autoCredits:"Auto-pick Galactic Credits",heal:"Field bacta",stun:"Ion charge",credits:"Galactic Credits",overcharge:"Weapon overcharge"};
    buttons='<div class="choices">'+watched.cards.map(k=>'<div class="choice">'+powerIcon(gear[k]?k:"luck")+'<span class="copy"><b>'+(gear[k]?.[0]||rewards[k]||"Reward")+'</b><small>'+(gear[k]?.[1]||"")+'</small></span></div>').join("")+'</div>';
    body="";
  }else if(mode==="choice"){
    if(choiceRun!==run||choiceLevel!==run.level){
      choiceReadyAt=performance.now()+350;choiceRun=run;choiceLevel=run.level;
    }
    title=run.signatureDraft?(run.pilot===8?"Choose Vader’s discipline":"Choose Mace’s technique"):"Choose an upgrade";tag="LEVEL UP · "+run.level;body="";
    if(run.cards.includes("overcharge")||run.cards.includes("autoHeal")){title="Choose a level-up reward";body="Your available upgrades are maxed. Choose a reward."}
    if(banishMode){title="Banish an upgrade";body="Choose one card to remove from future level-ups and prevent its evolution this run. You still get to pick an upgrade."}
    buttons='<div class="upgrade-layout"><div class="upgrade-options"><div class="draftmeta"><span>↑ ↓ Move · Enter '+(banishMode?'banish':'select')+'</span></div>';
    buttons+='<div class="choices'+(run.cards.includes("autoHeal")?" fallback-rewards":"")+'">'+run.cards.map((k,i)=>{
      const data=gear[k],lv=run.gear[k]||0,weapon=Boolean(Galaxy.partners[k]);
      const support={autoHeal:["Auto-pick Field bacta","Restore 30 HP. Will auto-pick Field bacta on future reward-only level-ups this mission.","bacta"],autoCredits:["Auto-pick Galactic Credits","Earn 25 Galactic Credits before bonuses. Will auto-pick Galactic Credits on future reward-only level-ups this mission.","luck"],stun:["Ion charge","Stun nearby enemies for 3 seconds. Sector bosses recover after half a second.","arc"],heal:["Field bacta","Restore 40 health.","bacta"],credits:["Galactic Credits","Earn 25 Galactic Credits before bonuses.","luck"],overcharge:["Weapon overcharge","Gain 20% weapon damage for 20 mission seconds. Refreshes on use.","lens"]}[k];
      let detail=Galaxy.ranks[k]?.[lv-1]||data?.[1]||support?.[1];
      if(k==="luck"&&!run.survivor){
        const next=run.nextMiniboss();
        if(next===null)detail+=" All miniboss chests have been rolled.";
        else{
          const percent=rank=>Math.round(run.chestOdds(next,rank).threeOrMore*100)+"%";
          detail+=" Next miniboss: "+percent(lv)+" → "+percent(run.nextRank(k))+" chance of 3+ rewards.";
        }
      }
      const stat={rockets:["Damage per rocket",66,13],staff:["Damage per blade",30,5],sundering:["Damage per blade",24,5],rotors:["Damage per pass",20,5],lightning:["Damage per pulse",15,3],twins:["Damage per blade",17,4],choke:["Damage",50,16],cleave:["Damage",22,10],gauntlet:["Parry damage",15,7],well:["Damage",14,7],echo:["Troopers",0,1],fault:["Damage",22,6],arc:["Damage",17,4],siphon:["Damage",16,2],cryo:["Damage",5,2],emitter:["Size bonus %",0,22],accelerator:["Shot speed bonus %",0,20],stasis:["Duration bonus %",0,25],bacta:["HP per second",0,.7],archive:["XP bonus %",0,15],luck:["Extra crystal chance %",0,12],beacon:["Threat bonus %",0,12],rescue:["Revives",0,1],holocron:["Power bonus %",0,8],prism:["Size bonus %",0,8],seal:["Threat bonus %",0,8],crest:["Bonus max HP",0,8],cipher:["XP bonus %",0,15],ration:["XP bonus %",0,15],badge:["Revival HP bonus %",0,8],magnet:["Pickup radius bonus",0,32],cell:["Cooldown reduction %",0,8],core:["Bonus max HP",0,18],bolt:["Damage",20,5],throw:["Damage",11,5],remote:["Burn tick",6,2],caster:["Damage",16,5],thermal:["Damage",28,8],saber:["Damage",18,6],pulse:["Damage",17,4],lens:["Power bonus %",0,14],boots:["Speed bonus %",0,12],plating:["Damage blocked",0,2],splitter:["Extra shots",0,1]}[k];
      const preview=rank=>k==="sundering"?Number(Galaxy.dividedBladeDamage(rank).toFixed(1)):k==="lightning"?Number(Galaxy.lightningPulseDamage(rank).toFixed(1)):k==="fault"?Number(Galaxy.forcePushDamage(run.pilot,rank).toFixed(1)):Number(((stat[1]+(weapon&&k!=="echo"?Galaxy.combatTier(rank):rank)*stat[2])*(stat[0].toLowerCase().includes("damage")&&weapon?Galaxy.rankPower(rank):1)+Galaxy.startingBladeBonus(run.pilot,k,Galaxy.combatTier(rank))).toFixed(1));
      if(run.survivor)detail=data?run.describeRank(k):k==="heal"?"Restore 30 HP.":support?.[1];
      else if(stat)detail+=" "+(weapon?"Base ":"")+stat[0]+" "+(lv?preview(lv):0)+" → "+preview(run.nextRank(k))+".";
      const union=run.survivor&&lv===9&&(k==="goldWing"||k==="redWing");
      const rank=union?"Rebel Air Wing · Rank "+(run.airWingRank||1)+" → "+run.nextRank(k):data?(weapon?'Weapon':'Passive')+' · '+(lv?'Rank '+lv+' → '+run.nextRank(k):'New · rank '+run.nextRank(k)):'Level-up reward';
      return '<button class="choice" data-card="'+i+'">'+powerIcon(support?.[2]||k)+'<span class="copy"><small>'+rank+'</small><b>'+(union?data[3]:data?.[0]||support?.[0])+'</b><small>'+detail+'</small>'+(data&&!union?'<small class="combo">'+recipe(k)+'</small>':'')+'</span></button>';
    }).join("")+'</div><section class="evolutionlog draft-loadout"><strong>Your loadout</strong>'+loadout()+'</section>';
    if(banishMode)buttons+='<div class="drafttools"><button data-act="cancel-banish">Cancel banish</button></div>';
    else if((!Coop.guest||run.survivor)&&!run.signatureDraft&&!run.cards.includes("overcharge")&&!run.cards.includes("autoHeal")){
      const uses=n=>n+(n===1?" use left":" uses left"),redrawInfo=run.survivor?uses(run.redrawsLeft):run.redrawCost+" CR";
      buttons+='<div class="drafttools"><button data-act="redraw" '+(!run.canRedraw||(!run.survivor&&run.credits<run.redrawCost)?'disabled':'')+'><b>Re-roll</b><small>'+redrawInfo+'</small></button>';
      if(!Coop.guest)buttons+=
        '<button data-act="banish-mode" '+(!run.banishes||!run.cards.some(k=>gear[k])?'disabled':'')+'><b>Banish</b><small>Remove a card this run</small><small>'+uses(run.banishes)+'</small></button>'+
        '<button data-act="skip" '+(!run.skips?'disabled':'')+'><b>Skip</b><small>No upgrade, 20% XP toward next level</small><small>'+uses(run.skips)+'</small></button>';
      buttons+='</div>';
    }
    buttons+='</div>'+characterStats("upgrade")+'</div>';
  }else if(mode==="paused"){
    const vendor=Campaign.bank(),merchant=Campaign.merchantOpen(run,vendor);
    title=merchant?"Merchant":"Mission paused";tag=merchant?worlds[world][0]+" · TRADE":worlds[world][0]+" · "+pilots[run.pilot].name+" · Lv "+run.level+" · "+missionTime(run.stageTime);
    body=merchant?vendor.credits.toLocaleString()+" CR available · Resuming ends this visit.":"";
    const controls=run.survivor?"Move with WASD, arrow keys, either stick, or drag on mobile. Collect crystals from fallen enemies. Break supply containers for health and credits.":"Move with WASD, arrow keys, either controller stick, or drag anywhere on the battlefield. Weapons fire automatically. Walk into striped containers or hit them with a weapon to collect supplies. "+Galaxy.sectors[world].site+" block movement. "+["Loose dunes slow movement.","Packed ice speeds movement.","Fern beds slow movement.","Shale beds slow movement.","Hot slag slows and damages you.","Use the catwalks to cross the reactor shafts.","The blue diamond marks the generator arena."][world];
    let extras="",purchaseButtons="",coop="",details="",pausedBody="";
    if(!testing&&!Coop.guest){
      if(merchant){
        for(const id of ["disc","booma"])if(!run.gear[id])purchaseButtons+='<button class="secondary" data-act="merchant" data-weapon="'+id+'" '+(vendor.credits<1000||run.slotCount(true)>=6||run.banned.has(id)?"disabled":"")+'>Buy '+gear[id][0]+' · 1,000 CR</button>';
      }
      if(world===10&&merchant&&!vendor.transponder)purchaseButtons+='<button class="secondary" data-act="transponder" '+(vendor.credits<10000?"disabled":"")+'>Buy merchant transponder · 10,000 CR</button>';
      if(purchaseButtons)extras='<div class="pause-extras actions">'+purchaseButtons+'</div>';
      coop='<fieldset class="pause-group"><legend>Co-op</legend><div class="actions coop-actions"><button class="secondary" data-act="visibility">'+(profile.publicGame?"Public game · Make private":"Private game · Make public")+'</button>'+(Coop.other()?'':'<button class="secondary" data-act="invite">Invite player</button>')+'</div></fieldset>';
      const next=Galaxy.sectorPhases[Galaxy.sectorTheme(world)][run.phaseIndex+1];
      pausedBody=run.survivor?waveHint():(world===6&&!run.boss?"Challenge Maul in the eastern generator whenever you’re ready.":run.boss?"Defeat all remaining bosses and minibosses to secure the sector.":next&&Number.isFinite(run.phaseAt(run.phaseIndex+1))?"Next wave at "+missionTime(run.phaseAt(run.phaseIndex+1))+" · "+next.name+".":"Final boss at "+missionTime(Galaxy.data.stages[Galaxy.data.stageIDs[world]].mods.TimeLimit)+".");
      const entries=Object.keys(run.gear).filter(k=>Galaxy.partners[k]);
      details+='<section class="evolutionlog pause-recipes"><strong>Weapon evolutions</strong>'+entries.map(k=>{
        const pair=Galaxy.partners[k].some(p=>run.gear[p]),rank=run.gear[k];
        const state=run.survivor?(rank===9?"Evolved":(Galaxy.evolvedWeapon(k,rank)?"Evolved · ":"")+"Rank "+rank+" / "+Galaxy.sheet(k).length):rank===7?'Evolved':rank===6&&pair&&!run.banned.has(k)?(run.stageTime>=480?'Ready · open an elite chest':'Ready at '+missionTime(480)):'Rank '+rank+' / 6';
        return '<p><b>'+gear[k][0]+' · '+state+'</b><br>'+recipe(k)+'</p>';
      }).join("")+'</section>';
    }
    details+='<section class="evolutionlog"><strong>Controls and terrain</strong><p>'+controls+'</p></section>';
    const map='<section class="pause-map" data-nav-region aria-labelledby="pause-map-title"><div class="pause-map-head"><h3 id="pause-map-title">Sector overview</h3><button class="secondary" data-act="map-range" aria-pressed="false">Zoom in</button></div><canvas id="pause-map-canvas" role="img" aria-label="Sector overview of live objectives" aria-describedby="pause-map-desc"></canvas><p class="sr-only" id="pause-map-desc"></p><ul class="pause-map-legend" id="pause-map-legend" aria-label="Map legend"></ul><div class="pause-pickup-key" id="pause-pickup-key" role="group" aria-label="Pickup key" hidden></div></section>';
    const primary='<div class="pause-primary"><button class="primary" data-act="resume">Resume mission</button>'+fullscreenButton()+'<div class="pause-audio" role="group" aria-label="Audio"><button class="secondary" data-act="audio" aria-pressed="'+sound+'">Sound '+(sound?"on":"off")+'</button><button class="secondary" data-act="music" aria-pressed="'+profile.music+'">Music '+(profile.music?"on":"off")+'</button></div>'+resolutionPicker()+'<details class="pause-more"><summary aria-controls="pause-detail-sheet">Mission details</summary></details></div>';
    const secondary='<div class="pause-secondary" role="group" aria-label="Mission actions">'+coop+(testing?'':'<button class="secondary" data-act="restart-pause">Restart mission</button>')+'<button class="secondary" data-act="home">Return to briefing</button></div>';
    buttons='<div class="pause-layout">'+pauseLoadout()+map+characterStats()+'<section class="pause-detail-sheet" id="pause-detail-sheet" aria-label="Mission details" tabindex="0" data-scroll>'+(pausedBody?'<p>'+pausedBody+'</p>':'')+details+'</section><div class="pause-controls" data-nav-region>'+primary+extras+secondary+'</div></div>';
    if(Coop.guest){
      body="The host paused the mission.";
      buttons='<div class="pause-layout">'+pauseLoadout()+map+characterStats()+'<div class="pause-controls"><div class="pause-primary">'+fullscreenButton()+'</div><div class="pause-secondary"><button class="secondary" data-act="home">Leave mission</button></div></div></div>';
    }
    buttons+='<div class="pause-icon-tooltip" id="pause-icon-tooltip" aria-hidden="true" hidden></div>';
  }else{
    syncCampaign(true);
    title=mode==="won"?"MISSION COMPLETE":"MISSION FAILED";
    tag=worlds[world][0].toUpperCase()+" / "+(mode==="won"?"VICTORY":"DEFEAT");
    body=mode==="won"?(run.endless&&run.cycle>1?"Sector secured at "+missionTime(run.stageTime)+" · "+run.cycle+" cycles.":run.inquisitorCaught?"The Inquisitor caught you after "+missionTime(run.stageTime)+". Sector secured.":"Sector secured at "+missionTime(run.stageTime)+"."):"Operative down after "+missionTime(run.stageTime)+"."+(run.reaperTime||run.testamentSpawned?" "+waveHint():"");
    buttons='<div class="actions"><button class="primary" data-act="restart">Redeploy</button><button class="secondary" data-act="home">Return to briefing</button>'+(testing?'':'<button class="secondary" data-act="shop">Upgrade Shop</button>')+'</div>';menuCue();
  }
  if(Coop.guest&&["lost","won"].includes(mode)){
    body="";
    buttons='<div class="actions"><button class="primary" data-act="home">Leave mission</button></div>';
  }
  if(mode==="won"||mode==="lost")buttons='<div class="result-scroll">'+missionResults()+(testing?"":redeployOptions())+'</div>'+buttons;
  const result=mode==="won"||mode==="lost";
  const resultHeading=result?'<section class="result-hero '+(mode==="won"?"secured":"failed")+'"><span class="result-mark" aria-hidden="true">'+(mode==="won"?"✓":"×")+'</span><div class="overline">'+tag+'</div><h2 id="dialog-title">'+title+'</h2>'+(body?'<p>'+body+'</p>':'')+'</section>':'<div class="overline">'+tag+(!watched&&(mode==="choice"||mode==="chest")&&Coop.other()?' <span id="reward-countdown">'+countdown+'</span>':'')+'</div><h2 id="dialog-title">'+title+'</h2>'+(body?'<p>'+body+'</p>':'');
  modal.innerHTML='<div class="dialog mode-'+mode+'" role="dialog" aria-modal="true" aria-labelledby="dialog-title">'+resultHeading+buttons+'</div>';
  if(mode==="won"||mode==="lost")refreshRedeploy();
  if(mode==="paused"){renderPauseOverview();pauseMapObserver?.observe($("pause-map-canvas"))}
  if(watched)return;
  if(mode==="chest"){
    const button=modal.querySelector('[data-act="close-chest"]');
    const animations=modal.querySelector("li:last-child")?.getAnimations()||[];
    Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>{
      if(!button.isConnected)return;
      button.disabled=false;button.focus({preventScroll:true});
    });
    return;
  }
  if(mode==="choice")checkpointMission();
  const focus=banishMode?modal.querySelector('[data-act="cancel-banish"]'):(modal.querySelector('[data-act="resume"],[data-act="restart"]')||modal.querySelector("[data-card],.redeploy-options summary")||modal.querySelector("button:not([data-pause-tip])"));
  focus?.focus({preventScroll:true});
}
$("modal").onchange=e=>{
  if(e.target.closest?.("#pause-resolution"))setResolutionMode(e.target.value);
};
$("modal").onclick=e=>{
  const b=e.target.closest("button");if(b?.dataset.act==="close-chest"){closeChest();return}
  if(b?.hasAttribute("data-pause-tip")){b.focus({preventScroll:true});showPauseIconTip(b);return}
  if(!b||b.disabled||!run||choiceLocked()||(run.mode==="choice"&&e.detail>1))return;
  if(b.dataset.next){
    const key=b.dataset.next,id=Number(b.dataset.id);
    Coop.selectNext(key,id);
    if(key==="pilot")pilotCue(id);
    for(const other of $("modal").querySelectorAll('[data-next="'+key+'"]'))other.setAttribute("aria-pressed",other===b);
    refreshRedeploy();return;
  }
  const action=b.dataset.act;
  if(action==="map-range"){
    const nearby=b.getAttribute("aria-pressed")!=="true";
    b.setAttribute("aria-pressed",String(nearby));b.textContent=nearby?"Zoom out":"Zoom in";renderPauseOverview();
  }else if(b.dataset.card!==undefined)pickCard(Number(b.dataset.card));
  else if(action==="banish-mode"||action==="cancel-banish"){banishMode=action==="banish-mode";drawChoiceMenu()}
  else if(action==="redraw"&&Coop.guest){Coop.redraw();b.disabled=true}
  else if(action==="redraw"||action==="skip"){run.draftAction(action);if(action==="redraw")choiceReadyAt=performance.now()+350;drawChoiceMenu()}
  else if(action==="music"||action==="audio"){
    if(action==="audio")toggleSound();
    else{profile.music=!profile.music;if(!profile.music)MenuMusic.stop();Campaign.saveProfile(profile)}
    const on=action==="audio"?sound:profile.music;
    b.setAttribute("aria-pressed",on);b.textContent=(action==="audio"?"Sound ":"Music ")+(on?"on":"off");
  }
  else if(action==="fullscreen")toggleFullscreen();
  else if(action==="home"&&Coop.guest)Coop.leave();
  else if(action==="visibility"){profile.publicGame=!profile.publicGame;$("public-game").checked=profile.publicGame;Campaign.saveProfile(profile);screen="";dialog();$("modal").querySelector('[data-act="visibility"]').focus()}
  else if(action==="invite")Coop.invite();
  else if(action==="merchant"&&Campaign.merchantWeapon(run,b.dataset.weapon)){run.merchantVisited=true;syncCampaign(true);screen="";dialog()}
  else if(action==="transponder"&&world===10&&Campaign.merchantOpen(run,Campaign.bank())){if(Campaign.buyTransponder(profile))run.merchantVisited=true;screen="";dialog()}
  else if(action==="resume")pause();
  else if(action==="restart-pause")restartPausedMission();
  else if(action==="restart")Coop.redeploy();
  else if(action==="shop")openShop();
  else home();
};
function showPauseIconTip(button){
  const tooltip=$("pause-icon-tooltip");
  if(!tooltip)return;
  tooltip.hidden=!button;
  if(button)tooltip.textContent=button.getAttribute("aria-label")+" · "+button.getAttribute("aria-description");
}
for(const event of ["pointerover","focusin","pointerout","focusout"]){
  $("modal").addEventListener(event,e=>{
    const button=e.target.closest("[data-pause-tip]");
    if(!button||button.contains(e.relatedTarget))return;
    const leaving=event==="pointerout"||event==="focusout";
    showPauseIconTip(leaving?e.relatedTarget?.closest?.("[data-pause-tip]"):button);
  });
}
function draftKey(e,k){
  if(run.mode!=="choice")return false;
  if(!["arrowup","arrowdown","arrowleft","arrowright","tab","enter","1","2","3","4","escape"].includes(k))return false;
  e.preventDefault();
  const list=[...$("modal").querySelectorAll("button:not(:disabled),summary")].filter(el=>el.getClientRects().length),index=list.indexOf(document.activeElement);
  if(k.startsWith("arrow")||k==="tab"){
    if(e.repeat&&choiceLocked())return true;
    if(k!=="tab"){
      navMove($("modal"),k==="arrowright"?1:k==="arrowleft"?-1:0,k==="arrowdown"?1:k==="arrowup"?-1:0)?.focus();return true;
    }
    const backwards=e.shiftKey;
    const next=index<0?(backwards?list.length-1:0):(index+(backwards?-1:1)+list.length)%list.length;
    list[next]?.focus();return true;
  }
  if(e.repeat||choiceLocked())return true;
  if(k==="enter"){if(index<0)list[0]?.focus();else list[index].click()}
  else if(k==="escape"){if(banishMode){banishMode=false;drawChoiceMenu()}}
  else pickCard(Number(k)-1);
  return true;
}
function operativeKey(e,k){
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(atTitle()){
    if(k.startsWith("arrow"))screenKey(e,k,"menu",()=>{});
    return;
  }
  if(k==="escape"&&!Coop.guest&&!$("menu").classList.contains("choose-sector")){e.preventDefault();menuView(true);return}
  const cards=[...$("pilots").children],active=document.activeElement;
  const sectors=[...$("sectors").querySelectorAll(".sector")],inSector=sectors.includes(active);
  const inRoster=cards.includes(active)||!active||active===document.body;
  const current=cards.includes(active)?active:cards[rosterOrder.indexOf(pilot)];
  if(k==="enter"||k===" "){
    if(!inRoster&&!inSector&&active.tagName!=="BUTTON")return;
    e.preventDefault();
    if(e.repeat)return;
    if(inRoster){current.click();if(current.classList.contains("unrecruited"))return;phoneSetup(true);(Coop.guest?$("launch"):sectors[sectorOrder.indexOf(world)]).focus()}
    else if(inSector){active.click();if(!$("launch").disabled)$("launch").focus()}
    else active.click();
    return;
  }
  if(k==="escape"&&!inRoster){e.preventDefault();phoneSetup(false);cards[rosterOrder.indexOf(pilot)].focus();return}
  const dx={arrowleft:-1,a:-1,arrowright:1,d:1}[k]||0,dy={arrowup:-1,w:-1,arrowdown:1,s:1}[k]||0;
  if(!dx&&!dy)return;
  if(!inSector&&!inRoster){screenKey(e,k,"menu",()=>{});return}
  e.preventDefault();
  if(inSector){
    const next=navMove($("sectors"),dx,dy);
    if(next){if(next!==active)next.click();next.focus()}
    else navStep($("menu"),dx,dy)?.focus();
    return;
  }
  const next=navMove($("pilots"),dx,dy);
  if(next){
    if(next.classList.contains("unrecruited"))showOperativeIntel(rosterOrder[cards.indexOf(next)]);
    else if(next!==current)next.click();
    next.focus();
  }else navStep($("menu"),dx,dy)?.focus();
}
$("modal").addEventListener("keydown",e=>{
  if(e.key!=="Tab"||e.ctrlKey||e.metaKey||e.altKey)return;
  const items=navCells($("modal")).filter(el=>el.checkVisibility());
  const edge=e.shiftKey?items[0]:items.at(-1);
  if(!edge||document.activeElement===edge){
    e.preventDefault();e.stopPropagation();
    (e.shiftKey?items.at(-1):items[0])?.focus();
  }
});
window.addEventListener("keydown",e=>{if(!$("doctrine-picker").hidden){if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();closeDoctrinePicker()}return}const k=menuKey(e);if(!$("unlocks").hidden){screenKey(e,k,"unlocks",()=>$("unlocks-back").click());return}if(!$("lobby").hidden){screenKey(e,k,"lobby",()=>$("lobby-back").click());return}if(!$("shop").hidden){screenKey(e,k,"shop",closeShop);return}if(!run){operativeKey(e,k);return}if(showingChest()){
  if(["enter"," ","escape"].includes(k)){e.preventDefault();if(!e.repeat)closeChest()}
  return;
}if(draftKey(e,k))return;
if(["paused","won","lost"].includes(run.mode)&&k.startsWith("arrow")){screenKey(e,k,"modal",pause);return}
if(run.mode==="play"&&e.target.closest?.("button,select")&&(k===" "||k==="enter"||e.target.tagName==="SELECT"&&["arrowdown","arrowup","arrowleft","arrowright","escape"].includes(k)))return;
if(testing&&run.mode==="play"&&["[","]","r"," "].includes(k)){e.preventDefault();if(e.repeat)return;if(k==="r")cycleRank();else if(k===" ")demo();else cyclePower(k==="["?-1:1);return}if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k)&&run.mode==="play")e.preventDefault();if(!e.repeat&&(k==="escape"||k==="p"))pause();keys.add(k)});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>{keys.clear();stick=null;if(!Coop.other()&&run?.mode==="play")pause()});
function rotatedPhone(){return window.matchMedia("(pointer: coarse) and (orientation: portrait)").matches}
function arenaPoint(e){
  const box=arena.getBoundingClientRect();
  return rotatedPhone()?{x:e.clientY-box.top,y:box.right-e.clientX}:{x:e.clientX-box.left,y:e.clientY-box.top};
}
arena.onpointerdown=e=>{if(run?.mode!=="play"||showingChest()||stick)return;arena.setPointerCapture(e.pointerId);const point=arenaPoint(e);stick={id:e.pointerId,...point,dx:0,dy:0}};
arena.onpointermove=e=>{if(stick?.id===e.pointerId){const point=arenaPoint(e);stick.dx=point.x-stick.x;stick.dy=point.y-stick.y}};
arena.onlostpointercapture=arena.onpointerup=arena.onpointercancel=e=>{if(stick?.id===e.pointerId)stick=null};
const touchScreen=window.matchMedia("(pointer: coarse)");
let viewWidth=1,viewHeight=1,renderRatio=1;
function cameraScale(){
  if(run?.survivor)return Galaxy.survivorViewScale(viewWidth,viewHeight);
  const scale=touchScreen.matches?Math.max(.72,Math.min(1,viewHeight/420)):Math.max(.4,Math.min(1.45,viewWidth/570,viewHeight/480));
  return world===5?Math.max(scale,viewWidth/(2*Galaxy.stationDeck-64),viewHeight/(Galaxy.stationDeck-Galaxy.stationBridge-32)):scale;
}
const inquisitorHolds=new WeakMap();
let inquisitorOutro=null;
function prepareInquisitorOutro(){
  if(inquisitorOutro||typeof Audio==="undefined")return;
  inquisitorOutro=new Audio("audio/music/jko-mission-complete.mp3");
  inquisitorOutro.preload="auto";inquisitorOutro.volume=.5;
}
function stopInquisitorOutro(){
  if(!inquisitorOutro||inquisitorOutro.paused&&!inquisitorOutro.currentTime)return;
  inquisitorOutro.pause();inquisitorOutro.currentTime=0;
}
function inquisitorHold(){
  if(!run||run.mode!=="won"||!run.inquisitorCaught)return false;
  let hold=inquisitorHolds.get(run);
  if(!hold){hold={until:performance.now()+2800,cued:false};inquisitorHolds.set(run,hold)}
  if(reducedMotion)hold.until=0;
  return performance.now()<hold.until;
}
function syncInquisitorOutro(){
  if(!inquisitorHold()||!sound||!profile.music||document.hidden){stopInquisitorOutro();return}
  const hold=inquisitorHolds.get(run);
  if(hold.cued)return;
  hold.cued=true;prepareInquisitorOutro();
  if(inquisitorOutro)inquisitorOutro.play().catch(()=>{});
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopInquisitorOutro()});
window.addEventListener("pagehide",stopInquisitorOutro);
function syncViewport(){if(run){const s=cameraScale();run.setViewport(viewWidth/s,viewHeight/s)}}
const renderPixelBudget={desktop:920000,coarse:450000};
const LOW_QUALITY_START=.5,LOW_QUALITY_FLOOR=.4;
const RESOLUTION_KEY="outerrim.videoResolution";
const RESOLUTION_MODES=["auto","high","low"];
const RESOLUTION_LABEL={auto:"Auto",high:"Native",low:"Low"};
function storedResolutionMode(){try{const value=localStorage.getItem(RESOLUTION_KEY);return RESOLUTION_MODES.includes(value)?value:"auto"}catch{return "auto"}}
function setResolutionMode(mode){
  if(!RESOLUTION_MODES.includes(mode))mode="auto";
  resolutionMode=mode;
  try{localStorage.setItem(RESOLUTION_KEY,mode)}catch{}
  renderQuality=resolutionMode==="low"?LOW_QUALITY_START:1;renderQualityInitialized=false;renderQualityAvg=0;renderQualityAt=performance.now();
  resize();
  for(const id of ["resolution-select","pause-resolution"]){const select=$(id);if(select)select.value=resolutionMode}
}
function nativeRenderRatio(dpr){return Math.min(2,dpr)}
function ultraHDScreen(){
  if(typeof window==="undefined")return false;
  const dpr=window.devicePixelRatio||1,screen=window.screen;
  return !!screen&&(screen.width||0)*dpr>=3800&&(screen.height||0)*dpr>=2000;
}
function ultraHDRender(width,height,dpr){
  return ultraHDScreen()||(width*dpr>=3800&&height*dpr>=2000);
}
function internalRenderRatio(width,height,dpr,coarse){
  const fit=Math.sqrt((coarse?renderPixelBudget.coarse:renderPixelBudget.desktop)/Math.max(1,width*height));
  return Math.max(.25,Math.min(2,dpr,fit));
}
function renderQualityCeiling(width,height,dpr,coarse){
  if(resolutionMode!=="auto"||ultraHDRender(width,height,dpr))return 1;
  return Math.max(1,nativeRenderRatio(dpr)/internalRenderRatio(width,height,dpr,coarse));
}
function viewportRenderRatio(width,height,dpr,coarse,quality){
  if(resolutionMode==="high")return nativeRenderRatio(dpr);
  if(resolutionMode==="low")return Math.max(.15,Math.min(internalRenderRatio(width,height,dpr,coarse),nativeRenderRatio(dpr)*.75)*quality);
  if(ultraHDRender(width,height,dpr))return nativeRenderRatio(dpr);
  return Math.max(.15,internalRenderRatio(width,height,dpr,coarse)*quality);
}
function resize(){
  const width=Math.round(window.visualViewport?.width||window.innerWidth),height=Math.round(window.visualViewport?.height||window.innerHeight);
  if(!width||!height)return;
  document.documentElement.style.setProperty("--screen-width","min("+width+"px, 100dvw)");
  document.documentElement.style.setProperty("--screen-height","min("+height+"px, 100dvh)");
  const rotated=rotatedPhone(),oldWidth=viewWidth,oldHeight=viewHeight;
  viewWidth=arena.clientWidth||(rotated?height:width);
  viewHeight=arena.clientHeight||(rotated?width:height);
  if(viewWidth!==oldWidth||viewHeight!==oldHeight)stick=null;
  const dpr=window.devicePixelRatio||1;
  renderQualityMax=renderQualityCeiling(viewWidth,viewHeight,dpr,touchScreen.matches);
  if(!renderQualityInitialized){renderQualityInitialized=true;if(resolutionMode==="auto")renderQuality=renderQualityMax;else if(resolutionMode==="low")renderQuality=Math.min(renderQuality,LOW_QUALITY_START)}
  else if(renderQuality>renderQualityMax)renderQuality=renderQualityMax;
  renderRatio=viewportRenderRatio(viewWidth,viewHeight,dpr,touchScreen.matches,renderQuality);
  const pixelsWide=Math.round(viewWidth*renderRatio),pixelsHigh=Math.round(viewHeight*renderRatio);
  if(arena.width!==pixelsWide||arena.height!==pixelsHigh){
    arena.width=pixelsWide;arena.height=pixelsHigh;
  }
  syncViewport();
  if(run?.mode==="paused"&&!$("modal").hidden)schedulePauseOverview();
}
window.addEventListener("resize",resize);
window.visualViewport?.addEventListener("resize",resize);
window.visualViewport?.addEventListener("scroll",resize);
function resumeMissionAudio(){
  if(run&&sound&&!document.hidden&&audio&&(audio.state==="suspended"||audio.state==="interrupted"))audio.resume().catch(()=>{});
}
function restorePhone(){resize();syncFullscreenButton();resumeMissionAudio()}
window.addEventListener("focus",restorePhone);
window.addEventListener("pageshow",restorePhone);
document.addEventListener("fullscreenchange",restorePhone);
document.addEventListener("webkitfullscreenchange",restorePhone);
window.screen?.orientation?.addEventListener("change",resize);
document.addEventListener("pointerdown",()=>{document.body.classList.remove("pad-nav");resumeMissionAudio()});
resolutionMode=storedResolutionMode();
const resolutionSelect=$("resolution-select");
if(resolutionSelect){resolutionSelect.value=resolutionMode;resolutionSelect.onchange=()=>setResolutionMode(resolutionSelect.value)}
resize();
function ground(g,W,H,ox,oy,s){
  if(world===14){TerrainArt.starForgeFloor(g,run,ox,oy,W,H);return}
  g.fillStyle="#"+worlds[world][4];g.fillRect(ox,oy,W,H);
  if(run.survivor&&world!==6){TerrainArt.sectorFloor(g,world,ox,oy,W,H);return}
  if(world===10||world===8){TerrainArt.stationFloor(g,ox,oy,W,H,true);return}
  if(world===6){TerrainArt.theedFloor(g,run,ox,oy,W,H);return}
  if(world===5){TerrainArt.stationFloor(g,ox,oy,W,H,run.survivor);return}
  const tile=84,x0=Math.floor(ox/tile),y0=Math.floor(oy/tile);
  for(let j=y0;j<=(oy+H)/tile;j++)for(let i=x0;i<=(ox+W)/tile;i++){
    const h=Art.hash(i,j),x=(i+h*.8)*tile,y=(j+Art.hash(j+1,i)*.85)*tile;
    g.fillStyle="#"+worlds[world][3]+"25";g.fillRect(x,y,4+h*7,2);
    if(h<.45)continue;
    if(world===2){Art.poly(g,"#597051",[x-7,y-4,x-2,y-1,x,y-8,x+2,y-1,x+7,y-4,x+2,y+2,x-2,y+2])}
    else if(world===4){Art.poly(g,"#823d35",[x-18,y+9,x-3,y,x+7,y+2,x+16,y-4,x+11,y+3,x+3,y+6]);g.fillStyle="#e38b55";g.fillRect(x-3,y+2,8,1)}
    else {const tint=["#78604a","#66808c","","#775242"][world]||"#"+worlds[world][3]+"55";Art.poly(g,tint,[x-9,y+2,x-5,y-4,x+3,y-6,x+8,y+1,x+5,y+3]);g.fillStyle="#121a2155";g.fillRect(x-9,y+3,17,2)}
  }
}
const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion=motionPreference.matches;
motionPreference.addEventListener("change",event=>{reducedMotion=event.matches;frozenDraft=null});
const hitPortrait=document.createElement("canvas");
hitPortrait.width=192;hitPortrait.height=192;
const hurtRim=document.createElement("canvas");
const hurtRimStates=new WeakMap();
const sidePanel=document.createElement("canvas");
sidePanel.width=0;
function drawSidePanels(g,width,height,side){
  if(side<=0)return;
  const w=Math.ceil(side),h=Math.ceil(height);
  if(sidePanel.width!==w||sidePanel.height!==h){
    sidePanel.width=w;sidePanel.height=h;
    const panel=sidePanel.getContext("2d"),metal=panel.createLinearGradient(0,0,w,0);
    metal.addColorStop(0,"#101921");metal.addColorStop(.8,"#1c2933");metal.addColorStop(1,"#101820");
    panel.fillStyle=metal;panel.fillRect(0,0,w,h);
    for(let y=32;y<h;y+=88){
      panel.fillStyle="#0c141b";panel.fillRect(0,y,w,2);
      panel.fillStyle="#2b3943";panel.fillRect(0,y+2,w,1);
      if(w>24){
        panel.fillStyle="#34414a";panel.fillRect(w-14,y+7,3,2);
        panel.fillStyle="#101820";
        for(let n=0;n<3;n++)panel.fillRect(5,y+9+n*4,Math.min(18,w/3),2);
      }
    }
    panel.fillStyle="#080d12";panel.fillRect(w-4,0,4,h);
    panel.fillStyle="#49575e";panel.fillRect(w-2,0,1,h);
  }
  g.drawImage(sidePanel,0,0,side,height);
  g.save();g.translate(width,0);g.scale(-1,1);
  g.drawImage(sidePanel,0,0,side,height);g.restore();
}
const crystalSprites=[0,1,2].map(i=>{
  const r=6;
  const sprite=document.createElement("canvas");sprite.width=sprite.height=48;
  const g=sprite.getContext("2d");g.translate(24,24);g.scale(2,2);
  Art.poly(g,"#14293a",[0,-r-2,r*.8+1,-1,0,r+2,-r*.8-1,-1]);
  Art.poly(g,["#57f4ee","#8fd9ff","#dc9fff"][i],[0,-r,r*.8,-1,0,r,-r*.8,-1]);
  Art.poly(g,"#efffff",[0,-r,-1,1,-r*.66,-1]);return sprite;
});
let pauseMapFrame=0;
const doctrineNames=Object.fromEntries(Doctrine.list.map(d=>[d.id,d.name]));
const pauseMapObserver=typeof ResizeObserver==="function"?new ResizeObserver(schedulePauseOverview):null;
function pauseMapPoints(){
  return PauseMap.collect(run,{gear,pilots,wingmate:Coop.other(),rareSupplies:Galaxy.rareSupplies,doctrines:doctrineNames,landmark:Galaxy.landmarks[Galaxy.sectorTheme(run.world)]});
}
const pausePickupIcons=new Map();
const pausePickupImages=new WeakMap();
const pausePickupEffects={
  bacta:"Restores up to 22% of your maximum health.",magnet:"Pulls dropped XP crystals toward you.",stun:"Freezes every enemy on the field for 10 seconds. Many bosses are immune.",
  flame:"Temporarily lets you fire a flamethrower.",clover:"Increases luck for the rest of this mission.",creditRush:"Starts a credit rush and draws in dropped credits.",
  relic:"Collect to unlock a permanent campaign feature.",codeCylinder:"Advances Mara Jade’s trail.",
  seismic:"Drops a charge that sends out a damaging shockwave.",ywing:"Calls in four Y-wings to bomb the area.",superlaser:"Fires the Death Star’s laser through the center of the battlefield.",
  tiebomber:"Calls in a pass of four TIE bombers.",orbital:"Calls in a sustained orbital bombardment.",gunship:"Calls in Republic gunships to sweep the area with green laser fire."
};
function pausePickupEffect(kind){
  if(kind==="bacta"&&run.survivor)return "Restores up to "+(run.doctrine("heal")?60:30)+" HP.";
  return pausePickupEffects[kind]||"Collect this pickup during the mission.";
}
function pausePickupIcon(point){
  const kind=point.kind,key=point.category+"/"+kind;
  if(!["item","credits","upgrade"].includes(point.category))return null;
  if(pausePickupIcons.has(key))return pausePickupIcons.get(key);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
  const g=canvas.getContext("2d");g.translate(32,32);
  const alias={bacta:"heal",flame:"remote",clover:"luck",creditRush:"luck",relic:"holocron",codeCylinder:"cipher"};
  const glyph=powerGlyphs[point.category==="upgrade"?kind:alias[kind]||kind];
  if(glyph){
    g.translate(-12,-12);g.strokeStyle=glyph[0];g.lineWidth=2;g.lineJoin=g.lineCap="round";
    g.stroke(new Path2D(glyph[1]));
  }else{
    g.scale(.8,.8);TerrainArt.pickup(g,{kind,x:0,y:0});
  }
  pausePickupIcons.set(key,canvas);return canvas;
}
function renderPauseOverview(){
  const canvas=$("pause-map-canvas");
  if(!run||!canvas?.clientWidth||!canvas.clientHeight)return;
  const points=pauseMapPoints(),width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
  const nearby=$("modal").querySelector('[data-act="map-range"]').getAttribute("aria-pressed")==="true";
  const visible=PauseMap.draw(canvas,points,{width,height,dpr,facing:run.facing,nearby,terrain:run.survivor?run:null,icon:pausePickupIcon}).layout.points;
  const description=PauseMap.summary(visible);
  canvas.setAttribute("aria-label",description);
  const desc=$("pause-map-desc");if(desc)desc.textContent=description;
  const legend=$("pause-map-legend");
  if(legend)legend.innerHTML=PauseMap.legend(visible).filter(entry=>entry.key!=="upgrade"&&entry.key!=="item").map(entry=>'<li><i aria-hidden="true" style="color:'+entry.color+'">'+entry.glyph+'</i><span>'+entry[entry.count===1?"label":"plural"]+(entry.count>1?" · "+entry.count:"")+'</span></li>').join("");
  const key=$("pause-pickup-key"),entries=PauseMap.pickupKey(visible),signature=JSON.stringify(entries);
  if(key.dataset.signature===signature)return;
  if(key.contains(document.activeElement))showPauseIconTip(null);
  key.dataset.signature=signature;key.hidden=!entries.length;
  key.innerHTML=entries.length?'<strong>Pickup key</strong>'+entries.map(entry=>{
    const image=pausePickupIcon(entry);
    if(!pausePickupImages.has(image))pausePickupImages.set(image,image.toDataURL());
    const label=entry.label+(entry.count>1?" ×"+entry.count:"");
    const effect=entry.category==="upgrade"&&gear[entry.kind]?pauseGearEffect(entry.kind):pausePickupEffect(entry.kind);
    return '<button'+pauseIconAttrs(label,effect)+'><img src="'+pausePickupImages.get(image)+'" alt=""><span>'+pauseIconLabel(label)+'</span></button>';
  }).join(""):'';
}
function schedulePauseOverview(){
  if(pauseMapFrame)return;
  pauseMapFrame=requestAnimationFrame(()=>{pauseMapFrame=0;if(run?.mode==="paused"&&!$("modal").hidden)renderPauseOverview()});
}
function hasItemAtlas(){
  return profile.journal.relics.includes(2)||run?.foundRelics?.includes(2);
}
const guidePaths=new Map();
let frozenDraft=null,draftWidth=0,draftHeight=0;
function worldBoundsVisible(x0,y0,x1,y1,padding,ox,oy,width,height){
  const pad=Math.max(0,padding||0),left=Math.min(x0,x1)-pad,right=Math.max(x0,x1)+pad,top=Math.min(y0,y1)-pad,bottom=Math.max(y0,y1)+pad;
  return right>=ox&&left<=ox+width&&bottom>=oy&&top<=oy+height;
}
function effectVisible(f,ox,oy,width,height){
  if(!Number.isFinite(f.x)||!Number.isFinite(f.y))return true;
  const tx=Number.isFinite(f.tx)?f.tx:f.x,ty=Number.isFinite(f.ty)?f.ty:f.y;
  return worldBoundsVisible(f.x,f.y,tx,ty,Math.max(40,f.r||0,f.rMax||0,f.h||0,f.width||0),ox,oy,width,height);
}
function shotVisible(b,ox,oy,width,height){
  if(!Number.isFinite(b.x)||!Number.isFinite(b.y))return true;
  const tx=Number.isFinite(b.tx)?b.tx:b.x,ty=Number.isFinite(b.ty)?b.ty:b.y;
  const radius=(b.radius||8)*Math.abs(b.size||1);
  return worldBoundsVisible(b.x,b.y,tx,ty,Math.max(52,radius+Math.abs(b.orbit||0)),ox,oy,width,height);
}
function hazardVisible(h,ox,oy,width,height){
  if(!Number.isFinite(h.x)||!Number.isFinite(h.y))return true;
  const x0=Number.isFinite(h.fromX)?h.fromX:h.x,y0=Number.isFinite(h.fromY)?h.fromY:h.y;
  const x1=Number.isFinite(h.tx)?h.tx:h.x,y1=Number.isFinite(h.ty)?h.ty:h.y;
  const warning=h.k==="bolt"&&h.wait>0?Math.hypot(h.vx||0,h.vy||0)*1.4:0;
  return worldBoundsVisible(x0,y0,x1,y1,Math.max(52,h.r||0)+warning,ox,oy,width,height);
}
function merchantLocation(run,transponder=false){
  return run?.survivor&&(run.world===10||transponder)?run.openGround({x:0,y:run.world===14?-140:-96},20):null;
}
function merchantInReach(run,guest=false){
  const spot=run?.merchantPosition;
  return !!spot&&run.survivor&&run.mode==="play"&&!guest&&!run.downed&&!run.merchantVisited&&!run.merchantClosed&&Math.hypot(run.x-spot.x,run.y-spot.y)<38;
}
function openMerchantOnContact(){
  if(!merchantInReach(run,Coop.guest)||showingChest()||Coop.watchedReward())return false;
  run.merchantVisited=true;pause();return true;
}
function drawSaberBolt(g,h,reduce=false){
  const color=h.saber||h.tint||"#ff4956",angle=reduce?0:(h.age||0)*17+(h.shooter||0)*.7;
  g.save();g.translate(h.x,h.y);g.rotate(angle);g.lineCap="round";
  g.globalAlpha=.28;g.strokeStyle=color;g.lineWidth=8;g.beginPath();g.moveTo(-13,0);g.lineTo(13,0);g.stroke();g.globalAlpha=1;
  g.strokeStyle=color;g.lineWidth=3.6;g.beginPath();g.moveTo(-13,0);g.lineTo(13,0);g.stroke();
  g.strokeStyle="#fff4f0";g.lineWidth=1.3;g.beginPath();g.moveTo(-12.4,0);g.lineTo(12.4,0);g.stroke();
  g.strokeStyle="#aeb9c0";g.lineWidth=4.8;g.beginPath();g.moveTo(-4,0);g.lineTo(4,0);g.stroke();
  g.strokeStyle="#27323b";g.lineWidth=2.4;g.beginPath();g.moveTo(-3.4,0);g.lineTo(3.4,0);g.stroke();
  g.restore();
}
function drawMerchant(g,spot,near=false){
  const {x,y}=spot;
  g.save();g.fillStyle="#071019b8";g.beginPath();g.ellipse(x,y+12,24,7,0,0,Math.PI*2);g.fill();
  g.fillStyle="#45606b";Art.poly(g,"#45606b",[x-12,y-21,x+12,y-21,x+18,y+5,x-18,y+5]);
  g.fillStyle="#8fb9bd";g.beginPath();g.ellipse(x,y-31,7,13,0,0,Math.PI*2);g.fill();
  g.fillStyle="#d4eef0";g.fillRect(x-2,y-37,2,2);g.fillRect(x+3,y-37,2,2);
  g.fillStyle="#293e49";g.fillRect(x-23,y+3,46,8);g.fillStyle="#b88751";g.fillRect(x-23,y+1,46,3);
  g.fillStyle="#57d9e8";g.fillRect(x-15,y-7,8,8);g.fillStyle="#e9c578";g.fillRect(x-3,y-9,8,10);
  g.fillStyle="#9c72d9";g.fillRect(x+10,y-6,6,7);
  g.restore();
  g.save();g.font="bold 10px monospace";g.textAlign="center";g.lineWidth=3;g.strokeStyle="#081019";g.fillStyle="#d8f7f6";
  const label=near?"WALK UP TO TRADE":"MERCHANT";
  g.strokeText(label,x,y-51);g.fillText(label,x,y-51);g.restore();
}
function guidePlacer(edges){
  const taken=edges.filter(([,top,,bottom])=>bottom>top).map(([left,top,right,bottom])=>({x:(left+right)/2,y:(top+bottom)/2,w:(right-left)/2,h:(bottom-top)/2}));
  return (x,y,w,h)=>{
    let ty=y;
    for(let i=1;i<=60&&taken.some(b=>Math.abs(b.x-x)<b.w+w&&Math.abs(b.y-ty)<b.h+h);i++)ty=y+(i%2?-1:1)*Math.ceil(i/2)*8;
    taken.push({x,y:ty,w,h});
    return ty;
  };
}
function draw(){
  if(document.hidden||$("game").hidden)return;
  const drafting=run.mode==="choice"||run.mode==="paused"&&!Coop.other()||Coop.blocked();
  if(drafting&&frozenDraft===run&&draftWidth===arena.width&&draftHeight===arena.height)return;
  frozenDraft=drafting?run:null;draftWidth=arena.width;draftHeight=arena.height;
  TerrainArt.prepare(run);
  const g=ctx,cw=viewWidth,ch=viewHeight,s=cameraScale(),W=cw/s,H=ch/s,ox=run.x-W/2,oy=run.y-H/2;
  g.setTransform(renderRatio*s,0,0,renderRatio*s,-ox*s*renderRatio,-oy*s*renderRatio);g.imageSmoothingEnabled=false;ground(g,W,H,ox,oy,s);if(run.inverse){g.fillStyle="rgba(10,8,34,.38)";g.fillRect(ox,oy,W,H)}Splatter.draw(g,run,ox,oy,W,H,false,reducedMotion);
  for(const f of run.fx)if(f.k==="forceDominion"&&effectVisible(f,ox,oy,W,H))CombatArt.effect(g,f,pilots[pilot].color,reducedMotion);
  TerrainArt.draw(g,run,ox,oy,W,H);
  const drowner=world===9&&run.enemies.find(e=>e.drowner&&e.hp>0);
  if(drowner&&drowner.y<oy+H){
    const y=Math.max(oy,drowner.y);
    g.fillStyle="#407f7470";g.fillRect(ox,y,W,oy+H-y);
    g.strokeStyle="#99ddba";g.lineWidth=2;g.beginPath();
    for(let x=Math.floor(ox/12)*12;x<=ox+W+12;x+=12){
      const wave=y+2*Math.sin(x*.034+(reducedMotion?0:run.t*2));
      if(x<=ox)g.moveTo(x,wave);else g.lineTo(x,wave);
    }
    g.stroke();
  }
  if(run.merchantPosition&&!run.merchantClosed)drawMerchant(g,run.merchantPosition,Math.hypot(run.x-run.merchantPosition.x,run.y-run.merchantPosition.y)<120);
  if(run.reviveChest){
    const pod=run.reviveChest;g.save();g.fillStyle="#164d43";g.strokeStyle="#83ffc3";g.lineWidth=2;
    g.fillRect(pod.x-15,pod.y-11,30,22);g.strokeRect(pod.x-15,pod.y-11,30,22);
    g.fillStyle="#bcffdc";g.fillRect(pod.x-3,pod.y-8,6,16);g.fillRect(pod.x-8,pod.y-3,16,6);g.restore();
  }
  if(run.supply){
    const pod=run.supply;g.save();g.fillStyle="#efb35c";g.fillRect(pod.x-12,pod.y-10,24,20);g.fillStyle="#222b30";g.fillRect(pod.x-3,pod.y-10,6,20);
    g.textAlign="center";g.fillStyle="#fff0be";g.font="bold 12px monospace";g.fillText("Supply · "+Math.ceil((pod.until-run.t))+"s",pod.x,pod.y-18);g.restore();
  }
  if(run.courier){
    const d=run.courier;g.save();g.translate(d.x,d.y);
    g.rotate(d.horizontal?(d.direction<0?Math.PI:0):d.direction*Math.PI/2);
    for(const x of [-11,7])for(const y of [-6,5]){
      g.fillStyle="#080a10";g.fillRect(x,y,5,4);g.fillStyle="#58626a";g.fillRect(x+1,y+1,3,1);
    }
    Art.poly(g,"#090d12",[-15,-4,-9,-8,8,-8,15,-3,15,5,-15,5]);
    Art.poly(g,"#454a4e",[-13,-3,-8,-7,7,-7,12,-3]);
    Art.poly(g,"#29333c",[-14,-2,10,-2,15,1,13,4,-14,4]);
    g.fillStyle="#667179";g.fillRect(-9,-8,12,2);g.fillRect(-7,-10,8,2);
    g.fillStyle="#181e27";for(let x=-9;x<4;x+=3)g.fillRect(x,-2,1,5);
    g.fillStyle="#89969a";g.fillRect(6,-6,3,1);
    g.fillStyle="#ffcf69";g.fillRect(10,-2,3,2);g.restore();
  }
  for(const trooper of run.squad||[])Art.operative(g,3,trooper.x,trooper.y+12,.55,true,trooper,reducedMotion);
  for(const ally of [run.ally,run.secondAlly])if(ally){
    const strike=Math.max(0,(ally.attackUntil||0)-run.t)/.26;
    const lean=reducedMotion?0:Math.sin(Math.PI*Math.min(1,strike));
    g.save();g.translate(ally.x+Math.cos(ally.facing||0)*lean*5,ally.y);
    g.rotate((ally.walkLeft?-1:1)*lean*.15);
    Art.operative(g,ally.pilot,0,0,1,!([4,11,12].includes(ally.pilot)&&strike>0),ally,reducedMotion,run.t);g.restore();
  }
  const camps=[run.rescue,run.secondRescue];
  for(const camp of camps)if(camp&&camp.state!=="rescued"){
    if(camp.pilot===8&&camp.state==="duel")continue;
    const free=camp.state==="clear";
    g.save();g.strokeStyle=free?"#85ffce":"#f6b973";g.lineWidth=3;g.beginPath();g.arc(camp.x,camp.y,33,0,Math.PI*2);g.stroke();
    Art.operative(g,camp.pilot,camp.x,camp.y,1,false);g.textAlign="center";g.fillStyle="#fff";g.font="bold 12px monospace";
    g.fillText(camp.pilot===8?"Challenge Darth Vader":free?"Approach to recruit":"Guards · "+run.enemies.filter(e=>e.guard&&(e.guardPilot??4+world)===camp.pilot&&e.hp>0).length,camp.x,camp.y-78);g.restore();
  }
  if(run.fields.some(f=>f.k==="orbital"))Art.destroyer(g,ox+W*.71,oy+H*.15,2.4);
  for(const f of run.fields)if(f.k!=="gunship")CombatArt.field(g,f,run.t,reducedMotion,H/2);
  if(!reducedMotion)Splatter.draw(g,run,ox,oy,W,H,true);
  const itemGuides=[],showItems=hasItemAtlas();
  let nearestChest=null,chestDistance=Infinity;
  for(const d of run.drops){
    if(d.v<0){
      const dist=(d.x-run.x)**2+(d.y-run.y)**2;
      if(dist<chestDistance){chestDistance=dist;nearestChest=d}
    }
    if(d.kind==="relic"||d.kind==="doctrine"||(showItems&&d.kind==="fieldUpgrade"))itemGuides.push(d);
    if(d.x<ox-20||d.x>ox+W+20||d.y<oy-24||d.y>oy+H+24)continue;
    if(d.v<0){
      g.fillStyle="#ffe09726";g.beginPath();g.ellipse(d.x,d.y+4,15,6,0,0,7);g.fill();
      const top=d.y-16-(reducedMotion?0:Math.sin(run.t*3)*2);
      Art.poly(g,"#ffe3a5",[d.x,top-4,d.x+4,top,d.x,top+4,d.x-4,top]);
      g.save();g.translate(d.x,d.y);g.scale(18*Galaxy.spritePixel/18,17*Galaxy.spritePixel/13);g.translate(-d.x,-d.y);
      g.fillStyle=d.rewards===5?"#ba78de":d.rewards===3?"#498ba7":"#b17a42";g.fillRect(d.x-9,d.y-6,18,13);g.fillStyle="#ffe7a2";g.fillRect(d.x-9,d.y-2,18,3);g.fillRect(d.x-2,d.y-4,4,9);g.restore()}
    else if(d.kind==="bacta"){
      const y=d.y-(reducedMotion?0:Math.sin(run.t*4)*2);
      g.save();g.translate(d.x,y);g.scale(18*Galaxy.spritePixel/18,1.12*Galaxy.spritePixel);g.translate(-d.x,-y);
      g.fillStyle="#15342f";g.fillRect(d.x-8,y-7,16,14);g.strokeStyle="#91ffba";g.lineWidth=2;g.strokeRect(d.x-8,y-7,16,14);
      g.fillStyle="#d8ffe5";g.fillRect(d.x-2,y-5,4,10);g.fillRect(d.x-5,y-2,10,4);g.restore();
    }else if(d.kind==="codeCylinder"){
      g.fillStyle="#bacada";g.fillRect(d.x-3,d.y-8,6,16);g.fillStyle="#83dcff";g.fillRect(d.x-4,d.y-7,8,3);
      g.textAlign="center";g.font="bold 11px monospace";g.fillText("Code cylinder",d.x,d.y-13);
    }else if(d.kind==="relic"){
      Art.poly(g,"#e9cf83",[d.x,d.y-11,d.x+10,d.y,d.x,d.y+11,d.x-10,d.y]);
      g.fillStyle="#fcebc4";g.textAlign="center";g.font="bold 11px monospace";g.fillText(Galaxy.relicNames[d.relic],d.x,d.y-17);
    }else if(d.kind==="doctrine"){
      const info=Doctrine.byId.get(d.doctrine);
      DoctrineArt.draw(g,d.x,d.y,13,d.doctrine,run.t);
      g.fillStyle="#efe2ff";g.textAlign="center";g.font="bold 11px monospace";g.fillText(info?.name||"Doctrine",d.x,d.y-20);
      g.fillStyle="#b79ae0";g.font="10px monospace";g.fillText(info?.subtitle||"",d.x,d.y+24);
    }else if(d.kind==="fieldUpgrade"){
      g.drawImage(pausePickupIcon({category:"upgrade",kind:d.id}),d.x-32,d.y-32,64,64);
      g.fillStyle="#e5b5ff";g.textAlign="center";g.font="bold 11px monospace";
      g.fillText((d.maraKey?"Cipher · ":d.guarded?"Guarded · ":"")+gear[d.id][0],d.x,d.y-18);
    }else if(d.kind&&d.kind!=="xp"){TerrainArt.pickup(g,d)}else{
      const bright=d.v>2?"#dc9fff":d.v>1?"#8fd9ff":"#57f4ee";
      const y=d.y+(reducedMotion?0:Math.sin(run.t*4+d.x*.13)*1.5);
      if(d.pull&&!reducedMotion){const a=Math.atan2(d.y-run.y,d.x-run.x),len=Math.min(18,(d.speed||135)*.04);g.strokeStyle=bright+"90";g.lineWidth=3;g.beginPath();g.moveTo(d.x,y);g.lineTo(d.x+Math.cos(a)*len,y+Math.sin(a)*len);g.stroke()}
      const width=11*Galaxy.spritePixel,height=14*Galaxy.spritePixel;
      g.drawImage(crystalSprites[d.v>2?2:d.v>1?1:0],12,8,24,32,d.x-width/2,y-height/2,width,height);
    }
  }
  const gripMarks=new Map();
  for(const f of run.fx)if(f.k==="gripMark"&&f.victim!==undefined)gripMarks.set(f.victim,f);
  EnemyBatch.begin(g,run,reducedMotion);
  for(const e of run.enemies){
    const padding=48*Art.enemyScale(e);
    if(e.x<ox-padding||e.x>ox+W+padding||e.y<oy-padding||e.y>oy+H+padding)continue;
    if(e.strikeAt>run.t){
      const remain=e.strikeAt-run.t;
      g.save();g.strokeStyle=e.grasp?"#e2a9ff":"#ff9584";g.fillStyle=e.grasp?"#9022b340":"#cb35394a";g.lineWidth=2;
      g.beginPath();g.arc(e.strikeX,e.strikeY,e.strikeRadius,0,Math.PI*2);g.fill();g.stroke();
      g.beginPath();g.arc(e.strikeX,e.strikeY,e.strikeRadius*Math.max(.03,remain/(e.grasp?.9:.69)),0,Math.PI*2);g.stroke();g.restore();
    }
    if(e.swingAt>run.t){
      g.save();g.translate(e.x,e.y);g.rotate(e.aim);g.fillStyle="#ff483f42";g.fillRect(0,-24,135,48);
      g.strokeStyle="#ffa69a";g.strokeRect(0,-24,135,48);g.restore();
    }
    if(e.brandUntil>run.t){g.strokeStyle="#ff8273";g.lineWidth=2;g.beginPath();g.moveTo(e.x-5,e.y-e.r-12);g.lineTo(e.x,e.y-e.r-8);g.lineTo(e.x+5,e.y-e.r-12);g.stroke()}
    if(e.windup>0&&!(e.frozen>run.t)){
      g.save();g.translate(e.x,e.y);g.rotate(e.aim);
      const length=world===5&&e.mini===undefined?72:e.mini!==undefined||world===1&&e.role===1?370*.72:e.speed*3.2*.55;
      g.strokeStyle="#ffbd78";g.globalAlpha=.65;g.setLineDash([6,4]);g.lineWidth=2;
      g.beginPath();g.moveTo(e.r,0);g.lineTo(length,0);g.stroke();
      Art.poly(g,"#ffcf85",[length+3,0,length-6,-4,length-6,4]);g.restore();
    }
    if(e.action){
      g.save();g.translate(e.x,e.y);g.rotate(e.lock);g.lineWidth=2;
      if(e.action==="shield"||e.action==="unfold"){
        const arc=e.action==="shield"?1.23:Math.min(1.23,e.clock*1.9);
        g.strokeStyle="#8aeaff";g.fillStyle="#68cfff38";g.beginPath();g.arc(0,0,e.r+7,-arc,arc);g.stroke();g.fill();
      }else if(e.action==="exposed"){
        g.rotate(-e.lock);g.fillStyle="#ffe99f";g.font="bold 11px monospace";g.textAlign="center";g.fillText("EXPOSED",0,-e.r-10);
      }else if(e.action!=="charge"){
        g.strokeStyle="#ffbd88";g.setLineDash([8,6]);const rush=e.action==="acklay"||e.action==="scoutRush";
        if(e.action==="walker")g.rotate(-.25*Math.max(0,1-e.clock/1.1));
        if(e.action==="siege"){
          for(const angle of [-.16,0,.16]){g.beginPath();g.moveTo(e.r,0);g.lineTo(Math.cos(angle)*320,Math.sin(angle)*320);g.stroke()}
        }
        const lanes=e.action==="patrolVolley"?[-7,7]:e.action==="siege"?[]:e.action==="broadside"?[-28,0,28]:[0];
        for(const lane of lanes){g.beginPath();g.moveTo(e.r,lane);g.lineTo(rush?275:420,lane);g.stroke()}
        if(rush){g.rotate(-e.lock);g.fillStyle="#ffcd92";g.beginPath();g.moveTo(-7,-e.r-7);g.lineTo(0,-e.r-16);g.lineTo(7,-e.r-7);g.fill()}
      }
      g.restore();
    }
    const recoil=!reducedMotion&&e.hit>0?Math.sin(Math.PI*Math.min(1,e.hit/.12))*(e.rank===2?2:4):0;
    if(recoil){g.save();g.translate(Math.cos(e.hitAngle||0)*recoil,Math.sin(e.hitAngle||0)*recoil)}
    const grip=gripMarks.get(e.id);
    if(grip){
      CombatArt.grippedEnemy(g,world,e,grip,reducedMotion);
      gripMarks.delete(e.id);
    }else if(e.gripUntil>run.t){
      const lift=reducedMotion?4:7+2*Math.sin(run.t*9);
      if(!run.survivor&&run.gear.choke===7){
        g.save();g.translate(e.x,e.y-lift-6);g.strokeStyle="#ee457c";g.lineWidth=2;
        for(const side of [-1,1]){g.beginPath();g.ellipse(side*e.r*.3,0,e.r*.7,e.r*1.35,side*.48,0,Math.PI*2);g.stroke()}
        g.restore();
      }
      g.save();g.translate(0,-lift);Art.enemy(g,world,e,run.t,run.downed&&run.wingmate?run.wingmate:run);g.restore();
      g.strokeStyle="#ff617a";g.lineWidth=2;g.beginPath();g.ellipse(e.x,e.y-lift-4,e.r*.75,3,0,0,7);g.stroke();
      for(let i=0;i<2;i++){
        const h=(i+.5)*e.r*.62;
        g.strokeStyle=i?"#ff6889":"#a52f5e";g.beginPath();
        g.ellipse(e.x,e.y-lift-h,e.r*(.85-i*.15),3,i?.28:-.28,0,Math.PI*1.65);g.stroke();
      }
    }else if(!reducedMotion&&e.action==="acklay"){
      g.save();g.translate(e.x,e.y+e.r);g.scale(1,1+.16*Math.min(1,e.clock/.65));g.translate(-e.x,-e.y-e.r);Art.enemy(g,world,e,run.t,run.downed&&run.wingmate?run.wingmate:run);g.restore();
    }else if(!reducedMotion&&world===3&&(e.form??e.role)===2&&e.rank===0&&!e.action&&!(e.frozen>run.t)){
      g.save();g.translate(e.x,e.y);g.rotate(run.t*7);g.scale(.83,.83);g.translate(-e.x,-e.y);Art.enemy(g,world,e,run.t,run.downed&&run.wingmate?run.wingmate:run);g.restore();
    }else Art.enemy(g,world,e,run.t,run.downed&&run.wingmate?run.wingmate:run);
    if(recoil)g.restore();
    if(e.mini!==undefined){
      g.save();g.font="bold 11px monospace";g.textAlign="center";g.lineWidth=3;g.strokeStyle="#11151c";g.fillStyle=Galaxy.sectorGlows[world];
      const name=Galaxy.minibosses[world][e.mini][0]+(e.chestLeader?" · Chest":"");g.strokeText(name,e.x,e.y-e.r*2.5*Art.enemyArtScale-8);g.fillText(name,e.x,e.y-e.r*2.5*Art.enemyArtScale-8);g.restore();
    }
    if(e.frozen>run.t&&!(e.stasisUntil>run.t)){
      g.save();g.translate(e.x,e.y);g.scale(e.r*Art.enemyArtScale/12,e.r*Art.enemyArtScale/12);
      Art.poly(g,"#acefff50",[-13,4,-8,-12,0,-17,10,-10,14,3,6,11,-7,12]);
      Art.poly(g,"#daffffaa",[-8,-12,0,-17,-4,-4,-12,3]);
      Art.poly(g,"#6fcde7aa",[6,11,10,-10,14,3]);g.restore();
    }
  }
  if(!EnemyBatch.end()){frozenDraft=null;return draw()}
  const shield=run.fambaaShield;
  if(shield&&shield.until>run.t){
    const {x,y,r}=shield;
    g.save();g.translate(x,y);
    g.globalAlpha=Math.min(1,(shield.until-run.t)/.5);
    g.fillStyle="#75d8ff18";g.strokeStyle="#a3e9ffb8";g.lineWidth=2;
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
    g.strokeStyle="#a3e9ff54";g.lineWidth=1;
    for(const width of [.40,.76]){g.beginPath();g.ellipse(0,0,r*width,r,0,Math.PI,2*Math.PI);g.stroke()}
    g.beginPath();g.ellipse(0,0,r,r*.33,0,0,Math.PI*2);g.stroke();g.restore();
  }
  for(const grip of gripMarks.values())CombatArt.effect(g,grip,pilots[pilot].color,reducedMotion);
  for(const d of run.drops){
    if(d.v!==0||!d.kind||d.x<ox-16||d.x>ox+W+16||d.y<oy-18||d.y>oy+H+30)continue;
    const y=d.y-22-(reducedMotion?0:2*Math.sin(run.t*3));
    const tint=d.kind==="bacta"?"#91ffba":d.kind==="fieldUpgrade"?"#e5b5ff":d.kind==="seismic"?"#99ddff":"#ffd178";
    Art.poly(g,"#14202b",[d.x-6,y-5,d.x+6,y-5,d.x,y+3]);
    Art.poly(g,tint,[d.x-4,y-4,d.x+4,y-4,d.x,y+1]);
  }
  for(const b of run.shots)if(shotVisible(b,ox,oy,W,H))CombatArt.shot(g,b,run.t,pilots[b.allyPilot??pilot].color,reducedMotion);
  for(const f of run.fx)if(f.k!=="damage"&&f.k!=="forceDominion"&&(f.k!=="gripMark"||f.victim===undefined)&&effectVisible(f,ox,oy,W,H))CombatArt.effect(g,f,pilots[pilot].color,reducedMotion);
  for(const h of run.hazards){
    if(!hazardVisible(h,ox,oy,W,H))continue;
    if(h.k==="aatShell"){
      const flight=Math.min(1,Math.max(0,h.forgeStar?(h.age-1.5)/.5:(h.age-.40)/(h.limit-.40)));
      g.save();g.strokeStyle="#ffac79";g.fillStyle="#ef62422e";g.lineWidth=1.5;g.setLineDash([6,4]);
      g.beginPath();g.arc(h.x,h.y,h.r,0,Math.PI*2);g.fill();g.stroke();g.setLineDash([]);
      if(flight>0){
        const prev=Math.max(0,flight-.13),dx=h.x-h.fromX,dy=h.y-h.fromY;
        g.strokeStyle="#ff6b39";g.lineWidth=5;g.beginPath();g.moveTo(h.fromX+dx*prev,h.fromY+dy*prev);g.lineTo(h.fromX+dx*flight,h.fromY+dy*flight);g.stroke();
        g.strokeStyle="#fff2ac";g.lineWidth=2;g.stroke();
      }
      g.restore();
    }else if(h.k==="booma"){
      const p=h.age/h.limit,air=36*Math.sin(Math.PI*p);
      g.strokeStyle="#b1d6ff";g.lineWidth=1.4;g.beginPath();g.ellipse(h.tx,h.ty,h.r,h.r*.7,0,0,Math.PI*2);g.stroke();
      for(const [radius,tint] of [[9,"#5688ff59"],[5.5,"#6796ff"],[2.8,"#d9f5ff"]]){
        g.fillStyle=tint;g.beginPath();g.arc(h.x,h.y-air,radius,0,Math.PI*2);g.fill();
      }
    }else if(h.k==="ewokSpear"){
      g.save();g.translate(h.x,h.y);g.rotate(Math.atan2(h.vy,h.vx));g.fillStyle="#63452d";g.fillRect(-15,-1,15,2);
      Art.poly(g,"#d8d5b6",[-4,-2.5,3,0,-4,2.5]);g.restore();
    }else if(h.k==="bolt"&&h.wait>0){
      g.save();g.strokeStyle=h.saber||h.tint;g.globalAlpha=.45;g.lineWidth=1.3;g.setLineDash([5,6]);g.beginPath();g.moveTo(h.x,h.y);g.lineTo(h.x+h.vx*1.4,h.y+h.vy*1.4);g.stroke();g.restore();
    }else if(h.k==="bolt"&&h.saber){
      drawSaberBolt(g,h,reducedMotion);
    }else if(h.k==="bolt"||h.k==="crossbolt"){
      g.strokeStyle="#2c111b";g.lineWidth=6;g.beginPath();g.moveTo(h.x-h.vx*.06,h.y-h.vy*.06);g.lineTo(h.x,h.y);g.stroke();g.strokeStyle=h.tint||"#ff8d78";g.lineWidth=3;g.stroke();
    }else{
      g.strokeStyle=h.tint||"#ff9964";g.fillStyle=h.tint?h.tint+(h.age<1.05?"29":"a8"):h.age<1.05?"#ef885a28":"#ff7835ae";g.lineWidth=2;g.beginPath();g.arc(h.x,h.y,h.r,0,Math.PI*2);g.fill();g.stroke();
      g.beginPath();g.arc(h.x,h.y,h.r*Math.min(1,h.age/1.05),0,Math.PI*2);g.stroke();
      if(h.ice&&h.age>=1.05){
        const lift=h.r*Math.min(1,(h.age-1.05)*10);
        g.fillStyle="#daf9ff";g.beginPath();
        for(const x of [-.4,0,.4]){
          g.moveTo(h.x+(x-.16)*h.r,h.y+5);g.lineTo(h.x+x*h.r*1.35,h.y-lift*(1-Math.abs(x)));
          g.lineTo(h.x+(x+.16)*h.r,h.y+5);g.closePath();
        }
        g.fill();
      }
    }
  }
  if(run.guardUntil>run.t&&run.guardCharges){
    g.save();g.strokeStyle="#ff9b8f";g.lineWidth=2;g.setLineDash([8,4]);g.beginPath();g.ellipse(run.x,run.y,20,23,0,0,7);g.stroke();
    g.setLineDash([]);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+(reducedMotion?0:run.t*.85);
      g.save();g.translate(run.x,run.y);g.rotate(a);
      Art.poly(g,"#ff7b85",[20,-5,24,0,20,5,21,0]);g.restore();
    }
    if(!run.survivor&&run.gear.gauntlet===7){
      g.strokeStyle="#ff8e9c";g.lineWidth=2;g.beginPath();
      for(let j=0;j<=6;j++){const a=j*Math.PI/3;const x=run.x+Math.cos(a)*30,y=run.y+Math.sin(a)*33;if(j)g.lineTo(x,y);else g.moveTo(x,y)}
      g.stroke();
    }
    if(run.guardCharges>1){g.beginPath();g.ellipse(run.x,run.y,25,28,0,0,7);g.stroke()}g.restore();
  }
  const other=Coop.other();
  if(other&&!other.downed){
    g.save();g.strokeStyle="#6ddff2";g.lineWidth=2;g.beginPath();g.ellipse(other.x,other.y,18,5,0,0,Math.PI*2);g.stroke();
    Art.operative(g,other.pilot,other.x,other.y,1,true,other,reducedMotion,run.t);
    g.font="bold 10px monospace";g.textAlign="center";g.fillStyle="#a6f4ff";g.fillText(Coop.guest?"P1":"P2",other.x,other.y-78);g.restore();
  }
  if(!run.downed){
  g.fillStyle="#101323bd";g.strokeStyle=pilots[pilot].color+"cd";g.lineWidth=1.5;
  g.beginPath();g.ellipse(run.x,run.y,16,6,0,0,Math.PI*2);g.fill();g.stroke();
  g.save();
  if(run.inv>0)g.globalAlpha=.82;
  const armed=!(pilot===11&&run.fields.some(f=>f.k==="rotors"))&&!(pilot===1&&run.saberAway)&&!run.fx.some(f=>!f.ally&&(f.k==="saber"||f.k==="sundering"||f.k==="twins"||f.k==="muzzle"));
  if(run.hurtGlow>.16){
    const h=hitPortrait.getContext("2d");
    h.save();h.clearRect(0,0,192,192);h.setTransform(2,0,0,2,96,156);
    Art.operative(h,pilot,0,0,1,armed,run,reducedMotion);
    h.globalCompositeOperation="source-atop";h.fillStyle="#ff2424cc";h.fillRect(-48,-78,96,96);h.restore();
    g.drawImage(hitPortrait,run.x-48,run.y-78,96,96);
  }else Art.operative(g,pilot,run.x,run.y,1,armed,run,reducedMotion);
  g.restore();
  const bar=run.survivor?56:36,barY=run.y+4;
  g.fillStyle="#0b1723";g.fillRect(run.x-bar/2,barY,bar,6);
  g.fillStyle=run.hp/run.maxHp<=.3?"#ff7864":"#77f5a5";g.fillRect(run.x-bar/2+1,barY+1,(bar-2)*run.hp/run.maxHp,4);
  }
  for(const f of run.fields){
    if(f.k==="incendiary")CombatArt.airborneCanisters(g,f,reducedMotion);
    if(f.k==="seismic")CombatArt.seismicDrop(g,f,reducedMotion);
  }
  for(const f of run.fx)if(f.k==="damage"&&effectVisible(f,ox,oy,W,H))CombatArt.effect(g,f,pilots[pilot].color,reducedMotion);
  const pickupAge=run.t-run.lastPickup,healAge=run.t-run.lastHeal;
  if(pickupAge<.25||healAge<1){
    g.save();g.textAlign="center";g.font="bold 14px monospace";g.lineWidth=3;g.strokeStyle="#0c1b27";
    function reward(text,color,y,alpha){
      g.globalAlpha=Math.min(1,alpha);g.fillStyle=color;g.strokeText(text,run.x,y);g.fillText(text,run.x,y);
    }
    if(pickupAge<.25&&!reducedMotion){
      const p=pickupAge/.25;g.globalAlpha=(1-p)*.8;g.strokeStyle="#9bffed";g.lineWidth=1.5;
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3+run.pickupCount*.4,r=19+p*9;
        g.beginPath();g.moveTo(run.x+Math.cos(a)*r,run.y+Math.sin(a)*r);g.lineTo(run.x+Math.cos(a)*(r+4),run.y+Math.sin(a)*(r+4));g.stroke();
      }
      g.strokeStyle="#0c1b27";g.lineWidth=3;
    }
    g.font="bold 11px monospace";
    if(healAge<1)reward("+"+Math.ceil(run.healAmount)+" HP","#aeffba",run.y-61-(reducedMotion?0:healAge*12),(1-healAge)*4);
    g.restore();
  }
  for(const f of run.fields)if(f.k==="gunship")CombatArt.field(g,f,run.t,reducedMotion,H/2);
  g.setTransform(renderRatio,0,0,renderRatio,0,0);
  const side=run.survivor?Math.max(0,(cw-ch*1.6)/2):0;
  drawSidePanels(g,cw,ch,side);
  if(!reducedMotion&&run.mode==="play")CombatArt.seismicFlash(g,run.fields,cw,ch);
  let rimState=hurtRimStates.get(run);
  if(!rimState)hurtRimStates.set(run,rimState={});
  const rimAlpha=CombatArt.hurtRimAlpha(rimState,run.hurtGlow,run.t);
  if(rimAlpha>0){
    const key=cw+"x"+ch;
    if(hurtRim.key!==key){
      hurtRim.key=key;hurtRim.width=Math.max(1,Math.ceil(cw/2));hurtRim.height=Math.max(1,Math.ceil(ch/2));
      const h=hurtRim.getContext("2d");h.setTransform(.5,0,0,.5,0,0);
      const rim=h.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.26,cw/2,ch/2,Math.hypot(cw,ch)*.5);
      rim.addColorStop(0,"transparent");rim.addColorStop(1,"rgb(220,57,53)");h.fillStyle=rim;h.fillRect(0,0,cw,ch);
    }
    g.save();g.globalAlpha=rimAlpha;g.drawImage(hurtRim,0,0,cw,ch);g.restore();
  }
  const vader=camps.some(c=>c?.pilot===8&&c.state==="duel")?run.enemies.find(e=>e.vader&&e.hp>0):null;
  const maul=world===6&&run.boss?run.enemies.find(e=>e.rank===2&&e.hp>0):null;
  let boss=null,bossPriority=0,bossDistance=Infinity;
  for(const e of run.enemies){
    if(e.hp<=0||!(e.vader||e.rank===2||e.mini!==undefined||run.survivor&&e.rank===1))continue;
    const distance=(e.x-run.x)**2+(e.y-run.y)**2;
    const priority=e.vader&&distance<340**2?3:e.rank===2?2:e.vader?0:1;
    if(priority>0&&(priority>bossPriority||priority===bossPriority&&distance<bossDistance)){
      boss=e;bossPriority=priority;bossDistance=distance;
    }
  }
  const top=$("hud"),note=$("alert"),kit=$("kit"),guideLabels=[];
  const place=guidePlacer([[0,-ch,cw,top.offsetTop+top.offsetHeight],[0,note.offsetTop,cw,note.offsetTop+note.offsetHeight],[kit.offsetLeft,kit.offsetTop,kit.offsetLeft+kit.offsetWidth,ch*2],[cw*.25,ch-66,cw*.75,boss?ch*2:0],[0,ch,cw,ch*2]]);
  function marker(target,label,color,inset){
    const dx=(target.x-run.x)*s,dy=(target.y-run.y)*s;
    const edge=Math.min((cw/2-side-42)/Math.max(1,Math.abs(dx)),Math.max(24,ch/2-Math.min(115,ch*.16))/Math.max(1,Math.abs(dy)));
    if(edge>=1)return;
    const length=Math.hypot(dx,dy),x=cw/2+dx*edge-inset*dx/length,y=place(x,ch/2+dy*edge-inset*dy/length,12,8);
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));Art.poly(g,color,[12,0,-8,-8,-4,0,-8,8]);g.restore();
    guideLabels.push({text:label+" · "+Math.round(length/s),color,x,y:y+20});
  }
  const occupied=[];
  for(const item of itemGuides){
    const dx=(item.x-run.x)*s,dy=(item.y-run.y)*s;
    if(Math.abs(dx)<cw/2-side&&Math.abs(dy)<ch/2)continue;
    const halfX=Math.max(18,cw/2-side-19),halfY=Math.max(18,ch/2-50);
    const factor=Math.min(halfX/(Math.abs(dx)||1),halfY/(Math.abs(dy)||1));
    let x=cw/2+dx*factor,y=ch/2+dy*factor;
    const vertical=Math.abs(dx)*halfY>Math.abs(dy)*halfX;
    for(let i=1;occupied.some(p=>Math.abs(p.x-x)<16&&Math.abs(p.y-y)<16)&&i<=itemGuides.length*2;i++){
      const offset=(i%2?1:-1)*Math.ceil(i/2)*17;
      if(vertical)y=Math.max(ch/2-halfY,Math.min(ch/2+halfY,ch/2+dy*factor+offset));
      else x=Math.max(cw/2-halfX,Math.min(cw/2+halfX,cw/2+dx*factor+offset));
    }
    occupied.push({x,y});y=place(x,y,8,8);
    const glyph=powerGlyphs[item.id],color=item.kind==="doctrine"?"#c7a6ff":glyph?.[0]||"#8fffae";
    g.save();g.translate(x,y);g.save();g.rotate(Math.atan2(dy,dx));Art.poly(g,color,[13,0,6,-4,6,4]);g.restore();
    g.fillStyle="#13212a";g.fillRect(-7,-7,14,14);g.strokeStyle=color;
    if(glyph){
      if(!guidePaths.has(item.id))guidePaths.set(item.id,new Path2D(glyph[1]));
      g.translate(-7,-7);g.scale(.58,.58);g.lineWidth=2;g.stroke(guidePaths.get(item.id));
    }else Art.poly(g,color,[0,-6,5,0,0,6,-5,0]);
    g.restore();
    if(item.kind==="doctrine"){
      const name=Doctrine.byId.get(item.doctrine)?.name||"Doctrine";
      guideLabels.push({text:name+" · "+Math.round(Math.hypot(item.x-run.x,item.y-run.y)),color,x,y:y+22});
    }
  }
  if(run.courier)marker(run.courier,"Courier","#ffcf69",8);
  if(run.reviveChest)marker(run.reviveChest,"Revive chest","#83ffc3",24);
  if(run.supply)marker(run.supply,"Supply pod","#efb35c",14);
  for(const camp of camps)if(camp&&camp.state!=="rescued")marker(camp.pilot===8&&vader?vader:camp,pilots[camp.pilot].name,camp.pilot===8?"#ff9d88":"#8fffe1",0);
  if(world===6&&!testing&&run.mode!=="won"&&(!run.boss||maul)){
    const label="Darth Maul";
    marker(maul||Galaxy.landmarks[6],label,"#ff9d88",0);
  }
  if(nearestChest)marker(nearestChest,"Chest","#ffcc70",32);
  g.save();g.font="bold 12px monospace";g.textAlign="center";g.lineWidth=3;g.strokeStyle="#192027";
  for(const {text,color,x,y} of guideLabels){
    const half=Math.min(cw/2,g.measureText(text).width/2+4),tx=Math.max(half,Math.min(cw-half,x)),ty=place(tx,y-4,half,8)+4;
    g.fillStyle=color;g.strokeText(text,tx,ty);g.fillText(text,tx,ty);
  }
  g.restore();
  if(boss){
    const bx=(boss.x-ox)*s,by=(boss.y-oy)*s;
    if(boss!==vader&&boss!==maul&&(bx<side+30||bx>cw-side-30||by<95||by>ch-50)){
      const x=Math.max(side+29,Math.min(cw-side-29,bx)),y=Math.max(100,Math.min(ch-52,by));
      g.save();g.translate(x,y);g.rotate(Math.atan2(by-ch/2,bx-cw/2));Art.poly(g,"#ff9d88",[12,0,-7,-7,-4,0,-7,7]);g.restore();
    }
    g.fillStyle="#151924dd";g.fillRect(cw*.25,ch-47,cw*.5,6);g.fillStyle=boss.enraged?"#ff4433":"#ff947a";g.fillRect(cw*.25,ch-47,cw*.5*boss.hp/boss.maxHp,6);
    g.fillStyle="#ffe5da";g.textAlign="center";g.font="bold 13px monospace";g.fillText((boss.vader?"Darth Vader":boss.mini!==undefined?Galaxy.minibosses[world][boss.mini][0]:boss.rank===2?worlds[world][2]:boss.mara?"Mara Jade":boss.eclipse?"Eclipse Sentinel":boss.testamentKeeper?"Testament Keeper":boss.archiveKeeper?"Archive Keeper":boss.species||"Miniboss").toUpperCase()+(boss.enraged?" · ENRAGED":""),cw*.5,ch-53);
  }
}
const powerIds=Object.keys({...Galaxy.data.weaponIDs,...Galaxy.data.passiveIDs});
function trainingEvolves(id){return !!Galaxy.data.weaponIDs[id]&&!!Galaxy.sheet(id)[0].evoInto&&!["darts","flechettes"].includes(id)}
function trainingCap(id=testPower){return Galaxy.sheet(id).length+Number(trainingEvolves(id))}
const practiceModifierRank=id=>Math.min(4,Galaxy.sheet(id).length);
let practiceModifier="";
const labTabs=[...$("lab").querySelectorAll("[data-lab-panel]")];
const practiceGroups={
  "lab-operatives":{"Jedi":[0,1,2,4,9,15,16],"Rebels":[5,6,14,19],"Dark side":[8,10,12,13,20],"Hunters & troops":[3,7,11,17,18]},
  "lab-gear":{"Sabers":["saber","throw","twins","rotors","sundering","staff","handBlades"],"Force":["pulse","choke","fault","lightning","mind","stasisBeam"],"Blasters":["bolt","caster","dl44","holdout"],"Launchers":["plasmaDarts","flechettes","darts","rockets","disc"],"Support":["remote","booma","goldWing","redWing"]},
  "lab-passives":{"Armament":["lens","emitter","accelerator","stasis","splitter","cell"],"Survival":["plating","core","bacta","boots","magnet","rescue"],"Rewards":["luck","archive","ration","beacon"],"Relics":["vault","silverFocus","goldFocus","wardShard","wrathShard"]},
  "modlabel":{"Power":["","emitter","splitter","cell"],"Handling":["stasis","accelerator","lens"]},
  "lab-pickups":{"Support":["seismic","ywing","superlaser"],"Strikes":["tiebomber","orbital","gunship"]}
};
function fitPracticeOptions(){
  const panel=$("lab-options");
  if(panel.hidden)return;
  const field=$("lab-sheet").querySelector("fieldset:not([hidden])");
  const groups=practiceGroups[field.id],nav=$("lab-groups");
  const previous=nav.dataset.field===field.id?nav.dataset.group:"";
  nav.hidden=true;nav.replaceChildren();field.classList.remove("grouped");
  if(!groups)return;
  const options=[...field.querySelectorAll("button[data-value]")];
  for(const b of options)b.hidden=false;
  if(panel.scrollHeight<=panel.clientHeight+1)return;
  field.classList.add("grouped");nav.hidden=false;nav.dataset.field=field.id;
  function select(label){
    nav.dataset.group=label;
    const values=groups[label].map(String);
    for(const b of options)b.hidden=!values.includes(b.dataset.value);
    for(const b of nav.children)b.setAttribute("aria-pressed",String(b.textContent===label));
    panel.scrollTop=0;
  }
  for(const label of Object.keys(groups)){
    const b=document.createElement("button");b.type="button";b.textContent=label;
    b.onclick=()=>select(label);nav.append(b);
  }
  const selected=options.find(b=>b.getAttribute("aria-pressed")==="true");
  select(previous&&groups[previous]?previous:Object.keys(groups).find(k=>groups[k].map(String).includes(selected?.dataset.value))||Object.keys(groups)[0]);
}
new ResizeObserver(()=>{
  $("game").style.setProperty("--lab-height",$("lab").offsetHeight+"px");
  fitPracticeOptions();
}).observe($("lab"));
window.addEventListener("resize",fitPracticeOptions);
function showLabPanel(id){
  $("lab-options").hidden=!id;
  for(const tab of labTabs){
    const open=tab.dataset.labPanel===id;
    $(tab.dataset.labPanel).hidden=!open;
    tab.setAttribute("aria-expanded",String(open));
  }
  if(id)fitPracticeOptions();
}
function closeLabPanel(){
  const tab=labTabs.find(button=>button.getAttribute("aria-expanded")==="true");
  showLabPanel("");
  tab?.focus({preventScroll:true});
}
for(const tab of labTabs)tab.onclick=()=>showLabPanel(tab.getAttribute("aria-expanded")==="true"?"":tab.dataset.labPanel);
$("lab-sheet").addEventListener("click",e=>{if(e.target.closest("button"))closeLabPanel()});
$("lab").addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("lab-options").hidden){e.preventDefault();e.stopPropagation();closeLabPanel()}
});
function labButtons(id,items,choose){
  const group=$(id);
  for(const [value,name] of items){
    const button=document.createElement("button");
    button.textContent=name;button.dataset.value=value;group.append(button);
  }
  group.onclick=e=>{const button=e.target.closest("button");if(button&&!button.disabled)choose(button.dataset.value)};
}
function markLab(id,value){
  for(const button of $(id).children)button.setAttribute("aria-pressed",String(button.dataset.value===String(value)));
}
labButtons("modifier",[["","None"],...["emitter","stasis","splitter","accelerator","cell","lens"].map(k=>[k,gear[k][0]+" "+["","I","II","III","IV"][practiceModifierRank(k)]])],id=>{practiceModifier=id;demo()});
labButtons("rare-pickups",Object.entries(Galaxy.rareSupplies),kind=>{
  if(testing&&run?.mode==="play")run.drops.push({kind,v:0,x:run.x+42,y:run.y+12});
});
$("supplies").onclick=()=>{
 if(!testing||run.mode!=="play")return;
 if(!run.previewXP)run.xp=0;
 run.previewXP=true;run.hp=Math.min(run.hp,run.maxHp*.7);
 run.drops.push({kind:"bacta",v:0,x:run.x+32,y:run.y+14});
 const reach=(73+(run.gear.magnet||0)*32)*(pilot===1?1.45:1);
 for(let i=0;i<8;i++){
   const a=i*.78,r=reach+i*15;
   run.drops.push({x:run.x+Math.cos(a)*r,y:run.y+Math.sin(a)*r,v:1,pull:true,wake:run.t+i*.13});
 }
};
$("impact").onclick=()=>{
 if(!testing||run.mode!=="play")return;
 run.inv=0;run.hp=Math.max(run.hp,run.maxHp*.5);
 run.hurt(18,run.facing+Math.PI,true,true);
 hud();draw();
};

function demo(){
 $("drill-throw").hidden=true;
 const active=!!Galaxy.data.weaponIDs[testPower],evolves=trainingEvolves(testPower);
 run=new Galaxy.Survivor(pilot,world);syncViewport();run.training=true;run.nextElite=Infinity;run.spawnAt=Infinity;run.gear={};run.t=1;run.x=0;run.y=0;run.facing=0;
 if(!active)run.gear[Galaxy.starter(pilot)]=1;
 const modifier=practiceModifier;
 if(active&&modifier)run.gear[modifier]=practiceModifierRank(modifier);
 const modifierTab=labTabs.find(tab=>tab.dataset.labPanel==="modlabel");
 if(modifierTab)modifierTab.hidden=!active;
 if(!active&&!$("modlabel").hidden)showLabPanel("");
 if(active)run.gear[testPower]=evolves&&testRank===trainingCap()?9:testRank;
 else for(let rank=0;rank<testRank;rank++)run.upgrade(testPower);
 if(["siphon","bacta"].includes(testPower))run.hp=run.maxHp*.5;
 
 const targetType=run.stage.waves[0].enemies[0]||"BAT1";
 for(let j=0;j<8;j++){const e=run.spawnUnit(targetType,false,0,{x:32+(j%4)*25,y:(j<4?-1:1)*(14+7*(j%3))});e.hp=e.maxHp=j===0?165:65}
 if(["magnet","archive","ration","cipher"].includes(testPower))for(let j=0;j<12;j++){const a=j*Math.PI/6,r=80+32*(j%4);run.drops.push({x:Math.cos(a)*r,y:Math.sin(a)*r,v:1})}
 run.refreshStats();if(active)run.advanceWeapons(0);
 run.spawnAt=3.5;
 $("zone").textContent="TRAINING / "+worlds[world][0];
 markLab("swap",pilot);markLab("rack",testPower);markLab("lab-passive-list",testPower);markLab("grade",testRank);markLab("modifier",modifier);
 for(const button of $("grade").children){
   const rank=Number(button.dataset.value);
   button.hidden=rank>trainingCap();
   button.textContent=evolves&&rank===trainingCap()?"Evolved":String(rank);
 }
 $("max-rank").textContent=testRank===trainingCap()?"Base":evolves?"Evolve":"Max";
 $(active?"rack":"lab-passive-list").title=Galaxy.equipmentText[testPower]||Galaxy.describe(Galaxy.sheet(testPower)[0]);
 screen="";carry=0;kitKey="";hud();dialog();draw();
}
$("deflect-drill").onclick=()=>{
 if(!testing||run.mode!=="play")return;
 pilot=1;world=1;testPower="throw";testRank=1;demo();
 run.deflectDrill=true;run.enemies=[];run.shots=[];run.fx=[];run.gear={};run.spawnAt=Infinity;
 run.y=92;
 for(let i=-1;i<=1;i++){
   run.spawn(0);const e=run.enemies.at(-1);
   Object.assign(e,{x:170,y:92+i*30,speed:0,hp:600,maxHp:600,nextAttack:run.t+1+(i+1)*1.3});
 }
 $("drill-throw").hidden=false;$("zone").textContent="TRAINING / FIRING LINE";
 run.notice="Move into a bolt to reflect it";run.messageUntil=run.t+4;
 draw();
};
$("drill-throw").onclick=()=>{if(testing&&run.deflectDrill&&run.mode==="play"&&!run.saberAway)run.fire("throw",1)};
function swapPilot(){pilot=rosterOrder[(rosterOrder.indexOf(pilot)+1)%rosterOrder.length];testPower=Galaxy.starter(pilot);testRank=1;demo()}
function cyclePower(delta){testPower=powerIds[(powerIds.indexOf(testPower)+delta+powerIds.length)%powerIds.length];testRank=1;demo()}
function cycleRank(){const cap=trainingCap();testRank=testRank%cap+1;demo()}
$("test-launch").onclick=()=>{testing=true;testPower=Galaxy.starter(pilot);testRank=1;start();demo()};
$("max-rank").onclick=()=>{const cap=trainingCap();testRank=testRank===cap?1:cap;demo()};
labButtons("swap",rosterOrder.map(id=>[id,pilots[id].name]),id=>{pilot=Number(id);testPower=Galaxy.starter(pilot);testRank=1;demo()});
for(const [group,items] of [["rack",Galaxy.data.weaponIDs],["lab-passive-list",Galaxy.data.passiveIDs]]){
  labButtons(group,Object.keys(items).map(id=>[id,gear[id][0]]),id=>{testPower=id;testRank=1;demo()});
}
labButtons("grade",Array.from({length:Math.max(...powerIds.map(id=>trainingCap(id)))},(_,i)=>[i+1,i+1]),rank=>{testRank=Number(rank);demo()});
$("replay").onclick=demo;$("leave").onclick=home;
let seismicQuiet=false;
function setSeismicQuiet(quiet){
  if(quiet===seismicQuiet)return;
  seismicQuiet=quiet;
  CombatAudio.setQuiet(quiet);SectorMusic.setMuted(quiet);MenuMusic.setMuted(quiet);
}
function lightningVolume(effects){
  let level=0;
  for(const f of effects){
    if(f.life<=0)continue;
    if(f.k==="lightning")return 1;
    if(f.k==="reckoningBolt")level=.35;
  }
  return level;
}
function updateMissionAudio(){
  syncInquisitorOutro();
  setSeismicQuiet(run.fields.some(f=>f.k==="seismic"&&!f.sounded));
  const playing=sound&&!document.hidden&&run.mode==="play"&&!showingChest()&&!Coop.blocked();
  const lightningLevel=playing?Math.max(lightningVolume(run.fx),run.wingmate?lightningVolume(run.wingmate.fx):0):0;
  CombatAudio.syncLightning(audio,lightningLevel);
  CombatAudio.syncSabers(audio,[run,run.wingmate,Coop.guest?run.partner:null,run.ally,run.secondAlly],playing&&!seismicQuiet);
  SectorMusic.update(audio,playing&&profile.music&&!testing&&!seismicQuiet?run.world:null,run.boss);
}
function tuneRenderQuality(ms,now){
  if(resolutionMode==="high")return;
  const nativeView=typeof window!=="undefined"&&typeof viewWidth==="number"&&typeof viewHeight==="number"&&ultraHDRender(viewWidth,viewHeight,window.devicePixelRatio||1);
  if(resolutionMode==="auto"&&(nativeView||ultraHDScreen()))return;
  if(!(ms>0&&ms<120))return;
  renderQualityAvg=renderQualityAvg?renderQualityAvg+(ms-renderQualityAvg)*.06:ms;
  const down=renderQualityAvg>20,up=resolutionMode==="auto"&&renderQualityAvg<14;
  if(!down&&!up)return;
  if(now-renderQualityAt<(down?2500:5000))return;
  const low=resolutionMode==="low"?LOW_QUALITY_FLOOR:1,max=resolutionMode==="auto"?renderQualityMax:1;
  let target=down?Math.max(low,renderQuality-.15):Math.min(max,renderQuality+.05);
  target=Math.floor(target*20)/20;
  if(Math.abs(target-renderQuality)<.04)return;
  renderQuality=target;renderQualityAt=now;resize();
}
const soloRenderFrames=new WeakMap();
function drawSoloFrame(){
  let rendered=soloRenderFrames.get(run);
  if(!rendered){rendered={};soloRenderFrames.set(run,rendered)}
  const rupture=!!run.fx?.some(f=>f.k==="rupture"&&f.life>0);
  if((run.mode==="play"||run.mode==="lost"||run.mode==="won"&&!rupture)&&!Coop.other()&&rendered.mode===run.mode&&rendered.t===run.t&&rendered.width===viewWidth&&rendered.height===viewHeight&&rendered.ratio===renderRatio&&rendered.motion===reducedMotion&&rendered.rupture===rupture)return;
  draw();
  Object.assign(rendered,{mode:run.mode,t:run.t,width:viewWidth,height:viewHeight,ratio:renderRatio,motion:reducedMotion,rupture});
}
let lastDraftAt=-Infinity;
function frame(now){
  const elapsed=previous?Math.max(0,(now-previous)/1000):0,dt=Math.min(.12,elapsed);previous=now;
  if(run&&run.mode==="play"&&!document.hidden)tuneRenderQuality(elapsed*1000,now);
  if(run&&(run.mode==="choice"||run.wingmate?.mode==="choice"))lastDraftAt=now;
  let pad=null;try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
  if(pad){
    const held=Array.from(pad.buttons,b=>b.pressed),pressed=i=>held[i]&&!previousPadButtons[i];
    const padX=held[15]?1:held[14]?-1:pad.axes[0]>.65?1:pad.axes[0]<-.65?-1:0;
    const padY=held[13]?1:held[12]?-1:pad.axes[1]>.65?1:pad.axes[1]<-.65?-1:0;
    const padMoved=padX!==previousPadX||padY!==previousPadY;
    if((padMoved&&(padX||padY))||held.some((b,i)=>b&&!previousPadButtons[i]))document.body.classList.add("pad-nav");
    const labFocus=testing&&run?.mode==="play"&&$("lab").contains(document.activeElement);
    if(!$("doctrine-picker").hidden&&pressed(1))closeDoctrinePicker();
    else if(labFocus&&pressed(1)){if($("lab-options").hidden)document.activeElement.blur();else closeLabPanel()}
    else if(!$("unlocks").hidden&&pressed(1))$("unlocks-back").click();
    else if(!$("lobby").hidden&&pressed(1))$("lobby-back").click();
    else if(!$("shop").hidden&&pressed(1))closeShop();
    else if(!run&&pressed(1)&&!atTitle()){
      if($("menu").classList.contains("choose-sector")){phoneSetup(false);$("pilots").children[rosterOrder.indexOf(pilot)].focus()}
      else menuView(true);
    }
    else if(showingChest()){if(pressed(0)||pressed(1))closeChest()}
    else if(pressed(1)&&run?.mode==="choice"&&banishMode){banishMode=false;drawChoiceMenu()}
    else if((pressed(9)||pressed(1))&&run)pause();
    else if(run?.mode==="choice"){
      const list=[...$("modal").querySelectorAll("button:not(:disabled),summary")].filter(el=>el.getClientRects().length),index=list.indexOf(document.activeElement);
      if(pressed(0)&&!choiceLocked())(index<0?list[0]:list[index])?.click();
      else if((padX||padY)&&(padMoved||now-padMoveAt>240)){
        navMove($("modal"),padX,padY)?.focus();
        padMoveAt=now;
      }
    }
    else if(testing&&run?.mode==="play"){
      if(labFocus){
        if(padMoved&&(padX||padY))navMove($("lab"),padX,padY)?.focus();
        else if(pressed(0))document.activeElement.click();
      }else if(pressed(13))$("lab").querySelector("button:not([hidden])")?.focus();
      else if(pressed(4))swapPilot();
      else if(pressed(5))cycleRank();
      else if(pressed(14))cyclePower(-1);
      else if(pressed(15))cyclePower(1);
      else if(pressed(0))demo();
    }else if(!run||run.mode!=="play"){
      const scope=!$("doctrine-picker").hidden?$("doctrine-picker"):!$("unlocks").hidden?$("unlocks"):!$("shop").hidden?$("shop"):run?$("modal"):!$("lobby").hidden?$("lobby"):$("menu"),list=navCells(scope),idx=list.indexOf(document.activeElement);
      const active=list[idx];
      if(active?.tagName==="SELECT"&&(pressed(14)||pressed(15)||pressed(0))&&active.options.length){
        active.selectedIndex=(active.selectedIndex+(pressed(14)?-1:1)+active.options.length)%active.options.length;
        active.dispatchEvent(new Event("change"));
      }else if(pressed(0))(idx<0?list[0]:active)?.click();
      else if(padMoved&&(padX||padY))navMove(scope,padX,padY)?.focus();
    }
    previousPadButtons=held;previousPadX=padX;previousPadY=padY;
  }else{previousPadButtons=[];previousPadX=0;previousPadY=0}
  if(Coop.guest&&run){
    Coop.guestInput(now,pad,dt);updateMissionAudio();draw();requestAnimationFrame(frame);return;
  }
  if(run){
    if((!document.hidden||Coop.other())&&run.mode==="play"&&!showingChest()&&!Coop.blocked()){
      let mx=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),my=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"));
      if(stick){mx+=stick.dx/35;my+=stick.dy/35}
      if(pad&&!(testing&&$("lab").contains(document.activeElement))){
        const [lx=0,ly=0,rx=0,ry=0]=pad.axes;
        const useRight=Math.max(Math.abs(rx),Math.abs(ry))>Math.max(Math.abs(lx),Math.abs(ly));
        const x=useRight?rx:lx,y=useRight?ry:ly;
        mx+=Math.abs(x)>.15?x:0;my+=Math.abs(y)>.15?y:0;
      }
      const simulationDelta=now-lastDraftAt<250?Math.min(dt,1/60):dt;
      carry+=simulationDelta;
      const stalled=elapsed>.25;
      const clockOverflow=(document.hidden||stalled?0:elapsed-simulationDelta)/Math.max(1,Math.floor(carry*60));
      while(carry>=1/60&&run.mode==="play"&&!showingChest()&&!Coop.blocked()){Coop.prepare(1/60);run.step(1/60,mx,my,clockOverflow);Coop.after();carry-=1/60;if(openMerchantOnContact())break}
    }else{
      carry=0;
      if(run.mode==="won")run.fx=run.fx.filter(f=>f.k!=="rupture"||(f.life-=dt)>0);
    }
    updateMissionAudio();
    if(sound&&audio&&!showingChest())for(const event of run.events){
      if((event==="pickup"||event==="meter")&&run.events.has("level"))continue;
      CombatAudio.play(audio,event,run);
    }
    Coop.snapshot(now);syncCampaign();run.events.clear();
    if(run.wingmate)Coop.status(run.downed?"Operative down · spectating wingmate":run.reviveChest?"Recover the revive chest":run.mode==="play"&&!showingChest()&&Coop.blocked()?"Waiting for wingmate…":"Co-op · P1 "+pilots[pilot].name);
    if(run.wingmate){
      const {shots,fx,fields}=run;
      try{run.shots=shots.concat(run.wingmate.shots);run.fx=fx.concat(run.wingmate.fx);run.fields=fields.concat(run.wingmate.fields);draw()}
      finally{Object.assign(run,{shots,fx,fields})}
    }else drawSoloFrame();
    hud();dialog();

  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

fetch("build-time.txt").then(response=>response.ok?response.text():"").then(value=>{
  const stamp=value.trim();
  if(!/^\d{4}-\d{2}-\d{2}T/.test(stamp))return;
  const date=new Date(stamp);
  if(!Number.isFinite(date.getTime()))return;
  const time=$("build-time"),zone={timeZone:"America/Chicago"};
  time.dateTime=stamp;
  time.textContent=date.toLocaleDateString("en-US",{...zone,year:"numeric",month:"short",day:"numeric"})+" · "+date.toLocaleTimeString("en-US",{...zone,hour:"numeric",minute:"2-digit",timeZoneName:"short"});
}).catch(()=>{});

if(Coop.guest){
  $("menu-back").hidden=true;
  FirebaseGame.prepareOffer();
  $("pause").textContent="Leave";$("pause").setAttribute("aria-label","Leave co-op mission");
  $("launch").textContent="Join host’s mission";$("launch").onclick=()=>{unlockAudio();Coop.join()};
  document.querySelector(".mission-settings").hidden=true;
  $("sector-heading").textContent="Join the host";
  $("sector-legend").hidden=true;
  $("sector-board").hidden=true;
  $("sector-invitation").hidden=false;
  $("next-sector").textContent="Continue to invitation ▸";
  for(const id of ["continue","test-launch","shop-launch","browse-games"])$(id).hidden=true;
}
