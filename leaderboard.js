(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory(root);
  else root.Leaderboard=factory(root);
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
  const MODES=["normal","hurry","inverse","endless"];
  const MODE_LABEL={normal:"Normal",hurry:"Hurry",inverse:"Inverse",endless:"Endless"};
  const MAX_WORLD=15;
  let cloud=null,panel=null,modeButtons=[],list=null,own=null,signed=false,watching=false,boardMode="normal",request=0,topUnsub=null,ownUnsub=null,topRows=[],ownRow=null,currentUid="";

  function modeOf(run){
    if(run.endless)return "endless";
    if(run.inverse)return "inverse";
    if(run.fast)return "hurry";
    return "normal";
  }
  function totals(run){
    let bosses=0,damage=0;
    for(const row of Object.values(run.scorecard||{})){
      bosses+=Number(row.bosses)||0;
      damage+=Math.max(0,(Number(row.damage)||0)-(Number(row.reaperDamage)||0));
    }
    return {bosses,damage};
  }
  function cleared(run){return run?.mode==="won"||run?.cleared===true}
  function scoreOf(run){
    const {bosses,damage}=totals(run);
    const base=Math.max(0,Number(run.kills)||0)*10+bosses*1000+Math.max(1,Number(run.level)||1)*100+Math.floor(damage/25)+Math.floor(Number(run.stageTime)||0)*2+(cleared(run)?5000:0);
    const multiplier=(run.fast?1.25:1)*(run.inverse?2:1)*(run.endless?1+.5*Math.max(0,(Number(run.cycle)||1)-1):1);
    return Math.round(base*multiplier);
  }
  function entryOf(run){
    const {bosses,damage}=totals(run);
    return {
      score:scoreOf(run),pilot:Number(run.pilot)||0,world:Number(run.world)||0,mode:modeOf(run),
      fast:!!run.fast,inverse:!!run.inverse,endless:!!run.endless,
      cycle:run.endless?Math.max(1,Number(run.cycle)||1):0,
      time:Math.floor(Number(run.stageTime)||0),level:Math.max(1,Number(run.level)||1),
      kills:Math.max(0,Number(run.kills)||0),bosses,damage:Math.round(damage),
      cleared:cleared(run),at:Date.now()
    };
  }
  function clock(seconds){
    const s=Math.max(0,Math.floor(Number(seconds)||0));
    return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  }
  function heroName(id){
    const roster=(typeof Galaxy!=="undefined"&&Galaxy.pilots)||(typeof pilots!=="undefined"&&pilots)||[];
    return roster[id]?.name||"Unknown";
  }
  function planetName(id){
    const worlds=(typeof Galaxy!=="undefined"&&Galaxy.worlds)||[];
    return worlds[id]?.[0]||"Unknown sector";
  }
  function heroColor(id){
    const roster=(typeof Galaxy!=="undefined"&&Galaxy.pilots)||(typeof pilots!=="undefined"&&pilots)||[];
    return roster[id]?.color||"#c9d7e2";
  }
  async function connection(){
    if(!cloud){
      if(typeof FirebaseGame==="undefined")throw Error("Firebase unavailable");
      cloud=await FirebaseGame.init();
    }
    return cloud;
  }
  async function submit(run){
    if(!run||run.leaderboardSubmitted||run.leaderboardSubmitting)return false;
    if(run.partialScore)return false;
    if(typeof testing!=="undefined"&&testing)return false;
    if(typeof Coop!=="undefined"&&(Coop.guest||Coop.other()))return false;
    if(run.wingmate)return false;
    if(binding()===null)return false;
    const world=Number(run.world);
    if(!Number.isInteger(world)||world<0||world>=MAX_WORLD)return false;
    const entry=entryOf(run);
    run.leaderboardSubmitting=true;run.leaderboardFailed=false;
    try{
      const {auth,dbSdk,ref}=await connection();
      const user=auth.currentUser;
      if(!user||user.isAnonymous)return false;
      const path=ref("leaderboards/"+entry.mode+"/"+user.uid);
      await dbSdk.runTransaction(path,current=>{
        if(current&&Number(current.score)>=entry.score)return;
        return entry;
      },{applyLocally:false});
      run.leaderboardSubmitted=true;
      if(typeof window!=="undefined")window.dispatchEvent(new Event("leaderboardchange"));
      return true;
    }catch{run.leaderboardFailed=true;return false}
    finally{run.leaderboardSubmitting=false}
  }
  function clearList(message){
    if(!list)return;
    list.replaceChildren();
    if(message){
      const li=document.createElement("li");
      li.className="lb-empty";
      li.textContent=message;
      list.append(li);
    }
  }
  function render(rows,ownRow,uid){
    if(!list)return;
    list.replaceChildren();
    if(!rows.length)clearList("No scores yet. Finish a run to claim first.");
    rows.forEach((row,index)=>{
      const li=document.createElement("li");
      const rank=document.createElement("span"),who=document.createElement("span"),points=document.createElement("span");
      rank.className="lb-rank";rank.textContent=String(index+1);
      who.className="lb-hero";
      const dot=document.createElement("i"),name=document.createElement("span"),map=document.createElement("small");
      dot.style.background=heroColor(row.pilot);name.className="lb-name";name.textContent=heroName(row.pilot);
      map.className="lb-map";map.textContent=" · "+planetName(row.world);
      who.append(dot,name,map);
      points.className="lb-score";points.textContent=Number(row.score||0).toLocaleString();
      const label=MODE_LABEL[row.mode]||boardMode;
      li.title=heroName(row.pilot)+" · "+planetName(row.world)+" · "+label+" · "+clock(row.time)+" · Level "+row.level+(row.cleared?" · Cleared":"");
      if(row.uid===uid)li.classList.add("own");
      li.append(rank,who,points);
      list.append(li);
    });
    if(own){
      own.textContent=ownRow?("Your best: "+Number(ownRow.score||0).toLocaleString()+" · "+heroName(ownRow.pilot)+" · "+planetName(ownRow.world)+" · "+clock(ownRow.time)):"Your best: none yet";
    }
  }
  function titleVisible(){
    const menu=document.getElementById("menu");
    return !!menu&&menu.classList.contains("at-title");
  }
  function stop(){
    request++;
    if(topUnsub){try{topUnsub()}catch{}topUnsub=null}
    if(ownUnsub){try{ownUnsub()}catch{}ownUnsub=null}
  }
  async function load(){
    if(!signed||!panel||panel.hidden||!titleVisible())return;
    stop();
    const token=request;
    try{
      const {auth,dbSdk,ref}=await connection();
      if(token!==request)return;
      const user=auth.currentUser;
      if(!user||user.isAnonymous){signed=false;panel.hidden=true;return}
      currentUid=user.uid;
      const base="leaderboards/"+boardMode;
      topUnsub=dbSdk.onValue(dbSdk.query(ref(base),dbSdk.orderByChild("score"),dbSdk.limitToLast(5)),snap=>{
        if(token!==request)return;
        topRows=Object.entries(snap.val()||{}).map(([uid,value])=>({uid,...value})).sort((a,b)=>Number(b.score)-Number(a.score));
        render(topRows,ownRow,currentUid);
      },()=>{if(token===request)clearList("Leaderboard unavailable. Try again later.")});
      ownUnsub=dbSdk.onValue(ref(base+"/"+user.uid),snap=>{
        if(token!==request)return;
        ownRow=snap.val()||null;
        render(topRows,ownRow,currentUid);
      },()=>{});
    }catch{
      if(token===request)clearList("Leaderboard unavailable. Try again later.");
    }
  }
  function binding(){try{return localStorage.getItem("outerrim.cloud.v2")}catch{return null}}
  function watch(){
    if(watching)return;
    watching=true;
    connection().then(({auth})=>{
      const update=()=>{
        signed=!!auth.currentUser&&!auth.currentUser.isAnonymous;
        panel.hidden=!signed;
        if(signed&&titleVisible())load();
        else stop();
        if(!signed){clearList("Sign in with Google to join the sector leaders.");if(own)own.textContent=""}
      };
      auth.onAuthStateChanged(update);
    }).catch(()=>{watching=false;panel.hidden=true});
  }
  function init(){
    if(panel)return;
    panel=document.getElementById("leaderboard");
    if(!panel)return;
    modeButtons=[...panel.querySelectorAll("[data-mode]")];
    list=document.getElementById("leaderboard-list");
    own=document.getElementById("leaderboard-own");
    const preferred=typeof profile!=="undefined"&&profile?(profile.endless?"endless":profile.inverse?"inverse":profile.fast?"hurry":"normal"):"normal";
    boardMode=MODES.includes(preferred)?preferred:"normal";
    for(const button of modeButtons){
      button.setAttribute("aria-pressed",String(button.dataset.mode===boardMode));
      button.onclick=()=>{
        boardMode=button.dataset.mode;
        for(const other of modeButtons)other.setAttribute("aria-pressed",String(other===button));
        load();
      };
    }
    panel.hidden=true;
    window.addEventListener("cloudconnected",watch);
    window.addEventListener("clouddisconnected",()=>{stop();signed=false;panel.hidden=true;clearList("Sign in with Google to join the sector leaders.");if(own)own.textContent=""});
    window.addEventListener("menuview",()=>{if(signed&&titleVisible())load();else stop()});
    window.addEventListener("pagehide",stop);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(signed&&titleVisible())load()});
    if(binding()!==null)watch();
  }
  if(typeof document!=="undefined"){
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
    else init();
  }
  return {MODES,score:scoreOf,mode:modeOf,entry:entryOf,submit,load,init};
});
