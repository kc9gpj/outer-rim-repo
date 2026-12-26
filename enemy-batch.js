const EnemyBatch=(()=>{
const reclaimInterval=120,saturationHold=600;
class Batch {
  constructor(){
    this.canvas=document.createElement("canvas");
    const gl=this.gl=this.canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
    if(!gl)throw Error("WebGL2 unavailable");
    const debug=gl.getExtension("WEBGL_debug_renderer_info");
    if(debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))throw Error("Software WebGL");
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048)throw Error("Texture limit");
    const shader=(type,source)=>{
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program=this.program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
      precision highp float;
      layout(location=0) in vec2 unit;
      layout(location=1) in vec4 rect;
      layout(location=2) in vec3 mx;
      layout(location=3) in vec3 my;
      layout(location=4) in vec4 uv;
      layout(location=5) in float alpha;
      uniform vec2 viewport;
      out vec2 texcoord;
      out float opacity;
      void main(){
        vec2 p=rect.xy+unit*rect.zw;
        vec2 screen=vec2(dot(mx,vec3(p,1.0)),dot(my,vec3(p,1.0)));
        gl_Position=vec4(screen/viewport*vec2(2.0,-2.0)+vec2(-1.0,1.0),0.0,1.0);
        texcoord=mix(uv.xy,uv.zw,unit);
        opacity=alpha;
      }`));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      uniform sampler2D image;
      in vec2 texcoord;
      in float opacity;
      out vec4 color;
      void main(){color=texture(image,texcoord)*opacity;}`));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.viewport=gl.getUniformLocation(program,"viewport");
    gl.uniform1i(gl.getUniformLocation(program,"image"),0);
    this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
    const unit=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,unit);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    this.data=new Float32Array(2048*15);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);
    for(const [location,size,offset] of [[1,4,0],[2,3,16],[3,3,28],[4,4,40],[5,1,56]]){
      gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,60,offset);gl.vertexAttribDivisor(location,1);
    }
    gl.disable(gl.DITHER);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
    gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    this.pages=[];this.page=0;this.entries=new WeakMap();this.size=2048;
    this.reclaimedAt=-Infinity;this.full=false;
    this.tile=document.createElement("canvas");
    this.count=0;this.active=false;
    this.stats={frames:0,sprites:0,draws:0,composites:0,uploads:0,pages:0,reclaims:0,saturations:0,fallbacks:0};
    this.canvas.addEventListener("webglcontextlost",()=>{this.lost=true});
  }
  texture(){
    const gl=this.gl,texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  }
  slot(width,height){
    for(;this.page<4;this.page++){
      let page=this.pages[this.page];
      if(!page){
        const gl=this.gl,texture=this.texture();
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.size,this.size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        page={texture,x:0,y:0,row:0};this.pages.push(page);this.stats.pages=this.pages.length;
      }
      if(page.x+width>this.size){page.x=0;page.y+=page.row;page.row=0}
      if(page.y+height<=this.size)return page;
    }
    return null;
  }
  reclaim(){
    this.draw();
    for(const page of this.pages)page.x=page.y=page.row=0;
    this.page=0;this.entries=new WeakMap();this.currentTexture=null;
    this.reclaimedAt=this.stats.frames;this.stats.reclaims++;
  }
  entry(image,sx,sy,sw,sh){
    const prior=this.entries.get(image);
    if(prior&&prior.sx===sx&&prior.sy===sy&&prior.sw===sw&&prior.sh===sh)return prior;
    if(prior||sw<=0||sh<=0||sw+4>this.size||sh+4>this.size)return null;
    const width=sw+4,height=sh+4;
    let page=this.slot(width,height);
    if(!page){
      if(this.stats.frames-this.reclaimedAt<reclaimInterval){this.full=true;return null}
      this.reclaim();page=this.slot(width,height);
    }
    const x=page.x,y=page.y;
    this.tile.width=width;this.tile.height=height;
    const g=this.tile.getContext("2d");g.imageSmoothingEnabled=false;g.globalCompositeOperation="copy";
    g.drawImage(image,sx,sy,sw,sh,2,2,sw,sh);
    const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,page.texture);
    gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,this.tile);
    this.unchecked=true;
    const entry={sx,sy,sw,sh,x:x+2,y:y+2,page};
    page.x+=width;page.row=Math.max(page.row,height);
    this.entries.set(image,entry);this.stats.uploads++;
    return entry;
  }
  append(dx,dy,dw,dh,m,u0,v0,u1,v1,alpha){
    const d=this.data,o=this.count++*15;
    d[o]=dx;d[o+1]=dy;d[o+2]=dw;d[o+3]=dh;
    d[o+4]=m.a;d[o+5]=m.c;d[o+6]=m.e;
    d[o+7]=m.b;d[o+8]=m.d;d[o+9]=m.f;
    d[o+10]=u0;d[o+11]=v0;d[o+12]=u1;d[o+13]=v1;d[o+14]=alpha;
  }
  draw(){
    if(!this.count)return;
    const gl=this.gl;
    gl.bindTexture(gl.TEXTURE_2D,this.currentTexture);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.data.subarray(0,this.count*15));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.count);
    this.stats.draws++;this.count=0;
  }
  startSurface(){
    const gl=this.gl,g=this.context,width=g.canvas.width,height=g.canvas.height;
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.canvas.width=width;this.canvas.height=height;
      if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error("Drawing buffer limit");
    }
    gl.viewport(0,0,width,height);gl.useProgram(this.program);gl.bindVertexArray(this.vao);
    gl.uniform2f(this.viewport,width,height);gl.activeTexture(gl.TEXTURE0);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);
    this.currentTexture=null;this.active=true;
  }
  queue(image,sx,sy,sw,sh,dx,dy,dw,dh){
    if(this.lost||dh===undefined||sw<=0||sh<=0||dw<=0||dh<=0)return false;
    const entry=this.entry(image,sx,sy,sw,sh);
    if(!entry)return false;
    if(!this.active)this.startSurface();
    if(this.currentTexture!==entry.page.texture||this.count===2048){this.draw();this.currentTexture=entry.page.texture}
    const size=this.size;
    this.append(dx,dy,dw,dh,this.matrix,entry.x/size,entry.y/size,(entry.x+sw)/size,(entry.y+sh)/size,1);
    this.stats.sprites++;return true;
  }
  flush(){
    if(!this.active)return;
    this.draw();
    const g=this.context;
    g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.filter="none";
    g.shadowBlur=0;g.shadowColor="transparent";g.shadowOffsetX=0;g.shadowOffsetY=0;g.imageSmoothingEnabled=false;
    try{g.drawImage(this.canvas,0,0)}finally{g.restore()}
    this.active=false;this.stats.composites++;
  }
  begin(g){
    if(this.lost||g.globalAlpha!==1||g.globalCompositeOperation!=="source-over"||g.filter!=="none"||g.shadowBlur||g.imageSmoothingEnabled)return false;
    this.context=g;this.baseMatrix=g.getTransform();this.matrix=this.baseMatrix;
    this.stats.frames++;
    return true;
  }
  check(){
    if(!this.unchecked)return;
    this.unchecked=false;
    if(this.gl.getError()!==this.gl.NO_ERROR)throw Error("Sprite upload failed");
  }
  end(){
    if(this.lost||this.gl.isContextLost())throw Error("Context lost");
    this.flush();this.check();
    if(this.lost||this.gl.isContextLost())throw Error("Context lost");
  }
}
let batch,context,still=false,disabled=false,failed=false,hold=0;
function eligible(g,run){
  return run.world===0&&run.enemies.length>=450&&g.canvas.width*g.canvas.height<=1920*1080&&
    g.globalAlpha===1&&g.globalCompositeOperation==="source-over"&&g.filter==="none"&&!g.shadowBlur&&!g.imageSmoothingEnabled&&
    !run.fx.some(f=>f.k==="gripMark")&&run.enemies.every(e=>
      !e.rank&&!e.mara&&!e.vader&&!e.ewok&&!e.boar&&!e.walker&&!e.aat&&!e.fambaa&&e.mini===undefined&&
      !(e.frozen>run.t)&&!(e.gripUntil>run.t)&&!(e.strikeAt>run.t)&&!(e.swingAt>run.t)&&
      !e.action&&!(e.windup>0)&&!(e.brandUntil>run.t)&&(!e.refID||(e.contact??Galaxy.data.enemies[e.refID]?.power)<40));
}
function disable(){
  disabled=true;
  if(batch){batch.active=false;batch.count=0;batch.gl.getExtension("WEBGL_lose_context")?.loseContext()}
}
return {
  begin(g,run,reducedMotion){
    context=null;failed=false;
    if(disabled||!eligible(g,run))return false;
    if(hold>0){hold--;return false}
    try{
      batch??=new Batch();
      if(!batch.begin(g)){disable();return false}
      context=g;still=reducedMotion;return true;
    }catch{disable();return false}
  },
  sprite(g,e,image,sx,sy,sw,sh,dx,dy,dw,dh){
    if(context!==g||failed)return false;
    try{
      batch.matrix=e.hit>0&&!still?g.getTransform():batch.baseMatrix;
      if(batch.queue(image,sx,sy,sw,sh,dx,dy,dw,dh))return true;
      batch.flush();batch.stats.fallbacks++;
      if(batch.full){batch.check();batch.full=false;batch.stats.saturations++;hold=saturationHold;context=null}
      return false;
    }catch{failed=true;disable();return false}
  },
  flush(){
    if(!context||failed)return;
    try{batch.flush()}catch{failed=true;disable()}
  },
  end(){
    if(!context)return true;
    try{if(!failed)batch.end()}catch{failed=true;disable()}
    context=null;return !failed;
  },
  get stats(){return batch?.stats},
  get gl(){return batch?.gl}
};
})();
