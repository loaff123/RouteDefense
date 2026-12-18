// 选关画面是一座独立的三维指挥中枢。环形机架、悬浮信标与微型巡逻机均为程序化几何。
import * as T from '../vendor/three.module.min.js';
import {PI,TAU,V,glow,part,group,halo,randomSequence,WHITE,INK,STEEL,DEEP,CERAMIC,SUN} from './forge.mjs';
import {theme,underground,traceFlow} from './terrain.mjs';
import {MAPS} from './net.mjs';

const C=glow;
function ringSegment(b,r,y,angle,length,size,color,height=.077){
  const count=Math.ceil(length*r*5);
  for(let i=0;i<count;i++){
    const a=angle+length*(i+.5)/count;
    b.box(color,Math.sin(a)*r,y,Math.cos(a)*r,r*length/count*1.07,height,size,0,0,a);
  }
}
function makeIsland(root,th,col,anim){
  const shells=group(root,0,-.11,0);
  part(shells,null,b=>{
    b.drum('#0a152e',0,-1.872,0,2.722,2.697,1.644,12)
     .drum(th.pipe,0,-1.106,0,3.187,.23,3.318,12)
     .drum(INK,0,-.777,0,3.501,.511,3.413,12)
     .drum(C(th.led),0,-.591,0,3.68,.056,3.577,12)
     .drum('#172842',0,-.374,0,3.721,.395,3.736,12)
     .drum('#263d5e',0,-.126,0,3.549,.17,3.744,12)
     .drum(DEEP,0,-.047,0,3.391,.067,3.456,48)
     .ring(C(col),0,.019,0,3.236,.014,0,0,0,64);
    for(let i=0;i<12;i++){
      const a=(i+.5)*PI/6,x=Math.sin(a),z=Math.cos(a);
      b.box(th.base,x*3.412,-.567,z*3.412,1.488,1.093,.41,.075,0,a)
        .box(INK,x*3.642,-.428,z*3.642,1.29,.54,.104,.03,0,a)
        .box(i%3?th.edge:CERAMIC,x*3.437,-.043,z*3.437,1.45,.213,.427,.082,0,a)
        .box('#091735',x*3.365,.075,z*3.365,1.004,.044,.155,0,0,a)
        .box(C(col),x*3.375,.111,z*3.375,.753,.024,.055,0,0,a);
      if(i%3===1){
        b.box(CERAMIC,x*3.539,.195,z*3.539,.684,.263,.667,.09,0,a)
         .box(DEEP,x*3.562,.307,z*3.562,.569,.136,.476,.06,0,a)
         .box(C(col),x*3.562,.393,z*3.562,.389,.037,.224,.024,0,a);
      }
      for(let j=-4;j<=4;j++){
        const dx=x*3.713+z*j*.132,dz=z*3.713-x*j*.132;
        b.box(j%4?th.edge:C(col),dx,-.421,dz,.052,.297,.071,0,0,a);
      }
      b.box(th.edge,x*3.02,-1.021,z*3.02,.524,1.377,.677,.1,0,a)
        .box(C(th.led),x*3.02,-1.724,z*3.02,.344,.053,.438,0,0,a);
    }
    b.drum(STEEL,0,.067,0,2.949,.188,3.033,48)
      .drum(INK,0,.172,0,2.812,.09,2.951,64)
      .ring(C(col),0,.194,0,2.737,.039,0,0,0,80)
      .ring(th.edge,0,.241,0,2.51,.064,0,0,0,64)
      .drum(th.base,0,.242,0,2.274,.101,2.349,48)
      .drum(INK,0,.308,0,1.983,.122,2.112,48)
      .ring(C(th.led),0,.38,0,1.88,.022,0,0,0,80)
      .drum('#223f5f',0,.394,0,1.381,.143,1.852,48)
      .drum('#0a1d35',0,.489,0,1.144,.082,1.296,48)
      .ring(C(col),0,.551,0,.953,.043,0,0,0,64)
      .ring(C('#b6fffb'),0,.557,0,.541,.022,0,0,0,48)
      .drum(C(th.led),0,.556,0,.386,.049,.414,32);
    for(let i=0;i<96;i++){
      const a=i*PI/48,x=Math.sin(a),z=Math.cos(a);
      b.box(i%4===0?C(col):th.edge,x*3.097,.039,z*3.097,.036,.047,i%4===0?.203:.097,0,0,a);
    }
  });
  const dial=part(shells,null,b=>{
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      ringSegment(b,2.371,0,a,.68,.234,j%2?'#3d6186':'#6887a0',.119);
      ringSegment(b,2.354,.072,a+.02,.27,.094,C(col),.036);
      ringSegment(b,2.116,.05,a+.092,.4,.052,th.edge);
      ringSegment(b,1.573,.157,a,.511,.048,C(th.led));
    }
  },0,.309,0);
  anim.push(t=>{dial.rotation.y=t*.23;shells.rotation.y=Math.sin(t*.16)*.052});
  const shine=halo(root,0,.638,0,col,3.9,.82);
  anim.push(t=>shine.material.opacity=.72+Math.sin(2.7*t)*.156);
}
function shield(parent,th,col,anim){
  const axis=group(parent,0,3.213,0);
  // 核心上的两道异面转环。外圈分段金属弧，内圈为读取刻度。
  for(const s of [-1,1]){
    const support=group(axis),r=s<0?2.194:2.428;
    support.rotation.z=s*.546;
    support.rotation.x=s<0?1.167:.513;
    const band=part(support,null,b=>{
      b.ring(C(th.led),0,0,0,r-.072,.019,0,0,0,96)
        .ring(th.edge,0,0,0,r+.013,.039,0,0,0,96);
      for(let j=0;j<3;j++){
        const a=j*TAU/3;
        ringSegment(b,r,0,a,.729,.152,'#365878',.191);
        ringSegment(b,r+.064,0,a+.022,.683,.083,j%2?th.edge:CERAMIC,.146);
        ringSegment(b,r+.128,0,a+.081,.216,.037,C(col),.067);
        ringSegment(b,r-.12,0,a,.351,.037,C(col),.063);
        for(let i=0;i<13;i++){
          const p=a+.893+i*.081;
          b.box(i%4?th.edge:C(col),Math.sin(p)*r,0,Math.cos(p)*r,.021,.047,i%4?.069:.121,0,0,p);
        }
        const p=a+.783,x=Math.sin(p),z=Math.cos(p);
        b.box(DEEP,x*r,0,z*r,.243,.273,.326,.041,0,p)
          .box(C(col),x*(r+.161),0,z*(r+.161),.078,.199,.031,0,0,p);
      }
    });
    anim.push(t=>{band.rotation.y=t*s*.236+s;support.rotation.z=s*(.61+.18*Math.sin(.55*t))});
  }
  const crystal=group(axis);
  const core=part(crystal,null,b=>{
    b.gem(C(col),0,0,0,.805,1.483,.805)
      .gem(C('#b5fff5'),0,0,0,.376,1.652,.376);
    for(let i=0;i<4;i++){
      const a=i*PI/2,x=Math.sin(a),z=Math.cos(a);
      for(const s of [-1,1]){
        b.pin(C('#d5fff4'),[0,1.493*s,0],[x*.819,0,z*.819],.027);
        b.pin(C('#77dff5'),[0,1.175*s,0],[x*.633,0,z*.633],.021);
      }
    }
  });
  for(let j=0;j<6;j++){
    const node=group(crystal),a=j*TAU/6;
    node.rotation.y=a;
    for(const sign of [-1,1]){
      const petal=part(node,'petal-'+th.base+'-'+sign,b=>{
        b.pin('#103250',[0,0,.242],[0,1.325*sign,-.446],.401,.028,4)
          .pin(th.pipe,[0,.124*sign,.249],[0,1.228*sign,-.342],.342,.014,4)
          .pin(C(col),[0,.136*sign,.533],[0,1.126*sign,-.216],.033,.015,4)
          .box(CERAMIC,0,.04*sign,.507,.282,.086,.145,.026,0,PI/4);
      },0,sign*.195,.859);
      anim.push(t=>{petal.position.z=.84+.065*Math.cos(t*1.2);petal.position.y=(.203+.074*Math.cos(t*1.2))*sign});
    }
  }
  // 信标的网格球壳与轨道遥测点
  const globe=new T.IcosahedronGeometry(1.778,3);
  const wire=new T.WireframeGeometry(globe);globe.dispose();
  const m=new T.LineBasicMaterial({color:th.led,blending:T.AdditiveBlending,transparent:true,opacity:.116,depthWrite:false});
  m.userData.owned=true;
  const sphere=new T.LineSegments(wire,m);axis.add(sphere);
  const dots=part(axis,null,b=>{
    const rng=randomSequence(37);
    for(let i=0;i<125;i++){
      const theta=TAU*rng(),y=rng()*2-1,r=Math.sqrt(1-y*y),sz=.012+.02*rng();
      b.gem(i%4===0?C('#befff1'):C(th.led),1.807*r*Math.cos(theta),y*1.807,1.807*r*Math.sin(theta),sz);
    }
  },0,0,0,false);
  const gl=halo(axis,0,0,0,col,5.1,.83);
  for(const s of [-1,1])halo(axis,s*1.02,.051,0,th.led,2.33,.42);
  const orbit=part(axis,null,b=>{
    for(let i=0;i<3;i++){
      const a=i*TAU/3+.45;ringSegment(b,2.803,.0,a,1.55,.013,C(th.line),.012);
      b.gem(C(col),2.803*Math.sin(a),0,2.803*Math.cos(a),.073,.084,.073,1);
    }
  },0,0,0,false);
  orbit.rotation.x=-.184;
  anim.push(t=>{
    axis.position.y=3.23+.094*Math.sin(t*1.14);
    core.rotation.y=t*.53;crystal.rotation.y=-t*.205+.137;
    sphere.rotation.y=dots.rotation.y=t*.143;gl.material.opacity=.62+.14*Math.cos(t*2.9);
    orbit.rotation.y=t*.28;
  });
}

function architecture(stage,th,col,rng,clocks){
  const rays=[];
  part(stage,null,b=>{
    for(let i=0;i<132;i++){
      const x=(rng()-.58)*39,z=(rng()-.65)*36,d=Math.hypot(x,z);
      if(d<5.9)continue;
      const w=.59+rng()*1.82,l=.73+rng()*1.46,h=(d>9&&z<-5?9:4.117)*rng()-2.8;
      b.box(th.shade,x,(h-9)*.5,z,w,h+9,l)
        .box(th.base,x,h,z,w+.05,.227,l+.047)
        .box(INK,x,h+.117,z,w*.811,.045,l*.813);
      for(let j=0;j<5;j++){
        b.box(j===2?C(th.wire):th.far,x,h-j*.523-.355,z+l*.504,w*.936,.073,.044);
      }
      for(const sign of [-1,1]){
        b.box(C(th.wire),x+sign*w*.496,h-1.54,z+l*.256,.044,3.16,.029);
        for(let j=-2;j<=2;j++)b.box(th.far,x+.15*w*j,h+.168,z+sign*l*.192,w*.071,.087,l*.217);
      }
      if(i%3===1){
        b.pin(th.pipe,[x,h,z],[x,h+1.9,z],.039,.022);
        b.gem(C(col),x,h+1.9,z,.059,.061,.059);
      }
    }
    for(let i=0;i<28;i++){
      const a=i*PI/14,x=Math.sin(a),z=Math.cos(a);
      const height=-.75-rng()*2.41,dist=8+rng()*12;
      const endX=x*dist,endZ=z*dist;
      b.pin(th.shade,[x*1.96,height-.16,z*1.96],[endX,height-.16,endZ],.172);
      rays.push([x*2.17,height+.012,z*2.17,x*(dist-2.17),z*(dist-2.17),.041,.22+rng()*.24,i*.289,i%4===1?'#ff874e':th.led]);
    }
  },0,0,0,false);
  clocks.push(traceFlow(stage,rays,.84));
}
export class Nexus{
  constructor(theater,index){
    theater.reset();this.t=theater;this.stage=theater.stage;
    const scene=this.stage,map=MAPS[index],th=theme[index],rng=randomSequence(1246);
    scene.background=new T.Color(th.abyss);
    const col=map.accent;
    this.clocks=underground(scene,map,rng,th,true);
    this.anim=[];
    architecture(scene,th,col,rng,this.clocks);
    const root=group(scene);
    makeIsland(root,th,col,this.anim);shield(root,th,col,this.anim);
    const sun=theater.sun=new T.DirectionalLight('#b7d9ff',2.76);
    sun.position.set(-6,12,6);sun.castShadow=true;
    sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0002;sun.shadow.normalBias=.024;
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:34});sun.shadow.camera.updateProjectionMatrix();
    const rim=new T.DirectionalLight(th.led,2.94);rim.position.set(3,5,-9);
    const point=new T.PointLight(col,21,8,1.6);point.position.set(0,2.68,0);
    const point2=new T.PointLight('#4183ff',43,10,1.8);point2.position.set(2,-.53,3.2);
    scene.add(new T.HemisphereLight('#93beff','#41415a',1.17),sun,rim,point,point2);
    this.cam=new T.PerspectiveCamera(25,1,.2,121);this.index=index;
  }
  draw(t){
    const {w,h,u}=this.t,cam=this.cam;
    const a=.586+Math.sin(t*.11)*.148,b=.421+.027*Math.sin(t*.31);
    const radius=22.25;
    const offset=Math.min(w*.207,u*341);
    cam.position.set(Math.sin(a)*Math.cos(b)*radius,1.86+Math.sin(b)*radius,Math.cos(a)*Math.cos(b)*radius);
    cam.lookAt(0,1.86,0);
    cam.setViewOffset(w,h,-offset,0,w,h);
    cam.fov=2*Math.atan(h/(u*4050))*180/PI;cam.updateProjectionMatrix();
    for(const c of this.clocks)c.value=t;
    for(const f of this.anim)f(t);
    this.t.lens.draw(this.stage,cam,92*u,1.151);
  }
}
