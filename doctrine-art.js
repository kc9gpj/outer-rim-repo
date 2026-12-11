const DoctrineArt=(()=>{
  const colors=["#c7a6ff","#8fd9ff","#7dffb2","#ffd178","#ff9382","#b9a4ff","#ffcf69","#9fc4ff","#ff8fb1","#a8f0d0","#e0c3ff","#8fe6ff","#c6ff9e","#ffb37d","#c0a0ff","#7fe7d0","#ffd6a0","#b6c8ff"];
  function color(id){const d=Doctrine.byId.get(id);return colors[((d?.n||1)-1)%colors.length]}
  function path(g,points){
    g.beginPath();g.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
    g.closePath();
  }
  function glyph(g,kind,r){
    const s=r*.44;
    if(kind===0)path(g,[[0,-s],[s*.92,s*.7],[-s*.92,s*.7]]);
    else if(kind===1)path(g,[[-s*.75,-s*.75],[s*.75,-s*.75],[s*.75,s*.75],[-s*.75,s*.75]]);
    else if(kind===2){
      const pts=[];for(let i=0;i<6;i++){const a=i*Math.PI/3-Math.PI/6;pts.push([Math.cos(a)*s,Math.sin(a)*s])}
      path(g,pts);
    }else if(kind===3){
      const pts=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,r2=i%2?s*.38:s;pts.push([Math.cos(a)*r2,Math.sin(a)*r2])}
      path(g,pts);
    }else if(kind===4){
      g.beginPath();
      for(const x of [-s*.55,0,s*.55]){g.moveTo(x,-s*.8);g.lineTo(x,s*.8)}
    }else{
      g.beginPath();g.arc(0,0,s*.72,0,Math.PI*2);
    }
    g.stroke();
  }
  function draw(g,x,y,r,id,t=0){
    const d=Doctrine.byId.get(id),i=((d?.n||1)-1),c=color(id);
    g.save();g.translate(x,y);
    g.globalAlpha=.20;g.fillStyle=c;g.beginPath();g.arc(0,0,r*1.55,0,Math.PI*2);g.fill();g.globalAlpha=1;
    g.fillStyle="#0d1520";g.strokeStyle=c;g.lineWidth=Math.max(1,r*.13);
    path(g,[[0,-r],[r*.72,0],[0,r],[-r*.72,0]]);g.fill();g.stroke();
    g.strokeStyle="#efe6ff";g.lineWidth=Math.max(1,r*.085);glyph(g,i%6,r);
    g.strokeStyle=c+"aa";g.lineWidth=Math.max(1,r*.1);
    const a=t*.55+i*.7;
    g.beginPath();g.arc(0,0,r*.9,a,a+Math.PI*.62);g.stroke();
    g.fillStyle=c;
    for(const [px,py] of [[0,-r],[r*.72,0],[0,r],[-r*.72,0]]){
      g.beginPath();g.arc(px,py,Math.max(1,r*.1),0,Math.PI*2);g.fill();
    }
    g.restore();
  }
  function icon(id,size=64){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    const g=canvas.getContext("2d");
    draw(g,size/2,size/2,size*.3,id,0);
    return canvas;
  }
  return {draw,icon,color};
})();
if(typeof module!=="undefined")module.exports=DoctrineArt;
