import * as T from '../vendor/three.module.min.js';
import {clamp} from './net.mjs';
import {PI,V} from './forge.mjs';

const passthrough=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const bright=`
varying vec2 v;
uniform sampler2D tex;
uniform vec2 px;
vec3 extract(vec2 p){
 vec3 c=texture2D(tex,p).rgb;
 float peak=max(c.r,max(c.g,c.b));
 return min(c,vec3(2.0))*smoothstep(.53,1.08,peak);
}
void main(){
 vec2 d=px*.76;
 vec3 c=extract(v+d)+extract(v-d)+extract(v+vec2(-d.x,d.y))+extract(v+vec2(d.x,-d.y));
 gl_FragColor=vec4(c*.25,1.);
}`;
const blur=`
varying vec2 v;uniform sampler2D tex;uniform vec2 delta;
void main(){
 vec3 c=texture2D(tex,v).rgb*.227027;
 c+= (texture2D(tex,v+delta*1.384615).rgb+texture2D(tex,v-delta*1.384615).rgb)*.316216;
 c+= (texture2D(tex,v+delta*3.23077).rgb+texture2D(tex,v-delta*3.23077).rgb)*.07027;
 gl_FragColor=vec4(c,1.);
}`;
const composite=`
varying vec2 v;
uniform sampler2D tex,zbuf,glare,bloom;
uniform float lens,radius,weight;
uniform vec2 px;
float dep(vec2 p){return 120.*texture2D(zbuf,p).r;}
void main(){
 vec3 raw=texture2D(tex,v).rgb;
 float z=dep(v);
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 float a=dep(v+dx)-z,b=z-dep(v-dx);
 float c=dep(v+dy)-z,d=z-dep(v-dy);
 vec2 slope=clamp(vec2(abs(a)<abs(b)?a:b,abs(c)<abs(d)?c:d),vec2(-.042),vec2(.042));
 float occ=0.;
 for(int i=0;i<12;i++){
   float k=float(i),r=(.075+.023*k)*radius;
   vec2 dp=vec2(cos(2.39996*k),sin(2.39996*k))*r;
   float diff=z+dot(slope,dp)-dep(v+dp*px);
   occ+=smoothstep(.022,.19,diff)*(1.-smoothstep(.38,1.23,diff));
 }
 vec3 glow=texture2D(glare,v).rgb*.32+texture2D(bloom,v).rgb*.43;
 vec3 col=raw*(1.-.046*occ*weight);
 col+=glow*lens;
 vec2 p=(v-.5)*vec2(1.44,1.14);
 float shade=1.-.52*smoothstep(.18,.95,length(p));
 col*=shade;
 col*=vec3(.965,1.,1.045);
 // 保留 OLED 的暗部层次与白色陶瓷的细节，柔化画面里通电金属的高光
 col=mix(col,.68+(.32*(1.-exp(-max(col-.68,vec3(0.))*2.85))),step(.68,col));
 col=pow(max(col,vec3(.0001)),vec3(1.035));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
function pass(code,values){
  const uniforms={};for(const [k,v] of Object.entries(values))uniforms[k]={value:v};
  return new T.ShaderMaterial({vertexShader:passthrough,fragmentShader:code,uniforms,depthTest:false,depthWrite:false});
}
export class Optics{
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
    r.info.autoReset=false;
    const ext=r.extensions.has('EXT_color_buffer_float');
    this.ext=ext;
    const target=()=>new T.WebGLRenderTarget(1,1,{type:ext?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false});
    this.raw=target();this.raw.depthBuffer=true;this.raw.depthTexture=new T.DepthTexture(1,1);
    this.raw.samples=Math.min(4,r.capabilities.maxSamples);
    this.raw.depthTexture.type=T.UnsignedIntType;
    this.bright=target();this.a=target();this.b=target();this.c=target();
    this.screen=new T.Scene();this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.extract=pass(bright,{tex:this.raw.texture,px:new T.Vector2()});
    this.blur=pass(blur,{tex:null,delta:new T.Vector2()});
    this.out=pass(composite,{tex:this.raw.texture,zbuf:this.raw.depthTexture,glare:this.a.texture,bloom:this.c.texture,px:new T.Vector2(),radius:55,lens:1,weight:1});
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.out);this.screen.add(this.quad);
    this.reduced=false;this.w=this.h=1;
  }
  resize(w,h,reduced=false){
    const ratio=this.ratio=Math.max(.5,Math.min(devicePixelRatio,reduced?.84:1.5,3840/w,2160/h));
    this.reduced=reduced;
    const W=this.w=Math.round(w*ratio),H=this.h=Math.round(h*ratio);
    this.r.setSize(W,H,false);
    this.raw.samples=Math.min(this.r.capabilities.maxSamples,reduced?0:W>2700?2:4);
    this.raw.setSize(W,H);
    const mw=Math.ceil(W/2),mh=Math.ceil(H/2);
    this.bright.setSize(mw,mh);this.a.setSize(mw,mh);
    this.b.setSize(Math.ceil(mw/2),Math.ceil(mh/2));this.c.setSize(this.b.width,this.b.height);
    this.extract.uniforms.px.value.set(1/W,1/H);this.out.uniforms.px.value.set(1/W,1/H);
    this.out.uniforms.zbuf.value=this.raw.depthTexture;
  }
  draw(scene,camera,scale,strength=1){
    const {r,raw,bright,a,b,c}=this;r.info.reset();
    r.setRenderTarget(raw);r.render(scene,camera);
    const draw=(material,target)=>{
      this.quad.material=material;r.setRenderTarget(target);r.render(this.screen,this.cam);
    };
    const blur=(src,dst,x,y)=>{
      this.blur.uniforms.tex.value=src.texture;
      this.blur.uniforms.delta.value.set(x/src.width,y/src.height);draw(this.blur,dst);
    };
    draw(this.extract,bright);
    const d=clamp(this.h/900,.84,2.2);
    blur(bright,a,d,0);blur(a,bright,0,d);
    blur(bright,b,d*3.8,0);blur(b,c,0,d*1.91);
    this.out.uniforms.glare.value=bright.texture;
    this.out.uniforms.radius.value=Math.min(190,scale*this.ratio);
    this.out.uniforms.lens.value=strength;
    draw(this.out,null);
  }
}

const toRad=PI/180;
export class View{
  constructor(){
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,120.1);this.projector=new V();this.ray=new T.Raycaster();
    this.width=this.height=1;this.zoom=1;this.yaw=0;this.pitch=56;this.offsetX=this.offsetZ=0;
  }
  setMap(map){
    this.map=map;this.cx=(map.w-1)/2;this.cz=(map.h-1)/2;this.reset();
  }
  resize(w,h,ui){
    this.width=w;this.height=h;this.ui=ui;this.fit();
  }
  reset(){
    this.offsetX=this.offsetZ=0;this.yaw=[7,-5,6][this.map.index];this.pitch=[54,55,54][this.map.index];
    this.zoom=1;this.fit();
  }
  fit(){
    if(!this.map||!this.ui)return;
    const {map,width,height,ui}=this;
    const angle=Math.abs([7,-5,6][map.index])*toRad;
    const marginW=ui*(map.index===1?550:520),marginH=ui*294;
    this.base=Math.min((width-marginW)/(map.w*Math.cos(angle)+map.h*Math.sin(angle)+.4),
        (height-marginH)/(Math.sin(54*toRad)*(map.h*Math.cos(angle)+map.w*Math.sin(angle))+.62));
    this.update();
  }
  update(){
    const a=this.yaw*toRad,b=this.pitch*toRad,c=this.camera;
    this.scale=this.base*this.zoom;
    const w=this.width/(2*this.scale),h=this.height/(2*this.scale),dy=-this.ui*29/this.scale;
    c.left=-w;c.right=w;c.top=h+dy;c.bottom=-h+dy;c.updateProjectionMatrix();
    const x=this.offsetX,z=this.offsetZ;
    c.position.set(x+Math.sin(a)*Math.cos(b)*44,Math.sin(b)*44,z+Math.cos(a)*Math.cos(b)*44);
    c.lookAt(x,0,z);c.updateMatrixWorld(true);
  }
  pose(x,z,zoom=1,yaw=this.yaw,pitch=this.pitch){
    this.offsetX=x-this.cx;this.offsetZ=z-this.cz;this.zoom=zoom;this.yaw=yaw;this.pitch=pitch;this.update();
  }
  world(x,z,y=0){
    const p=this.projector.set(x-this.cx,y,z-this.cz).project(this.camera);
    return {x:(p.x+1)*this.width*.5,y:(1-p.y)*this.height*.5};
  }
  ground(x,y,level=0){
    this.ray.setFromCamera({x:x/this.width*2-1,y:1-y/this.height*2},this.camera);
    const {origin,direction}=this.ray.ray,f=(level-origin.y)/direction.y;
    return {x:origin.x+f*direction.x+this.cx,z:origin.z+f*direction.z+this.cz};
  }
  pan(dx,dy){
    const a=this.ground(0,0),b=this.ground(dx,dy);
    this.offsetX=clamp(this.offsetX+a.x-b.x,-this.cx,this.cx);
    this.offsetZ=clamp(this.offsetZ+a.z-b.z,-this.cz,this.cz);
    this.update();
  }
  orbit(dx,dy){
    this.yaw+=dx*.285;this.pitch=clamp(this.pitch+dy*.28,24,84);this.update();
  }
  dolly(x,y,delta){
    const from=this.ground(x,y);
    this.zoom=clamp(this.zoom*Math.exp(-clamp(delta,-370,370)*.00162),.7,3.7);this.update();
    const to=this.ground(x,y);
    this.offsetX=clamp(this.offsetX+from.x-to.x,-this.cx,this.cx);
    this.offsetZ=clamp(this.offsetZ+from.z-to.z,-this.cz,this.cz);this.update();
  }
}

