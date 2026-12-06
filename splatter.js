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
  function hit(run,e,angle,weapon){
    const dead=e.hp<=0;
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
    const body=dead?Art.enemyBody(run.world,e.role,e.rank===2,e.phase+e.x*.035,false,e.mini,e.vader?"vader":e.mara?"mara":e.walker??e.form??(e.aat?"aat":e.fambaa?"fambaa":e.ewok?"ewok":e.boar?"boar":e.specialist?"patrol":null)):null;
    list.push({body,bodyScale:dead?Art.enemyScale(e):1,facing:e.facingLeft?-1:1,x:e.x,y:e.y,t:run.t,dead,kind,pattern,angle,size,seed,parts});
    if(list.length>160)list.shift();
    if(dead)run.events.add(kind==="oil"?"scrap":"splat");
  }
  function remains(g,b,age,still){
    const progress=still?1:Math.min(1,age/.42),ease=1-(1-progress)**2;
    const shattered=b.pattern==="burst"||b.pattern==="ice"||b.kind==="oil";
    const bands=shattered?[0,69,80,128]:b.pattern==="cut"?[0,72,128]:[0,128];
    const direction=Math.cos(b.angle)>=0?1:-1;
    g.save();g.translate(b.x,b.y-8*b.bodyScale*(1-1/Art.enemyArtScale));g.scale(b.bodyScale,b.bodyScale);
    g.globalAlpha=Math.min(.92,Math.max(0,(4-age)/1.4));
    for(let i=0;i<bands.length-1;i++){
      const top=bands[i],height=bands[i+1]-top,offset=i-(bands.length-2)/2;
      const spread=shattered?17:11,travel=ease*(6+Math.abs(offset)*spread);
      const dx=Math.cos(b.angle)*travel+offset*spread*ease,dy=Math.sin(b.angle)*travel*.45;
      const pivot=Math.min(5,Math.max(-13,(top+height*.5)/2-40));
      g.save();g.translate(dx,dy+pivot*(1-ease)-Math.sin(progress*Math.PI)*(6+Math.abs(offset)*6));
      g.rotate(ease*(direction*1.23+offset*.85));g.scale(b.facing,1-.28*ease);
      g.drawImage(b.body,0,top,160,height,-40,top/2-40-pivot,80,height/2);g.restore();
    }
    g.restore();
  }
  function draw(g,run,x,y,w,h,air,still=false){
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
        const p=b.parts[i],landing=p.lift/165,t=Math.min(age+.035,landing),landed=t===landing;
        if(air===landed||(!air&&i%4!==0))continue;
        const px=b.x+p.dx*t,py=b.y+p.dy*t-t*(p.lift-165*t);
        g.globalAlpha=air?1:Math.min(.8,(14-age)*.25);
        const r=p.r,angle=p.a+p.spin*t;
        if(b.pattern==="ice"&&i%3!==0||b.kind==="oil"&&i%3!==0){
          g.save();g.translate(px,py);g.rotate(angle);
          Art.poly(g,b.pattern==="ice"?(i%2?"#b8ebf1":"#78a5b5"):colors[2+i%3],[-2*r,0,-r,-r,r,-.6*r,1.5*r,.8*r]);g.restore();
        }else if(b.pattern==="arc"&&i%2&&air){
          g.strokeStyle="#d1edff";g.lineWidth=1.2;g.beginPath();g.moveTo(px,py);g.lineTo(px-r,py+r);g.lineTo(px+r,py+3*r);g.stroke();
        }else{
          const streak=b.pattern==="jet"||b.pattern==="cut";
          const flightAngle=Math.atan2(p.dy-p.lift+330*t,p.dx);
          ellipse(g,px,py,r*(streak?1.7:1),r*.5,landed?p.a:flightAngle,colors[landed?0:i%3?1:2]);
        }
      }
    }
    g.restore();
  }
  return {hit,draw};
})();
