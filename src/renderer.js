// WebGL2 batched, curved leaf meshes, rendered into a premultiplied canopy layer.
// Coordinates are in the reference camera plane, with the origin at the upper left.
const geometryVS=`#version 300 es
precision highp float;
layout(location=0) in vec2 uv;
layout(location=1) in vec4 cell;
layout(location=2) in vec4 rotation;
layout(location=3) in vec4 pigment;
uniform vec4 crop;
out vec2 tex;
out vec2 world;
out vec4 tint;
out vec3 optics;
vec2 rot(vec2 p,float a) {return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
void main(){
  tex=uv;
  vec2 xy=cell.xy;
  float kind=rotation.w;
  float z=0.;
  if(kind==0.){
    // Anchor at the end of the petiole. Curl about the main vein and pitch
    // around the attachment point before projecting each vertex.
    vec2 stem=vec2(.516,.96);
    if(pigment.y>0.5)stem=vec2(.477,.97);
    if(pigment.y>1.5)stem=vec2(.49,.97);
    if(pigment.y>2.5)stem=vec2(.472,.966);
    vec3 v=vec3(uv-stem,.56*pow(abs(uv.x-.5),2.)+.091*sin((uv.y-stem.y)*3.14));
    v.yz=rot(v.yz,rotation.y);
    v.xz=rot(v.xz,rotation.z);
    xy+=rot(v.xy,rotation.x)*cell.z/(1.+v.z*cell.z/9289.);
    z=v.z;
  } else if(kind==1.){
    xy+=rot(vec2(uv.x*cell.z,(uv.y-.5)*cell.w),rotation.x);
  } else {
    xy+=(uv-.5)*cell.z;
  }
  world=xy;
  gl_Position=vec4((xy-crop.xy)/crop.zw*2.-1.,0.,1.);
  tint=pigment;
  optics=vec3(kind,z,.8+.2*cos(rotation.y)*cos(rotation.z));
}`
const geometryFS=`#version 300 es
precision highp float;
uniform sampler2D botanical;
uniform vec4 crop;
uniform vec2 source;
uniform float tone;
in vec2 tex;
in vec2 world;
in vec4 tint;
in vec3 optics;
out vec4 color;
void main(){
  vec2 p=world;
  vec2 d=p-source;
  float back=exp(-dot(d,d)*.0000035);
  if(optics.x>1.5){
    float r=length(tex-.5);
    float a=(1.-smoothstep(.01,.49,r))*tint.a;
    color=vec4(vec3(1.,.92,.68)*a,a);
  }else if(optics.x>.5){
    float edge=abs(tex.y-.5)*2.;
    float a=(1.-smoothstep(tint.y,1.,edge))*tint.a;
    vec3 bark=mix(vec3(.246,.088,.067),vec3(.37,.16,.094),smoothstep(.3,.6,tex.y));
    bark+=vec3(.076,.034,.013)*exp(-pow(abs(tex.y-.83)*6.,2.));
    bark*=.92+sin(p.x*.35+p.y*.5)*.06+.1*sin(p.x*1.7+p.y*2.);
    color=vec4((bark+back*.11)*a,a);
  }else{
    vec2 tile=vec2(mod(floor(tint.y+.5),2.),floor((tint.y+.5)/2.));
    vec4 m=texture(botanical,(tex+tile)*.5,tint.z);
    if(m.a<.025)discard;
    float lum=dot(m.rgb,vec3(.31,.56,.13));
    vec3 red=mix(vec3(lum),m.rgb,.92);
    float sun=back*.19+.11*cos(p.x*.016+p.y*.008)+.09;
    red*=tint.x*(.87+.24*optics.z+optics.y*.24);
    red+=vec3(.094,.04,.04)*m.a+vec3(.31,.19,.085)*m.r*sun;
    red.g*=tone;
    color=vec4(red,m.a)*tint.a;
  }
}`
const screenVS=`#version 300 es
out vec2 coord;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.-1.,0.,1.);
  coord=vec2(p.x,1.-p.y);
}`
const screenFS=`#version 300 es
precision highp float;
uniform vec4 crop;
uniform vec2 source;
uniform vec4 air;
uniform sampler2D forest;
uniform sampler2D moving;
in vec2 coord;
out vec4 color;
float shade(vec2 p,float blur){
  vec2 uv=(p-crop.xy)/crop.zw;
  float fade=smoothstep(0.,.05,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  return textureLod(moving,uv,blur).a*fade;
}
void main(){
  vec2 p=crop.xy+coord*crop.zw;
  vec2 d=p-source;
  vec3 farLeaves=texture(forest,p/vec2(1672.,941.)).rgb;
  vec4 leaf=textureLod(moving,coord,0.);
  float blur=max(1.,log2(float(textureSize(moving,0).x)/crop.z*13.));
  float sourceCover=shade(source,blur);
  vec2 ray=d/max(length(d),1.);
  float filterLight=.27*shade(source+ray*49.,blur)+.42*shade(source+ray*89.,blur+.5)+.31*shade(source+ray*142.,blur);
  float angle=smoothstep(.04,.38,ray.y)*(1.-smoothstep(.73,.98,ray.y));
  float shaft=angle*(1.-.79*filterLight)*smoothstep(0.,86.,-d.x)*exp(-length(d)*.0026);
  float glow=exp(-length(d)*.0044)*(1.-.7*sourceCover);
  vec3 warm=mix(vec3(1.,.58,.29),vec3(1.,.92,.7),air.z);
  vec3 c=farLeaves*(1.-leaf.a)+leaf.rgb;
  c+=air.x*warm*(glow*.34+.44*shaft*air.y+.015*air.w)*(1.-c);
  c=mix(c,vec3(dot(c,vec3(.24,.65,.11))),.127);
  c+=vec3(.045,.04,.036)*(1.-c);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  color=vec4(c+.012*grain,1.);
}`

class ForestGL {
  constructor(canvas,images){
    this.canvas=canvas
    const gl=this.gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
    if(!gl)throw Error('WebGL 2 unavailable')
    const program=(vs,fs)=>{
      const p=gl.createProgram()
      for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const s=gl.createShader(type)
        gl.shaderSource(s,src);gl.compileShader(s)
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
        gl.attachShader(p,s);gl.deleteShader(s)
      }
      gl.linkProgram(p)
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
      return p
    }
    this.objects=program(geometryVS,geometryFS)
    this.finish=program(screenVS,screenFS)
    const tex=(slot,image)=>{
      gl.activeTexture(gl.TEXTURE0+slot)
      const id=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,id)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,image?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
      if(image){
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      return id
    }
    tex(0,images[0]);tex(1,images[1])
    this.overlay=tex(2)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    this.target=gl.createFramebuffer()
    this.batch=new Float32Array(12*1700)
    this.cursor=0
    this.buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    gl.bufferData(gl.ARRAY_BUFFER,this.batch.byteLength,gl.DYNAMIC_DRAW)
    const geometry=n=>{
      const vao=gl.createVertexArray()
      gl.bindVertexArray(vao)
      const data=[]
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        const u=i/n,v=j/n,r=(i+1)/n,b=(j+1)/n
        data.push(u,v,r,v,u,b,u,b,r,v,r,b)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
      for(let i=1;i<4;i++){
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-1)*16)
        gl.vertexAttribDivisor(i,1)
      }
      gl.bindVertexArray(null)
      return {vao,count:data.length/2}
    }
    this.sticks=geometry(1)
    this.mesh=geometry(8)
    this.uniforms=new Map()
    for(const p of [this.objects,this.finish]){
      const locations={}
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
        const {name}=gl.getActiveUniform(p,i)
        locations[name]=gl.getUniformLocation(p,name)
      }
      this.uniforms.set(p,locations)
    }
    gl.useProgram(this.objects)
    gl.uniform1i(this.uniforms.get(this.objects).botanical,1)
    gl.useProgram(this.finish)
    gl.uniform1i(this.uniforms.get(this.finish).forest,0)
    gl.uniform1i(this.uniforms.get(this.finish).moving,2)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  }
  size(w,h){
    const {gl,canvas}=this
    if(this.width===w&&this.height===h)return
    this.width=canvas.width=w;this.height=canvas.height=h
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D,this.overlay)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.overlay,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot allocate buffer')
    gl.viewport(0,0,w,h)
  }
  stem(x,y,u,v,r){
    this.batch.set([x,y,Math.hypot(u-x,v-y)+.6,r+1.1,Math.atan2(v-y,u-x),0,0,1,0,clamp((r-1)/(r+1.65)),0,min(.69,.28+r*.13)],this.cursor)
    this.cursor+=12
    this.stemCount++
  }
  leaf(l,alpha){
    this.batch.set([l.x,l.y,l.size,0,l.a,l.b,l.c,0,l.shade,l.atlas,l.focus,alpha],this.cursor)
    this.cursor+=12
  }
  mote(x,y,size,alpha){
    if(alpha<.035)return
    this.batch.set([x,y,size,0,0,0,0,2,0,0,0,alpha],this.cursor)
    this.cursor+=12
  }
  render(scene,dt){
    const {gl,mesh}=this,w=scene.weather
    this.cursor=0
    this.stemCount=0
    scene.step(dt,this)
    const setup=p=>{
      gl.useProgram(p)
      const uniforms=this.uniforms.get(p)
      gl.uniform4fv(uniforms.crop,scene.crop)
      gl.uniform2fv(uniforms.source,SUN)
      return uniforms
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.target)
    gl.enable(gl.BLEND)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
    const model=setup(this.objects)
    gl.uniform1f(model.tone,w.leafTone)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,this.batch,0,this.cursor)
    // The stem instances are emitted first. A single quad per segment suffices.
    gl.bindVertexArray(this.sticks.vao)
    gl.drawArraysInstanced(gl.TRIANGLES,0,this.sticks.count,this.stemCount)
    gl.bindVertexArray(mesh.vao)
    for(let i=1;i<4;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,this.stemCount*48+(i-1)*16)
    gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.count,this.cursor/12-this.stemCount)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.disable(gl.BLEND)
    const post=setup(this.finish)
    gl.uniform4f(post.air,w.light,.55+w.humidity,clamp((w.temperature-3500)/3400),w.fog)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}
