const CoopSync=(()=>{
  const visualKeys="role form rank mini chestLeader phase r speed facingLeft guard guardPilot vader aat boar ewok fambaa walker action lock clock aim windup strikeAt strikeRadius strikeX strikeY swingAt grasp frozen frozenAt gripUntil brandUntil hit hitAngle hp maxHp specialist mara drowner species eclipse testamentKeeper archiveKeeper stasisUntil reaper".split(" ");
  const commonKeys=visualKeys.filter(k=>!["facingLeft","hit","hitAngle","species","eclipse","testamentKeeper","archiveKeeper","reaper"].includes(k));
  const bossOnlyKeys=visualKeys.filter(k=>!commonKeys.includes(k));
  const ringKeys=["refID","contact","bodyX","bodyY","bodyR"];
  const ringBossKeys=visualKeys.concat(ringKeys),ringCommonKeys=commonKeys.concat(ringKeys);
  const rounded=(k,v)=>typeof v==="number"&&Number.isFinite(v)?Math.round(v*100)/100:v;
  function encoder(){
    const enemies=new Map(),properties=new Map(),scalars=new Map(),effects=new Map();
    const seenImpacts=new WeakSet();
    const crystals=new Map(),bolts=new Map();
    let boltId=0,crystalId=0,effectId=0,sequence=0;
    return function encode(state,relativeMotion=false,near,wing){
      sequence++;
      let previousId=0;
      const t=state.t,added=[],changed=[],moved=[],removed=[],struck=[];
      for(const e of state.enemies){
        if(near&&!e.rank&&!e.vader&&!near(e))continue;
        const old=enemies.get(e.id),boss=!!e.rank||e.mini!==undefined;
        const meta=old?.meta||{};
        let patch;
        const ring=e.refID&&e.contact>=40;
        const keys=ring?(boss?ringBossKeys:ringCommonKeys):(boss?visualKeys:commonKeys);
        for(const k of keys){
          let v=e[k];
          if(!boss&&(k==="hp"||k==="maxHp"))v=1;
          if(k==="phase"&&Number.isFinite(v))v=Math.round(v);
          if(k==="hit")v=v>.075?.15:v>0?.05:0;
          if(v===meta[k])continue;
          v=rounded(k,v);
          if(v===meta[k])continue;
          if(v===undefined)delete meta[k];else meta[k]=v;
          if(old)(patch??={})[k]=v??null;
        }
        if(!ring&&meta.refID)for(const k of ringKeys)if(k in meta){delete meta[k];(patch??={})[k]=null}
        if(old?.boss&&!boss)for(const k of bossOnlyKeys)if(k in meta){delete meta[k];(patch??={})[k]=null}
        const x=Math.round(e.x),y=Math.round(e.y);
        if(!e.rank&&e.mini===undefined&&Number.isFinite(e.lastHitAt)&&e.lastHitAt!==old?.lastHitAt&&(old||t-e.lastHitAt<=.12))struck.push(e.id);
        if(!old){
          added.push([e.id,x,y,{...meta}]);
          enemies.set(e.id,{meta,boss,sequence,lastHitAt:e.lastHitAt,x,y,t,vx:0,vy:0,lastX:e.x,lastY:e.y,lastT:t});
          continue;
        }
        if(patch)changed.push([e.id,patch]);
        old.boss=boss;old.sequence=sequence;old.lastHitAt=e.lastHitAt;
        const age=t-old.t,dt=t-old.lastT;
        const tolerance=e.rank||e.action||e.windup?2:8;
        if(dt>0&&Math.hypot(x-old.x-old.vx*age,y-old.y-old.vy*age)>tolerance){
          const vx=Math.round((e.x-old.lastX)/dt),vy=Math.round((e.y-old.lastY)/dt);
          if(relativeMotion){
            moved.push(e.id-previousId,x-old.x,y-old.y,vx-old.vx,vy-old.vy);
            previousId=e.id;
          }else moved.push(e.id,x,y,vx,vy);
          Object.assign(old,{x,y,vx,vy,t});
        }
        old.lastX=e.x;old.lastY=e.y;old.lastT=t;
      }
      for(const [id,record] of enemies)if(record.sequence!==sequence){removed.push(id);enemies.delete(id)}
      const fresh=[],updates=[],ended=[];
      const visible=new Set(),hits=[],patches=new Set();
      for(const group of [state.fx,wing?.fx])for(const f of group||[]){
        if(near&&(f.k==="spark"||f.k==="damage")&&!near(f))continue;
        if(f.k!=="spark"&&f.k!=="damage"||f.heavy||f.chain){visible.add(f);continue}
        if(seenImpacts.has(f))continue;
        seenImpacts.add(f);
        const patch=Math.floor(f.x/48)+","+Math.floor(f.y/48)+f.k;
        if(patches.has(patch))continue;
        patches.add(patch);
        if(f.k==="spark")hits.push([Math.round(f.x),Math.round(f.y),Math.round((f.a||0)*10)]);
        else hits.push([Math.round(f.x),Math.round(f.y),0,Math.ceil(f.amount)]);
      }
      for(const [f,old] of effects)if(!visible.has(f)){ended.push(old.id);effects.delete(f)}
      for(const f of visible){
        const attrs={...f};delete attrs.life;
        const signature=JSON.stringify(attrs,rounded),end=Math.round((t+f.life)*100)/100;
        const prev=effects.get(f);
        if(!prev){
          const id=++effectId;
          fresh.push([id,end,JSON.parse(signature)]);effects.set(f,{id,end,signature});
        }else if(signature!==prev.signature||Math.abs(prev.end-end)>.025){
          updates.push(signature===prev.signature?[prev.id,end]:[prev.id,end,JSON.parse(signature)]);
          Object.assign(prev,{end,signature});
        }
      }
      const drops=[],crystalChanges=[],expired=[];
      const current=new Set();
      for(const drop of state.drops||[]){
        if(near&&!(drop.v<=0)&&!near(drop))continue;
        if(!(drop.v>0)){drops.push(drop);continue}
        current.add(drop);
        const old=crystals.get(drop),x=Math.round(drop.x/3)*3,y=Math.round(drop.y/3)*3;
        if(old&&old.x===x&&old.y===y&&old.pull===!!drop.pull&&old.v===drop.v)continue;
        const id=old?.id??++crystalId;
        crystals.set(drop,{id,x,y,pull:!!drop.pull,v:drop.v});
        crystalChanges.push(id,x,y,drop.v,Number(!!drop.pull));
      }
      for(const [drop,old] of crystals)if(!current.has(drop)){expired.push(old.id);crystals.delete(drop)}
      const shots=[],launches=[],finished=[],active=new Set();
      for(const group of [state.shots,wing?.shots])for(const shot of group||[]){
        if(shot.k!=="bolt"&&shot.k!=="caster"||shot.reference&&shot.k==="caster"){shots.push(shot);continue}
        active.add(shot);
        const old=bolts.get(shot);
        if(old&&old.vx===shot.vx&&old.vy===shot.vy&&Math.hypot(shot.x-old.x-old.vx*(t-old.t),shot.y-old.y-old.vy*(t-old.t))<2)continue;
        const id=old?.id??++boltId;
        bolts.set(shot,{id,t,x:shot.x,y:shot.y,vx:shot.vx,vy:shot.vy});
        launches.push([id,t,Math.round(shot.x),Math.round(shot.y),Math.round(shot.vx),Math.round(shot.vy),shot.k,shot.size,shot.life,!!shot.evolved,!!shot.squadVolley,shot.allyPilot,shot.id]);
      }
      for(const [shot,old] of bolts)if(!active.has(shot)){finished.push(old.id);bolts.delete(shot)}
      const delta={};
      for(const k of Object.keys(state)){
        if(k==="enemies"||k==="fx")continue;
        const value=k==="drops"?drops:k==="shots"?shots:state[k]??null;
        if(value===null||typeof value!=="object"){
          const v=typeof value==="number"?(Number.isFinite(value)?rounded(k,value)||0:null):value;
          if(v!==scalars.get(k)){delta[k]=v;scalars.set(k,v);properties.delete(k)}
          continue;
        }
        const signature=Array.isArray(value)&&!value.length?"[]":JSON.stringify(value,k==="scorecard"?undefined:rounded);
        scalars.delete(k);
        if(properties.get(k)!==signature){delta[k]=JSON.parse(signature);properties.set(k,signature)}
      }
      const packet={d:delta};
      if(hits.length)packet.h=hits;
      if(struck.length)packet.struck=struck;
      if(crystalChanges.length)packet.g=crystalChanges;
      if(expired.length)packet.z=expired;
      if(launches.length)packet.b=launches;
      if(finished.length)packet.j=finished;
      for(const [k,v] of [["a",added],["c",changed],[relativeMotion?"v":"m",moved],["r",removed],["f",fresh],["u",updates],["e",ended]])if(v.length)packet[k]=v;
      return packet;
    };
  }
  function decoder(){
    const state={},enemies=new Map(),effects=new Map();
    const crystals=new Map(),bolts=new Map();
    let impacts=[],otherDrops=[],otherShots=[];
    return function decode(frame){
      Object.assign(state,frame.d);
      if(frame.d.shots)otherShots=frame.d.shots;
      for(const id of frame.j||[])bolts.delete(id);
      for(const [id,t,x,y,vx,vy,k,size,life,evolved,squadVolley,allyPilot,weaponID] of frame.b||[]){
        bolts.set(id,{t,x,y,shot:{vx,vy,k,size,max:life,evolved,squadVolley,allyPilot,...(weaponID?{id:weaponID,reference:typeof weaponID==="string"}:{})}});
      }
      state.shots=otherShots.slice();
      for(const {t,x,y,shot} of bolts.values()){
        const age=state.t-t;
        state.shots.push({...shot,x:x+shot.vx*age,y:y+shot.vy*age,life:shot.max-age});
      }
      if(frame.d.drops)otherDrops=frame.d.drops;
      for(const id of frame.z||[])crystals.delete(id);
      const gems=frame.g||[];
      for(let i=0;i<gems.length;i+=5){
        const id=gems[i],drop=crystals.get(id)||{};
        drop.x=gems[i+1];drop.y=gems[i+2];drop.v=gems[i+3];drop.pull=!!gems[i+4];crystals.set(id,drop);
      }
      if(frame.d.drops||frame.z||frame.g)state.drops=otherDrops.concat(Array.from(crystals.values()));

      for(const id of (frame.r||[]))enemies.delete(id);
      for(const [id,x,y,meta] of (frame.a||[]))enemies.set(id,{actor:{id,x,y,...meta},x,y,vx:0,vy:0,t:state.t});
      for(const [id,patch] of (frame.c||[])){
        const actor=enemies.get(id).actor;
        for(const [k,v] of Object.entries(patch))if(v===null)delete actor[k];else actor[k]=v;
      }
      for(const id of frame.struck||[]){const e=enemies.get(id);if(e)e.flashUntil=state.t+.12}
      const m=frame.m||[];
      for(let i=0;i<m.length;i+=5){
        Object.assign(enemies.get(m[i]),{x:m[i+1],y:m[i+2],vx:m[i+3],vy:m[i+4],t:state.t});
      }
      const relative=frame.v||[];
      let id=0;
      for(let i=0;i<relative.length;i+=5){
        id+=relative[i];
        const e=enemies.get(id);
        e.x+=relative[i+1];e.y+=relative[i+2];e.vx+=relative[i+3];e.vy+=relative[i+4];e.t=state.t;
      }
      state.enemies=Array.from(enemies.values(),e=>{
        if(!e.actor.rank&&e.actor.mini===undefined&&Math.abs(e.vx)>3)e.actor.facingLeft=e.vx<0;
        if(e.flashUntil)e.actor.hit=Math.max(0,e.flashUntil-state.t);
        e.actor.fromX=e.actor.x;e.actor.fromY=e.actor.y;
        e.actor.x=e.x+e.vx*(state.t-e.t);e.actor.y=e.y+e.vy*(state.t-e.t);return e.actor;
      });
      for(const id of frame.e||[])effects.delete(id);
      for(const [id,end,attrs] of frame.f||[])effects.set(id,{end,attrs});
      for(const [id,end,attrs] of frame.u||[]){
        const effect=effects.get(id);effect.end=end;if(attrs)effect.attrs=attrs;
      }
      impacts=impacts.filter(f=>f.end>state.t);
      for(const [x,y,angle,amount] of frame.h||[]){
        const attrs=amount===undefined?{k:"spark",x,y,a:angle/10,r:12}:{k:"damage",x,y,amount};
        impacts.push({attrs,end:state.t+(amount===undefined?.18:.46)});
      }
      state.fx=Array.from(effects.values(),f=>({...f.attrs,life:Math.max(0,f.end-state.t)}));
      for(const f of impacts)state.fx.push({...f.attrs,life:f.end-state.t});
      return state;
    };
  }
  async function pack(text,binaryFrames=false){
    if(text.length<512||text.length>524288)return text;
    const stream=new Blob([text]).stream().pipeThrough(new CompressionStream("deflate"));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    if(binaryFrames&&bytes.length<=16384)return bytes.length<text.length?bytes.buffer:text;
    let binary="";
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const packed="~"+btoa(binary);
    return packed.length<text.length?packed:text;
  }
  async function unpack(text){
    if(typeof text==="string"&&text[0]!=="~")return text;
    const bytes=typeof text==="string"?Uint8Array.from(atob(text.slice(1)),c=>c.charCodeAt(0)):text;
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
    const chunks=[];let size=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>2097152){await reader.cancel();throw Error("Co-op frame too large")}
      chunks.push(value);
    }
    return new Blob(chunks).text();
  }
  return {encoder,decoder,pack,unpack};
})();
if(typeof module!=="undefined")module.exports=CoopSync;
