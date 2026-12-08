const TerrainArt=(()=>{
  const palettes=[
    ["#795745","#ae7954","#dba675","#84684a","#ffd99b"],
    ["#57788c","#9ac4d0","#e4fcff","#708da3","#8ff5ff"],
    ["#503d32","#806247","#879769","#695638","#c1ef89"],
    ["#794331","#ad6947","#dfa079","#915b47","#ffbc78"],
    ["#332e36","#50444e","#776470","#5d5261","#ff955e"],
    ["#18232b","#52606b","#b0c2c7","#4e5f69","#94e7ff"],["#384b43","#b09c76","#dbceb3","#677652","#95d4e5"]
  ];
  function ellipse(g,x,y,rx,ry,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  }
  const landscapes=typeof Image==="function"?new Image():null;
  if(landscapes)landscapes.src="media/sector-floors.webp";
  const scenery=typeof Image==="function"?new Image():null;
  if(scenery)scenery.src="media/sector-props.png";
  const floorTints=["#a78253","#99b7ce","#4e5940","#9f6244","#534852","#555866","#ada78c","#476469","#736354","#86504a","#8597a5","#ac885f","#647eaa","#736981"];
  let floorPattern,floorWorld=-1;
  function paintedFloor(g,world,x,y,w,h){
    g.fillStyle=floorTints[world];g.fillRect(x,y,w,h);
    if(!landscapes?.naturalWidth)return;
    if(world!==floorWorld){
      const tile=document.createElement("canvas"),stride=landscapes.naturalWidth/4,size=stride-8;
      tile.width=tile.height=size;
      tile.getContext("2d").drawImage(landscapes,world%4*stride+4,(world>>2)*stride+4,size,size,0,0,size,size);
      floorPattern=g.createPattern(tile,"repeat");
      floorWorld=world;
    }
    const scale=1.5;
    g.save();g.scale(scale,scale);g.imageSmoothingEnabled=false;g.globalAlpha=.80;
    g.fillStyle=floorPattern;g.fillRect(x/scale,y/scale,w/scale,h/scale);g.restore();
  }
  function starForgeFloor(g,run,x,y,w,h){
    const tile=run.tileSize,right=x+w,bottom=y+h;
    g.fillStyle="#0b111b";g.fillRect(x,y,w,h);
    for(let i=Math.floor(x/130);i<right/130;i++)for(let j=Math.floor(y/110);j<bottom/110;j++){
      if(Art.hash(i,j)>.45)continue;
      g.fillStyle=Art.hash(i+5,j)<.2?"#67737e":"#343b4a";
      g.fillRect(i*130+Art.hash(j,i)*108,j*110+Art.hash(i,j+1)*94,1.6,1.6);
    }
    for(let i=Math.floor(x/520)-1;i<=right/520+1;i++)for(const side of [-1,1]){
      const px=i*520,py=-tile+side*300;
      g.fillStyle="#131c28";g.fillRect(px-48,py-180,96,360);
      g.fillStyle="#202734";g.fillRect(px-42,py-170,13,340);
      g.fillStyle="#283141";g.fillRect(px-28,py-166,3,332);
      g.fillStyle="#512d2c";g.fillRect(px+18,py-160,10,320);
      g.fillStyle="#ab63413c";g.fillRect(px+20,py-154,4,308);
      for(let k=-3;k<=3;k++){g.fillStyle="#111824";g.fillRect(px-22,py+k*40,58,5)}
      g.fillStyle="#1e2734";g.fillRect(px-33,-tile+side*170,64,12);
    }
    for(let row=run.tileRow(y);row<=run.tileRow(bottom);row++){
      let first;
      const end=run.tileColumn(right);
      for(let col=run.tileColumn(x);col<=end+1;col++){
        const open=col<=end&&!run.wallAt(col,row);
        if(open&&first===undefined)first=col;
        if(!open&&first!==undefined){
          g.fillStyle="#4c484a";g.fillRect(run.tileX(first),run.tileY(row),(col-first)*tile+2,tile+2);first=undefined;
        }
      }
    }
    for(let row=run.tileRow(y);row<=run.tileRow(bottom);row++)for(let col=run.tileColumn(x);col<=run.tileColumn(right);col++){
      if(run.wallAt(col,row))continue;
      const px=run.tileX(col),py=run.tileY(row),seed=Art.hash(col,row);
      if(seed<.55){g.fillStyle="#625652";g.fillRect(px+7,py+tile*.62,tile*.35,1.5);g.fillStyle="#393b43";g.fillRect(px+tile*.43,py+tile*.30,tile*.32,2)}
      for(const side of [-1,1])if(run.wallAt(col,row+side)){
        const edge=py+(side>0?tile-5:0);
        g.fillStyle="#242734";g.fillRect(px,edge,tile,5);
        g.fillStyle="#b48762";g.fillRect(px,edge+(side>0?1:3),tile,1.5);
        g.fillStyle="#d7784e";g.fillRect(px+6,edge+2,5,1.5);
        g.fillStyle="#252c39";g.fillRect(px+tile*.7,edge-2,3,9);
      }
    }
  }
  const banks=new Map(),bankSize=8,bankPixels=16,bankWidth=bankSize*bankPixels;
  let bankLayout="";
  function makeBank(run,col,row){
    let sheet,c;
    const world=run.world,machined=[5,6,10,13].includes(world);
    for(let j=0;j<bankSize;j++)for(let i=0;i<bankSize;i++){
      const tx=col+i,ty=row+j;
      if(!run.wallAt(tx,ty))continue;
      if(!sheet){
        sheet=document.createElement("canvas");sheet.width=sheet.height=bankWidth;c=sheet.getContext("2d");
      }
      const px=i*bankPixels,py=j*bankPixels;
      c.fillStyle="#14192640";c.fillRect(px,py,bankPixels,bankPixels);
      const sides=[!run.wallAt(tx,ty-1),!run.wallAt(tx+1,ty),!run.wallAt(tx,ty+1),!run.wallAt(tx-1,ty)];
      for(let side=0;side<4;side++){
        if(!sides[side])continue;
        c.save();c.translate(px+8,py+8);c.rotate(side*Math.PI/2);c.translate(-8,-8);
        const bump=machined?0:Math.floor(Art.hash(tx,ty+side)*3)-1;
        const mid=machined?3:4+bump;
        c.fillStyle=world===2?"#32271edb":"#202331b8";
        c.beginPath();c.moveTo(0,0);c.lineTo(16,0);c.lineTo(16,3);c.lineTo(11,mid);c.lineTo(6,mid);c.lineTo(0,3);c.fill();
        c.fillStyle=world===1?"#c7e3eddb":world===2?"#a18b66c9":machined?"#a2b2bdc2":"#c7b395a8";
        c.beginPath();c.moveTo(0,3);c.lineTo(6,mid);c.lineTo(11,mid);c.lineTo(16,3);c.lineTo(16,4);c.lineTo(10,mid+1);c.lineTo(6,mid+1);c.lineTo(0,4);c.fill();
        c.restore();
      }
    }
    return sheet||null;
  }
  function sectorProps(g,run,x,y,right,bottom){
    if(!scenery?.naturalWidth)return;
    const tile=run.tileSize,world=run.world;
    const firstCol=Math.floor((run.tileColumn(x)-2)/3)*3,firstRow=Math.floor((run.tileRow(y)-2)/3)*3;
    for(let row=firstRow;row<=run.tileRow(bottom)+2;row+=3)for(let col=firstCol;col<=run.tileColumn(right)+2;col+=3){
      const seed=Art.hash(col+world*11,row+71);
      if(seed>.52)continue;
      const px=run.tileX(col)+tile*(.5+Art.hash(col+13,row)*2);
      const py=run.tileY(row)+tile*(.5+Art.hash(col,row-11)*2);
      const scale=tile*(1.10+seed*1.10),half=scale*.38;
      const left=run.tileColumn(px-half),top=run.tileRow(py-scale*.2);
      const rightCol=run.tileColumn(px+half),base=run.tileRow(py);
      if(!run.wallAt(left,base)||!run.wallAt(rightCol,base)||!run.wallAt(left,top)||!run.wallAt(rightCol,top))continue;
      const variant=world===1&&seed<.19?14:world===2&&seed<.29?15:world;
      g.drawImage(scenery,(variant%4)*96,(variant>>2)*96,96,96,px-scale/2,py-scale,scale,scale);
    }
  }
  let warmArea="";
  function checkLayout(run){
    const layout=[run.world,run.rescue?.x,run.rescue?.y,run.secondRescue?.x,run.secondRescue?.y].join("/");
    if(layout!==bankLayout){banks.clear();bankLayout=layout;warmArea=""}
  }
  function terrainBank(run,col,row){
    const key=col+","+row;
    if(!banks.has(key)){
      if(banks.size>=96)banks.delete(banks.keys().next().value);
      banks.set(key,makeBank(run,col,row));
    }
    return banks.get(key);
  }
  function prepare(run){
    if(!run?.survivor||run.world===14||!run.halfW||!run.halfH)return;
    checkLayout(run);
    const left=Math.floor(run.tileColumn(run.x-run.halfW)/bankSize)-1,top=Math.floor(run.tileRow(run.y-run.halfH)/bankSize)-1;
    const right=Math.floor(run.tileColumn(run.x+run.halfW)/bankSize)+1,bottom=Math.floor(run.tileRow(run.y+run.halfH)/bankSize)+1;
    const area=[left,top,right,bottom].join("/");
    if(warmArea===area)return;
    warmArea=area;
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++)terrainBank(run,i*bankSize,j*bankSize);
  }
  function sectorWalls(g,run,x,y,right,bottom){
    checkLayout(run);
    const tile=run.tileSize;
    const firstCol=Math.floor(run.tileColumn(x)/bankSize)*bankSize,firstRow=Math.floor(run.tileRow(y)/bankSize)*bankSize;
    for(let row=firstRow;row<=run.tileRow(bottom);row+=bankSize)for(let col=firstCol;col<=run.tileColumn(right);col+=bankSize){
      const sheet=terrainBank(run,col,row);
      if(sheet)g.drawImage(sheet,run.tileX(col),run.tileY(row),tile*bankSize,tile*bankSize);
    }
    sectorProps(g,run,x,y,right,bottom);
  }
  let plating;
  function stationFloor(g,x,y,w,h,corridor=false){
    const size=Galaxy.stationSpacing;
    if(!plating){
      const tile=document.createElement("canvas");tile.width=tile.height=192;
      const ctx=tile.getContext("2d");
      ctx.fillStyle="#303c47";ctx.fillRect(0,0,192,192);
      for(let row=0;row<3;row++)for(let col=0;col<2;col++){
        const px=col*96+1,py=row*64+1;
        ctx.fillStyle=(row+col)%2?"#3d4954":"#394651";ctx.fillRect(px,py,94,62);
        ctx.fillStyle="#53606a";ctx.fillRect(px+2,py+2,88,1);
        ctx.fillStyle="#28343d";ctx.fillRect(px+4,py+6,2,2);ctx.fillRect(px+85,py+54,2,2);
      }
      for(let i=0;i<9;i++){ctx.fillStyle="#27343e";ctx.fillRect(117+i*5,81,2,13)}
      plating=g.createPattern(tile,"repeat");
    }
    if(corridor){g.fillStyle=plating;g.fillRect(x,y,w,h);return}
    for(let row=Math.round(y/size);row<=Math.round((y+h)/size);row++){
      for(let col=Math.round(x/size);col<=Math.round((x+w)/size);col++)deck(g,col*size,row*size);
    }
  }
  function deck(g,x,y){
    const d=Galaxy.stationDeck,b=Galaxy.stationBridge,s=Galaxy.stationSpacing/2;
    g.save();g.translate(x,y);
    g.fillStyle="#303c47";g.fillRect(-s,-b,2*s,2*b);g.fillRect(-b,-s,2*b,2*s);
    for(let axis=0;axis<2;axis++){
      g.save();g.rotate(axis*Math.PI/2);
      for(const sign of [-1,1]){
        g.fillStyle="#91abb3";g.fillRect(-s,sign*b-1,2*s,2);
        for(let i=d;i<s;i+=8){g.fillStyle="#192630";g.fillRect(sign*i,-b+4,3,2*b-8)}
      }
      g.restore();
    }
    g.fillStyle="#63727a";g.fillRect(-d,-d,2*d,2*d);
    g.fillStyle=plating;g.fillRect(3-d,3-d,2*d-6,2*d-6);
    for(let axis=0;axis<4;axis++){
      g.save();g.rotate(axis*Math.PI/2);
      g.fillStyle="#71858b";g.fillRect(d-350,-b,346,2);g.fillRect(d-350,b-2,346,2);
      for(let i=35;i<=355;i+=80){
        g.strokeStyle="#a6b9b28c";g.lineWidth=3;g.beginPath();
        g.moveTo(d-i-12,-11);g.lineTo(d-i,0);g.lineTo(d-i-12,11);g.stroke();
      }
      for(let i=-d+40;i<=d-40;i+=48){
        if(Math.abs(i)<b+10)continue;
        g.fillStyle="#b4965e";g.fillRect(d-7,i,3,15);
      }
      g.restore();
    }
    for(const sign of [-1,1])for(const side of [-1,1]){
      g.fillStyle="#b28b51";g.fillRect(sign*(d-13)-5,side*(d-9),10,3);
      g.fillStyle="#9bd5e4";g.fillRect(sign*(b+7)-2,side*(d-5),4,3);
    }
    g.restore();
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
    if(w===6){
      ellipse(g,0,3,21,9,"#958871");ellipse(g,0,0,20,8,"#d1bfa0");
      Art.poly(g,"#334e41",[-12,-3,-10,-20,-3,-37,0,-51,6,-39,11,-17,12,-3,4,1,-4,2]);
      Art.poly(g,"#698057",[-11,-4,-7,-23,0,-44,-1,-15,-4,-1]);
    }else if(w===2){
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
    const color=palettes[Galaxy.sectorTheme(w)];g.save();g.translate(c.x,c.y);g.scale(1.12,1.12);
    if(c.hp<=0){
      for(let i=0;i<4;i++){g.fillStyle=i%2?color[3]:"#354049";g.fillRect(Math.cos(i*2+c.phase)*11,Math.sin(i*2+c.phase)*6,5,2)}
    }else{
      ellipse(g,0,2,20,8,"#ffbf4840");
      g.fillStyle="#372817";g.fillRect(-11,-19,22,5);
      g.fillStyle="#ffda77";g.fillRect(-9,-18,6,3);g.fillRect(3,-18,6,3);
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
    const size=Galaxy.cellSize,pad=65,right=x+w,bottom=y+h;
    if(run.survivor){
      if(run.world!==14)sectorWalls(g,run,x,y,right,bottom);
      for(const c of run.lightSources)if(c.hp>0&&c.x+20>=x&&c.x-20<=right&&c.y+20>=y&&c.y-20<=bottom)container(g,c,run.world);
      return;
    }
    const startX=Math.floor((x-pad)/size+.5),endX=Math.floor((x+w+pad)/size+.5);
    const startY=Math.floor((y-pad)/size+.5),endY=Math.floor((y+h+pad)/size+.5);
    for(let row=startY;row<=endY;row++)for(let col=startX;col<=endX;col++){
      const cell=run.cell(col,row),p=cell.patch;
      if(run.world<5&&p.x+p.rx+2>=x&&p.x-p.rx-2<=right&&p.y+p.ry+2>=y&&p.y-p.ry-2<=bottom)surface(g,p,run.world);
      for(const r of cell.rocks){
        const margin=3*r.r+3;
        if(r.x+margin<x||r.x-margin>right||r.y+margin<y||r.y-margin>bottom)continue;
        rock(g,r,run.world);
        if(r.seam){
          const progress=run.landmark.cuts[r.key]||0;
          g.strokeStyle=progress?"#ffe39d":"#c5a278";g.lineWidth=1+progress*2;
          g.beginPath();g.moveTo(r.x-3,r.y-15);g.lineTo(r.x+3,r.y-8);g.lineTo(r.x-1,r.y-5);g.lineTo(r.x+2,r.y+2);g.stroke();
          if(run.landmark.mining===r.key){g.fillStyle="#252321";g.fillRect(r.x-12,r.y-22,24,3);g.fillStyle="#ffdd89";g.fillRect(r.x-12,r.y-22,24*progress,3)}
        }
      }
      if(col===Math.round(Galaxy.landmarks[run.world].x/size)&&row===0&&!run.training&&!run.survivor&&run.world!==6)landmark(g,run);
      const c=cell.crate;
      if(!run.survivor&&!c.offDeck&&c.x+20>=x&&c.x-20<=right&&c.y+20>=y&&c.y-20<=bottom)container(g,c,run.world);
    }
    if(run.survivor)for(const c of run.lightSources)if(c.x+20>=x&&c.x-20<=right&&c.y+20>=y&&c.y-20<=bottom)container(g,c,run.world);
  }
  function seismicCanister(g,armed){
    g.fillStyle="#313b43";g.fillRect(-17,-4,34,8);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      Art.poly(g,"#153f78",[7,-7,13,-7,17,-5,18,4,14,7,7,7]);
      g.fillStyle="#337fbd";g.fillRect(9,-6,5,12);
      g.fillStyle="#88e8ff";g.fillRect(14,-6,2,12);
      for(const y of [-4,4]){
        ellipse(g,10,y,3.2,2.8,"#948570");
        ellipse(g,10.5,y,1.9,1.8,"#36434b");
      }
      g.restore();
    }
    ellipse(g,0,0,7.6,7.1,"#303941");
    ellipse(g,0,-.8,6.6,6.2,"#83dfff");
    ellipse(g,0,.4,4.9,4.7,"#4d5558");
    ellipse(g,0,.5,3,3,armed?"#f2ffff":"#4abfff");
    g.fillStyle="#f1dbac";g.fillRect(-2,-6,4,1.3);
  }
  function pickup(g,d){
    g.save();g.translate(d.x,d.y);const credit=d.kind==="credits",magnet=d.kind==="magnet";
    if(!Galaxy.rareSupplies[d.kind]){
      const pixels=credit?(d.coinValue>1?16:12):16;
      const scale=1.12*pixels*Galaxy.spritePixel/18;g.scale(scale,scale);
    }
    ellipse(g,0,0,9,9,"#192b37");g.strokeStyle=credit?"#ffd87e":magnet?"#82ffec":"#bab1ff";g.lineWidth=2;
    if(Galaxy.rareSupplies[d.kind]){
      const tint={seismic:"#99ddff",ywing:"#ffcf79",tiebomber:"#c2cce1",superlaser:"#79ff93",orbital:"#ff6068",gunship:"#86ffae"}[d.kind];
      Art.poly(g,"#14202e",[0,-12,12,0,0,12,-12,0]);g.strokeStyle=tint;g.lineWidth=2;
      g.beginPath();
      if(d.kind==="seismic"){
        ellipse(g,0,0,23,15,"#09233de6");
        g.strokeStyle="#72dcff";g.lineWidth=2;g.beginPath();g.ellipse(0,0,23,15,0,0,Math.PI*2);g.stroke();
        seismicCanister(g,false);g.restore();return;
      }
      if(d.kind==="superlaser"){g.imageSmoothingEnabled=false;g.drawImage(Art.orb(5,true),-10,-10,20,20)}
      else if(d.kind==="orbital")Art.destroyer(g,-9,0,.56);
      else CombatArt.drawCraft(g,d.kind,.31);

    }else if(credit){g.strokeRect(-6,-4,12,8);g.fillStyle=g.strokeStyle;g.fillRect(-2,-2,2,4);g.fillRect(1,-2,2,4)}
    else if(magnet){g.beginPath();g.arc(0,0,5,0,Math.PI);g.moveTo(-5,0);g.lineTo(-5,-5);g.moveTo(5,0);g.lineTo(5,-5);g.stroke()}
    else Art.poly(g,"#d6cbff",[2,-8,-5,1,-1,1,-3,8,6,-2,2,-2]);
    g.restore();
  }
  function theedFloor(g,run,x,y,w,h){
    const size=80;
    if(run.survivor)paintedFloor(g,6,x,y,w,h);
    else for(let row=Math.floor(y/size);row<=(y+h)/size;row++)for(let col=Math.floor(x/size);col<=(x+w)/size;col++){
      const px=col*size,py=row*size,lawn=Math.abs((row%8+8)%8-4)<3&&Math.abs((col%10+10)%10-5)<4;
      g.fillStyle=lawn?(col%2?"#51674a":"#546b4d"):(row+col)%2?"#9e927c":"#a69882";
      g.fillRect(px,py,size,size);
      if(!lawn){g.fillStyle="#7e7667";g.fillRect(px,py,size,1);g.fillRect(px,py,1,size);g.fillStyle="#b7ac94";g.fillRect(px+4,py+4,72,1)}
      else{const n=Art.hash(row,col);g.fillStyle="#739061";g.fillRect(px+n*60,py+21,3,2);g.fillRect(px+23,py+n*70,4,2)}
    }
    if(x+w>=1520&&x<=1610&&y<50&&y+h> -50){
      g.fillStyle="#4e5d60";g.fillRect(1543,-12,34,20);g.fillStyle="#c9e9dd";g.fillRect(1547,-9,24,3);
      g.font="bold 10px monospace";g.textAlign="center";g.fillText(run.landmark.claimed?"PALACE STORES":"PALACE CACHE",1560,-19);
    }
    if(x+w<1650||x>2190||y>270||y+h< -270)return;
    g.save();g.translate(1920,0);
    ellipse(g,0,0,252,252,"#29353b");ellipse(g,0,0,239,239,"#495760");
    for(const radius of [231,205,125,117,48,40]){
      g.strokeStyle=radius%2?"#71858a":"#273139";g.lineWidth=3;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke();
    }
    for(let i=0;i<16;i++){
      g.save();g.rotate(i*Math.PI/8);g.fillStyle="#27343b";g.fillRect(130,-1,99,2);
      g.fillStyle="#91e1e4";g.fillRect(225,-5,5,10);g.restore();
    }
    g.strokeStyle=run.boss?"#ff615d":"#89e6db";g.lineWidth=4;
    g.beginPath();g.arc(0,0,245,0,Math.PI*2);g.stroke();
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4,px=258*Math.cos(a),py=258*Math.sin(a);
      ellipse(g,px,py+3,14,6,"#1c2932");g.fillStyle="#30424c";g.fillRect(px-10,py-25,20,25);
      g.fillStyle="#62a9b2";g.fillRect(px-6,py-23,12,20);g.fillStyle="#bcfbf2";g.fillRect(px-3,py-23,4,20);
      ellipse(g,px,py-24,12,4,"#26323b");ellipse(g,px,py-26,8,2,"#70868b");
    }
    g.font="bold 11px monospace";g.fillStyle="#e7edf0";g.textAlign="center";
    g.fillText("THEED GENERATOR",0,70);
    g.fillText(run.boss?"DUEL OF THE FATES":"SHIELD OPEN",0,86);g.restore();
  }
  return {draw,prepare,starForgeFloor,pickup,seismicCanister,stationFloor,theedFloor,sectorFloor:paintedFloor};
})();
