// 三个战区外缘的独立设施。锚点均在棋盘外，机械和数据流位于不同的高度层。
import * as T from '../vendor/three.module.min.js';
import {PI,TAU,V,part,group,glow,halo,INK,STEEL,DEEP} from './forge.js';
const C=glow,sides=[-1,1];

// 架空光缆使用实际曲线，透明的信号条沿弧长传播。
function relay(parent,lines,th,clocks){
  const positions=[],parameters=[],color=[];
  for(const [n,line] of lines.entries()){
    const [a,b,h,type]=line,start=new V(...a),end=new V(...b);
    const mid=start.clone().lerp(end,.5);mid.y+=h*1.825;
    const path=new T.QuadraticBezierCurve3(start,mid,end);
    const mesh=new T.TubeGeometry(path,32,type===1?.017:.012,5,false).toNonIndexed();
    const p=mesh.attributes.position,uv=mesh.attributes.uv,tint=new T.Color(type===1?th.led:th.line);
    for(let j=0;j<p.count;j++){
      positions.push(p.getX(j),p.getY(j),p.getZ(j));
      parameters.push(uv.getX(j),n*.43,(n%2?1:-1)*(.19+.062*(n%5)));
      color.push(tint.r,tint.g,tint.b);
    }
    mesh.dispose();
  }
  const g=new T.BufferGeometry();
  for(const [name,list] of [['position',positions],['iFlow',parameters],['iColor',color]])g.setAttribute(name,new T.Float32BufferAttribute(list,3));
  const m=new T.ShaderMaterial({
    uniforms:{seconds:{value:0}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 iFlow,iColor;varying vec3 p,c;void main(){
      p=iFlow;c=iColor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p,c;uniform float seconds;
      void main(){
        float s=fract(p.x-p.z*seconds+p.y);
        float d=smoothstep(.8,.98,s)*step(s,.994);
        float on=step(.52,fract(p.x*28.));
        gl_FragColor=vec4(c*(.56+.83*d),.089+.078*on+.8*d);
        #include <colorspace_fragment>
      }`
  });
  m.userData.owned=true;
  parent.add(new T.Mesh(g,m));clocks.push(m.uniforms.seconds);
}
function fan(parent,th,x,y,z,index,anim,size){
  const body=part(parent,'fan-duct-'+index,b=>{
    b.drum(INK,0,0,0,.807,.135,.872,18)
     .drum(th.shade,0,.074,0,.681,.034,.68,18)
     .ring(th.edge,0,.062,0,.782,.055,0,0,0,20)
     .ring(C(th.line),0,.083,0,.703,.018,0,0,0,20);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      b.box(j%2?C(th.wire):STEEL,Math.sin(a)*.802,.112,Math.cos(a)*.802,.117,.046,.091,.012,0,a);
    }
  },x,y,z,false);
  const rot=part(body,'cooling-turbine-'+index,b=>{
    for(let k=0;k<10;k++){
      const a=k*TAU/10;
      b.box(k%2?th.edge:th.pipe,.39*Math.sin(a),0,.39*Math.cos(a),.162,.045,.524,.023,0,a+.34,.28);
    }
    b.drum(INK,0,.027,0,.165,.106,.192).drum(C(th.line),0,.091,0,.062,.013,.072);
  },0,.128,0,false);
  body.scale.setScalar(size);
  anim.push(t=>{rot.rotation.y=-t*(1.8+.55*Math.sin(x+z))});
}
function telemetry(world,th,x,y,z,i,anim){
  const root=group(world,x,y,z);root.rotation.y=x<0?.39:-.41;
  // 立体机架、连线、呼吸的活动状态灯和柱状负载。
  part(root,'rackMonitor',b=>{
    b.box(INK,0,0,0,1.85,.92,.106,.05)
      .box('#113653',0,.018,.059,1.742,.739,.025,.023)
      .box(C(th.line),-.13,-.352,.09,1.425,.027,.016);
    for(const d of sides)b.pin(STEEL,[d*.765,-1,0],[d*.765,.358,0],.047).box(th.edge,d*.902,.252,0,.082,.235,.179,.011);
    for(let j=0;j<3;j++)b.box(C(j===1?'#e49448':th.line),-.757+j*.092,.318,.083,.046,.036,.016);
  },0,0,0,false);
  const bars=[];
  for(let j=0;j<9;j++)bars.push(part(root,'rackBar'+(j%3),b=>b.box(C(j%3===1?th.line:th.wire),0,.5,0,.104,1,.022),-.677+.16*j,-.298,.102,false));
  anim.push(t=>{for(const [j,b] of bars.entries())b.scale.y=.115+.292*Math.abs(Math.sin(t*1.32+j*.768+i)+.302*Math.cos(t*2.61-i))});
}
function antenna(world,th,x,y,z,m,anim,lines){
  const h=1.565+m*.42;
  part(world,'mast'+m,b=>{
    b.drum(th.base,0,-.2,0,.56,.45,.688,8).drum(STEEL,0,.067,0,.42,.105,.448,8);
    for(let k=0;k<3;k++){
      const a=k*TAU/3;
      const u=Math.sin(a),v=Math.cos(a);
      b.pin(th.pipe,[.416*u,.066,.416*v],[.11*u,h,.11*v],.046,.023);
      for(let i=0;i<3;i++){
        const f=i/3,g=f+1/3;
        b.pin(th.edge,[u*(.42-.31*f),h*f,v*(.42-.31*f)],[Math.sin(a+TAU/3)*(.42-.31*g),h*g,Math.cos(a+TAU/3)*(.42-.31*g)],.02);
      }
      b.box(th.edge,.197*u,h*.72,.197*v,.196,.552,.114,.02,0,a);
    }
    b.drum(STEEL,0,h,0,.168,.18,.201,8).pin(th.edge,[0,h,0],[0,h+.327,0],.035)
     .gem(C(th.led),0,h+.337,0,.072,.122,.072);
  },x,y,z,false);
  const beacon=halo(world,x,y+h+.34,z,th.led,.728,.45);
  const rings=[];
  for(let i=0;i<2;i++){
    const obj=new T.Mesh(new T.RingGeometry(.973,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:th.led,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
    obj.material.userData.owned=true;
    obj.position.set(x,y+h+.34,z);
    world.add(obj);rings.push(obj);
  }
  anim.push(t=>{
    const q=(t*.596+x*.31+100)%1;
    beacon.material.opacity=.16+.66*(1-q)**4;
    rings.forEach((r,i)=>{
      const p=(q+i*.5)%1;r.scale.setScalar(.1+p*1.118);
      r.material.opacity=.438*(1-p)**1.46;r.position.y=y+h+.29+p*.52;
    });
  });
  return [x,y+h+.337,z];
}
function pipelines(world,x,z,s,th,i){
  part(world,'pipe-rack'+s,b=>{
    for(let n=0;n<3;n++){
      const dx=.21*n;
      const coords=[[-s*.63,-.44,.81-dx],[-s*1.245,-.44,.81-dx],[-s*1.515,-.69,.81-dx],
        [-s*1.515,-1.52,.81-dx],[-s*1.515,-1.79,.54-dx],[-s*1.515,-1.79,-1.63]];
      for(let k=1;k<coords.length;k++)b.pin(n===1?th.pipe:th.edge,coords[k-1],coords[k],.082);
      for(const k of [1,2,3,4])b.gem(th.base,...coords[k],.124,.125,.124,1);
      for(let k=0;k<4;k++)b.pin(th.base,[-s*1.515,-1.79,.03-k*.423],[-s*1.515,-1.79,.105-k*.423],.118);
    }
    for(const u of sides)b.pin(STEEL,[u*.91,-1.2,.1],[u*.91,.06,.1],.059).box(C(th.wire),u*.91,.091,.1,.098,.079,.105);
  },x,-.895,z,false);
}

export function facilities(world,map,th,anim,clocks){
  const {w,index,h}=map,lines=[];
  for(const s of sides){
    const main=s<0?-4.528:w+3.526;
    const left=[main,-1.19,-6.8],right=[main+s*.9,-1.56,h+5.61];
    const nodes=[left];
    for(let i=0;i<5;i++){
      const x=main+s*(i%2)*.63,z=2.987*i-.585;
      if(index===0){
        if(i===0||i===3)telemetry(world,th,x,-.265,z+.311,i,anim);
        const f=group(world,x,-2.141,z);
        part(f,'intranet-spine',b=>{
          b.box(INK,0,.916,0,.146,1.848,.14,.029)
            .box(C('#45a4cb'),0,1.669,.071,.073,1.22,.033)
            .pin(DEEP,[0,1.66,0],[0,2.21,0],.064,.037)
            .gem(C(th.led),0,2.236,0,.066,.092,.066);
        },0,0,0,false);
        nodes.push([x,.115,z]);
      }else if(index===1){
        if(i===2)nodes.push(antenna(world,th,x+.74*s,-1.37,z-1.23,1,anim,lines));
        else nodes.push([x,.96,z+.33]);
        if(i===1||i===3)antenna(world,th,x+1.53*s,-1.56,z-.96,0,anim,lines);
      }else{
        fan(world,th,x,-.864,z,index,anim,.97);
        pipelines(world,x,z,s,th,i);
        nodes.push([x,-.89,z]);
      }
    }
    nodes.push(right);
    for(let i=1;i<nodes.length;i++)lines.push([nodes[i-1],nodes[i],index===1?1.34:index===0?.92:.49,i%3?0:1]);
    const x=main+s*2.467;
    for(let j=0;j<5;j++){
      lines.push([nodes[j+1],[x+s*(j%2)*3.1,-2.48,-2.6+j*3.28],1.44+j*.24,0]);
    }
    if(index===0)for(const z of [1.143,6.55,11.4])fan(world,th,main-s*1.556,-1.673,z,index,anim,.59);
  }
  for(let i=0;i<4;i++){
    const x=(i-1)*6.8;
    lines.push([[x-2,-1.621,-3.3],[x+4.91,-1.481,-3.3],1.36+i%2,0]);
  }
  relay(world,lines,th,clocks);
}

