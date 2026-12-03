const TerrainArt=(()=>{
  const palettes=[
    ["#795745","#ae7954","#dba675","#84684a","#ffd99b"],
    ["#57788c","#9ac4d0","#e4fcff","#708da3","#8ff5ff"],
    ["#503d32","#806247","#879769","#695638","#c1ef89"],
    ["#794331","#ad6947","#dfa079","#915b47","#ffbc78"],
    ["#332e36","#50444e","#776470","#5d5261","#ff955e"]
  ];
  function ellipse(g,x,y,rx,ry,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  }
  function surface(g,p,w){
    g.save();g.translate(p.x,p.y);g.scale(p.rx,p.ry);
    ellipse(g,0,0,1,1,["#aa82544f","#a4d7e97a","#375139b8","#a774576a","#9d482ec7"][w]);
    for(let j=0;j<9;j++){
      const x=(Art.hash(j,p.x)-.5)*1.38,y=(Art.hash(p.y,j)-.5)*1.15;
      g.strokeStyle=["#ca9f6677","#d7fdffae","#80975599","#d7936666","#ff9d53bf"][w];g.lineWidth=.034;
      g.beginPath();g.moveTo(x-.14,y+.045);g.lineTo(x,y-.04);g.lineTo(x+.15,y-.01);g.stroke();
    }
    g.restore();
  }
  function rock(g,o,w){
    const [shadow,face,light]=palettes[w];
    g.save();g.translate(o.x,o.y);g.scale(o.r/23,o.r/23);
    ellipse(g,4,3,26,12,"#12171e59");
    if(w===2){
      Art.poly(g,shadow,[-22,6,-10,-4,-7,-35,5,-45,10,-8,23,6,8,4,3,11,-3,5,-17,12]);
      Art.poly(g,face,[-9,1,-6,-35,0,-39,0,-7,-4,5]);
      for(let j=0;j<3;j++){
        const y=-14-j*11,k=1-j*.2;
        Art.poly(g,j===2?"#75835b":"#485b45",[-25*k,y+5,-11*k,y-7,-8*k,y-6,0,y-26,8*k,y-8,12*k,y-6,24*k,y+5,9*k,y+2,2,y+6,-7*k,y+1]);
      }
    }else{
      const top=w===1?-38:w===3?-45:-22-o.variant*10;
      Art.poly(g,shadow,[-24,2,-19,-15,-6,top,9,top+2,21,-8,24,2,10,10,-10,9]);
      Art.poly(g,face,[-24,1,-17,-15,-6,top,1,top+4,-3,1,-12,7]);
      Art.poly(g,light,[-17,-15,-6,top,9,top+2,12,top+7,0,top+9]);
      if(w===4)Art.poly(g,"#b85f40",[-4,6,1,-4,-1,-11,5,-20,2,-9,4,-4]);
      if(w===1)Art.poly(g,"#c8ecf1",[-17,-10,-7,-29,-9,-13,-15,-3]);
    }
    g.restore();
  }
  function container(g,c,w){
    const color=palettes[w];g.save();g.translate(c.x,c.y);
    if(c.hp<=0){
      for(let i=0;i<4;i++){g.fillStyle=i%2?color[3]:"#354049";g.fillRect(Math.cos(i*2+c.phase)*11,Math.sin(i*2+c.phase)*6,5,2)}
    }else{
      ellipse(g,1,5,16,6,"#10171e70");g.fillStyle="#27323a";g.fillRect(-12,-13,24,20);
      g.fillStyle=c.hit?"#fff5d9":color[3];g.fillRect(-10,-11,20,15);
      g.fillStyle="#40505a";g.fillRect(-13,-12,26,3);g.fillRect(-13,2,26,3);
      g.fillStyle=color[4];g.fillRect(-8,-9,3,10);g.fillRect(5,-9,3,10);
      g.fillStyle="#fff0b2";g.fillRect(-2,-6,4,3);
      if(w===1||w===4){ellipse(g,0,-12,12,4,color[2]);ellipse(g,0,-12,6,1.7,color[3])}
      if(w===2||w===3){g.strokeStyle=color[2];g.lineWidth=1.5;g.beginPath();g.moveTo(-9,2);g.lineTo(9,-10);g.stroke()}
    }
    g.restore();
  }
  function landmark(g,run){
    const w=run.world,site=run.landmark,info=Galaxy.landmarks[w],accent=palettes[w][4];
    g.save();g.translate(info.x,info.y);
    ellipse(g,0,4,32,17,"#18202888");
    if(w===0){
      Art.poly(g,"#7d5140",[-25,3,-23,-17,-8,-26,17,-21,24,-8,19,4]);
      Art.poly(g,"#b98155",[-23,-17,-8,-26,17,-21,12,-17,-8,-20]);
      g.fillStyle="#e5bc72";g.fillRect(-12,-14,5,2);g.fillRect(-4,-14,5,2);
      g.fillStyle="#4a3932";g.fillRect(-30,6,14,7);
    }else if(w===1){
      g.fillStyle="#809aab";g.fillRect(-3,-28,6,32);
      Art.poly(g,"#d3ecf2",[-22,-34,13,-20,5,-16,-9,-19]);g.fillStyle=accent;g.fillRect(-8,-11,5,3);
    }else if(w===2){
      Art.poly(g,"#827356",[-24,4,-20,-16,-5,-25,17,-19,23,4]);
      Art.poly(g,"#394d38",[-12,3,-4,-17,8,2]);
    }else if(w===3){
      Art.poly(g,"#aa7451",[-24,6,-17,-17,0,-31,17,-17,24,6]);
      Art.poly(g,"#553e40",[-13,5,-8,-12,0,-20,9,-12,14,5]);
    }else{
      g.fillStyle="#39373f";g.fillRect(-24,-15,48,21);g.fillStyle="#f28853";
      for(let i=-16;i<=16;i+=8)g.fillRect(i,-12,3,12);
    }
    g.fillStyle=site.claimed?"#756c5d":"#e7be72";g.fillRect(-8,0,16,10);
    g.fillStyle="#544536";g.fillRect(-8,3,16,2);
    g.font="bold 11px monospace";g.textAlign="center";g.lineWidth=3;g.strokeStyle="#1d2024";
    const label=site.partnerGuarded&&!site.partner?"Guarded partner":site.claimed?"Salvaged":info.name;
    g.strokeText(label,0,-40);g.fillStyle=site.claimed?"#bec2bd":"#ffdc8e";g.fillText(label,0,-40);
    if(site.progress>0&&!site.claimed&&info.hold){g.fillStyle="#242a31";g.fillRect(-14,14,28,3);g.fillStyle=accent;g.fillRect(-14,14,28*site.progress/info.hold,3)}
    g.restore();
  }
  function draw(g,run,x,y,w,h){
    const size=Galaxy.cellSize,startX=Math.floor((x-65)/size+.5),endX=Math.floor((x+w+65)/size+.5);
    const startY=Math.floor((y-65)/size+.5),endY=Math.floor((y+h+65)/size+.5);
    for(let row=startY;row<=endY;row++)for(let col=startX;col<=endX;col++){
      const cell=run.cell(col,row);surface(g,cell.patch,run.world);
      for(const r of cell.rocks){
        rock(g,r,run.world);
        if(r.seam){
          const progress=run.landmark.cuts[r.key]||0;
          g.strokeStyle=progress?"#ffe39d":"#c5a278";g.lineWidth=1+progress*2;
          g.beginPath();g.moveTo(r.x-3,r.y-15);g.lineTo(r.x+3,r.y-8);g.lineTo(r.x-1,r.y-5);g.lineTo(r.x+2,r.y+2);g.stroke();
          if(run.landmark.mining===r.key){g.fillStyle="#252321";g.fillRect(r.x-12,r.y-22,24,3);g.fillStyle="#ffdd89";g.fillRect(r.x-12,r.y-22,24*progress,3)}
        }
      }
      if(col===1&&row===0&&!run.training)landmark(g,run);
      container(g,cell.crate,run.world);
    }
  }
  function pickup(g,d){
    g.save();g.translate(d.x,d.y);const credit=d.kind==="credits",magnet=d.kind==="magnet";
    ellipse(g,0,0,9,9,"#192b37");g.strokeStyle=credit?"#ffd87e":magnet?"#82ffec":"#bab1ff";g.lineWidth=2;
    if(Galaxy.rareSupplies[d.kind]){
      const tint={seismic:"#99ddff",ywing:"#ffcf79",tiebomber:"#c2cce1",superlaser:"#79ff93",orbital:"#ff6068"}[d.kind];
      Art.poly(g,"#14202e",[0,-12,12,0,0,12,-12,0]);g.strokeStyle=tint;g.lineWidth=2;
      g.beginPath();
      if(d.kind==="seismic")g.ellipse(0,0,8,3,0,0,7);
      else if(d.kind==="orbital"){g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,4);g.lineTo(-6,6);g.closePath()}
      else if(d.kind==="tiebomber"){g.rect(-7,-5,2,10);g.rect(5,-5,2,10);g.moveTo(-5,0);g.lineTo(5,0);g.rect(-3,-2,6,4)}
      else if(d.kind==="superlaser"){g.arc(0,0,6,0,7);g.moveTo(-3,-3);g.lineTo(7,-9)}
      else{g.moveTo(-6,5);g.lineTo(0,-6);g.lineTo(6,5);g.moveTo(0,-6);g.lineTo(0,7)}
      g.stroke();
    }else if(credit){g.strokeRect(-6,-4,12,8);g.fillStyle=g.strokeStyle;g.fillRect(-2,-2,2,4);g.fillRect(1,-2,2,4)}
    else if(magnet){g.beginPath();g.arc(0,0,5,0,Math.PI);g.moveTo(-5,0);g.lineTo(-5,-5);g.moveTo(5,0);g.lineTo(5,-5);g.stroke()}
    else Art.poly(g,"#d6cbff",[2,-8,-5,1,-1,1,-3,8,6,-2,2,-2]);
    g.restore();
  }
  return {draw,pickup};
})();
