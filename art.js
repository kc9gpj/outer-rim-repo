const Art=(()=>{
  const hash=(x,y)=>{const z=Math.sin(x*127.1+y*311.7)*43758.5453;return z-Math.floor(z)};
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
  const orbCache=new Map();
  function orb(world,litDish=false){
    const key=world===5&&litDish?"death-star-lit":world;
    if(orbCache.has(key))return orbCache.get(key);
    const c=document.createElement("canvas"),size=80;
    c.width=c.height=size;
    const g=c.getContext("2d"),img=g.createImageData(size,size);
    if(world===14){
      const hull="#6d6770",shade="#323b4a",edge="#b9a48d";
      poly(g,shade,[36,8,43,8,48,49,42,69,35,69,30,49]);
      for(const side of [-1,1]){
        poly(g,hull,[40,28,40+side*27,12,40+side*24,24,40+side*11,44,40,49]);
        poly(g,shade,[40,38,40+side*25,27,40+side*23,34,40+side*10,49,40,52]);
        poly(g,edge,[40+side*11,30,40+side*25,16,40+side*23,21,40+side*12,33]);
      }
      poly(g,hull,[36,11,41,5,44,17,43,58,39,73,35,57]);
      poly(g,edge,[37,14,39,8,39,63,37,56]);
      g.fillStyle="#e98b5d";g.fillRect(39,24,3,18);g.fillStyle="#ffc683";g.fillRect(40,25,1,15);
      orbCache.set(key,c);return c;
    }
    const palettes=[
      ["915338","cb8451","e5a361","ffda94"],["728fb2","95bbcf","c4e3e0","f2f5e4"],
      ["284854","416855","66875b","abc282"],["884b40","b9684a","db8858","eeb67d"],
      ["3d354a","604447","af503e","ffad50"],["526170","717f86","8b989b","bfccca"],
      ["35627a","47869a","689464","c7c890"],["43586a","577c63","9d87a6","d6aec8"],
      ["504c4e","797167","ad805d","d2a57b"],["663747","8f4850","bb665c","dd9671"],
      ["335779","537e9a","8baebc","c8d7d3"],["995d4e","bd805e","dfa478","f1c994"],
      ["486792","789bbb","adcbd2","e3ecdd"],["565073","80749b","89a393","d5d2af"]
    ][world].map(hex=>hex.match(/../g).map(n=>parseInt(n,16)));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=(x-39.5)/39,b=(y-39.5)/39,q=a*a+b*b;
      if(q>1)continue;
      const z=Math.sqrt(1-q),lon=Math.atan2(a,z),lat=Math.asin(b);
      const land=noise(lon*3.8+world*8,lat*4.5),detail=noise(lon*12,lat*13);
      const band=Math.sin(lat*19+land*8+lon*1.4);
      let field=land*.78+detail*.22;
      if(world===0)field=.5+band*.20+(land-.5)*.55;
      if(world===3||world===11){
        const fault=Math.abs(Math.sin(lon*5-lat*8+land*9));
        field=.32+detail*.38+(world===3?land*.14:Math.sin(lat*12)*.15)-(fault<.22?.36:0);
      }
      if(world===9)field=.32+.5*noise(lon*5+lat*3,lat*3)-Math.max(0,band)*.24;
      if(world===1||world===12)field=.34+Math.abs(b)*.65+(detail-.5)*.45;
      if(world===10)field=.48+Math.sin(lat*25+land*9)*.23+(detail-.5)*.48;
      if(world===4)field=Math.abs(band)<.18&&land>.29?.95:Math.abs(band)<.32&&land>.29?.62:.14+land*.39;
      if(world===13)field+=lon*.22+lat*.18;
      if(world===5){
        const deck=Math.floor((lat+1.6)*11),panel=(lon+3.2)*7+hash(deck,3)*4;
        field=Math.abs(b-.04)<.045?.05:panel%1<.15?.2:.29+hash(deck,Math.floor(panel))*.55;
      }
      let colour=palettes[field<.33?0:field<.52?1:field<.69?2:3];
      if(world===5){
        const dx=x-27,dy=y-25,d=dx*dx+dy*dy;
        if(d<=110)colour=d>90?palettes[3]:dy+dx<3?[46,59,67]:palettes[1];
        if(d<5)colour=litDish?[154,237,171]:palettes[0];
      }
      const illumination=-a*.64-b*.48+z*.44;
      const shade=world===4&&field>.69?5:Math.max(0,Math.min(5,Math.floor((illumination+.14)*5+((x+y)%2)*.14)));
      const i=(y*size+x)*4;
      for(let k=0;k<3;k++)img.data[i+k]=Math.round(colour[k]*(.25+shade*.16)+[6,9,15][k]*(1-shade/5));
      img.data[i+3]=255;
    }
    g.putImageData(img,0,0);orbCache.set(key,c);return c;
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
  function destroyer(g,x,y,scale){
      g.save();g.translate(x,y);g.scale(scale,scale);
      poly(g,"#1d2836",[0,9,2,-2,30,-8,34,-7,5,13,0,12]);
      poly(g,"#8798a4",[0,8,2,-3,33,-8,6,10]);
      poly(g,"#c9ccc0",[2,-3,33,-8,9,2,1,5]);
      poly(g,"#576976",[1,7,9,2,33,-8,5,11,0,10]);
      poly(g,"#354756",[4,4,5,0,17,-4,13,1,8,4]);
      poly(g,"#aeb7b4",[4,2,5,-1,15,-4,12,-1]);
      g.fillStyle="#5a6e7a";g.fillRect(5,-4,3,5);
      g.fillStyle="#c9cec3";g.fillRect(2,-5,8,2);g.fillRect(2,-6,1,1);g.fillRect(8,-6,1,1);
      g.fillStyle="#40505f";g.fillRect(2,-3,8,1);
      g.fillStyle="#8bd6ed";g.fillRect(-1,7,2,2);g.fillRect(1,10,2,2);g.fillRect(-1,4,1,1);
      g.restore();
  }
  function banner(c,w){
    const size=c.width=c.height=160,g=c.getContext("2d");
    g.imageSmoothingEnabled=false;
    for(let i=0;i<118;i++){
      const x=Math.floor(hash(i,1)*size),y=Math.floor(hash(i,2)*size),hot=i%19===0;
      g.fillStyle=hot?"#e9d3a7":i%3?"#50606e":"#899a9d";g.fillRect(x,y,1,1);
      if(hot){g.fillStyle="#646e79";g.fillRect(x-1,y,3,1);g.fillStyle="#fff0be";g.fillRect(x,y,1,1)}
    }
    g.drawImage(orb(w,w===5),19,14,120,120);
    destroyer(g,91,114,.50);destroyer(g,68,123,.68);destroyer(g,16,122,1.27);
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
  return {hero,portrait,orb,banner,destroyer,enemy,hash,poly};
})();
