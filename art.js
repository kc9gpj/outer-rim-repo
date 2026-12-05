const Art=(()=>{
  const hash=(x,y)=>{const z=Math.sin(x*127.1+y*311.7)*43758.5453;return z-Math.floor(z)};
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
  const orbCache=new Map();
  function orb(world,litDish=false){
    const key=world===5&&litDish?"death-star-lit":world;
    if(orbCache.has(key))return orbCache.get(key);
    const c=document.createElement("canvas");c.width=c.height=192;
    const g=c.getContext("2d"),img=g.createImageData(192,192),color=Galaxy.worlds[world][3].match(/../g).map(s=>parseInt(s,16));
    for(let y=0;y<192;y++)for(let x=0;x<192;x++){
      const a=(x-95.5)/94,b=(y-95.5)/94,q=a*a+b*b;if(q>1)continue;
      const z=Math.sqrt(1-q),lon=Math.atan2(a,z),lat=Math.asin(b);
      if(world===5){
        const row=Math.floor((lat+1.58)*40),column=(lon+3.15)*26+hash(row,0)*9;
        const panel=hash(row,Math.floor(column)),seam=column%1<.08||(lat+1.58)*40%1<.14;
        const light=Math.max(0,-a*.54-b*.46+z*.55);
        let metal=(75+panel*40+(seam?-22:0))*(.40+light*1.05);
        if(Math.abs(y-98)<2)metal*=.26;
        const i=(y*192+x)*4;
        img.data.set([metal,metal*1.04,metal*1.09,255],i);
        continue;
      }
      const n=noise(lon*5+world*14,lat*6),n2=noise(lon*18+n,lat*21),ridge=Math.sin(lat*28+n*7+lon*2);
      let tex=world===0?.65+n*.26+ridge*.08:world===1?.64+n*.3+n2*.12:world===2?.47+(n>.48?.25:0)+n2*.24:world===3?.54+n*.31+ridge*.12:.34+(n2>.62&&n>.43?.73:0)+n*.31;
      let surface=color;
      if(world===7){
        surface=n+.18*ridge>.61?[143,131,175]:n>.4?[92,139,96]:[53,88,84];
        tex=.7+.25*n2;
      }else if(world===8){
        surface=n>.55?[177,126,82]:[99,104,97];
        tex=.68+.3*n2-.12*Math.abs(ridge);
      }else if(world===9){
        surface=[176,91,79];tex=.38+.52*n+.17*ridge;
      }else if(world===10){
        const cloud=noise(lon*4+Math.sin(lat*6)*1.2,lat*13+n*2);
        surface=cloud>.56?[159,189,197]:[53,91,116];tex=.62+.34*cloud+.09*n2;
      }else if(world===11){
        surface=[203,152,103];tex=.68+.2*n+.14*Math.cos(lat*30+lon*2+5*n);
      }else if(world===12){
        surface=n2>.72?[89,138,164]:[182,209,222];tex=.72+.23*n-.13*Math.abs(ridge);
      }else if(world===13){
        surface=lon+lat*.65+(n-.5)*1.4>0?[107,92,128]:[173,202,169];
        tex=.56+.32*n2+.12*ridge;
      }
      const light=Math.max(.055,(-a*.58-b*.43+z*.34+.24)),rim=Math.pow(1-z,4),i=(y*192+x)*4;
      for(let k=0;k<3;k++)img.data[i+k]=Math.min(255,surface[k]*tex*(light*1.22+.06)+rim*surface[k]*.42+(n2-.5)*11);
      img.data[i+3]=255;
    }g.putImageData(img,0,0);
    if(world===5){
      const x=75,y=61,r=24;
      const bowl=g.createLinearGradient(x-r,y-r,x+r,y+r);
      bowl.addColorStop(0,"#151c22");bowl.addColorStop(.45,"#39444b");bowl.addColorStop(1,"#9ca6a7");
      g.fillStyle=bowl;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
      g.strokeStyle=litDish?"#99e8aa":"#657277";g.lineWidth=1.3;
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        g.beginPath();g.moveTo(x+Math.cos(angle)*19,y+Math.sin(angle)*19);g.lineTo(x+2,y+2);g.stroke();
      }
      g.fillStyle=litDish?"#c6ffd1":"#253138";g.beginPath();g.arc(x+2,y+2,3,0,Math.PI*2);g.fill();
    }orbCache.set(key,c);return c;
  }
  function poly(g,color,coords){g.fillStyle=color;g.beginPath();g.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.closePath();g.fill()}
  function hero(g,id,x,y,s=1,armed=true,motion=null,reduce=false){
    const rect=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};g.save();g.translate(x,y);g.scale(s,s);
    const skin=["#8c5a41","#e2ad83","#9aaa70","#e3e8e6","#cf784d","#e5b28c","#9b6747","#b48661","#28323b"][id],shade=["#613c32","#bd845f","#677a51","#a6b4b8","#a0553b","#926c52","#69452e","#815e4a","#161c23"][id],cloak=["#75513d","#292e32","#8d8068","#c6d2d4","#486075","#ebe9dd","#8d6041","#72513b","#252a32"][id];
    const pose=motion?.walking?Math.floor((motion.walkCycle||0)*8):0;
    const stride=[0,.72,1,.72,0,-.72,-1,-.72][pose],vertical=Math.abs(Math.sin(motion?.facing||0));
    if(motion?.walkLeft)g.scale(-1,1);
    for(const side of [-1,1]){
      const step=stride*side,reach=Math.round(step*(1+3*(1-vertical)));
      const footX=(side<0?-8:2)+reach,footY=14+Math.round(step*(1+vertical*2)-Math.max(0,-step)*1.5);
      const boot=id===3?"#6f838a":id===6?"#634832":"#354149";
      poly(g,boot,[side*5-2,7,side*5+2,7,footX+5,footY,footX,footY]);
      rect(boot,footX,footY-2,6,3);rect("#20262b",footX,footY+1,7,2);
    }
    if(!reduce&&motion?.walking)g.translate(0,pose%4===0?-1:0);
    poly(g,cloak,[-7,-2,5,-2,10,2,12,11,7,13,-10,12,-12,9,-10,1]);
    poly(g,id===3?"#e5e9e8":id===1?"#45474a":"#b8a186",[-5,-1,0,3,5,-1,6,11,-6,11]);
    poly(g,cloak,[-7,-2,-2,-1,2,3,-4,7,-8,10]);
    rect("#473b30",-7,7,14,2);rect("#bbab8c",0,7,3,2);
    const dy=id===2?3:0;g.translate(0,dy);
    if(id===2){poly(g,skin,[-6,-11,-18,-12,-14,-8,-7,-5]);poly(g,skin,[6,-11,18,-12,14,-8,7,-5])}
    poly(g,shade,[-7,-12,-4,-16,4,-16,7,-12,7,-5,4,-1,-4,-1,-7,-5]);
    rect(skin,-6,-12,11,7);rect(skin,-4,-15,8,4);rect(skin,-4,-5,7,3);
    if(id===1){poly(g,"#bd934e",[-8,-9,-8,-14,-5,-17,3,-18,7,-15,8,-10,5,-11,2,-14,-1,-12,-5,-12,-6,-8])}
    if(id===2){rect("#d3c9ae",-8,-14,4,2);rect("#d3c9ae",4,-14,4,2)}
    rect("#35363a",-5,-9,3,2);rect("#35363a",2,-9,3,2);
    if(id===3){rect("#383e42",-7,-11,14,2);rect("#25313a",-5,-9,4,3);rect("#25313a",1,-9,4,3);rect("#56636b",-3,-5,6,2);rect("#eef2f0",-8,-5,4,3);rect("#eef2f0",4,-5,4,3)}
    if(id===4){poly(g,"#e4eaf0",[-8,-8,-11,-23,-4,-18,1,-20,7,-24,10,2,6,-4,3,-13,-4,-13,-9,2]);rect("#658ba9",-10,-12,5,3);rect("#658ba9",5,-10,5,3)}
    if(id===5){rect("#604238",-10,-12,5,8);rect("#604238",5,-12,5,8);rect("#6d4937",-5,-16,10,3)}
    if(id===6){poly(g,"#795037",[-8,-13,-4,-20,5,-19,9,-12,8,0,5,-2,3,3,-3,-1,-6,2,-8,-4]);rect("#222a28",-5,-10,3,2);rect("#222a28",3,-10,3,2);poly(g,"#c7b59d",[-7,0,-4,-1,8,10,6,12])}
    if(id===7){rect("#29373d",-7,-10,14,4);rect("#b2cad0",-4,-6,8,5);rect("#72888a",-7,-5,3,6);rect("#72888a",4,-5,3,6)}
    if(id===8){poly(g,"#111820",[-10,-3,-8,-14,-4,-20,3,-21,8,-15,11,-3,4,-5,0,-2,-5,-5]);rect("#69737b",-6,-12,4,2);rect("#69737b",2,-12,4,2);rect("#ad574c",-3,4,2,2);rect("#9fb6ae",1,4,3,2)}
    g.translate(0,-dy);
    if(armed&&[3,5,6].includes(id)){rect("#344047",5,2,13,3);rect("#212c34",7,4,3,4)}
    else if(armed){g.lineCap="round";g.strokeStyle=Galaxy.pilots[id].color;g.lineWidth=3;g.beginPath();g.moveTo(9,3);g.lineTo(16,-19);g.stroke();g.strokeStyle="#f7fffb";g.lineWidth=1;g.stroke();rect("#9daeb0",8,3,3,5)}
    g.restore();
  }
  function portrait(c,id){
    c.width=102;c.height=66;const g=c.getContext("2d"),color=Galaxy.pilots[id].color;
    g.fillStyle="#152028";g.fillRect(0,0,102,66);
    for(let k=0;k<40;k++){g.fillStyle=k%3?"#27343d":color+"55";g.fillRect(hash(k,id)*102,hash(id,k)*66,1,1)}
    g.strokeStyle=color+"32";g.beginPath();g.arc(52,41,29,0,7);g.stroke();
    hero(g,id,51,38,id===2?1.55:1.7);
  }
  function banner(c,w){
    const W=c.width=400,H=c.height=400,g=c.getContext("2d"),color="#"+Galaxy.worlds[w][3];
    g.clearRect(0,0,W,H);
    const glow=g.createRadialGradient(200,200,30,200,200,200);glow.addColorStop(0,color+"3f");glow.addColorStop(1,"#10182000");g.fillStyle=glow;g.fillRect(0,0,W,H);
    for(let i=0;i<155;i++){const x=hash(i,1)*W,y=hash(i,2)*H,r=hash(i,3);g.fillStyle=r>.84?"#c5d1ce":"#647480";g.globalAlpha=.3+r*.65;g.fillRect(x,y,r>.94?2:1,r>.94?2:1)}g.globalAlpha=1;
    g.drawImage(orb(w,w===5),52,52,296,296);
    for(let i=0;i<3;i++){g.save();g.translate(23+i*22,264-i*19+(i===2?23:0));g.rotate(-.38);g.scale(i===0?1.15:.65,i===0?1.15:.65);poly(g,"#839099",[-19,-6,8,-2,17,0,7,2,-19,7,-12,1]);g.fillStyle="#f3a36a";g.fillRect(-20,-2,5,3);g.restore()}

  }
  function enemy(g,w,e){
    const x=e.x,y=e.y,scale=e.rank===2?2.1:e.rank===1?1.45:1,col=e.hit?"#fff8d9":"#"+Galaxy.worlds[w][3];
    g.save();if(e.hit>.075)g.filter="brightness(3) saturate(.45)";g.translate(x,y);g.scale(scale,scale);g.fillStyle="#06090e77";g.beginPath();g.ellipse(0,8,12,4,0,0,7);g.fill();
    const type=(w*3+e.role)%5,leg=Math.sin(e.phase+e.x*.035)*2;
    if(type===0){poly(g,col,[-10,-4,-4,-8,6,-5,10,-2,14,1,7,3,4,8,2,3,-4,4,-7,9,-8,2,-15,3]);g.fillStyle="#ff5c50";g.fillRect(6,-3,2,2)}
    if(type===1||type===3){poly(g,type===1?"#7b614b":"#a5a6a1",[-5,-8,5,-8,8,-2,7,7,-7,7,-9,1]);g.fillStyle=col;g.fillRect(-5,-13,10,8);g.fillStyle="#232b33";g.fillRect(-5,-10,10,2);g.fillRect(-6,6,4,4+leg);g.fillRect(2,6,4,4-leg);g.fillRect(6,-1,9,3)}
    if(type===2||type===4){poly(g,col,[-9,-6,-4,-10,4,-10,9,-6,10,1,5,6,-5,6,-10,1]);g.fillStyle="#293440";g.fillRect(-7,-5,14,5);g.fillStyle="#ff715a";g.fillRect(-2,-4,4,3);g.strokeStyle=col;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*4,3);g.lineTo(i*8,10+Math.abs(i)*leg);g.stroke()}}
    if(e.rank){g.strokeStyle=e.rank===2?"#ff7c73":"#f8cd7c";g.setLineDash([3,3]);g.beginPath();g.ellipse(0,3,15,10,0,0,7);g.stroke();g.setLineDash([]);g.fillStyle="#351c29";g.fillRect(-13,-20,26,2);g.fillStyle="#ff937b";g.fillRect(-13,-20,26*e.hp/e.maxHp,2)}g.restore();
  }
  return {hero,portrait,orb,banner,enemy,hash,poly};
})();
