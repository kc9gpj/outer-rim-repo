const Splatter=(()=>{
  const byRun=new WeakMap(),marks=new Map(),lastHit=new WeakMap(),tau=Math.PI*2;
  const palettes={
    blood:["#61172a","#ab2941","#e7525b","#912039","#ecc2a4"],
    ichor:["#39432a","#78863a","#c3c563","#667b39","#be8b57"],
    oil:["#192432","#374451","#9ba8b0","#ffae52","#556778"],
    slag:["#48252a","#973c26","#ff9c46","#ce6235","#573d3e"]
  };
  const patterns={sundering:"cut",twins:"cut",seismic:"burst",superlaser:"cut",ywing:"burst",saber:"cut",throw:"cut",cleave:"cut",thermal:"burst",pulse:"burst",gauntlet:"burst",fault:"burst",echo:"burst",cryo:"ice",arc:"arc",well:"crush",choke:"crush",siphon:"crush"};
  function ellipse(g,x,y,rx,ry,angle,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fill();
  }
  function material(world,e){
    if(e.walker)return "oil";
    if(e.boar)return "blood";
    if(world===6)return e.rank===2||e.role===0?"blood":"oil";
    if(e.rank===2)return ["oil","oil","blood","ichor","blood","oil"][world];
    if([4,4,6,6,4][world]&(1<<e.role))return "oil";
    if(world===3)return "ichor";
    return world===4&&e.role===0?"slag":"blood";
  }
  function decal(kind,pattern,seed){
    const variant=seed%6,key=kind+pattern+variant;
    if(marks.has(key))return marks.get(key);
    const canvas=document.createElement("canvas");canvas.width=112;canvas.height=96;
    const g=canvas.getContext("2d"),colors=palettes[kind];
    const narrow=pattern==="cut"||pattern==="jet",compact=pattern==="crush";
    g.translate(54,48);
    const stain=g.createRadialGradient(0,0,1,0,0,17);
    stain.addColorStop(0,colors[0]+"b8");stain.addColorStop(1,colors[0]+"00");
    g.save();g.scale(narrow?1.2:.85,narrow?.3:.6);ellipse(g,0,0,17,17,0,stain);g.restore();
    for(let i=0;i<15;i++){
      const rand=Art.hash(i+1,variant),a=narrow?(Art.hash(variant,i)-.5)*.95:Art.hash(variant,i)*tau;
      const d=4+rand*(compact?12:38),x=Math.cos(a)*d,y=Math.sin(a)*d*.74;
      const r=2.7-rand*1.9;
      g.save();g.translate(x,y);g.rotate(a);
      g.fillStyle=i%4?colors[0]:colors[1];g.beginPath();g.moveTo(-r*(narrow?4:2),0);
      g.quadraticCurveTo(r,-r*1.5,r*1.35,0);g.quadraticCurveTo(r,r,-r*(narrow?4:2),0);g.fill();g.restore();
    }
    marks.set(key,canvas);return canvas;
  }
  const electricWeapons=new Set(["lightning","arc","choke"]);
  const electricSprites=new WeakMap();
  const saberWeapons=new Set(["saber","staff","rotors","sundering","twins","throw","handBlades","cleave"]);
  const cutSprites=new WeakMap(),bodyBounds=new WeakMap(),atlasAreas=new WeakMap();
  function atlasBounds(body){
    let bounds=atlasAreas.get(body);
    if(bounds===undefined){bounds=Art.bodyBounds?.(body)||null;atlasAreas.set(body,bounds)}
    return bounds;
  }
  function drawRows(g,image,bounds,top,rows,x,y){
    const left=bounds?Math.max(0,bounds.left-2):0,right=bounds?Math.min(160,bounds.right+2):160;
    const first=bounds?Math.max(top,bounds.top-2):top,last=bounds?Math.min(top+rows,bounds.bottom+2):top+rows;
    if(right>left&&last>first)g.drawImage(image,left,first,right-left,last-first,x+left/2,y+first/2,(right-left)/2,(last-first)/2);
  }
  function humanEnemy(e){
    if(e.vader||e.mara)return true;
    const name=(e.species||"").toLowerCase();
    if(/droid|walker|dark trooper|geonosian|nightbrother|gungan|ewok|beast|wampa|rancor/.test(name))return false;
    return /trooper|scout|patrol|acolyte|mercenary|royal guard|naval sentry|nightsister/.test(name);
  }
  function corpseBody(world,e){
    return Art.enemyBody(world,e.role,e.rank===2,e.phase+e.x*.035,false,e.mini,
      e.vader?"vader":e.mara?"mara":e.walker??e.form??(e.aat?"aat":e.fambaa?"fambaa":e.ewok?"ewok":e.boar?"boar":e.specialist?"patrol":null));
  }
  function weaponDeath(run,e,kind){
    if(run.fx.filter(f=>f.k==="electricDeath"||f.k==="saberDeath").length>=64)return;
    const enemy={};
    for(const key of ["role","rank","phase","mini","vader","mara","walker","form","aat","fambaa","ewok","boar","specialist"])if(e[key]!==undefined)enemy[key]=e[key];
    run.fx.push({k:kind,cut:e.id%5,x:e.x,y:e.y,world:run.world,enemy,
      bodyScale:Art.enemyScale(e),facing:e.facingLeft?-1:1,human:humanEnemy(e),seed:e.id,life:kind==="saberDeath"?1.2:.9,max:kind==="saberDeath"?1.2:.9});
  }
  function electricSprite(body){
    if(electricSprites.has(body))return electricSprites.get(body);
    const sprites=[];
    for(const color of ["#30343d","#79baff"]){
      const c=document.createElement("canvas");c.width=160;c.height=128;
      const g=c.getContext("2d");g.drawImage(body,0,0);g.globalCompositeOperation="source-in";
      g.fillStyle=color;g.fillRect(0,0,160,128);sprites.push(c);
    }
    electricSprites.set(body,sprites);return sprites;
  }
  function drawElectric(g,f,still){
    const age=Math.max(0,f.max-f.life),body=corpseBody(f.world,{...f.enemy,x:f.x});
    const [ash,glow]=electricSprite(body),fade=Math.max(0,1-age/.9),area=atlasBounds(body);
    g.save();g.translate(f.x,f.y-8*f.bodyScale*(1-1/Art.enemyArtScale));g.scale(f.bodyScale*f.facing,f.bodyScale);
    g.imageSmoothingEnabled=false;
    if(still){
      g.globalAlpha=fade*.6;drawRows(g,glow,area,0,128,-40,-40);g.restore();return;
    }
    if(f.human){
      if(age<.19){
        g.globalAlpha=age<.045?1:.45;drawRows(g,glow,area,0,128,-40,-40);g.globalAlpha=1;
        g.fillStyle="#ecfdff";g.fillRect(-3,-26,7,7);
        g.fillStyle="#1b3550";g.fillRect(-2,-24,2,2);g.fillRect(2,-24,2,2);
        g.strokeStyle="#d6f5ff";g.lineWidth=1.4;g.beginPath();
        g.moveTo(0,-19);g.lineTo(0,1);
        for(let i=0;i<4;i++){g.moveTo(-5,-16+i*4);g.lineTo(5,-16+i*4)}
        g.moveTo(0,1);g.lineTo(-5,9);g.lineTo(-7,17);
        g.moveTo(0,1);g.lineTo(6,9);g.lineTo(8,17);
        g.moveTo(-4,-16);g.lineTo(-9,-8);g.moveTo(4,-16);g.lineTo(10,-9);g.stroke();
      }
    }else if(age<.18){
      g.globalAlpha=1;drawRows(g,age<.04?glow:ash,area,0,128,-40,-40);
    }else{
      const progress=(age-.18)/.72;
      g.globalAlpha=fade;
      for(let i=0;i<8;i++){
        const drift=(Art.hash(f.seed,i)-.5)*progress*14;
        drawRows(g,ash,area,i*16,16,-40+drift,-40+progress*progress*(12+i));
      }
    }
    const start=f.human?.12:.18,t=Math.max(0,age-start);
    for(let i=0;i<18;i++){
      const a=Art.hash(f.seed,i)*tau,speed=12+Art.hash(i,f.seed)*35;
      const x=Math.cos(a)*speed*t,y=-12+Math.sin(a)*speed*t+(f.human?0:t*t*25);
      g.globalAlpha=fade;g.fillStyle=i%4===0?"#e5faff":f.human?"#73baff":i%3?"#3b424c":"#7dbbff";
      g.fillRect(Math.round(x),Math.round(y),i%3===0?2:1,2);
    }
    g.restore();
  }
  function cutSprite(body,cut){
    let cache=cutSprites.get(body);
    if(!cache){cache=new Map();cutSprites.set(body,cache)}
    if(cache.has(cut))return cache.get(cut);
    const canvas=document.createElement("canvas");canvas.width=160;canvas.height=128;
    const g=canvas.getContext("2d");g.drawImage(body,0,0);
    let bounds=bodyBounds.get(body)||atlasBounds(body);
    if(!bounds){
      const pixels=g.getImageData(0,0,160,128).data;
      let left=160,right=0,top=128,bottom=0;
      for(let y=0;y<128;y++)for(let x=0;x<160;x++)if(pixels[(y*160+x)*4+3]>80){
        left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
      }
      bounds={left,right,top,bottom};
    }
    bodyBounds.set(body,bounds);
    const {left,right,top,bottom}=bounds;
    const width=right-left,height=bottom-top,middle=(left+right)/2;
    const legs=cut<2,head=cut===4,side=cut%2?-1:1;
    const x=head?left:side<0?left:middle;
    const y=top+height*(head?0:legs?.64:.22);
    const w=head?width:legs?width/2:width*.32;
    const xx=head?x:legs?x:side<0?left:right-w;
    const h=head?height*.24:legs?height*.36:height*.42;
    const part=document.createElement("canvas");part.width=160;part.height=128;
    const pg=part.getContext("2d");pg.drawImage(body,xx,y,w,h,xx,y,w,h);
    g.clearRect(xx,y,w,h);
    const seam=head?[[left,top+height*.24],[right,top+height*.24]]:
      legs?[[xx,y],[xx+w,y]]:side<0?[[xx+w,y],[xx+w,y+h]]:[[xx,y],[xx,y+h]];
    const result={body:canvas,part,seam,side:head?1:side,head};
    cache.set(cut,result);return result;
  }
  function drawSaber(g,f,still){
    const body=corpseBody(f.world,{...f.enemy,x:f.x}),pieces=cutSprite(body,f.cut);
    const age=Math.max(0,f.max-f.life),progress=still?0:Math.min(1,age/.65);
    const fade=Math.min(1,Math.max(0,(1.2-age)/.5));
    g.save();g.translate(f.x,f.y-8*f.bodyScale*(1-1/Art.enemyArtScale));g.scale(f.bodyScale*f.facing,f.bodyScale);
    g.imageSmoothingEnabled=false;g.globalAlpha=fade;
    const area=atlasBounds(body);
    g.save();g.translate(-pieces.side*progress*2,progress*progress*5);
    g.rotate(still?0:-pieces.side*progress*.3);drawRows(g,pieces.body,area,0,128,-40,-40);g.restore();
    g.save();g.translate(pieces.side*progress*14,still?0:progress*progress*14-Math.sin(progress*Math.PI)*7);
    g.rotate(still?0:pieces.side*progress*.65);drawRows(g,pieces.part,area,0,128,-40,-40);g.restore();
    if(age<.3){
      g.globalAlpha=(1-age/.3)*fade;g.strokeStyle="#ffd07e";g.lineWidth=1.4;
      g.beginPath();g.moveTo(pieces.seam[0][0]/2-40,pieces.seam[0][1]/2-40);
      g.lineTo(pieces.seam[1][0]/2-40,pieces.seam[1][1]/2-40);g.stroke();
    }
    if(!still)for(let i=0;i<10;i++){
      const a=Art.hash(f.seed,i)*tau,speed=10+Art.hash(i,f.seed)*22;
      g.globalAlpha=Math.max(0,1-age/.5);g.fillStyle=i%3?"#ffb253":"#fff3c9";
      g.fillRect(Math.cos(a)*speed*age,-10+Math.sin(a)*speed*age+age*age*18,1,2);
    }
    g.restore();
  }
  function hit(run,e,angle,weapon){
    const dead=e.hp<=0;
    if(electricWeapons.has(weapon)){
      if(dead)weaponDeath(run,e,"electricDeath");
      return;
    }
    if(dead&&saberWeapons.has(weapon)){
      weaponDeath(run,e,"saberDeath");return;
    }
    if(!dead&&run.t-(lastHit.get(e)??-1)<.18)return;
    lastHit.set(e,run.t);
    let list=byRun.get(run);if(!list){list=[];byRun.set(run,list)}
    const kind=material(Galaxy.sectorTheme(run.world),e),pattern=e.frozen>run.t?"ice":patterns[weapon]||"jet";
    const size=dead?(e.rank===2?2.1:e.rank?1.45:1):.58;
    const seed=e.id*13+Math.floor(run.t*10),parts=[];
    if(pattern==="cut")angle+=(Art.hash(seed,9)>.5?1:-1)*.95;
    for(let i=0;i<(dead?(e.rank?30:18):5);i++){
      const noise=Art.hash(seed,i),wide=["burst","ice","arc","crush"].includes(pattern);
      const a=angle+(noise-.5)*(wide?tau:pattern==="jet"?.84:1.05)+(pattern==="cut"&&i%3===0?Math.PI:0);
      const speed=(25+Art.hash(i,seed)*85)*size*(pattern==="crush"?.35:pattern==="burst"?1.3:1);
      const lift=(40+Art.hash(i+6,seed)*83)*(pattern==="crush"?1.45:1);
      parts.push({dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,lift,r:(1.5+Art.hash(seed,i+7)*2.1)*Math.sqrt(size),a,spin:(noise-.5)*13});
    }
    const body=dead?corpseBody(run.world,e):null;
    list.push({body,bodyScale:dead?Art.enemyScale(e):1,facing:e.facingLeft?-1:1,x:e.x,y:e.y,t:run.t,dead,kind,pattern,angle,size,seed,parts});
    if(list.length>160)list.shift();
    if(dead)run.events.add(kind==="oil"?"scrap":"splat");
  }
  function remains(g,b,age,still){
    const progress=still?1:Math.min(1,age/.42),ease=1-(1-progress)**2;
    const shattered=b.pattern==="burst"||b.pattern==="ice"||b.kind==="oil";
    const bands=shattered?[0,69,80,128]:b.pattern==="cut"?[0,72,128]:[0,128];
    const direction=Math.cos(b.angle)>=0?1:-1,area=atlasBounds(b.body);
    g.save();g.translate(b.x,b.y-8*b.bodyScale*(1-1/Art.enemyArtScale));g.scale(b.bodyScale,b.bodyScale);
    g.globalAlpha=Math.min(.92,Math.max(0,(4-age)/1.4));
    for(let i=0;i<bands.length-1;i++){
      const top=bands[i],height=bands[i+1]-top,offset=i-(bands.length-2)/2;
      const spread=shattered?17:11,travel=ease*(6+Math.abs(offset)*spread);
      const dx=Math.cos(b.angle)*travel+offset*spread*ease,dy=Math.sin(b.angle)*travel*.45;
      const pivot=Math.min(5,Math.max(-13,(top+height*.5)/2-40));
      g.save();g.translate(dx,dy+pivot*(1-ease)-Math.sin(progress*Math.PI)*(6+Math.abs(offset)*6));
      g.rotate(ease*(direction*1.23+offset*.85));g.scale(b.facing,1-.28*ease);
      drawRows(g,b.body,area,top,height,-40,-40-pivot);g.restore();
    }
    g.restore();
  }
  function draw(g,run,x,y,w,h,air,still=false){
    if(air||still)for(const f of run.fx||[]){
      if(f.x<x-200||f.y<y-200||f.x>x+w+200||f.y>y+h+200)continue;
      if(f.k==="electricDeath")drawElectric(g,f,still);
      else if(f.k==="saberDeath")drawSaber(g,f,still);
    }
    const list=byRun.get(run);if(!list)return;
    while(list.length&&run.t-list[0].t>14)list.shift();
    g.save();
    for(const b of list){
      const age=run.t-b.t;
      if((air&&age>1.1)||(!air&&!b.dead)||b.x<x-200||b.y<y-200||b.x>x+w+200||b.y>y+h+200)continue;
      const colors=palettes[b.kind];
      if(!air){
        const size=b.size*(.62+.38*Math.min(1,age*3));
        g.save();g.translate(b.x,b.y);g.rotate(b.angle);g.globalAlpha=Math.min(.88,(14-age)*.3);
        g.drawImage(decal(b.kind,b.pattern,b.seed),-54*size,-48*size,112*size,96*size);g.restore();
        if(b.body&&age<4)remains(g,b,age,still);
      }
      for(let i=0;i<b.parts.length;i++){
        if(!air&&i%4!==0)continue;
        const p=b.parts[i],landing=p.lift/165,t=Math.min(age+.035,landing),landed=t===landing;
        if(air===landed)continue;
        const px=b.x+p.dx*t,py=b.y+p.dy*t-t*(p.lift-165*t);
        g.globalAlpha=air?1:Math.min(.8,(14-age)*.25);
        const r=p.r;
        if(b.pattern==="ice"&&i%3!==0||b.kind==="oil"&&i%3!==0){
          g.save();g.translate(px,py);g.rotate(p.a+p.spin*t);
          Art.poly(g,b.pattern==="ice"?(i%2?"#b8ebf1":"#78a5b5"):colors[2+i%3],[-2*r,0,-r,-r,r,-.6*r,1.5*r,.8*r]);g.restore();
        }else if(b.pattern==="arc"&&i%2&&air){
          g.strokeStyle="#d1edff";g.lineWidth=1.2;g.beginPath();g.moveTo(px,py);g.lineTo(px-r,py+r);g.lineTo(px+r,py+3*r);g.stroke();
        }else{
          const streak=b.pattern==="jet"||b.pattern==="cut";
          const flightAngle=landed?p.a:Math.atan2(p.dy-p.lift+330*t,p.dx);
          ellipse(g,px,py,r*(streak?1.7:1),r*.5,flightAngle,colors[landed?0:i%3?1:2]);
        }
      }
    }
    g.restore();
  }
  return {hit,draw};
})();
