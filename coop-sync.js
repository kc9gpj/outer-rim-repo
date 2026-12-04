const CoopSync=(()=>{
  const visualKeys="role rank mini phase r speed facingLeft guard guardPilot vader aat boar ewok fambaa walker action lock clock aim windup strikeAt strikeRadius strikeX strikeY swingAt grasp frozen gripUntil brandUntil hit hitAngle hp maxHp".split(" ");
  const commonKeys=visualKeys.filter(k=>k!=="facingLeft"&&k!=="hit"&&k!=="hitAngle");
  const rounded=(k,v)=>typeof v==="number"&&Number.isFinite(v)?Math.round(v*100)/100:v;
  function encoder(){
    const enemies=new Map(),properties=new Map(),effects=new Map();
    const seenImpacts=new WeakSet();
    let effectId=0;
    return function encode(state){
      const t=state.t,added=[],changed=[],moved=[],removed=[],present=new Set();
      for(const e of state.enemies){
        present.add(e.id);
        const old=enemies.get(e.id),meta={};
        for(const k of e.rank||e.mini!==undefined?visualKeys:commonKeys){
          let v=e[k];
          if(k==="hp"&&!e.rank&&e.mini===undefined)v=1;
          if(k==="maxHp"&&!e.rank&&e.mini===undefined)v=1;
          if(k==="phase"&&Number.isFinite(v))v=Math.round(v);
          if(k==="hit")v=v>.075?.15:v>0?.05:0;
          if(v!==undefined)meta[k]=rounded(k,v);
        }
        const x=Math.round(e.x),y=Math.round(e.y);
        if(!old){
          added.push([e.id,x,y,meta]);
          enemies.set(e.id,{meta,x,y,t,vx:0,vy:0,lastX:e.x,lastY:e.y,lastT:t});
          continue;
        }
        const patch={};
        for(const k of visualKeys)if(old.meta[k]!==meta[k])patch[k]=meta[k]??null;
        if(Object.keys(patch).length)changed.push([e.id,patch]);
        old.meta=meta;
        const age=t-old.t,dt=t-old.lastT;
        const tolerance=e.rank||e.action||e.windup?2:8;
        if(dt>0&&Math.hypot(x-old.x-old.vx*age,y-old.y-old.vy*age)>tolerance){
          const vx=Math.round((e.x-old.lastX)/dt),vy=Math.round((e.y-old.lastY)/dt);
          moved.push(e.id,x,y,vx,vy);Object.assign(old,{x,y,vx,vy,t});
        }
        old.lastX=e.x;old.lastY=e.y;old.lastT=t;
      }
      for(const id of enemies.keys())if(!present.has(id)){removed.push(id);enemies.delete(id)}
      const fresh=[],updates=[],ended=[];
      const visible=new Set(),hits=[],patches=new Set();
      for(const f of state.fx||[]){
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
      const delta={};
      for(const k of Object.keys(state)){
        if(k==="enemies"||k==="fx")continue;
        const value=state[k]??null,signature=JSON.stringify(value,rounded);
        if(properties.get(k)!==signature){delta[k]=JSON.parse(signature);properties.set(k,signature)}
      }
      const packet={d:delta};
      if(hits.length)packet.h=hits;
      for(const [k,v] of [["a",added],["c",changed],["m",moved],["r",removed],["f",fresh],["u",updates],["e",ended]])if(v.length)packet[k]=v;
      return packet;
    };
  }
  function decoder(){
    const state={},enemies=new Map(),effects=new Map();
    let impacts=[];
    return function decode(frame){
      Object.assign(state,frame.d);
      for(const id of (frame.r||[]))enemies.delete(id);
      for(const [id,x,y,meta] of (frame.a||[]))enemies.set(id,{actor:{id,x,y,...meta},x,y,vx:0,vy:0,t:state.t});
      for(const [id,patch] of (frame.c||[])){
        const actor=enemies.get(id).actor;
        for(const [k,v] of Object.entries(patch))if(v===null)delete actor[k];else actor[k]=v;
      }
      const m=frame.m||[];
      for(let i=0;i<m.length;i+=5){
        Object.assign(enemies.get(m[i]),{x:m[i+1],y:m[i+2],vx:m[i+3],vy:m[i+4],t:state.t});
      }
      state.enemies=Array.from(enemies.values(),e=>{
        if(!e.actor.rank&&e.actor.mini===undefined&&Math.abs(e.vx)>3)e.actor.facingLeft=e.vx<0;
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
  return {encoder,decoder};
})();
if(typeof module!=="undefined")module.exports=CoopSync;
