(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.PauseMap=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  const CATEGORY_ORDER=["player","operative","chest","upgrade","item","credits","supply","rescue","doctrine","duel","landmark"];
  const LEGEND={
    player:{label:"You",plural:"You",glyph:"▲",color:"#ffffff"},
    operative:{label:"Ally",plural:"Allies",glyph:"●",color:"#7fe7ff"},
    chest:{label:"Chest",plural:"Chests",glyph:"■",color:"#ffd178"},
    upgrade:{label:"Upgrade",plural:"Upgrades",glyph:"◆",color:"#d8a4ff"},
    item:{label:"Item pickup",plural:"Item pickups",glyph:"+",color:"#7dffb2"},
    credits:{label:"Credit pickup",plural:"Credit pickups",glyph:"●",color:"#ffcf69"},
    supply:{label:"Supply",plural:"Supplies",glyph:"▣",color:"#f3b76b"},
    rescue:{label:"Rescue",plural:"Rescues",glyph:"R",color:"#8fffe1"},
    doctrine:{label:"Doctrine",plural:"Doctrines",glyph:"✦",color:"#c7a6ff"},
    duel:{label:"Duel",plural:"Duels",glyph:"V",color:"#ff9382"},
    landmark:{label:"Landmark",plural:"Landmarks",glyph:"◇",color:"#9fc4ff"}
  };
  const ITEM_NAMES={bacta:"Bacta",magnet:"Tractor beacon",stun:"Ion charge",flame:"Flamethrower",clover:"Lucky charm",creditRush:"Credit rush",relic:"Relic",codeCylinder:"Code cylinder",seismic:"Seismic charge",ywing:"Y-wing run",superlaser:"Superlaser",tiebomber:"TIE bomber run",orbital:"Orbital strike",gunship:"Gunship sweep"};
  function finite(value){return Number.isFinite(value)}
  function pushPoint(points,category,x,y,label,kind){
    if(!finite(x)||!finite(y))return;
    points.push({category,x:Number(x),y:Number(y),label:label||LEGEND[category].label,kind:kind||""});
  }
  function collect(run,context={}){
    const points=[];
    if(!run)return points;
    const gear=context.gear||{};
    const pilots=context.pilots||{};
    const rare=context.rareSupplies||{};
    const itemName=kind=>rare[kind]||ITEM_NAMES[kind]||String(kind||"Pickup").replace(/([a-z])([A-Z])/g,"$1 $2");
    pushPoint(points,"player",run.x,run.y,"You");
    const wingmate=context.wingmate||run.wingmate;
    if(wingmate&&!wingmate.downed)pushPoint(points,"operative",wingmate.x,wingmate.y,pilots[wingmate.pilot]?.name||"Wingmate");
    for(const ally of [run.ally,run.secondAlly]){
      if(ally)pushPoint(points,"operative",ally.x,ally.y,pilots[ally.pilot]?.name||"Ally");
    }
    for(const drop of run.drops||[]){
      if(drop.v>0||drop.kind==="xp")continue;
      if(drop.v<0)pushPoint(points,"chest",drop.x,drop.y,(drop.rewards?drop.rewards+"-reward chest":"Chest"),"chest");
      else if(drop.kind==="fieldUpgrade")pushPoint(points,"upgrade",drop.x,drop.y,gear[drop.id]?.[0]||drop.id||"Field upgrade",drop.id);
      else if(drop.kind==="doctrine")pushPoint(points,"doctrine",drop.x,drop.y,context.doctrines?.[drop.doctrine]||"Doctrine",drop.doctrine);
      else if(drop.kind==="credits")pushPoint(points,"credits",drop.x,drop.y,"Credit pickup","credits");
      else if(drop.kind)pushPoint(points,"item",drop.x,drop.y,itemName(drop.kind),drop.kind);
    }
    for(const crate of run.lightSources||run.crates||[]){
      if(crate.hp>0)pushPoint(points,"supply",crate.x,crate.y,"Supply crate","supply");
    }
    if(run.supply)pushPoint(points,"supply",run.supply.x,run.supply.y,"Supply pod","supply");
    if(run.reviveChest)pushPoint(points,"chest",run.reviveChest.x,run.reviveChest.y,"Revive chest","chest");
    if(run.courier)pushPoint(points,"credits",run.courier.x,run.courier.y,"Credit courier","credits");
    for(const camp of [run.rescue,run.secondRescue]){
      if(!camp||camp.state==="rescued")continue;
      if(camp.pilot===8&&camp.state==="duel"){
        const vader=(run.enemies||[]).find(enemy=>enemy.vader&&enemy.hp>0);
        pushPoint(points,"duel",vader?.x??camp.x,vader?.y??camp.y,"Darth Vader","duel");
      }else pushPoint(points,"rescue",camp.x,camp.y,pilots[camp.pilot]?.name||"Rescue","rescue");
    }
    const info=context.landmark;
    if(info&&!run.landmark?.claimed){
      const duel=run.world===6;
      if(duel||!run.survivor)pushPoint(points,duel?"duel":"landmark",info.x,info.y,info.name||(duel?"Duel landmark":"Landmark"),duel?"duel":"landmark");
    }
    return points;
  }
  function bounds(points){
    const source=points.length?points:[{x:0,y:0}];
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const point of source){
      minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);
      minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
    }
    const minimum=800;
    let width=maxX-minX,height=maxY-minY;
    const padX=Math.max(80,width*.08),padY=Math.max(80,height*.08);
    let left=minX-padX,right=maxX+padX,top=minY-padY,bottom=maxY+padY;
    if(right-left<minimum){const middle=(left+right)/2;left=middle-minimum/2;right=middle+minimum/2}
    if(bottom-top<minimum){const middle=(top+bottom)/2;top=middle-minimum/2;bottom=middle+minimum/2}
    width=right-left;height=bottom-top;
    return {minX:left,maxX:right,minY:top,maxY:bottom,width,height,cx:(left+right)/2,cy:(top+bottom)/2};
  }
  function layout(points,width,height,padding=16,nearby=false){
    const origin=points.find(p=>p.category==="player");
    const local=nearby&&origin?[{x:origin.x-650,y:origin.y-650},{x:origin.x+650,y:origin.y+650}]:points;
    const box=bounds(local),innerWidth=Math.max(1,width-padding*2),innerHeight=Math.max(1,height-padding*2);
    const scale=Math.min(innerWidth/box.width,innerHeight/box.height);
    const offsetX=padding+(innerWidth-box.width*scale)/2-box.minX*scale;
    const offsetY=padding+(innerHeight-box.height*scale)/2-box.minY*scale;
    return {
      scale,box,offsetX,offsetY,
      x:value=>offsetX+value*scale,
      y:value=>offsetY+value*scale,
      points:points.map(point=>({...point,screenX:offsetX+point.x*scale,screenY:offsetY+point.y*scale}))
        .filter(p=>!nearby||p.screenX>=padding&&p.screenX<=width-padding&&p.screenY>=padding&&p.screenY<=height-padding)
    };
  }
  function niceDistance(value){
    if(!(value>0)||!finite(value))return 1;
    const power=Math.pow(10,Math.floor(Math.log10(value))),step=value/power;
    return (step>=5?5:step>=2?2:1)*power;
  }
  function cardinal(dx,dy){
    const names=["east","southeast","south","southwest","west","northwest","north","northeast"];
    return names[((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8];
  }
  function compact(value){
    return value>=1000?Math.round(value/100)/10+"k":String(Math.round(value));
  }
  function summary(points){
    const counts={};
    for(const point of points)counts[point.category]=(counts[point.category]||0)+1;
    const groups=CATEGORY_ORDER.filter(key=>key!=="player"&&counts[key]).map(key=>counts[key]+" "+(counts[key]===1?LEGEND[key].label.toLowerCase():LEGEND[key].plural.toLowerCase()));
    let text="Sector overview. The white arrow marks you."+(groups.length?" "+groups.join(", ")+".":" No actionable objectives are plotted.");
    const origin=points.find(point=>point.category==="player");
    if(origin){
      let nearest=null,distance=Infinity;
      for(const point of points){
        if(point.category==="player")continue;
        const d=Math.hypot(point.x-origin.x,point.y-origin.y);
        if(d<distance){distance=d;nearest=point}
      }
      if(nearest)text+=" Nearest "+nearest.label.toLowerCase()+" is "+compact(distance)+" units "+cardinal(nearest.x-origin.x,nearest.y-origin.y)+".";
    }
    return text;
  }
  function legend(points){
    const counts={};
    for(const point of points)counts[point.category]=(counts[point.category]||0)+1;
    return CATEGORY_ORDER.filter(key=>counts[key]).map(key=>({key,count:counts[key],...LEGEND[key]}));
  }
  function pickupKey(points){
    const groups=new Map();
    for(const point of points){
      if(point.category!=="item"&&point.category!=="upgrade")continue;
      const key=point.category+"/"+point.kind;
      const entry=groups.get(key);
      if(entry)entry.count++;
      else groups.set(key,{category:point.category,kind:point.kind,label:point.label,count:1});
    }
    return [...groups.values()].sort((a,b)=>a.category===b.category?a.label.localeCompare(b.label):a.category==="upgrade"?-1:1);
  }
  function diamond(g,x,y,r,fill,stroke){
    g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}
  }
  function ring(g,x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=2;g.stroke();
  }
  function glyph(g,text,x,y,color,size=11){
    g.fillStyle=color;g.font="700 "+size+"px ui-monospace,monospace";g.textAlign="center";g.textBaseline="middle";g.fillText(text,x,y+.5);
  }
  function marker(g,point,size){
    const {category,screenX,screenY}=point,color=LEGEND[category].color,r=size,x=screenX??point.x,y=screenY??point.y;
    if(category==="player"){
      g.save();g.translate(x,y);g.rotate(Number.isFinite(point.facing)?point.facing:0);
      g.fillStyle="#ffffff";g.strokeStyle="#08131b";g.lineWidth=2;
      g.beginPath();g.moveTo(r+3,0);g.lineTo(-r,-r*.8);g.lineTo(-r*.45,0);g.lineTo(-r,r*.8);g.closePath();g.fill();g.stroke();g.restore();
      ring(g,x,y,r+5,"#ffffffcc");return;
    }
    if(category==="operative"){ring(g,x,y,r+1,color);glyph(g,"●",x,y,color,r+1);return}
    if(category==="chest"){
      g.fillStyle="#1a1207";g.fillRect(x-r,y-r,r*2,r*2);
      g.fillStyle=color;g.fillRect(x-r+1,y-r+1,r*2-2,r*2-2);
      g.fillStyle="#1a1207";g.fillRect(x-r*.18,y-r*.18,r*.36,r*.36);return;
    }
    if(category==="upgrade"){diamond(g,x,y,r+1,color,"#1a1022");glyph(g,"+",x,y,"#1a1022",r+2);return}
    if(category==="item"){
      g.fillStyle="#0a1a12";g.beginPath();g.arc(x,y,r+1,0,Math.PI*2);g.fill();
      glyph(g,"+",x,y,color,r+3);return;
    }
    if(category==="credits"){
      g.beginPath();g.arc(x,y,r*.8,0,Math.PI*2);g.fillStyle=color;g.fill();
      g.beginPath();g.arc(x,y,r*.35,0,Math.PI*2);g.fillStyle="#2a210f";g.fill();return;
    }
    if(category==="supply"){
      g.fillStyle=color;g.fillRect(x-r,y-r,r*2,r*2);
      g.fillStyle="#2a1a0b";g.fillRect(x-r,y-r*.18,r*2,r*.36);return;
    }
    if(category==="rescue"){
      g.fillStyle="#0a1f1b";g.beginPath();g.arc(x,y,r+2,0,Math.PI*2);g.fill();
      ring(g,x,y,r+1,color);glyph(g,"R",x,y,color,r+2);return;
    }
    if(category==="duel"){
      diamond(g,x,y,r+2,"#2a1110",color);glyph(g,"V",x,y,color,r+2);return;
    }
    if(category==="doctrine"){
      diamond(g,x,y,r+2,"#1a1026",color);glyph(g,"✦",x,y,color,r+2);return;
    }
    diamond(g,x,y,r,"#0d1a24",color);glyph(g,"◇",x,y,color,r+2);
  }
  function drawTerrain(g,run,map,width,height){
    const pixelTile=run.tileSize*map.scale;
    const stride=Math.max(1,Math.ceil(Math.max(width/100,height/56)/pixelTile));
    const firstCol=run.tileColumn(-map.offsetX/map.scale),firstRow=run.tileRow(-map.offsetY/map.scale);
    const lastCol=run.tileColumn((width-map.offsetX)/map.scale),lastRow=run.tileRow((height-map.offsetY)/map.scale);
    g.fillStyle="#40525c";
    for(let row=firstRow;row<=lastRow;row+=stride){
      const y=map.y(run.tileY(row)),bottom=Math.ceil(y+stride*pixelTile);
      for(let col=firstCol;col<=lastCol;col+=stride){
        if(!(run.wallAt(col,row)&3))continue;
        const x=map.x(run.tileX(col));
        g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(x+stride*pixelTile)-Math.floor(x),bottom-Math.floor(y));
      }
    }
  }
  function draw(canvas,points,options={}){
    if(!canvas)return null;
    const g=canvas.getContext("2d");
    if(!g)return null;
    const width=Math.max(1,Number(options.width)||canvas.width||1),height=Math.max(1,Number(options.height)||canvas.height||1),dpr=Math.max(1,Number(options.dpr)||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);
    const background=g.createLinearGradient(0,0,0,height);
    background.addColorStop(0,"#0b1a23");background.addColorStop(1,"#071117");
    g.fillStyle=background;g.fillRect(0,0,width,height);
    const map=layout(points,width,height,18,options.nearby);
    if(options.terrain)drawTerrain(g,options.terrain,map,width,height);
    g.save();
    g.strokeStyle="#8fb8c61f";g.lineWidth=1;
    for(let i=1;i<5;i++){
      const x=18+(width-36)*i/5,y=18+(height-36)*i/5;
      g.beginPath();g.moveTo(x,18);g.lineTo(x,height-18);g.stroke();
      g.beginPath();g.moveTo(18,y);g.lineTo(width-18,y);g.stroke();
    }
    g.strokeStyle="#8fb8c64d";g.strokeRect(12.5,12.5,width-25,height-25);
    g.fillStyle="#a8c3cf";g.font="700 9px ui-monospace,monospace";g.textAlign="center";g.textBaseline="middle";g.fillText("N",width-24,22);
    g.beginPath();g.moveTo(width-24,27);g.lineTo(width-27,33);g.lineTo(width-21,33);g.closePath();g.fillStyle="#a8c3cf";g.fill();
    g.restore();
    const size=Math.max(3.5,Math.min(7,Math.min(width,height)/28));
    for(const point of map.points){
      if(point.category==="player")continue;
      const icon=options.icon?.(point);
      if(icon){
        g.fillStyle="#08131be8";g.fillRect(point.screenX-12,point.screenY-12,24,24);
        g.drawImage(icon,point.screenX-24,point.screenY-24,48,48);
      }else marker(g,point,size);
    }
    const player=map.points.find(point=>point.category==="player");
    if(player)marker(g,{...player,facing:options.facing},size);
    const unit=niceDistance(Math.min(100,width*.28)/map.scale);
    const barX=18,barY=height-18,barWidth=unit*map.scale;
    g.save();g.strokeStyle="#d6e6ed";g.fillStyle="#d6e6ed";g.lineWidth=2;
    g.beginPath();g.moveTo(barX,barY);g.lineTo(barX+barWidth,barY);g.moveTo(barX,barY-3);g.lineTo(barX,barY+3);g.moveTo(barX+barWidth,barY-3);g.lineTo(barX+barWidth,barY+3);g.stroke();
    g.font="700 9px ui-monospace,monospace";g.textAlign="left";g.textBaseline="bottom";g.fillText(compact(unit)+" units",barX,barY-5);g.restore();
    return {layout:map,unit,barWidth};
  }
  return {CATEGORY_ORDER,LEGEND,collect,bounds,layout,summary,legend,pickupKey,draw};
});
