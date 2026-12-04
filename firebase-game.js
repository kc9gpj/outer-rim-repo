const FirebaseGame=(()=>{
  const emulator=["localhost","127.0.0.1"].includes(location.hostname)&&new URLSearchParams(location.search).has("firebaseEmulator");
  const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
  let loading;
  async function init(){
    if(!loading)loading=load().catch(error=>{loading=null;throw error});
    return loading;
  }
  async function load(){
    const base="https://www.gstatic.com/firebasejs/13.4.0/";
    const [appSdk,authSdk,dbSdk]=await Promise.all(["firebase-app","firebase-auth","firebase-database"].map(id=>import(base+id+".js")));
    const config=emulator?{projectId:"demo-outer-rim",apiKey:"demo-key",appId:"demo-app",authDomain:"localhost",databaseURL:"https://demo-outer-rim-default-rtdb.firebaseio.com"}:firebaseGameConfig;
    const app=appSdk.getApps()[0]||appSdk.initializeApp(config),auth=authSdk.getAuth(app),db=dbSdk.getDatabase(app);
    if(emulator&&!auth.emulatorConfig){
      authSdk.connectAuthEmulator(auth,"http://127.0.0.1:19099",{disableWarnings:true});
      dbSdk.connectDatabaseEmulator(db,"127.0.0.1",19000);
    }
    await auth.authStateReady();
    if(!auth.currentUser)await authSdk.signInAnonymously(auth);
    return {auth,authSdk,db,dbSdk,ref:path=>dbSdk.ref(db,path)};
  }
  async function listings(){
    const {ref,dbSdk}=await init();
    const snap=await dbSdk.get(dbSdk.query(ref("publicRooms"),dbSdk.orderByChild("updated"),dbSdk.startAt(Date.now()-60000),dbSdk.limitToLast(100)));
    return Object.entries(snap.val()||{}).map(([id,r])=>({id:id+"."+r.ticket,world:r.world,fast:r.fast,elapsed:r.elapsed}));
  }
  async function description(pc,type){
    await pc.setLocalDescription(type==="offer"?await pc.createOffer():await pc.createAnswer());
    if(pc.iceGatheringState!=="complete")await new Promise(resolve=>{
      const done=()=>{clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",changed);resolve()};
      const changed=()=>{if(pc.iceGatheringState==="complete")done()};
      const timer=setTimeout(done,4500);pc.addEventListener("icegatheringstatechange",changed);changed();
    });
    return pc.localDescription.sdp;
  }
  const newPeer=()=>new RTCPeerConnection({iceServers:emulator?[]:[{urls:"stun:stun.cloudflare.com:3478"}]});
  let prepared=null;
  function discardOffer(){
    if(!prepared)return;
    clearTimeout(prepared.timer);prepared.pc.close();prepared=null;
  }
  function prepareOffer(){
    if(prepared||typeof RTCPeerConnection==="undefined")return;
    try{
      const pc=newPeer(),channel=pc.createDataChannel("game"),ready=description(pc,"offer");
      prepared={pc,channel,ready,timer:setTimeout(discardOffer,45000)};
      ready.catch(()=>{if(prepared?.pc===pc)discardOffer()});
    }catch{discardOffer()}
  }
  window.addEventListener("pagehide",discardOffer);
  class Connection{
    constructor(join){
      this.join=join;this.closed=false;this.subs=[];this.session="";this.timeout=null;
      this.start().catch(()=>this.fail());
    }
    get bufferedAmount(){return this.channel?.bufferedAmount||0}
    async start(){
      this.cloud=await init();if(this.closed)return;
      const {ref,dbSdk,auth}=this.cloud;
      const [id,ticket]=this.join?this.join.split("."):[randomKey(),randomKey()];
      if(!/^[a-f0-9]{32}$/.test(id)||!/^[a-f0-9]{32}$/.test(ticket))throw Error("Invalid invitation");
      this.id=id;this.room=ref("rooms/"+id);this.seat=dbSdk.child(this.room,"seat");this.answer=dbSdk.child(this.room,"answer");this.publicRef=ref("publicRooms/"+id);
      if(this.join){
        this.session=randomKey();
        const warm=prepared;prepared=null;
        if(warm)clearTimeout(warm.timer);
        const pc=this.createPeer(warm?.pc);this.bindChannel(warm?.channel||pc.createDataChannel("game"));
        await (warm?.ready||description(pc,"offer"));if(this.closed)return;
        const offer=pc.localDescription.sdp;
        await dbSdk.set(this.seat,{uid:auth.currentUser.uid,ticket,session:this.session,offer,trickleAnswer:true});
        this.claimed=true;if(this.closed){await this.release();return}
        await dbSdk.onDisconnect(this.seat).remove();
        if(this.closed)return;
        let applying=Promise.resolve(),added=0;
        this.subs.push(dbSdk.onValue(this.answer,s=>{
          const v=s.val();if(v?.session!==this.session)return;
          applying=applying.then(async()=>{
            if(this.pc!==pc)return;
            if(!pc.remoteDescription)await pc.setRemoteDescription({type:"answer",sdp:v.sdp});
            const candidates=v.candidates||[];
            while(added<candidates.length)await pc.addIceCandidate(candidates[added++]);
          }).catch(()=>{if(this.pc===pc)this.fail()});
        },()=>this.fail()));
      }else{
        await dbSdk.set(this.room,{owner:auth.currentUser.uid,invite:ticket});
        this.claimed=true;if(this.closed){await this.release();return}
        await dbSdk.onDisconnect(this.room).remove();
        this.subs.push(dbSdk.onValue(this.seat,s=>{const seat=s.val();this.accept(seat).catch(()=>{if(this.session===seat?.session)this.dropPeer()})},()=>this.fail()));
        this.onroom(id+"."+ticket);
      }
    }
    async accept(seat){
      if(this.closed||this.session===(seat?.session||""))return;
      if(this.session)this.resetPeer();
      if(!seat)return;
      this.session=seat.session;this.onseat();
      const pc=this.createPeer();
      pc.ondatachannel=e=>this.bindChannel(e.channel);
      await pc.setRemoteDescription({type:"offer",sdp:seat.offer});
      if(!seat.trickleAnswer){
        const sdp=await description(pc,"answer");
        if(this.pc===pc)await this.cloud.dbSdk.set(this.answer,{session:seat.session,sdp});
        return;
      }
      const answer=await pc.createAnswer(),candidates=[];
      const publish=()=>this.cloud.dbSdk.set(this.answer,{session:seat.session,sdp:answer.sdp,candidates:[...candidates]});
      let started=false;
      pc.onicecandidate=e=>{
        if(this.pc!==pc||!e.candidate)return;
        candidates.push(e.candidate.toJSON());
        if(started)publish().catch(()=>{if(this.pc===pc)this.dropPeer()});
      };
      await pc.setLocalDescription(answer);
      if(this.pc!==pc)return;
      started=true;await publish();
    }
    createPeer(pc=newPeer()){
      this.pc=pc;
      const failed=()=>{if(this.pc===pc)this.dropPeer()};
      this.timeout=setTimeout(failed,25000);
      pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed")failed()};
      return pc;
    }
    bindChannel(channel){
      this.channel=channel;channel.binaryType="arraybuffer";
      let partial="";
      channel.onopen=()=>{clearTimeout(this.timeout);if(this.join)this.onopen()};
      channel.onmessage=e=>{
        if(this.channel!==channel)return;
        if(this.join&&e.data instanceof ArrayBuffer&&!partial&&e.data.byteLength<=16384){this.onmessage(e);return}
        if(typeof e.data!=="string"||partial.length+e.data.length>2097152){this.dropPeer();return}
        if(e.data.startsWith(":")){partial+=e.data.slice(1);return}
        const payload=partial+e.data;partial="";this.onmessage({data:payload});
      };
      channel.onclose=()=>{if(this.channel===channel)this.dropPeer()};
    }
    send(payload){
      if(this.channel?.readyState!=="open")return;
      try{
        if(payload instanceof ArrayBuffer){this.channel.send(payload);return}
        for(let i=0;i<payload.length;i+=6000)this.channel.send((i+6000<payload.length?":":"")+payload.slice(i,i+6000));
      }catch{this.dropPeer()}
    }
    async list(value){
      if(!this.claimed||this.join||this.closed)return;
      const {dbSdk,auth}=this.cloud;
      if(!value||this.session){
        this.publicTicket=null;await dbSdk.remove(this.publicRef);return;
      }
      if(!this.publicTicket){
        this.publicTicket=randomKey();await dbSdk.onDisconnect(this.publicRef).remove();
        if(!this.publicTicket||this.closed||this.session)return;
      }
      await dbSdk.set(this.publicRef,{ticket:this.publicTicket,owner:auth.currentUser.uid,world:value[0],fast:value[1],elapsed:value[2],updated:dbSdk.serverTimestamp()});
    }
    resetPeer(){
      clearTimeout(this.timeout);const pc=this.pc;this.pc=null;this.channel=null;this.session="";pc?.close();
      if(!this.closed&&!this.join)this.onleft();
    }
    dropPeer(){
      if(this.join){this.fail();return}
      const session=this.session;this.resetPeer();
      if(session)this.cloud.dbSdk.runTransaction(this.seat,seat=>seat?.session===session?null:undefined).catch(()=>this.fail());
    }
    async release(){
      if(!this.claimed)return;
      this.claimed=false;const {dbSdk}=this.cloud;
      const paths=this.join?[this.seat]:[this.publicRef,this.room];
      for(const path of paths){await dbSdk.remove(path);await dbSdk.onDisconnect(path).cancel()}
    }
    close(){
      if(this.closed)return;
      this.closed=true;for(const stop of this.subs)stop();this.subs=[];this.resetPeer();
      this.release().catch(()=>{});
    }
    fail(){if(!this.closed){this.close();this.onclose()}}
  }
  return {init,listings,Connection,prepareOffer,discardOffer};
})();
