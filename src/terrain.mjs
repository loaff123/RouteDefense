import * as T from '../vendor/three.module.min.js';
import {part,group,halo,contact,glow,randomSequence,texture,V,PI,TAU,INK,STEEL,DEEP,WHITE,CERAMIC,ICE,BLUE,SUN} from './forge.mjs';
import {facilities} from './perimeter.mjs';
import {key,X,Z,colors,clamp} from './net.mjs';

const C=glow,L=C('#54fdee'),L2=C('#6fb4ff'),AMBER=C('#ffb149'),navy='#112443';
const sides=[-1,1];
export const theme=[
  {fog:'#061633',abyss:'#061835',base:'#192e4c',floor:'#405979',edge:'#45718a',shade:'#14233f',pipe:'#2e6db7',led:'#29e8e6',line:'#219db9',wire:'#236395',far:'#142d51'},
  {fog:'#100e30',abyss:'#100d2e',base:'#292946',floor:'#4a527c',edge:'#756da4',shade:'#1d1a3f',pipe:'#7552ae',led:'#b183ff',line:'#8256ca',wire:'#64559f',far:'#2d2653'},
  {fog:'#171329',abyss:'#1b1021',base:'#392b39',floor:'#575365',edge:'#9d715a',shade:'#231d30',pipe:'#ab6334',led:'#ff8734',line:'#c27144',wire:'#89504a',far:'#3b2b42'}
];
export function deckY(tile){
  return !tile?.road?tile?.kind==='pad'?.29:-.16:tile.kind==='node'?.079:.005;
}
function shaderPlane(parent,width,depth,y,material,x=0,z=0){
  const g=new T.PlaneGeometry(width,depth);
  g.rotateX(-PI/2);const m=new T.Mesh(g,material);m.position.set(x,y,z);parent.add(m);
  material.userData.owned=true;return m;
}
function traceFlow(parent,rays,opacity=.85){
  const p=[],data=[],colors=[];
  for(const l of rays){
    const [x,y,z,dx,dz,w,speed,offset,color]=l,len=Math.hypot(dx,dz);
    const u=-dz*w/len,v=dx*w/len,cc=new T.Color(color);
    for(const [i,j] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]){
      p.push(x+dx*i+u*j,y,z+dz*i+v*j);
      data.push(i,j,speed,offset);colors.push(cc.r,cc.g,cc.b);
    }
  }
  const g=new T.BufferGeometry();
  for(const [k,v,n] of [['position',p,3],['aFlow',data,4],['aColor',colors,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));
  const m=new T.ShaderMaterial({
    uniforms:{time:{value:0},alpha:{value:opacity}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`attribute vec4 aFlow;attribute vec3 aColor;varying vec4 v;varying vec3 c;
      void main(){v=aFlow;c=aColor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;uniform float alpha;varying vec4 v;varying vec3 c;
      void main(){
        float k=fract(v.x-time*v.z+v.w);
        float z=1.-smoothstep(.04,1.,abs(v.y));
        float a=smoothstep(.78,.99,k)*step(k,.995);
        float a2=pow(k,42.);
        float edge=smoothstep(0.,.055,v.x)*smoothstep(0.,.055,1.-v.x);
        gl_FragColor=vec4(c*(.3+1.8*a+1.4*a2),(.21+.8*a)*alpha*z*edge);
        #include <colorspace_fragment>
      }`
  });
  m.userData.owned=true;
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;parent.add(mesh);return m.uniforms.time;
}
function underground(parent,map,rng,th,hero=false){
  const palette=new T.Color(th.line);
  const mat=new T.ShaderMaterial({
    uniforms:{dark:{value:new T.Color(th.abyss)},base:{value:palette},time:{value:0}},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;uniform vec3 dark;uniform vec3 base;uniform float time;
    void main(){
      vec2 u=p.xz;
      vec2 cell=abs(fract(u*.64)-.5)/fwidth(u*.64);
      float grid=1.-min(min(cell.x,cell.y),1.);
      float halo=exp(-.008*dot(u,u));
      float rings=1.-smoothstep(0.,.06,abs(mod(length(u)-time*.61,8.)-4.));
      vec3 c=dark+base*(.028+.087*halo+.085*grid+.03*rings);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  shaderPlane(parent,160,160,-8.2,mat);
  const rays=[],anim=[mat.uniforms.time];
  // 远端集群，低亮度的阶梯建筑、灯带与光纤干线
  part(parent,null,b=>{
    for(let i=0;i<326;i++){
      const x=(rng()-.5)*46,z=(rng()-.39)*41;
      const near=Math.abs(x)<map.w*.54&&Math.abs(z)<map.h*.58;
      if(near&&!hero&&rng()<.7)continue;
      const top=near?-6+rng()*2.6:-6.8+rng()*5.83;
      const w=.46+1.56*rng(),d=.62+1.67*rng();
      b.box(th.shade,x,(top-8.2)*.5,z,w,top+8.25,d)
        .box(th.far,x,top,z,w*1.05,.16,d*1.04)
        .box(th.base,x,top+.106,z,w*.84,.07,d*.86)
        .box(C(th.wire),x,top-.187,z,w*1.014,.033,d*1.018);
      if(rng()<.53){
        for(let k=-1;k<=1;k++)b.box(th.shade,x,top+.157,z+k*d*.18,w*.69,.047,d*.092);
        if(top>-5)for(let k=0;k<4;k++)b.box(k===2?C(th.wire):th.far,x,top-.42-k*.255,z+d*.5,w*.68,.056,.016);
      }else{
        const h=.36+rng()*.94;
        b.box(th.shade,x,top+h*.5,z,w*.73,h,d*.68)
          .box(th.far,x,top+h,z,w*.76,.08,d*.7)
          .box(C(th.wire),x-w*.246,top+h*.5,z+d*.348,.049,h*.86,.018);
      }
    }
    for(let i=0;i<110;i++){
      const x=Math.round((rng()-.5)*38),z=Math.round((rng()-.36)*35),l=2+rng()*12,y=-7+rng()*2.15;
      const a=rng()>.62,dx=a?0:l,dz=a?l:0;
      b.box(th.far,x+dx/2,y,z+dz/2,dx+.057,.033,dz+.057);
      rays.push([x,y+.028,z,dx,dz,.038,.12+rng()*.46,rng(),rng()>.5?th.line:th.wire]);
    }
    for(let i=0;i<40;i++){
      const x=(rng()-.5)*34,z=(rng()-.3)*34;
      b.box(C(th.wire),x,-6,z,.027,3.85,.027);
    }
  },0,0,0,false);
  anim.push(traceFlow(parent,rays,.81));
  const stars=[],randoms=[];
  for(let i=0;i<920;i++){stars.push((rng()-.5)*42,-8+rng()*8,(rng()-.42)*36);randoms.push(rng())}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(stars,3));geo.setAttribute('seed',new T.Float32BufferAttribute(randoms,1));
  const starMat=new T.ShaderMaterial({
    uniforms:{time:{value:0},light:{value:new T.Color(th.led)}},
    vertexShader:`attribute float seed;uniform float time;varying float opacity;
      void main(){
        vec3 v=position;v.y=-8.+mod(v.y+time*(.18+seed*.56),8.);
        opacity=.55*sin(3.14159*(1.+v.y/8.))*(.45+seed);
        gl_PointSize=1.+seed*2.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`uniform vec3 light;varying float opacity;
      void main(){gl_FragColor=vec4(light,opacity);
      #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
  starMat.userData.owned=true;parent.add(new T.Points(geo,starMat));anim.push(starMat.uniforms.time);
  return anim;
}
function road(b,t,map,th){
  const {k,old}=t;
  const main=old?'#634739':th.floor;
  b.box(th.shade,0,-.29,0,1,.47,1)
    .box(main,0,-.082,0,.997,.164,.997,.021);
  for(let i=0;i<4;i++){
    const rot=i*PI/2,dx=Math.round(Math.sin(rot)),dz=Math.round(Math.cos(rot));
    if(!map.adj[k].includes(k+dx+32*dz)){
      b.box(DEEP,dx*.472,.006,dz*.472,1,.029,.067,0,0,rot)
        .box(old?AMBER:th.edge,dx*.464,.025,dz*.464,.878,.012,.034,0,0,rot)
        .box(old?'#fb9845':C(th.wire),dx*.439,.019,dz*.439,.227,.027,.016,0,0,rot);
      if(!old)for(const s of sides)b.box('#94afc0',dx*.394+s*dz*.414,.008,dz*.394-s*dx*.414,.055,.023,.051);
    }else{
      for(const s of sides)b.box(th.base,dx*.44+s*dz*.317,.004,dz*.44-s*dx*.317,.108,.005,.012,0,0,rot);
    }
  }
  if(old){
    const horizontal=map.adj[k].includes(k+1)||map.adj[k].includes(k-1);
    const a=horizontal?0:PI/2;
    for(let j=-2;j<=2;j++)b.box(j%2===0?'#d68d38':'#e7a543',horizontal?j*.157:0,.018,horizontal?0:j*.157,.068,.022,.571,0,0,a+.392);
  }
  if(t.kind==='node'){
    b.drum(INK,0,.04,0,.518,.094,.54,8,0,PI/8)
      .drum(C('#29edb8'),0,.091,0,.485,.039,.48,8,0,PI/8)
      .drum('#104154',0,.127,0,.431,.053,.438,8,0,PI/8)
      .box(C('#4dffba'),0,.168,0,.446,.038,.446,.017,0,PI/4)
      .box('#0f6469',0,.194,0,.296,.026,.296,.018,0,PI/4)
      .box(C('#5dffcd'),0,.214,0,.134,.015,.134,.008,0,PI/4);
    for(const s of sides)for(const u of sides)b.box('#62b59e',s*.4,.078,u*.4,.105,.086,.105,.02);
  }
}
function pad(b,th){
  b.box(INK,0,-.12,0,.986,.57,.986,.141)
    .box(STEEL,0,.143,0,.952,.13,.952,.14)
    .box(C('#5496c9'),0,.207,0,.902,.025,.902,.139)
    .box('#6285aa',0,.246,0,.915,.085,.915,.127)
    .box('#335577',0,.288,0,.796,.023,.796,.123);
  for(const s of sides)for(const a of sides){
    b.box('#accfea',s*.308,.308,a*.251,.034,.017,.128)
     .box('#accfea',s*.261,.308,a*.305,.143,.017,.034);
  }
  b.box(C('#b2dbf8'),0,.313,0,.348,.012,.086)
    .box(C('#b2dbf8'),0,.314,0,.086,.012,.348);
}
function server(b,th,h,kind){
  b.box(th.base,0,-.275,0,.963,.47,.972,.064)
    .box(DEEP,0,-.04,0,.868,.074,.888,.052);
  for(const s of sides){
    const x=.207*s;
    b.box(INK,x,h*.47,0,.379,h,.674,.036)
      .box(th.edge,x,h+.013,0,.38,.067,.67,.037)
      .box(th.base,x,h+.053,0,.315,.047,.606,.035);
    for(let i=-2;i<=2;i++){
      b.box(DEEP,x,h+.08,i*.084,.233,.023,.044);
      if(i===2)b.box(C(th.line),x-.095,h+.094,i*.084,.054,.011,.041);
    }
    for(let i=0;i<h*6;i++){
      b.box(STEEL,x,h-.105-i*.141,.338,.277,.074,.016);
      b.box(i===kind?L:C(th.line),x+.065,h-.105-i*.141,.352,.11,.037,.014);
    }
  }
}
function dish(b,th){
  b.drum(th.base,0,.163,0,.257,.39,.37,10)
    .drum(C(th.line),0,.342,0,.244,.036,.251,10)
    .pin(STEEL,[0,.27,0],[0,.638,0],.077);
  const angle=.84;
  b.drum(STEEL,0,.67,0,.437,.17,.157,16,angle)
    .drum('#73709f',0,.737,.081,.415,.042,.429,16,angle)
    .ring(C(th.led),0,.744,.093,.409,.019,angle);
  for(const s of sides)b.pin(DEEP,[s*.35,.733,.097],[0,.957,.359],.014);
  const normal=[0,Math.cos(angle),Math.sin(angle)];
  const point=(r,a)=>[r*Math.sin(a),.738+normal[1]*.026-r*Math.sin(angle)*Math.cos(a),.081+normal[2]*.026+r*Math.cos(angle)*Math.cos(a)];
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    b.pin(j%2?th.edge:th.base,point(.085,a),point(.371,a),.0065);
  }
  for(const r of [.106,.278])b.ring(r<.2?DEEP:th.edge,0,.738+normal[1]*.027,.081+normal[2]*.027,r,.008,angle);
  b.pin(DEEP,[0,.738,.081],point(0,0),.092,.069);
  b.pin(DEEP,[0,.735,.081],[0,1.002,.402],.029).gem(C(th.led),0,1.006,.411,.041);
}
function cell(b,th,h){
  b.drum(INK,0,h*.481,0,.362,h,.383,12)
   .drum(th.base,0,h,0,.355,.085,.374,12)
   .drum(STEEL,0,h+.045,0,.246,.049,.249,10);
  for(const s of sides){
    b.ring(C(th.line),0,h*(s<0?.16:.82),0,.365,.027,0,0,0,12)
     .box(th.pipe,s*.352,h*.536,0,.062,h*.962,.108,.017);
  }
  for(let i=-1;i<=1;i++)b.box(th.shade,0,h+.081,i*.081,.342,.02,.048);
}

function entry(world,t,map){
  const c=colors[t.id],k=map.adj[t.k][0],angle=Math.atan2(X(k)-t.x,Z(k)-t.z);
  const root=group(world,t.x,0,t.z);root.rotation.y=angle;
  part(root,'entry-'+t.id,b=>{
    b.box(INK,0,.041,0,1.19,.146,.86,.082)
      .box(INK,0,.113,0,.817,.017,.806).box(C(c),0,.131,.326,.811,.018,.113);
    for(const s of sides){
      b.box(navy,.497*s,.56,0,.22,1.04,.618,.065)
       .box(STEEL,.536*s,.696,0,.142,.79,.648,.041)
       .box(C(c),.399*s,.564,.187,.044,.858,.083)
       .box(INK,.5*s,.33,.315,.201,.318,.084,.02)
       .box(C(c),.5*s,.33,.368,.104,.175,.016);
    }
    b.box(INK,0,1.057,0,1.313,.268,.696,.055)
     .box(C(c),0,1.064,.356,.981,.065,.026)
     .box(STEEL,0,1.215,0,1.148,.081,.602,.043);
    for(let i=-3;i<=3;i++)b.box(i%2?INK:C(c),i*.13,1.264,0,.065,.016,.342);
    for(let i=0;i<5;i++)b.box(C(c),0,.166+.168*i,.031,.832,.038,.036);
  });
  const glow=halo(root,0,.46,.212,c,1.87,.69);
  return time=>{glow.material.opacity=.37+.11*Math.sin(time*4.35)};
}
function core(world,t){
  const c=colors[t.id];
  const root=group(world,t.x,0,t.z);
  part(root,'exit-'+t.id,b=>{
    b.drum(INK,0,.127,0,.651,.267,.699,8,0,PI/8)
      .drum(C(c),0,.279,0,.582,.09,.611,8,0,PI/8)
      .drum('#2a5a86',0,.362,0,.519,.14,.615,8,0,PI/8)
      .drum(INK,0,.439,0,.42,.039,.449)
      .ring(L,0,.477,0,.319,.027);
    for(let i=0;i<4;i++){
      const a=(i+.5)*PI/2,x=Math.sin(a),z=Math.cos(a);
      b.box(STEEL,x*.529,.402,z*.529,.29,.601,.249,.061,.155,a)
        .box(CERAMIC,x*.565,.648,z*.565,.27,.236,.247,.036,.155,a)
        .box(C(c),x*.564,.784,z*.564,.189,.029,.128,.018,.155,a);
    }
  });
  const gem=part(root,'central-crystal',b=>{
    b.gem(C('#27c8eb'),0,0,0,.388,.598,.388)
      .gem(C('#d1ffff'),0,0,0,.217,.673,.217);
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      for(const s of sides)b.pin(C('#a6fffb'),[0,s*.606,0],[.386*Math.sin(a),0,.386*Math.cos(a)],.017);
    }
    b.ring(C('#86ffff'),0,0,0,.464,.018,0,0,0,4);
  },0,1,0);
  const glow=halo(root,0,1,0,c,2.19,.66);
  return time=>{gem.rotation.y=time*.98;gem.position.y=.99+Math.sin(time*2.65)*.088;glow.material.opacity=.62+.138*Math.sin(time*3)};
}
function unused(t,map){
  const {x,z}=t;
  if(t.kind!=='block')return false;
  if(map.index===0)return (z<4&&(x===0||x===16))||(z===10&&(x<6||x>10))||z<1&&(x<2||x>14);
  if(map.index===1)return z===5||z>=9&&(x>6&&x<12)||z>7&&(x===0||x===18)||z<1&&(x<1||x>17);
  return x>=6&&x<=10&&z>=4&&z<=7||z===11&&(x<3||x>13||x>=7&&x<=9)||z<2&&(x<3||x>13)||x===0&&z>4||x===16&&z<4;
}
function chassis(world,map,th,rng,anim){
  const {w,h,index}=map;
  const isSurface=(x,z)=>{
    if(x<0||x>=w||z<0||z>=h)return false;
    return !unused(map.tiles.get(key(x,z)),map);
  };
  part(world,null,b=>{
    for(const t of map.tiles.values()){
      const {x,z}=t;if(unused(t,map))continue;
      b.at(x,0,z);
      const height=1.27+rng()*.936;
      b.box(th.shade,0,-height*.5-.16,0,.986,height,.986)
        .box(th.base,0,-.695,0,.98,.115,.98);
      if(t.road)road(b,t,map,th);
      else if(t.kind==='pad')pad(b,th);
      else{
        const seed=rng();
        const edge=x<2||z<1||x>=w-2;
        if(index===0&&(seed>.65||edge&&seed>.23))server(b,th,edge?.52+seed*.6:.29+seed*.338,Math.floor(seed*4));
        else if(index===1&&seed>.54&&edge)dish(b,th);
        else if(index===2&&seed>.59)cell(b,th,(edge?.79:.29)+seed*.31);
        else{
          b.box(th.base,0,-.192,0,.962,.34,.962,.065)
            .box(th.shade,0,-.017,0,.728,.048,.692,.041);
          if(seed>.46){
            for(let i=-2;i<=2;i++)b.box(i===0?th.edge:th.base,i*.118,.03,0,.071,.037,.515);
          }else if(seed<.23){
            b.box(DEEP,0,.024,0,.59,.132,.589,.058).box(th.base,0,.094,0,.457,.033,.457,.04);
            for(const s of sides)b.box(C(th.wire),s*.169,.121,-.084,.026,.013,.21);
          }else{
            for(let i=-1;i<=1;i++)b.box(i!==0?th.pipe:th.edge,0,-.012,i*.126,.947,.096,.078,.013);
          }
        }
      }
      for(let j=0;j<4;j++){
        const a=j*PI/2,dx=Math.round(Math.sin(a)),dz=Math.round(Math.cos(a));
        if(isSurface(x+dx,z+dz))continue;
        b.box(th.base,dx*.487,-.486,dz*.487,.946,.908,.148,.049,0,a)
          .box(th.edge,dx*.562,-.223,dz*.562,.974,.111,.138,0,0,a)
          .box(C(th.line),dx*.583,-.378,dz*.583,.722,.058,.052,0,0,a)
          .box(th.shade,dx*.44,-1.125,dz*.44,.806,.35,.137,.026,0,a);
        if((x+z)%2===0){
          for(const s of sides){
            b.box(STEEL,dx*.547+s*dz*.335,-.72,dz*.547-s*dx*.335,.103,.521,.092,0,0,a);
            if((x+z)%4===0)b.box(C(th.line),dx*.397+s*dz*.198,-2.36,dz*.397-s*dx*.198,.037,2.657,.037);
          }
        }
      }
    }
  });
  for(const t of map.entries)anim.push(entry(world,t,map));
  for(const t of map.exits)anim.push(core(world,t));
  for(const t of map.nodes){
    const rim=part(world,'node-dial',b=>{
      for(let i=0;i<4;i++){
        const a=i*PI/2;
        b.box(C('#94ffdb'),.446*Math.sin(a),0,.446*Math.cos(a),.144,.026,.051,0,0,a);
      }
    },t.x,.176,t.z,false);
    const gl=halo(world,t.x,.227,t.z,'#36fcb7',1.47,.48);
    anim.push((time,game)=>{
      gl.visible=rim.visible=!game?.net.closed.has(t.k);
      rim.rotation.y=time*1.12;gl.material.opacity=.31+.126*Math.sin(time*4.51);
    });
  }
}
function publicRiver(world,th,clocks){
  const rays=[];
  for(let i=-21;i<=21;i++){
    const y=-.685+.076*Math.sin(i*.874),z=5+i*.031,dir=i%5===0?-1:1;
    rays.push([9-dir*27,y,z,dir*54,0,.034,((23+i)%7)*.058+.147,i*.261,i%5===0?'#67aeff':i%4===1?'#e1bfff':'#a065ff']);
  }
  clocks.push(traceFlow(world,rays,1.1));
  part(world,null,b=>{
    for(const z of [4.336,5.664]){
      b.box('#301c50',9,-.951,z,58,.184,.086)
        .box(C(th.line),9,-.821,z,58,.035,.027);
    }
    for(const x of [4,14])for(const z of [4.326,5.674]){
      for(const s of sides){
        b.box(th.edge,x+s*.486,.145,z,.104,.629,.254,.035)
          .box(C(th.led),x+s*.486,.451,z,.117,.035,.184);
        b.pin(th.pipe,[x+s*.499,.295,z],[x+s*.499,.295,5],.042);
      }
    }
  });
}
function reactor(world,th,anim){
  const root=group(world,8,0,5.5);
  part(root,null,b=>{
    b.drum('#120f1c',0,-1.624,0,1.978,.295,1.947,28)
      .ring(th.pipe,0,-1.341,0,1.813,.109,0,0,0,32)
      .ring(C(th.led),0,-1.401,0,1.534,.028,0,0,0,32)
      .ring(th.base,0,-1.314,0,1.097,.179,0,0,0,32)
      .ring(C(th.line),0,-1.185,0,1.167,.042,0,0,0,32);
    for(const s of sides){
      b.box(INK,0,-.396,1.896*s,4.982,.612,.25)
        .box(th.base,2.367*s,-.637,0,.274,1.087,3.915)
        .box(C(th.line),2.293*s,-.063,0,.036,.038,3.323);
      for(let i=-8;i<=8;i++)b.box(i%2?th.pipe:SUN,i*.25,-.082,1.896*s,.123,.034,.224,0,.44);
      for(const z of sides)b.box(th.edge,2.277*s,-.181,z*1.744,.352,.655,.329,.038)
        .drum(AMBER,2.277*s,.241,z*1.744,.112,.236,.106,8);
    }
  });
  const rotor=part(root,null,b=>{
    for(let j=0;j<16;j++){
      const a=j*TAU/16;
      b.box(th.edge,Math.sin(a)*.696,0,Math.cos(a)*.696,.189,.067,.822,0,0,a+.51,-.29)
        .box(C(th.line),Math.sin(a)*1.63,.027,Math.cos(a)*1.63,.116,.033,.135,0,0,a);
    }
    b.drum(th.base,0,.06,0,.324,.176,.493,12)
      .drum(C(th.led),0,.156,0,.185,.031,.185,12);
  },0,-1.285,0);
  const gl=halo(root,0,-.97,0,'#ff7128',4.9,.622);
  anim.push(t=>{rotor.rotation.y=-t*.89;gl.material.opacity=.5+.091*Math.cos(t*2)});
}

function suburbs(world,map,th,rng,anim,clocks){
  const {w,h,index}=map,rays=[];
  // 板外主干与城市天际线。让近场轮廓在不规则深井边缘分离出来。
  part(world,null,b=>{
    for(const s of sides){
      const x=s<0?-2.318:w+1.316;
      for(let i=0;i<3;i++){
        b.pin(th.base,[x+s*.242*i,-1.23,-7],[x+s*.242*i,-1.23,h+7],.114)
          .pin(th.pipe,[x+s*.242*i,-1.169,-7],[x+s*.242*i,-1.169,h+7],.068);
        rays.push([x+s*.242*i,-1.072,-7,0,h+14,.044,.18+.044*i,i*.31,th.led]);
      }
      for(let i=0;i<7;i++){
        const z=i*2.87-3;
        b.box(th.shade,x+s*.246,-1.252,z,1.088,.482,.313,.054)
          .box(th.edge,x+s*.246,-1.003,z,.843,.084,.317,.022)
          .box(C(th.line),x+s*.246,-.952,z,.663,.027,.063);
      }
      for(let i=0;i<5;i++){
        const z=2.987*i-.585,x1=x+s*(2.21+(i%2)*.63);
        if(index===1&&i===2)continue;
        b.at(x1,-2.21,z);
        b.box(th.shade,0,-1.758,0,2.46,3.532,2.435,.206)
          .box(th.base,0,-.184,0,2.673,.389,2.646,.182)
          .box(C(th.wire),0,-.478,0,2.49,.066,2.48);
        if(index===0){
          for(const sign of sides)for(const d of sides){
            b.at(x1+.541*sign,-2.21,z+d*.546);server(b,th,.69+rng()*1.522,2);
          }
        }else if(index===2){
          for(let j=0;j<4;j++)b.drum(j===3?th.pipe:th.base,0,j*.337,0,1.066,.243,1.107,12)
            .drum(C(th.wire),0,j*.338+.136,0,1.004,.048,1.007,12);
          b.drum(INK,0,1.214,0,.856,.151,.934,12);
          for(let j=0;j<12;j++){
            const a=j*PI/6;
            b.box(j%2?th.edge:th.pipe,1.066*Math.sin(a),.608,1.066*Math.cos(a),.114,1.218,.119,.016,0,a);
          }
        }else{
          b.drum(th.base,0,.387,0,.92,.727,1.114,12).ring(C(th.line),0,.713,0,.938,.052)
            .drum(th.pipe,0,1.127,0,.496,.81,.734,12);
        }
        b.at();
      }
    }
    for(const z of [-2.08,h+1.91])for(let j=0;j<4;j++){
      b.box(th.base,w*.5,-2.29,z+.211*j,w+5,.113,.084);
      rays.push([-2,-2.231,z+.211*j,w+4,0,.031,.26+j*.052,j*.29,th.line]);
    }
  },0,0,0,false);
  if(index===1)for(const s of sides)for(let i=0;i<5;i++){
    if(i===2)continue;
    const x=(s<0?-2.318:w+1.316)+s*(2.21+(i%2)*.63);
    const d=part(world,'remoteDish',b=>dish(b,th),x,-.832,2.987*i-.585,false);
    d.scale.setScalar(1.95);anim.push(t=>d.rotation.y=s*1.15+Math.sin(t*.52+i)*.57);
  }
  clocks.push(traceFlow(world,rays,.9));
}
export function createTerrain(scene,map){
  const parent=group(scene),th=theme[map.index],rng=randomSequence(5086+map.index*351),anim=[];
  scene.background=new T.Color(th.fog);
  const clocks=underground(parent,map,rng,th);
  const world=group(parent,-(map.w-1)*.5,0,-(map.h-1)*.5);
  suburbs(world,map,th,rng,anim,clocks);
  facilities(world,map,th,anim,clocks);
  if(map.index===1)publicRiver(world,th,clocks);
  if(map.index===2)reactor(world,th,anim);
  chassis(world,map,th,rng,anim);
  return {world,parent,update(time,g){for(const c of clocks)c.value=time;for(const f of anim)f(time,g)}};
}
export {underground,traceFlow};

