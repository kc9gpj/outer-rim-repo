const Splatter=(()=>{
  const byRun=new WeakMap(),marks=new Map(),lastHit=new WeakMap(),tau=Math.PI*2;
  const palettes={
    blood:["#61172a","#ab2941","#e7525b","#912039","#ecc2a4"],
    ichor:["#39432a","#78863a","#c3c563","#667b39","#be8b57"],
    oil:["#192432","#374451","#9ba8b0","#ffae52","#556778"],
    slag:["#48252a","#973c26","#ff9c46","#ce6235","#573d3e"]
  };
  const patterns={saber:"cut",throw:"cut",cleave:"cut",thermal:"burst",pulse:"burst",gauntlet:"burst",fault:"burst",echo:"burst",cryo:"ice",arc:"arc",well:"crush",choke:"crush",siphon:"crush"};
  function ellipse(g,x,y,rx,ry,angle,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fill();
  }
  function material(world,e){
    if(e.rank===2)return ["oil","oil","blood","ichor","blood"][world];
    if([4,4,0,6,4][world]&(1<<e.role))return "oil";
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
    ellipse(g,0,0,compact?16:narrow?12:9,narrow?3:7,0,colors[0]);
    for(let i=0;i<20;i++){
      const a=Art.hash(variant,i)*tau,d=4+Art.hash(i+1,variant)*(compact?15:37);
      const x=pattern==="jet"?Math.abs(Math.cos(a))*d:Math.cos(a)*d;
      const y=Math.sin(a)*d*(narrow?.28:.8);
      ellipse(g,x,y,1.6+Art.hash(i,variant)*(pattern==="cut"?8:3.6),1+Art.hash(variant+4,i)*1.8,narrow?0:a,i%3?colors[0]:colors[1]);
    }
    marks.set(key,canvas);return canvas;
  }
  function hit(run,e,angle,weapon){
    const dead=e.hp<=0;
    if(!dead&&run.t-(lastHit.get(e)??-1)<.18)return;
    lastHit.set(e,run.t);
    let list=byRun.get(run);if(!list){list=[];byRun.set(run,list)}
    const kind=material(run.world,e),pattern=e.frozen>run.t?"ice":patterns[weapon]||"jet";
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
    list.push({x:e.x,y:e.y,t:run.t,dead,kind,pattern,angle,size,seed,parts});
    if(list.length>160)list.shift();
    if(dead)run.events.add(kind==="oil"?"scrap":"splat");
  }
  function draw(g,run,x,y,w,h,air){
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
          const chunk=b.dead&&i%5===0,streak=b.pattern==="jet"||b.pattern==="cut";
          ellipse(g,px,py,r*(chunk?1.8:streak?2.1:1),r*(chunk?.95:.65),landed?p.a:angle,colors[landed?1:2+i%3]);
          if(chunk)ellipse(g,px,py,r*.8,r*.38,angle,colors[0]);
        }
      }
    }
    g.restore();
  }
  return {hit,draw};
})();
