(()=>{
  const key="outerrim.cloud.v2",button=$("cloud-account"),status=$("cloud-status"),choices=$("cloud-conflict");
  const snapshot=()=>JSON.stringify(Campaign.progress());
  const blank=()=>{const p=Campaign.progress();return !p.journal?.totals?.some(Boolean)&&!p.journal?.collection?.length&&!p.bank.crew?.length&&!p.wins.length&&!p.recruits.length&&!p.sector&&!p.routes?.length&&!p.legacySidious&&!p.bank.credits&&!Object.keys(p.bank.ranks).length&&!Object.keys(p.bank.paid).length};
  const binding=()=>JSON.parse(localStorage.getItem(key)||"null");
  const missionChoices=$("mission-conflict");
  let cloud=null,busy=false,pending=false,timer,creditTimer,choice=null,missionChoice=null;
  let resetting=false,syncDone=Promise.resolve();
  const resetKey="outerrim.v2.progressReset";
  const stamp=m=>m?.stamp||"";
  function schedule(){clearTimeout(creditTimer);creditTimer=null;clearTimeout(timer);timer=setTimeout(sync,300)}
  window.addEventListener("wingcredits",()=>{
    if(!creditTimer)creditTimer=setTimeout(()=>{creditTimer=null;sync()},10000);
  });
  function side(local,remote,base,empty,hasRemote,decision,conflict){
    if(local===remote)return "same";
    if(decision)return decision;
    if(base!==undefined){
      if(local===base)return "remote";
      if(remote===base)return "local";
    }else{
      if(empty&&hasRemote)return "remote";
      if(!hasRemote)return "local";
    }
    return conflict;
  }
  function missionLabel(data){
    if(!data)return "No active mission";
    const s=data.state;
    return worlds[s.world][0]+" · "+pilots[s.pilot].name+" · Level "+s.level+" · "+missionTime(s.t*(s.fast?2:1)+(s.stageOffset||0),s.fast)+(s.fast?" · Hurry":"");
  }
  async function decodeMission(m){
    if(!m)return null;
    const data=JSON.parse(await CoopSync.unpack(m.body));
    if(stamp(data)!==m.stamp||data?.state?.missionId!==m.id||!Campaign.restore(structuredClone(data)))throw Error("Invalid cloud checkpoint");
    return data;
  }
  async function sync(){
    const user=cloud?.auth.currentUser;
    if(resetting||!user||user.isAnonymous)return;
    if(busy){pending=true;return}
    busy=true;let done;syncDone=new Promise(resolve=>done=resolve);
    try{
      const {dbSdk,ref}=cloud,uid=user.uid,path=ref("profilesV2/"+uid);
      const remote=(await dbSdk.get(path)).val(),rev=remote?.revision||0,local=snapshot(),base=binding();
      const current=Campaign.missionSave(),token=stamp(current),other=remote?.mission;
      const active=()=>cloud.auth.currentUser?.uid===uid;
      const unchanged=()=>active()&&snapshot()===local&&stamp(Campaign.missionSave())===token;
      if(!active())return;
      const same=base?.uid===uid;
      const stale=!!remote?.reset&&same&&base.reset!==remote.reset;
      const preferenceKey="outerrim.v2.preferCloud."+uid;
      const conflict=localStorage.getItem(preferenceKey)==="1"?"remote":"choose";
      function rememberCloud(side){
        if(side==="remote"&&active())localStorage.setItem(preferenceKey,"1");
      }
      const decision=(c,value)=>c?.uid===uid&&c.rev===rev&&c.value===value?c.side:null;
      const progressDecision=decision(choice,local);
      const profileSide=stale?"remote":base&&!same&&!remote&&!progressDecision?"choose":side(local,remote?.data,same?base.data:undefined,!base&&blank(),!!remote,progressDecision,conflict);
      choices.hidden=true;missionChoices.hidden=true;
      if(profileSide==="choose"){
        choices.hidden=false;$("cloud-remote").hidden=!remote;
        status.textContent="Choose which campaign to keep.";
        for(const side of ["local","remote"])$("cloud-"+side).onclick=()=>{rememberCloud(side);choice={uid,rev,value:local,side};schedule()};
        return;
      }
      let data=profileSide==="remote"?remote.data:local;
      if(profileSide==="remote"&&remote.reset&&!JSON.parse(data).journal)data=JSON.stringify(Campaign.freshProgress());
      const paid=JSON.parse(data).bank.paid;
      const own=current&&!Object.hasOwn(paid,current.state.missionId)?current:null;
      const theirs=other&&!Object.hasOwn(paid,other.id)?other:null;
      const missionDecision=decision(missionChoice,token);
      const missionSide=stale?"remote":base&&!same&&own&&!other&&!missionDecision?conflict:side(stamp(own),stamp(theirs),same?base.mission:undefined,!own,!!theirs,missionDecision,conflict);
      if(missionSide==="choose"){
        const fromCloud=await decodeMission(theirs);
        if(!unchanged()){pending=true;return}
        missionChoices.hidden=false;status.textContent="Choose the active mission to keep.";
        for(const [side,name,save] of [["local","This browser",own],["remote","Always use cloud for conflicts",fromCloud]]){
          const btn=$("mission-"+side);btn.textContent=name+" · "+missionLabel(save);
          btn.onclick=()=>{rememberCloud(side);missionChoice={uid,rev,value:token,side};schedule()};
        }
        return;
      }
      const useRemote=missionSide==="remote";
      const nextStamp=useRemote?stamp(theirs):stamp(own);
      const replace=nextStamp!==token;
      if(run&&(replace||profileSide==="remote")){status.textContent="Cloud save ready at the main menu.";return}
      let next=useRemote||missionSide==="same"?theirs:null;
      if(missionSide==="local"&&own)next={stamp:own.stamp,id:own.state.missionId,body:await CoopSync.pack(JSON.stringify(own))};
      const restored=replace?await decodeMission(next):null;
      if(!unchanged()){pending=true;return}
      let revision=rev;
      if(data!==remote?.data||nextStamp!==stamp(other)){
        revision++;
        const record={revision,data};if(remote?.reset)record.reset=remote.reset;if(next)record.mission=next;
        const result=await dbSdk.runTransaction(path,old=>(!old||old.revision===rev)?record:undefined,{applyLocally:false});
        if(!result.committed){pending=true;return}
      }
      if(!active())return;
      if((replace||profileSide==="remote")&&(!unchanged()||run)){pending=true;return}
      if(profileSide==="remote"){Campaign.restoreProgress(JSON.parse(data));Object.assign(profile,Campaign.profile());pilot=profile.pilot;world=profile.world}
      if(replace){if(!Campaign.replaceMission(restored))throw Error("Local saving unavailable");savedMission=Campaign.restore()}
      if(replace||profileSide==="remote")select();
      localStorage.setItem(key,JSON.stringify({uid,revision,data,mission:nextStamp,reset:remote?.reset}));
      choice=missionChoice=null;
      status.textContent="Campaign synced.";
    }catch{status.textContent="Cloud sync unavailable. Progress saves here."}
    finally{busy=false;done();if(pending){pending=false;schedule()}}
  }
  async function load(){return cloud=await FirebaseGame.init()}
  function connected(){if(!localStorage.getItem(key))localStorage.setItem(key,"null");button.textContent="Sign out";schedule()}
  function reloadAfterReset(){
    run=null;activeSince=null;sessionMs=lastTimeSave=0;
    location.reload();
  }
  window.addEventListener("storage",e=>{if(e.key===resetKey&&e.newValue)reloadAfterReset()});
  $("clear-progress").onclick=async()=>{
    if(resetting||run)return;
    const menu=$("menu");resetting=true;menu.inert=true;
    try{
      await syncDone;
      if(localStorage.getItem(key)&&!cloud)await load();
      const user=cloud?.auth.currentUser,account=user&&!user.isAnonymous?user:null;
      const target=account?"this browser and the Google save for "+(account.email||"your signed-in account"):"this browser. To also clear a Google save, cancel and sign in first";
      if(!window.confirm("Clear all progress? This permanently erases unlocks, credits, upgrades and the saved mission from "+target+". This cannot be undone."))return;
      const reset=crypto.randomUUID?.()||Date.now()+"."+Math.random();
      if(account){
        if(!navigator.onLine)throw Error("offline");
        const data=JSON.stringify(Campaign.freshProgress());
        const result=await cloud.dbSdk.runTransaction(cloud.ref("profilesV2/"+account.uid),old=>
          cloud.auth.currentUser?.uid===account.uid?{revision:(old?.revision||0)+1,reset,data}:undefined,{applyLocally:false});
        if(!result.committed)throw Error("reset canceled");
        localStorage.setItem(key,JSON.stringify({uid:account.uid,revision:result.snapshot.val().revision,reset,data,mission:""}));
      }else localStorage.removeItem(key);
      Campaign.clearProgress(reset);
      reloadAfterReset();
    }catch{status.textContent="Could not finish clearing progress. Check your connection and try again."}
    finally{resetting=false;menu.inert=false}
  };
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const {auth,authSdk}=await load();
      if(auth.currentUser&&!auth.currentUser.isAnonymous){
        await authSdk.signOut(auth);await authSdk.signInAnonymously(auth);
        button.textContent="Sign in with Google";status.textContent="Signed out.";choices.hidden=missionChoices.hidden=true;return;
      }
      await authSdk.signInWithPopup(auth,new authSdk.GoogleAuthProvider());
      connected();
    }catch(e){status.textContent=e.code==="auth/popup-closed-by-user"?"Sign-in canceled.":"Google sign-in unavailable."}
    finally{button.disabled=false}
  };
  for(const event of ["campaignchange","missionchange","focus","online"])window.addEventListener(event,schedule);
  if(localStorage.getItem(key))load().then(({auth})=>{if(!auth.currentUser.isAnonymous)connected()}).catch(()=>{status.textContent="Progress saves here while offline."});
})();
