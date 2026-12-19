import * as T from '../vendor/three.module.min.js';

export const PI=Math.PI, TAU=2*PI, V=T.Vector3;
export const glow=c=>'+'+c;
export const WHITE='#e1f3ff',CERAMIC='#b8d4ef',BLUE='#2370c5',DEEP='#101e38',STEEL='#3d5a82',INK='#081227',ICE='#71faff',AQUA='#24dfde',SUN='#ffbd45';
export function randomSequence(seed=1){
  let v=seed>>>0;return ()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296};
}
const samples=new Map(),templates=new Map(),parts=new Map();
const black=new T.Color('#050f1a');
function sample(color){
  if(!samples.has(color)){
    const bright=typeof color==='string'&&color.startsWith('+');
    const c=new T.Color(bright?color.slice(1):color);
    samples.set(color,[c.r,c.g,c.b,bright?1:0]);
  }
  return samples.get(color);
}
function template(name,make){
  if(!templates.has(name))templates.set(name,make());
  return templates.get(name);
}
// 两圈倒角构成压铸外壳。采用独立三角面，让掠射光在边缘保留利落的切面。
function bevel(w,h,d,c){
  const a=w/2,b=h/2,l=d/2,o=Math.min(c,a*.94,l*.94),rim=Math.min(o*.43,h*.28,.055);
  const pts=[];
  const layer=(y,p)=>{
    const u=a-p,v=l-p,s=o-p*.57;
    const ring=[[-u+s,-v],[-u,-v+s],[-u,v-s],[-u+s,v],[u-s,v],[u,v-s],[u,-v+s],[u-s,-v]];
    return ring.map(q=>[q[0],y,q[1]]);
  };
  const rings=[layer(-b,rim*.55),layer(-b+rim*.6,0),layer(b-rim,0),layer(b,rim)];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    pts.push(0,b,0,...rings[3][i],...rings[3][j],0,-b,0,...rings[0][j],...rings[0][i]);
    for(let k=0;k<3;k++){
      const a=rings[k],b=rings[k+1];
      pts.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i]);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g;
}
function newSurface(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.23});
  m.onBeforeCompile=p=>{
    p.vertexShader='attribute float lightCode; varying float litLED; varying float sink;\n'+p.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nlitLED = lightCode; sink = (modelMatrix*vec4(position,1.)).y;');
    p.fragmentShader='varying float litLED; varying float sink;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.0-max(0.0,dot(normalize(vViewPosition),normal)),3.0);
      outgoingLight += vec3(0.052,0.105,0.19)*edge*(0.14+diffuseColor.b);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb*1.36 + vec3(.012),litLED);
      outgoingLight = mix(outgoingLight,vec3(.0017,.0051,.021)+outgoingLight*.16,smoothstep(.42,4.89,-sink));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=> 'xiyu-metal-v1';
  return m;
}
export const surface=newSurface();
function projection(color){
  return new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:true,
    uniforms:{tone:{value:new T.Color(color)}},
    vertexShader:`varying vec3 n,c;varying float y;
      void main(){n=normalMatrix*normal;c=color;y=(modelMatrix*vec4(position,1.)).y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n,c;varying float y;uniform vec3 tone;
      void main(){
        float rim=pow(1.-abs(normalize(n).z),2.);
        float bar=.15*smoothstep(.76,.88,fract(y*12.));
        float lum=dot(c,vec3(.24,.65,.11));
        gl_FragColor=vec4(tone*(.115+lum*.84+rim*.32+bar)+c*.26,.78+rim*.21);
        #include <colorspace_fragment>
      }`});
}
export const ghostMaterial=projection('#49ffe2');
export const ghostBad=projection('#ff4a5d');
const zero=new V(),unit=new V(0,1,0),scale=new V(),pos=new V(),rot=new T.Quaternion(),eu=new T.Euler(),mat=new T.Matrix4(),norm=new T.Matrix3(),vec=new V();
const baseBox=new T.BoxGeometry(1,1,1);
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.e=[];this.i=[];this.offset=[0,0,0]}
  at(x=0,y=0,z=0){this.offset=[x,y,z];return this}
  add(g,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,q=null){
    const [ox,oy,oz]=this.offset;
    mat.compose(pos.set(ox+x,oy+y,oz+z),q||rot.setFromEuler(eu.set(rx,ry,rz,'YXZ')),scale.set(w,h,d));
    norm.getNormalMatrix(mat);
    const a=g.attributes.position,n=g.attributes.normal,idx=g.index?.array;
    const [r,green,b,f]=sample(color),k=this.e.length;
    for(let i=0;i<a.count;i++){
      vec.fromBufferAttribute(a,i).applyMatrix4(mat);this.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,i).applyNormalMatrix(norm);this.n.push(vec.x,vec.y,vec.z);
      this.c.push(r,green,b);this.e.push(f);
    }
    if(idx){for(let i=0;i<idx.length;i++)this.i.push(idx[i]+k)}
    else for(let i=0;i<a.count;i++)this.i.push(k+i);
    return this;
  }
  box(c,x,y,z,w,h,d,cut=0,rx=0,ry=0,rz=0){
    if(cut>0)return this.add(template(['b',w,h,d,cut].join(),()=>bevel(w,h,d,cut)),c,x,y,z,1,1,1,rx,ry,rz);
    return this.add(baseBox,c,x,y,z,w,h,d,rx,ry,rz);
  }
  drum(c,x,y,z,r,h,b=r,n=12,rx=0,ry=0,rz=0){
    const ratio=Math.round(r/b*1000)/1000;
    return this.add(template('c'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n,1,false)),c,x,y,z,b,h,b,rx,ry,rz);
  }
  gem(c,x,y,z,w,h=w,d=w,kind=0,rx=0,ry=0,rz=0){
    const g=template('g'+kind,()=>kind===0?new T.OctahedronGeometry(1):new T.IcosahedronGeometry(1,kind-1));
    return this.add(g,c,x,y,z,w,h,d,rx,ry,rz);
  }
  ring(c,x,y,z,r,width,rx=0,ry=0,rz=0,n=24,arc=TAU){
    const f=Math.round(width/r*1000)/1000;
    const g=template(['r',n,f,arc].join(),()=>new T.TorusGeometry(1,f,5,n,arc));
    return this.add(g,c,x,y,z,r,r,r,rx+PI/2,ry,rz);
  }
  pin(c,a,b,r,r2=r,n=6){
    const u=new V(...a),v=new V(...b),m=v.clone().lerp(u,.5),dir=v.sub(u),l=dir.length();
    if(!l)return this;
    const q=new T.Quaternion().setFromUnitVectors(unit,dir.normalize());
    const g=template(['p',r2/r,n].join(),()=>new T.CylinderGeometry(r2/r,1,1,n));
    return this.add(g,c,m.x,m.y,m.z,r,l,r,0,0,0,q);
  }
  wing(c,pts,y,h,rx=0,ry=0,rz=0){
    const g=template('w'+pts.flat().join(','),()=>{
      const p=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
      const g=new T.ExtrudeGeometry(p,{depth:1,bevelEnabled:false});
      g.rotateX(-PI/2);return g;
    });
    return this.add(g,c,0,y,0,1,h,1,rx,ry,rz);
  }
  bake(){
    const g=new T.BufferGeometry();
    for(const [name,v,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['lightCode',this.e,1]])g.setAttribute(name,new T.Float32BufferAttribute(v,n));
    g.setIndex(this.i);g.computeBoundingSphere();return g;
  }
}
// 命名部件共享几何体。地形分批合并；仅活动关节和交互对象独立绘制。
export function part(parent,id,fn,x=0,y=0,z=0,shadow=true){
  let g=id?parts.get(id):null;
  if(!g){
    const b=new Kit();fn(b);g=b.bake();
    if(id){parts.set(id,g);g.userData.reuse=true}
  }
  const mesh=new T.Mesh(g,surface);mesh.castShadow=shadow;mesh.receiveShadow=true;
  mesh.position.set(x,y,z);if(parent)parent.add(mesh);
  return mesh;
}
export function group(parent,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);if(parent)parent.add(o);return o;
}
export function clear(parent){
  parent.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.geometry&&!o.geometry.userData.reuse)o.geometry.dispose();
    if(o.material?.userData.owned){
      if(o.material.map?.userData.owned)o.material.map.dispose();
      o.material.dispose();
    }
  });
  parent.clear();
}
export function texture(w,h,fn){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');fn(ctx,w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
let haloTex,shadeTex;
const radial=shadow=>texture(128,128,(c,w,h)=>{
  const grad=c.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of shadow?[[0,1],[.5,.82],[.77,.35],[1,0]]:[[0,1],[.12,.77],[.31,.38],[.56,.13],[.78,.04],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
});
export function halo(parent,x,y,z,color,size,strength=.6){
  haloTex??=radial(false);
  const m=new T.SpriteMaterial({map:haloTex,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:strength});
  m.userData.owned=true;
  const obj=new T.Sprite(m);obj.position.set(x,y,z);obj.scale.set(size,size,1);
  obj.geometry.userData.reuse=true;
  obj.renderOrder=3;parent.add(obj);return obj;
}
const plane=new T.PlaneGeometry(1,1);plane.userData.reuse=true;
export function contact(parent,x,y,z,w=1,d=w,opacity=.64){
  shadeTex??=radial(true);
  const m=new T.MeshBasicMaterial({map:shadeTex,color:'#020818',transparent:true,opacity,depthWrite:false});
  m.userData.owned=true;
  const s=new T.Mesh(plane,m);s.rotation.x=-PI/2;s.scale.set(w,d,1);s.position.set(x,y,z);parent.add(s);return s;
}
export function lights(scene,index=0,shadows=true){
  const sun=new T.DirectionalLight('#fff3de',2.36);
  sun.position.set(-8,17,7);sun.castShadow=shadows;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.022;sun.shadow.radius=3;
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:48});
  sun.shadow.camera.updateProjectionMatrix();
  const hemi=new T.HemisphereLight('#c6defc','#58618c',1.45);
  const rim=new T.DirectionalLight(['#57edff','#b69bff','#ff9d59'][index],2.18);
  rim.position.set(3,5,-10);
  const blue=new T.DirectionalLight('#539dff',.82);blue.position.set(8,1,3);
  scene.add(sun,hemi,rim,blue);
  return sun;
}

