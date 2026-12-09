const SectorMusic=(()=>{
  const tracks=["tatooine-ep1","hoth-full","endor-full","geonosis-full","mustafar-full","death-star-detention","naboo-invasion","felucia-swamp","ord-mantell-zann","dathomir-korriban","kamino-jangos-escape","petranaki-conveyor","ilum-jedi-trial","mortis-throne-room","star-forge-battle","theed-duel-of-the-fates"];
  const loudness=[-17.4,-16.3,-16.4,-16.7,-15.8,-16.2,-18.7,-18.45,-18.43,-18.43,-18.38,-18.13,-18.45,-18.44,-18.43,-16.6];
  const players=[];
  const level=index=>10**((-25-loudness[index])/20);
  let current=-1,lastTry=0;

  function ensure(index){
    if(!players[index]){
      const el=new Audio("audio/music/"+tracks[index]+".mp3");
      el.loop=true;el.preload="auto";el.volume=0;
      players[index]=el;
    }
    return players[index];
  }
  function fade(el,to,ms,done){
    clearInterval(el.fadeTimer);
    const from=el.volume,start=performance.now();
    el.fadeTimer=setInterval(()=>{
      const p=Math.min(1,(performance.now()-start)/ms);
      el.volume=Math.max(0,Math.min(1,from+(to-from)*p));
      if(p>=1){clearInterval(el.fadeTimer);el.fadeTimer=0;if(done)done()}
    },30);
  }
  function stop(){
    for(const el of players)if(el){clearInterval(el.fadeTimer);el.fadeTimer=0;el.pause();el.currentTime=0;el.volume=0}
    current=-1;
  }
  function pause(){
    for(const el of players)if(el){clearInterval(el.fadeTimer);el.fadeTimer=0;el.pause()}
    lastTry=0;
  }
  function update(audio,world,dueling=false){
    if(world===6&&dueling)world=15;
    if(typeof Audio==="undefined")return;
    if(world==null){if(current>=0)pause();return}
    if(current!==world){
      const previous=current>=0?players[current]:null;
      current=world;
      const next=ensure(world);
      next.volume=0;
      next.play().catch(()=>{});
      fade(next,level(world),900);
      if(previous)fade(previous,0,650,()=>{previous.pause();previous.currentTime=0});
      return;
    }
    const el=players[current];
    if(el.paused){
      const now=performance.now();
      if(now-lastTry>1200){lastTry=now;el.play().catch(()=>{});fade(el,level(current),500)}
    }
  }
  return {update,stop,pause,setMuted(value){for(const el of players)if(el)el.muted=value}};
})();
const MenuMusic=(()=>{
  const level=10**((-31+23.4)/20);
  let el=null,wanted=false,armed=false;
  function ensure(){
    if(typeof Audio==="undefined")return null;
    if(!el){el=new Audio("audio/music/menu-theme.mp3?v=peaceful1");el.loop=true;el.preload="auto";el.volume=0}
    return el;
  }
  function fade(to,ms,done){
    clearInterval(el.fadeTimer);
    const from=el.volume,start=performance.now();
    el.fadeTimer=setInterval(()=>{
      const p=Math.min(1,(performance.now()-start)/ms);
      el.volume=Math.max(0,Math.min(1,from+(to-from)*p));
      if(p>=1){clearInterval(el.fadeTimer);el.fadeTimer=0;if(done)done()}
    },30);
  }
  function arm(){
    if(armed)return;armed=true;
    const go=()=>{
      armed=false;
      document.removeEventListener("click",go,true);
      document.removeEventListener("keydown",go);
      attempt();
    };
    document.addEventListener("click",go,true);
    document.addEventListener("keydown",go);
  }
  function attempt(){
    if(!wanted)return;
    const player=ensure();
    if(!player)return;
    player.play().then(()=>{if(wanted&&!document.hidden)fade(level,450)}).catch(arm);
  }
  function start(){
    if(wanted)return;
    wanted=true;
    attempt();
  }
  function stop(){
    wanted=false;
    if(!el)return;
    clearInterval(el.fadeTimer);
    el.fadeTimer=0;
    if(el.paused){el.volume=0;return}
    fade(0,500,()=>{el.pause();el.currentTime=0});
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){if(el)el.pause()}
    else if(wanted)attempt();
  });
  return {start,stop,setMuted(value){if(el)el.muted=value}};
})();
