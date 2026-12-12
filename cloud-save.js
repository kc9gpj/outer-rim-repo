(()=>{
  const key="outerrim.cloud.v2",button=$("cloud-account"),status=$("cloud-status");
  const snapshot=()=>JSON.stringify(Campaign.progress());
  const binding=()=>JSON.parse(localStorage.getItem(key)||"null");
  let cloud=null,busy=false,pending=false,timer,creditTimer;
  const resetKey="outerrim.v2.progressReset";
  const stamp=m=>m?.stamp||"";
  function schedule(){clearTimeout(creditTimer);creditTimer=null;clearTimeout(timer);timer=setTimeout(sync,300)}
  window.addEventListener("wingcredits",()=>{
    if(!creditTimer)creditTimer=setTimeout(()=>{creditTimer=null;sync()},10000);
  });
  function side(local,remote,base,hasRemote){
    if(local===remote)return "same";
    if(base!==undefined&&remote===base)return "local";
    return hasRemote||base!==undefined?"remote":"local";
  }
  async function decodeMission(m){
    if(!m)return null;
    const data=JSON.parse(await CoopSync.unpack(m.body));
    if(stamp(data)!==m.stamp||data?.state?.missionId!==m.id||!Campaign.restore(structuredClone(data)))throw Error("Invalid cloud checkpoint");
    return data;
  }
  async function sync(){
    const user=cloud?.auth.currentUser;
    if(!user||user.isAnonymous)return;
    if(busy){pending=true;return}
    busy=true;
    try{
      const {dbSdk,ref}=cloud,uid=user.uid,path=ref("profilesV2/"+uid);
      const remote=(await dbSdk.get(path)).val(),rev=remote?.revision||0,local=snapshot(),base=binding();
      const current=Campaign.missionSave(),token=stamp(current),other=remote?.mission;
      const active=()=>cloud.auth.currentUser?.uid===uid;
      const unchanged=()=>active()&&snapshot()===local&&stamp(Campaign.missionSave())===token;
      if(!active())return;
      const same=base?.uid===uid;
      const stale=!!remote?.reset&&same&&base.reset!==remote.reset;
      const profileSide=stale||base&&!remote?"remote":side(local,remote?.data,same?base.data:undefined,!!remote);
      let progress=JSON.parse(profileSide==="remote"?(remote?.data||JSON.stringify(Campaign.freshProgress())):local);
      if(profileSide==="remote"&&remote?.reset&&!progress.journal)progress=Campaign.freshProgress();
      if(!Number.isFinite(progress.playTime)||progress.playTime<0)progress.playTime=same?JSON.parse(local).playTime:0;
      const data=JSON.stringify(progress),paid=progress.bank.paid||{};
      const own=current&&!Object.hasOwn(paid,current.state.missionId)?current:null;
      const theirs=other&&!Object.hasOwn(paid,other.id)?other:null;
      const missionSide=stale||profileSide==="remote"?"remote":side(stamp(own),stamp(theirs),same?base.mission:undefined,!!theirs);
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
      status.textContent="Campaign synced.";
    }catch{status.textContent="Cloud sync unavailable. Progress saves here."}
    finally{busy=false;if(pending){pending=false;schedule()}}
  }
  async function load(){return cloud=await FirebaseGame.init()}
  function connected(){if(!localStorage.getItem(key))localStorage.setItem(key,"null");button.textContent="Sign out";window.dispatchEvent(new Event("cloudconnected"));schedule()}
  function reloadAfterReset(){
    run=null;activeSince=null;sessionMs=lastTimeSave=0;
    location.reload();
  }
  window.addEventListener("storage",e=>{if(e.key===resetKey&&e.newValue)reloadAfterReset()});
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const {auth,authSdk}=await load();
      if(auth.currentUser&&!auth.currentUser.isAnonymous){
        await authSdk.signOut(auth);await authSdk.signInAnonymously(auth);
        button.textContent="Sign in with Google";status.textContent="Signed out.";window.dispatchEvent(new Event("clouddisconnected"));return;
      }
      await authSdk.signInWithPopup(auth,new authSdk.GoogleAuthProvider());
      connected();
    }catch(e){status.textContent=e.code==="auth/popup-closed-by-user"?"Sign-in canceled.":"Google sign-in unavailable."}
    finally{button.disabled=false}
  };
  for(const event of ["campaignchange","missionchange","focus","online"])window.addEventListener(event,schedule);
  if(localStorage.getItem(key))load().then(({auth})=>{if(!auth.currentUser.isAnonymous)connected()}).catch(()=>{status.textContent="Progress saves here while offline."});
})();
