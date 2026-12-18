import * as T from '../vendor/three.module.min.js';
import {X,Z,point,colors,clamp,dist2,tileOf,lerp} from './net.mjs';
import {CARDS,ITEMS,FOES,fits} from './catalog.mjs';
import {hidden} from './game.mjs';
import {V,PI,TAU,group,part,glow,halo,contact,clear,ghostMaterial,ghostBad} from './forge.mjs';
import {towerModel,enemyModel,animateEnemy,animateTower,tint} from './machines.mjs';
import {deckY} from './terrain.mjs';

const c3=new T.Color(),yaxis=new V(0,1,0),pos=new V(),scale=new V(),dir=new V(),rot=new T.Quaternion(),mat=new T.Matrix4(),eu=new T.Euler();
const one=new T.Quaternion();
const fromAngle=(x,y,z)=>rot.setFromEuler(eu.set(x,y,z,'YXZ'));
const coordinate=(o,y)=>({x:o.x,y:y??o.y??.35,z:o.z});
const nrand=n=>{const x=Math.sin(n*578.313)*4857.2;return x-Math.floor(x)};
const sizeOf=o=>o.type==='shade'?1.21:o.d?.boss?1.143:o.clone?.81:1;
function route(parent,r,preview,dimmed=false,offset=0){
  const positions=[],attr=[];
  // 不同入口使用固定平行色带。折点处沿两个方向同时偏移以保持交汇处连续。
  const lane=({A:-.137,B:.137,C:0}[r.id]||0)+offset;
  const p=r.path;
  for(let i=1;i<p.length;i++){
    const x=X(p[i-1]),z=Z(p[i-1]),dx=X(p[i])-x,dz=Z(p[i])-z,w=.156;
    for(const [u,j] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]){
      positions.push(x+dx*u+lane+w*j*dz,preview?.072:.052,z+dz*u+lane-w*j*dx);
      attr.push(i-1+u,j);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('road',new T.Float32BufferAttribute(attr,2));
  const m=new T.ShaderMaterial({
    uniforms:{color:{value:new T.Color(colors[r.id])},time:{value:0},dashed:{value:preview?1:0},alpha:{value:dimmed?.55:1},flash:{value:0}},
    vertexShader:`attribute vec2 road;varying vec2 r;void main(){r=road;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 r;uniform vec3 color;uniform float time,dashed,alpha,flash;
      void main(){
        float f=abs(r.y),w=fwidth(r.y)*.66;
        float tick=mod(r.x-time*.70,1.37);
        float head=abs(tick-.49+f*.16);
        float arrow=(1.-smoothstep(.034,.052,head))*(1.-smoothstep(.70,.9,f));
        float stripe=1.-smoothstep(.162-w*.48,.162+w*.48,f);
        float shadow=1.-smoothstep(.212,.36+w*.38,f);
        float line=max(arrow,stripe);
        if(dashed>.5){
          if(mod(r.x+.046,.387)>.25)discard;
          line=1.-smoothstep(.24,.32+w*.38,f);shadow=1.-smoothstep(.4,.57+w*.3,f);
        }
        vec3 c=color*(1.07+flash*.52);
        if(dashed>.5)c=mix(color,vec3(1.),.26);
        c=mix(vec3(.003,.009,.022),c,line);
        gl_FragColor=vec4(c,alpha*max(shadow*.81,line));
        #include <colorspace_fragment>
      }`,
    transparent:true,side:T.DoubleSide,depthWrite:false
  });
  m.userData.owned=true;const mesh=new T.Mesh(geo,m);mesh.name=r.id;mesh.renderOrder=preview?3:2;
  parent.add(mesh);return mesh;
}
export class Routes{
  constructor(world){this.group=group(world);this.stamp=''}
  update(g,preview,time,air=false){
    const p=preview?.ok||preview?.prev?preview:null;
    const stamp=g.net.routes.map(r=>r.path.join()).join('|')+';'+(p&&p.change.length?p.change.join()+':'+p.net.routes.map(r=>r.path.join()).join('|'):'');
    if(this.stamp!==stamp){
      this.stamp=stamp;clear(this.group);
      for(const r of g.net.routes)route(this.group,r,false,p?.change.includes(r.id));
      if(p)for(const r of p.net.routes)if(p.change.includes(r.id))route(this.group,r,true,false,r.id==='A'?-.203:r.id==='B'?.185:-.237);
    }
    for(const m of this.group.children){
      const u=m.material.uniforms;u.time.value=time;
      u.flash.value=g.routeFlash?.ids.includes(m.name)?Math.max(0,1-(g.time-g.routeFlash.at)*.5):0;
    }
  }
}
function makeBatch(parent,geometry,name,max,alpha=1,additive=true){
  const m=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:alpha,blending:additive?T.AdditiveBlending:T.NormalBlending,depthWrite:false,side:T.DoubleSide});
  m.userData.owned=true;
  const obj=new T.InstancedMesh(geometry,m,max);obj.name=name;obj.frustumCulled=false;obj.count=0;
  obj.renderOrder=4;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  obj.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3);
  obj.instanceColor.setUsage(T.DynamicDrawUsage);
  parent.add(obj);return obj;
}
function placeInst(mesh,x,y,z,w,h,d,q,c,k=1){
  const i=mesh.count;if(i>=mesh.instanceMatrix.count||k<.002)return;
  mesh.setMatrixAt(i,mat.compose(pos.set(x,y,z),q,scale.set(w,h,d)));
  mesh.setColorAt(i,c3.set(c).multiplyScalar(k));mesh.count++;
}
export class Sparks{
  constructor(parent){
    this.all=group(parent);
    this.rod=makeBatch(this.all,new T.CylinderGeometry(1,1,1,6),'sparks',2000);
    this.orb=makeBatch(this.all,new T.IcosahedronGeometry(1,0),'orbs',900);
    this.hoop=makeBatch(this.all,new T.TorusGeometry(1,.027,4,36).rotateX(PI/2),'wave',560,.87);
    this.soft=makeBatch(this.all,new T.RingGeometry(.7,1,32).rotateX(-PI/2),'wakes',256,.18);
    this.field=makeBatch(this.all,new T.SphereGeometry(1,16,10),'shields',130,.094);
    this.tiles=makeBatch(this.all,new T.BoxGeometry(1,1,1),'surfaces',330,.42,false);
    this.parts=makeBatch(this.all,new T.BoxGeometry(1,1,1),'chips',900,.93,false);
  }
  mid(a,b,f){return {x:lerp(a.x,b.x,f),y:lerp(a.y,b.y,f),z:lerp(a.z,b.z,f)}}
  beam(a,b,r,c,t=1){
    dir.set(b.x-a.x,b.y-a.y,b.z-a.z);const d=dir.length();
    if(d<.001)return;
    placeInst(this.rod,(b.x+a.x)/2,(b.y+a.y)/2,(b.z+a.z)/2,r,d,r,rot.setFromUnitVectors(yaxis,dir.normalize()),c,t);
  }
  dot(x,y,z,r,c,t=1){
    placeInst(this.orb,x,y,z,r,r,r,one,c,t);
  }
  ring(x,y,z,r,c,v=1,a=0,b=0,wide=false){
    placeInst(wide?this.soft:this.hoop,x,y,z,r,r,r,fromAngle(a,0,b),c,v);
  }
  square(p,y,r,c,k=1){
    const {x,z}=p;
    for(const s of [-1,1]){
      this.beam({x:x+s*r,y,z:z-r},{x:x+s*r,y,z:z+r},.019,c,k);
      this.beam({x:x-r,y,z:z+s*r},{x:x+r,y,z:z+s*r},.019,c,k);
    }
  }
  start(){for(const a of this.all.children)a.count=0}
  finish(){
    for(const a of this.all.children)if(a.count){
      a.instanceMatrix.needsUpdate=true;a.instanceColor.needsUpdate=true;
      a.instanceMatrix.clearUpdateRanges();a.instanceColor.clearUpdateRanges();
      a.instanceMatrix.addUpdateRange(0,a.count*16);a.instanceColor.addUpdateRange(0,a.count*3);
    }
  }
  trace(g,e,time){
    const path=g.traceEnemy(e).path,height=e.fly?1.24:.287;
    const step=.384;
    let next=(time*1.26)%step;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],d=Math.hypot(a.x-b.x,a.z-b.z);
      if(d<1e-7)continue;
      while(next<d){
        const f=next/d;
        this.dot(lerp(a.x,b.x,f),height,lerp(a.z,b.z,f),.050,'#fcfbff',.99);
        next+=step;
      }
      next-=d;
    }
  }
  paint(g,ui,time,actors){
    this.start();
    const map=g.map,p=ui.preview;
    if(ui.tool&&ui.tool!=='turn'&&ui.tool!=='sell'){
      for(const t of map.tiles.values())if(fits(ui.tool,t)){
        const occupied=g.at.get(t.k);
        if(ui.tool==='backup'?(!occupied||occupied.temp||occupied.hp===occupied.s.hp&&!occupied.crypto):ui.tool!=='slow'&&(occupied||g.net.closed.has(t.k)))continue;
        const y=deckY(t)+.086;
        if(t.kind==='node'&&ui.tool!=='backup')this.ring(t.x,.29,t.z,.51+.045*Math.sin(time*6),'#72efca',1);
        else if(ui.tool!=='slow')placeInst(this.tiles,t.x,y,t.z,.83,.018,.83,one,'#32cab1',.82);
      }
    }
    if(p?.tile){
      const t=p.tile,c=p.ok?'#70ffdf':'#ff4d57';
      this.square(t,deckY(t)+.186,.5,c);
      for(const k of p.blocked||[]){
        const q=map.tiles.get(k);if(!q)continue;
        this.square(q,.41,.61,'#ff503e');
        this.ring(q.x,q.kind==='entry'?1.37:.64,q.z,.67+.08*Math.sin(time*6),'#ff514b',1);
      }
      for(const k of p.affected||[]){
        const d=map.tiles.get(k);placeInst(this.tiles,d.x,.082,d.z,.946,.037,.946,one,'#e7a03b');
      }
    }
    if(ui.hover!=null&&!ui.tool){
      const t=map.tiles.get(ui.hover);if(t)this.square(t,deckY(t)+.113,.472,'#7edce6',.84);
    }
    if(ui.selected){
      const q=ui.selected,spot=actors.get(q.id)?.pivot.position||q;
      if(q.d)this.trace(g,q,time);
      this.ring(spot.x,(q.k!=null?deckY(map.tiles.get(q.k)):0)+.155,spot.z,q.d?.boss?.93:.552,'#fff1b7',.94);
    }
    if(ui.airGuide||ui.tool==='gun'||ui.tool==='turn'){
      for(const e of map.entries){
        const end=map.exits.slice().sort((a,b)=>dist2(a,e)-dist2(b,e))[0];
        const a=coordinate(e,1.28),b=coordinate(end,1.28);
        const n=Math.floor(Math.sqrt(dist2(e,end))*1.74);
        for(let i=0;i<n;i++)this.beam(this.mid(a,b,i/n),this.mid(a,b,(i+.42)/n),.018,colors[e.id],.62);
      }
    }
    for(const e of g.enemies){
      if(e.dead)continue;
      const {x,z}=actors.get(e.id)?.pivot.position||e,y=e.fly?1.36:e.d.boss?1.02:.37;
      if(e.shield>0){
        const r=e.d.boss?1.45:e.type==='flood'?.57:.446;
        placeInst(this.field,x,y,z,r,r,r,one,'#ffc35b');
        this.ring(x,y,z,r,'#ffc65c',.65,.29*Math.sin(time*3));
      }
      if(e.root||e.slow)this.ring(x,.15,z,.397,e.root?'#ffb532':'#53e9ff',.88);
      if(e.block)this.beam({x,y,z},coordinate(e.block,.54),.031,'#ff9954',.7);
      if(e.goal&&dist2(e,e.goal)<1.27&&e.type==='flood')this.ring(x,.13,z,.554,'#ff5942',.81);
      if(e.fly){
        this.beam({x,y:.12,z},{x,y:1.08,z},.01,'#ff714d',.49);
        for(const s of [-1,1]){
          const a=e.yaw,dx=Math.sin(a),dz=Math.cos(a);
          this.beam({x:x-dx*.24+dz*s*.307,y:1.36,z:z-dz*.24-dx*s*.307},{x:x-dx*(.86+.1*Math.sin(time*26))+dz*s*.307,y:1.36,z:z-dz*.86-dx*s*.307},.026,'#ff4e2e',.89);
        }
      }
    }
    for(const t of g.towers){
      const {x,z}=t,y=deckY(map.tiles.get(t.k))+.566;
      if(t.shield>0){
        placeInst(this.field,x,y,z,.661,.816,.66,one,'#35dfef');
        this.ring(x,y,z,.657,'#62fff9',.72,.34*Math.sin(time*3),.33*Math.cos(time*3));
        this.ring(x,y-.26,z,.614,'#24bee1',.49);
      }
      if(t.crypto){
        for(let i=0;i<3;i++)this.ring(x,y-.29+i*.27,z,.523,'#f144ff',.88,.47*Math.cos(time*4+i),.38*Math.sin(time*4+i));
      }
      if(t.node){
        this.ring(x,.291,z,.552,'#ff4e32',.95);
        for(let i=0;i<6;i++){
          const a=i*PI/3+time*1.53;
          this.dot(x+.563*Math.sin(a),.334,z+.563*Math.cos(a),.046,'#ff846b');
        }
      }
    }
    for(const w of g.warnings)for(const k of w.cells){
      const t=map.tiles.get(k),f=.5+.5*Math.sin(time*16);
      placeInst(this.tiles,t.x,.18,t.z,.964,.118,.964,one,'#ff203a',.79+f*.51);
      this.square(t,.294+.044*f,.49,'#ff2840');
      this.ring(t.x,.294,t.z,.29+.33*f,'#ff4543',1);
    }
    for(const b of g.effects)for(const k of b.cells){
      const t=map.tiles.get(k),{x,z}=t;
      if(b.type==='slow'){
        placeInst(this.tiles,x,.04,z,.976,.016,.976,one,'#ec8b2f');
        for(let i=-1;i<=1;i++)placeInst(this.rod,x+i*.21,.046,z,.022,.486,.022,fromAngle(PI/2,.467,0),'#ffbc48',.86);
      }else{
        const hole=b.type==='hole';
        if(hole){
          placeInst(this.parts,x,.097,z,.793,.162,.793,fromAngle(0,time,0),'#09051a');
          for(let i=0;i<3;i++)this.ring(x,.216+i*.051,z,.49-i*.119,'#e365ff',1,Math.sin(time*4+i)*.31,.15);
        }else{
          placeInst(this.tiles,x,.374,z,.957,.734,.96,one,'#de173e',1.1);
          this.square(t,.748,.475,'#ff2947',1);
          for(const i of [-1,1])placeInst(this.rod,x,.756,z,.04,1.04,.036,fromAngle(PI/2,i*.78,0),'#ff6558',1);
        }
      }
    }
    for(const a of g.fx)if(time<=a.born+a.duration)this.play(a,clamp((time-a.born)/a.duration,0,1));
    this.finish();
  }

  play(a,t){
    const f=1-t,{x,z,kind,to}=a,y=a.y??.35,origin={x,y,z};
    const arcs={shot:'#79eaff',burstGun:'#58ffe1',rail:'#ffcd46',encrypt:'#ff3fe1',heal:'#36fca1',
      orb:'#c68aff',claw:'#ff475a',crash:'#ff4a32',bash:'#69ccff',tether:'#ffc152',aggro:'#ffaf52',lock:'#ffc251'};
    if(arcs[kind]&&to){
      const c=a.color||arcs[kind];
      if(kind==='orb'){
        const p=this.mid(origin,to,t);p.y+=Math.sin(t*PI)*.965;
        this.dot(p.x,p.y,p.z,.126,c);this.ring(p.x,p.y,p.z,.15,c,.97,t*6);
      }else if(kind==='encrypt'){
        let prev=origin;
        for(let i=1;i<=8;i++){
          const b=this.mid(origin,to,i/8);
          if(i<8){b.y+=.118*Math.sin(i*4.337+t*15);b.x+=.07*Math.cos(i*3+t*19)}
          this.beam(prev,b,.037*f+.01,c,f);prev=b;
        }
        this.ring(to.x,to.y,to.z,t*.54,c,f,.51);
      }else if(kind==='heal'||kind==='tether'||kind==='aggro'){
        this.beam(origin,to,kind==='heal'?.021:.018,c,.18+f*.44);
        const p=this.mid(origin,to,t);this.dot(p.x,p.y,p.z,.064,c);
        if(kind==='heal')this.ring(to.x,to.y-.3+.53*t,to.z,.455,c,f*.88);
      }else if(kind==='claw'||kind==='crash'||kind==='bash'||kind==='lock'){
        this.beam(origin,to,.098*f,c,.91);
        this.ring(to.x,to.y,to.z,(kind==='crash'?.816:.347)*t+.06,c,f,.64);
        if(kind==='crash')for(let i=0;i<5;i++)this.dot(to.x+Math.sin(i*5)*t*.51,to.y+.5*Math.sin(t*PI),to.z+Math.cos(i*5)*t*.51,.081*f,c);
      }else{
        const rail=kind==='rail',thick=rail?.061:.036;
        this.beam(origin,to,thick*(.34+.66*f),c,.92*f+.16);
        this.beam(origin,to,thick*2.65,c,.23*f);
        this.beam(this.mid(origin,to,Math.max(0,t-.28)),this.mid(origin,to,t),thick*1.29,'#fbfeff',f+.45);
        this.dot(x,y,z,.117*f,c);
      }
      return;
    }
    const tint={pulse:'#c88bff',echo:'#9e69ff',burst:'#ff9951',shell:'#ffc664',kill:'#ff5945',
      spawn:'#ff848a',breach:'#ff282c',destroy:'#ff493c',recycle:'#42f7cd',clean:'#39ffb4',hit:'#fff9cf',reveal:'#ebbcff',
      payload:'#ff2f8a',slow:'#ff954c',phase:'#ff2358',trap:'#ffb949',shock:'#f32e53',storm:'#f855ff',boss:'#ff2251',bossDown:'#ff8b65',
      protect:'#45eabe',route:'#51ffcf',build:'#37eff8',upgrade:'#ffe16e',clone:'#ff5977',backup:'#6cffb6',deflect:'#a9ffff',turn:'#87d6fc'};
    const c=a.color||tint[kind];if(!c)return;
    const ease=1-f*f,r=(a.r||.64)*ease;
    if(['kill','destroy','bossDown','hit','recycle'].includes(kind)){
      const count=kind==='hit'?4:kind==='bossDown'?34:kind==='kill'?8:14;
      const size=count===4?.52:count>20?2.12:count>9?1.15:.79;
      for(let i=0;i<count;i++){
        const v=a.id*5+i,angle=v*2.4,k=(.34+nrand(v)*.64)*size,dx=k*ease*Math.cos(angle),dz=k*ease*Math.sin(angle);
        const h=y+Math.sin(t*PI)*(.21+size*nrand(v+1)*.764)-t*t*(y-.068);
        const w=(.061+nrand(v+29)*.067)*size*f;
        placeInst(i%3?this.parts:this.orb,x+dx,h,z+dz,w,w*1.66,w,fromAngle(t*8,angle,t*5),i%2?c:'#ffa480',.98);
      }
      this.ring(x,.132,z,r*size,c,f,.142);
      this.dot(x,y,z,.219*f*size,c,f);
    }else{
      this.ring(x,.173,z,r,c,f);
      if(['build','upgrade','clean','backup','reveal','spawn','turn','clone','deflect'].includes(kind)){
        this.ring(x,.139+1.1*t,z,.42+.18*ease,c,f);
      }else{
        this.ring(x,.16,z,r,c,f,0,0,true);
        this.ring(x,.19,z,r*.76,c,f*.77);
      }
      if(kind==='protect'||kind==='phase'||kind==='shock'||kind==='boss'){
        placeInst(this.field,x,.167,z,r,r*.61,r,one,c,f);
      }
      if(kind==='pulse'||kind==='echo'||kind==='upgrade'||kind==='protect'||kind==='boss'||kind==='route'||kind==='payload'){
        for(let i=0;i<10;i++){
          const angle=i*.628+ease;this.dot(x+r*.81*Math.cos(angle),.26+Math.sin(t*PI)*(.12+.59*nrand(i)),z+r*.81*Math.sin(angle),.059*f,c,.84);
        }
      }
    }
  }
}
export class Area{
  constructor(world){
    const m=new T.ShaderMaterial({
      uniforms:{angle:{value:0},arc:{value:0},tint:{value:new T.Color()},clock:{value:0}},
      transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,
      vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;uniform float angle,arc,clock;uniform vec3 tint;
       void main(){float r=length(p);
         float a=atan(p.x,-p.y)-angle;
         float d=acos(clamp(cos(a),-1.,1.));float cap=arc*.5;
         if(r>1.||d>cap)discard;
         float aa=max(.003,fwidth(r));
         float border=1.-smoothstep(.004,.006+2.*aa,1.-r);
         float sides=(arc>6.27)?0.:(1.-smoothstep(.002,.013,abs(d-cap)*r));
         float scan=.032*smoothstep(.78,.99,fract(r*3.-clock));
         float line=1.-smoothstep(.003,.02,r*d);
         gl_FragColor=vec4(tint,.088+scan+.65*max(sides,border)+.21*line*step(arc,6.27));
         #include <colorspace_fragment>
       }`
    });
    m.userData.owned=true;
    this.plane=new T.Mesh(new T.PlaneGeometry(2,2),m);this.plane.rotation.x=-PI/2;
    this.plane.renderOrder=8;world.add(this.plane);
  }
  set(o,time){
    const s=this.plane,stats=o?.s??o?.d;s.visible=!!o&&!!stats?.range;
    if(!s.visible)return;
    const {x,z,type}=o,r=stats.range;
    s.scale.set(r,r,1);s.position.set(x,.227,z);
    const u=s.material.uniforms;
    u.angle.value=o.angle||0;u.arc.value=(stats.arc||360)*PI/180;u.clock.value=time;
    u.tint.value.set(CARDS[type]?.color||FOES[type]?.color||'#78cdff');
  }
}
export class Actors{
  constructor(world){
    this.container=group(world);this.models=new Map();this.ghostID='';this.ghost=null;
  }
  remove(id,r){
    this.models.delete(id);this.container.remove(r.pivot);clear(r.pivot);
  }
  // 退场也以发生时刻采样。拆开机械部件而非整件模型瞬间消失，拦截解体、回收和穿入核心分别处理。
  depart(game,a,time,current){
    const o=a.exit,t=clamp((time-a.born)/a.duration,0,1);
    if(t>=1)return;
    const id='retire'+a.id,boss=o.d?.boss,restore=a.kind==='recycle',escape=a.kind==='breach';
    current.add(id);
    let r=this.models.get(id);
    if(!r){
      r=o.d?enemyModel(o.type):towerModel(o.type,o.branch);
      r.pivot=group(this.container,a.x,0,a.z);r.pivot.add(r.root);
      this.models.set(id,r);
      if(o.d)animateEnemy(r,o,a.born,o.covered);
      else{
        if(['gate','seal','wall'].includes(o.type))r.body.rotation.y=game.map.adj[o.k].some(k=>Math.abs(o.k-k)===32)?0:PI/2;
        animateTower(r,o,a.born);
      }
      r.joints=[];
      r.body.traverse(m=>{
        if(m.isSprite)m.visible=false;
        if(!m.isMesh)return;
        const n=r.joints.length+a.id*1.313,sign=nrand(n)>.5?1:-1;
        const axis=new V(nrand(n+1)-.5,sign*.6,nrand(n+2)-.5).normalize();
        r.joints.push({m,axis,p:m.position.clone(),q:m.quaternion.clone(),s:m.scale.clone(),
          arc:1+nrand(n+6)*2.7,w:(.33+nrand(n+7)*.66)*(boss?1.33:.71),angle:n*2.41,h:.2+.54*nrand(n+11)});
      });
      r.base=o.d?(o.fly?1.36:game.map.tiles.get(tileOf(o))?.kind==='node'?.16:.064):o.node?.214:game.map.tiles.get(o.k).kind==='pad'?.32:.045;
    }
    r.root.position.y=r.base*(escape?1-t:1);
    const f=escape||restore?t:Math.min(1,t*1.23),w=1-(1-f)**2;
    r.root.rotation.y=escape?w*4:restore?w*2:0;
    r.root.scale.setScalar(sizeOf(o)*(escape?1-w:1));
    for(const {m,axis,p,q,s,arc,angle,h,w:amp} of r.joints){
      m.quaternion.copy(q);m.position.copy(p);m.scale.copy(s);
      if(escape)continue;
      if(restore){
        m.position.y+=w*h*1.8;m.scale.multiplyScalar(1-f*f);
      }else{
        m.rotateOnAxis(axis,f*arc);
        m.position.x+=amp*Math.cos(angle)*w;m.position.z+=amp*Math.sin(angle)*w;
        m.position.y+=4*h*f*(1-f)-Math.max(0,p.y)*f*f;
        m.scale.multiplyScalar(1-Math.pow(f,1.06));
      }
      m.visible=m.visible&&f<.98;
    }
  }
  populate(game,ui,time){
    const current=new Set();
    for(const o of [...game.towers,...game.enemies]){
      if(o.dead)continue;
      const unit=!!o.d;current.add(o.id);
      let r=this.models.get(o.id);
      if(r&&!unit&&r.branch!==o.branch){this.remove(o.id,r);r=null}
      if(!r){
        r=unit?enemyModel(o.type):towerModel(o.type,o.branch);
        r.pivot=group(this.container);
        r.pivot.add(r.root);this.models.set(o.id,r);
        r.shade=contact(r.pivot,0,.034,0,unit?o.d.boss?1.7:o.fly?.77:.96:1.34,unit?.81:1.34,o.fly?.45:.68);
      }
      let x=o.x,z=o.z;
      if(unit){
        if(!o.fly&&!o.d.boss){
          // 同一条链路内，前后目标靠拢时逐渐分列。用当前间距采样，换格或跳帧时不重排编号。
          const dx=Math.cos(o.yaw),dz=-Math.sin(o.yaw);
          let close=0;
          for(const e of game.enemies){
            if(e===o||e.dead||e.fly)continue;
            const k=1-dist2(e,o)/(e.d.boss?1.58:.8);
            if(k>close)close=k;
          }
          const sign=o.id%2?1:-1,spread=close*close*(3-2*close);
          const offset=sign*((o.type==='flood'?.042:.074)+spread*(.17+.037*Math.cos(o.id*1.17)));
          x+=offset*dx;z+=offset*dz;
        }
        const y=o.fly?1.36:.064+(game.map.tiles.get(tileOf(o))?.kind==='node'?.096:0);
        r.root.position.y=y;r.shade.position.y=o.fly?.102:y+.007;
        animateEnemy(r,o,time,hidden(o));
      }else{
        const tile=game.map.tiles.get(o.k),y=o.node?.214:tile.kind==='pad'?.32:.045;
        r.root.position.y=y;r.shade.position.y=y+.005;
        if(o.type==='gate'||o.type==='seal'||o.type==='wall'){
          r.body.rotation.y=game.map.adj[o.k].some(k=>Math.abs(o.k-k)===32)?0:PI/2;
        }
        if(ui.preview?.type==='turn'&&ui.preview.there===o)animateTower(r,{...o,yaw:ui.angle},time);
        else animateTower(r,o,time);
      }
      r.pivot.position.set(x,0,z);
      const entry=clamp(o.age/.29,0,1);
      const value=sizeOf(o);
      r.root.scale.setScalar(value*(.58+.42*entry));r.root.rotation.y=(1-entry)**2*(unit?.61:1.92);
      if(!unit)r.root.position.y+=(1-entry)**2*.67;
      tint(r,o.flash>.58?'hit':o.type==='shade'&&hidden(o)?'cloak':'normal');
    }
    for(const a of game.fx)if(a.exit)this.depart(game,a,time,current);
    for(const [id,r] of this.models)if(!current.has(id))this.remove(id,r);
    const p=ui.preview,g=p?.ghost;
    const id=g&&p.type!=='turn'?g.type:'';
    if(id!==this.ghostID){
      if(this.ghost){this.container.remove(this.ghost.root);clear(this.ghost.root);this.ghost=null}
      if(id){this.ghost=towerModel(id);this.container.add(this.ghost.root)}
      this.ghostID=id;
    }
    if(this.ghost&&g){
      const r=this.ghost;
      r.root.position.set(g.x,deckY(p.tile)+.139,g.z);animateTower(r,g,time);
      r.root.traverse(n=>{if(n.isMesh&&n.geometry.attributes.color){n.material=p.ok?ghostMaterial:ghostBad;n.castShadow=false;n.receiveShadow=false}else if(n.isSprite||n.isMesh)n.visible=false});
    }
  }
}

