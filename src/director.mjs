import {key,clamp,lerp,X,Z} from './net.mjs';
import {HZ} from './game.mjs';
import {schedule} from './waves.mjs';
import {FOES,TOWERS} from './catalog.mjs';
import {demos} from './home.mjs';

const scripts=[
  {
    wave:7, cpu:248, intel:7,
    devices:[
      ['wall',5,7],['sand',5,8],['gun',11,3,-1.91,1],['sand',8,3,0,1],['gun',13,7,-2.82,2],
      ['medic',11,6,0,1],['wall',12,6,0,1],['sand',9,6,0,1],['gun',9,8,-2.43]
    ],
    preset:[['flood','A',4,7,.21],['worm','A',4,6,.33],['ransom','A',6,7,.37],
      ['worm','B',12,4,.62],['ransom','B',12,3,.13],['shell','B',12,2,.29],['flood','B',13,1,.56]],
    waves:{
      A:[[1.24,'worm'],[1.58,'ransom'],[2.14,'shell'],[3.34,'horse'],[4.14,'worm'],[5.37,'flood'],[6.92,'worm'],[7.62,'horse'],[9.5,'air'],[10.3,'ransom'],[11.4,'worm'],[13,'horse'],[14.51,'worm']],
      B:[[.18,'horse'],[1.39,'worm'],[2.6,'ransom'],[4.16,'flood'],[5.49,'shell'],[6.45,'worm'],[7.59,'air'],[8.32,'ransom'],[9.51,'horse'],[10.87,'worm'],[12.03,'flood'],[13.5,'ransom'],[14.8,'worm']]
    },
    tool:'gate',target:key(4,5),take:2.03,drop:3.45,confirm:5.91,
    captions:[
      [0,'双入口告警，办公网段正在承受冲击。'],
      [2.05,'拖动网闸，试算隔离西边界。'],
      [3.45,'虚线为新路。A 将多走 8 秒，与 B 汇流。'],
      [5.91,'西边界已隔离，办公网段的在途目标掉头。'],
      [9.13,'流量转入 DMZ 互联，贯穿火力沿路拦截。'],
      [12.6,'两路压力集中在东侧，修复进程维持防线。'],
      [14.55,'洪泛团已冲到西边界，孤立的网闸即将失守。'],
      [17.12,'网闸被击穿。A 恢复原路，9 秒内无法再次隔离。']
    ],
    cam:[[0,8,5,1,7,54],[1.4,8,5,1,7,54],[3.38,7.7,4.39,1.13,-4,55],
      [6.01,7.7,4.39,1.13,-4,55],[7.97,5.13,3.42,1.91,-12,49],
      [11.14,8.5,3.1,1.94,-6,46],[14.39,11.32,4.45,1.96,16,48],
      [16.34,5.6,4.36,1.52,2,50],[17.55,5.6,4.36,1.52,2,50],[20,8,5,1,7,54]]
  },
  {
    wave:10,cpu:271,intel:8,
    devices:[
      ['gate',14,5],['wall',14,7],['sand',13,6],['gun',15,8,-2.9,1],
      ['wall',4,6],['sand',5,4,0,1],['gun',3,6,2.91,1],['medic',5,6,0,1],
      ['gun',3,8,2.65,2],['gun',13,4,-2.19],['wall',2,7]
    ],
    preset:[['flood','B',14,2,.08],['worm','B',13,2,.51],['ransom','B',16,2,.02],
      ['horse','C',8,2,.4],['worm','C',7,2,.67],['ransom','C',5,2,.12],
      ['flood','A',4,5,.15],['worm','A',4,4,.42],['horse','A',4,3,.49],['shell','A',4,2,.22],['ransom','A',2,1,.87]],
    waves:{
      A:[[0,'worm'],[.64,'flood'],[1.57,'ransom'],[2.53,'shell'],[3.37,'worm'],[4.12,'air'],[5.33,'horse'],[6.24,'flood'],[6.91,'ransom'],[7.55,'horse'],[8.16,'worm'],[9.31,'flood'],[10.02,'ransom'],[11.28,'worm'],[12.51,'horse'],[13.31,'worm']],
      C:[[0,'shell'],[.7,'worm'],[1.38,'horse'],[2.09,'flood'],[3.15,'ransom'],[3.99,'worm'],[4.71,'air'],[5.61,'horse'],[6.71,'shell'],[7.49,'flood'],[8.51,'worm'],[9.03,'worm'],[10.63,'ransom'],[12.5,'horse']],
      B:[[0,'shell'],[.67,'flood'],[1.45,'worm'],[2.1,'ransom'],[2.96,'horse'],[3.75,'flood'],[4.73,'air'],[5.54,'shell'],[6.32,'worm'],[7.1,'ransom'],[7.84,'horse'],[8.55,'worm'],[10.43,'ransom'],[11.31,'flood'],[12.83,'worm']]
    },
    tool:'slow',target:key(4,3),take:5.94,drop:7.52,confirm:9.64,
    captions:[[0,'三路洪峰。汇聚节点已隔离，C、B 转向 X。'],[1.91,'洪泛团脱离主路，沿旧专线冲击网闸。'],
      [4.62,'网闸被攻破，旁路直通。C、B 重新指向 Y。'],[6.14,'拖动协议降级，支援 A 的专线隧道。'],
      [7.53,'检查范围与时间代价，避免压力重新集中。'],[9.64,'旧协议生效，地面目标减速，伪装的木马显形。'],
      [13.77,'沙箱在狭道连续爆破，为双核心争取时间。']],
    cam:[[0,9,5,1,-5,55],[.86,9,5,1,-5,55],[2.94,13.55,4.39,2.19,18,48],
      [4.97,13.55,4.39,2.19,18,48],[7.31,9.13,4.72,1.021,1,55],[9.79,9.13,4.72,1.021,1,55],
      [12.82,4.45,3.78,1.99,-18,47],[18,3.92,5.21,1.94,-9,52]]
  },
  {
    wave:16,cpu:315,intel:10,
    devices:[
      ['medic',5,5,0,1],['gun',2,4,1.41,2],['sand',5,3,0,1],['gun',3,5,2.71,1],
      ['wall',1,6,0,1],['sand',2,7],['gun',3,8,2.79,2],['wall',12,8],['gun',13,7,-2.33,1],
      ['sand',11,7,0,1],['gun',11,3,1.66,2],['medic',11,5],['gun',11,10,2.75]
    ],
    preset:[['shade','A',4,3,.08],['flood','A',2,3,.37],['ransom','A',1,3,.25],
      ['shell','B',6,2,.17],['worm','B',7,2,.21],['ransom','C',12,6,.12],['flood','C',12,7,.03],['horse','C',14,5,.68]],
    waves:{
      A:[[.1,'horse'],[.83,'worm'],[2.38,'ransom'],[3.86,'shell'],[5.13,'flood'],[6.26,'ransom'],[7.29,'horse'],[8.7,'worm'],[9.7,'air'],[10.9,'horse'],[12.8,'ransom'],[14.35,'worm']],
      B:[[0,'flood'],[.8,'worm'],[1.6,'air'],[3.2,'horse'],[4.5,'ransom'],[5.9,'shell'],[7.1,'worm'],[8.1,'horse'],[10,'ransom'],[11.4,'worm'],[13.11,'horse']],
      C:[[0,'shell'],[.99,'worm'],[2.26,'horse'],[3.32,'ransom'],[4.53,'flood'],[5.58,'worm'],[6.93,'air'],[8.18,'ransom'],[10.12,'worm'],[11.34,'horse']]
    },
    target:key(5,5),take:8.02,confirm:9.85,
    captions:[[0,'最终波。蛰影已提权，正在侵入西侧运维环。'],[3.06,'破坏阶段预警。红色路段即将锁死。'],
      [5.41,'西环中断。A 走老总线，B 切向安全联锁核心。'],[8.01,'选中修复进程，准备冗余切换。'],
      [9.85,'解除加密，护盾接手伤害，防线重新开火。'],[13.04,'守住狭道，等待运维环解锁。'],[15.41,'运维环恢复，双核心重新分担流量。']],
    cam:[[0,8,5.5,1,6,54],[1.07,8,5.5,1,6,54],[3.33,4.42,4.51,1.76,11,49],
      [5.51,4.42,4.51,1.76,11,49],[7.18,7.36,5.13,1.09,2,57],
      [9.43,4.49,4.41,1.78,-18,49],[12.01,3.14,4.29,2.08,-21,45],
      [14.45,2.8,5.34,1.80,-9,52],[16.94,6.88,5.4,1.20,6,55],[20,8,5.5,1,8,54]]
  }
];

export function setupScenario(g,index){
  const s=scripts[index];g.demo=true;g.wave=s.wave;
  g.current=schedule(g.map,g.wave);g.cpu=s.cpu;g.intel=s.intel;
  g.phase='battle';g.waveTime=0;g.queue=[];
  g.seen=new Set(Object.keys(FOES));
  for(const [type,x,z,angle=0,branch=0] of s.devices){
    const t=g.createTower(type,key(x,z),angle,branch);t.age=12;
    if(type==='gate')t.hp=254;
  }
  g.net=g.topology();g.paths.clear();
  for(const [type,entry,x,z,t] of s.preset){
    const e=g.spawn(type,entry,{k:key(x,z),t,quiet:true});e.age=2.6;
    if(type==='shade'){e.age=16.95;e.phase=1;e.hp=Math.round(e.max*.552);e.burst=1.79}
  }
  for(const [entry,q] of Object.entries(s.waves))for(const [t,type] of q)g.queue.push({t,type,entry});
  g.queue.sort((a,b)=>a.t-b.t);
  return s;
}
const at=(n,t)=>n===Math.round(HZ*t);
export function scenarioTick(g,index){
  g.step();
  const s=scripts[index];
  if(at(g.frame,s.confirm)){
    if(s.tool)g.execute(s.tool,s.target);
    else g.skill(g.at.get(s.target));
  }
}


// 镜头与指针都以演示时刻采样。指针真正落在当前窗口中卡片、地块或按钮的投影上。
const ease=t=>t*t*(3-2*t);
const ramp=(t,a,b)=>ease(clamp((t-a)/(b-a),0,1));
const tween=(a,b,s,arc=0)=>({x:lerp(a.x,b.x,s),y:lerp(a.y,b.y,s)-arc*Math.sin(Math.PI*s)});
function middle(selector,backup){
  const r=document.querySelector(selector)?.getBoundingClientRect();
  return r?.width?{x:r.x+r.width*.5,y:r.y+r.height*.5}:backup;
}
export class Director{
  constructor(index){
    Object.assign(this,demos[index]);
    this.index=index;this.s=scripts[index];this.t=0;this.part=1;
    this.click=Math.round(this.s.confirm*HZ)/HZ;
  }
  init(a){
    this.a=a;this.g=a.game;setupScenario(this.g,this.index);
    this.seek(0);
  }
  seek(t){
    const a=this.a,s=this.s,g=this.g;
    if(this.t<this.click-.1&&t>=this.click){
      this.seek(this.click-.1);a.render(true);
    }
    this.t=t;
    const f=Math.floor(t*HZ+1e-6);
    while(g.frame<f&&!g.over)scenarioTick(g,this.index);
    const captions=s.captions;
    const n=captions.findLastIndex(line=>t>=line[0]);this.part=n+1;this.caption=captions[n][1];
    const j=Math.min(s.cam.length-2,s.cam.findLastIndex(k=>t>=k[0]));
    const first=s.cam[j],second=s.cam[j+1];
    const v=a.theater.view;
    v.pose(...first.slice(1).map((val,i)=>lerp(val,second[i+1],ramp(t,first[0],second[0]))));
    if(s.tool&&t>=s.take&&t<this.click){
      if(a.ui.tool!==s.tool)a.tool(s.tool);
      let k=null;
      if(t>=s.drop-.17)k=s.target;
      else if(t>=s.take+.12){
        const p=this.placeCursor(),q=v.ground(p.x,p.y,.16);
        if(q.x>=-.5&&q.z>=-.5&&q.x<g.map.w-.5&&q.z<g.map.h-.5){
          const tile=g.map.tiles.get(key(Math.round(q.x),Math.round(q.z)));
          if(tile?.road)k=tile.k;
        }
      }
      if(a.ui.k!==k||a.ui.locked!==(t>=s.drop))a.target(k,t>=s.drop);
    }else if(!s.tool&&t>=s.take&&t<this.click+1.65){
      if(!a.ui.selected)a.select(g.at.get(s.target));
    }else if(a.ui.tool||a.ui.selected)a.cancel();
    if(t>=this.click&&t<this.click+.25)a.dirty=true;
  }
  placeCursor(){
    const {a,t,s,click}=this,v=a.theater.view,u=a.scale;
    const origin={x:innerWidth*.62,y:innerHeight*.66};
    const target=v.world(X(s.target),Z(s.target),s.tool?.22:.7);
    const take=s.take,drop=s.drop??take;
    const start=s.tool?middle('[data-card="'+s.tool+'"]',origin):target;
    const press=take+.14,release=drop+(s.tool?.12:.22);
    let pos,pressed=false;
    if(t<press){
      pos=tween(origin,start,ramp(t,Math.max(.23,take-1.29),take-.06),38*u);
      pressed=t>=take-.045;
    }else if(t<release){
      pos=tween(start,target,ramp(t,press,drop),62*u);pressed=t<drop+.015;
    }else{
      if(t<click)this.btn=middle('[data-act="'+(s.tool?'confirm':'skill')+'"]',this.btn);
      const b=this.btn||{x:innerWidth-150*u,y:innerHeight*.56};
      pos=tween(target,b,ramp(t,Math.max(release,click-1.36),click-.22),52*u);
      pressed=t>=click-.085&&t<=click+.115;
      if(t>=click+.16)pos=tween(b,{x:innerWidth*.73,y:innerHeight*.64},ramp(t,click+.16,click+.96),22*u);
    }
    return {...pos,pressed};
  }
}

export function installExport(a){
  const runs=Object.freeze(demos.map((_,i)=>'demo-'+(i+1)));
  let rate,frames,index=-1;
  const images=[];
  async function preload(){
    if(!images.length){
      const names=['seal',...Object.keys(FOES),...Object.entries(TOWERS).flatMap(([id,d])=>
        [id,...d.upgrades.map((_,i)=>id+(i+1))])];
      for(const id of names){
        const image=new Image();image.src='./assets/'+id+'.webp';images.push(image);
      }
    }
    await Promise.all([document.fonts.ready,...images.map(im=>im.decode())]);
  }
  function present(){
    document.getElementById('terminal').getBoundingClientRect();
    a.theater.lens.r.getContext().finish();
  }
  window.videoExport=Object.freeze({
    runs,
    async begin(runId,{fps=30}={}){
      const i=runs.indexOf(runId);
      if(i<0)throw new RangeError('未知演示编号');
      if(!Number.isFinite(fps)||fps<=0)throw new RangeError('帧率应为正数');
      index=i;rate=fps;frames=Math.ceil(demos[i].duration*rate);
      a.exporting=true;document.documentElement.classList.add('export');
      a.audio.silent?.(true);a.resize();
      a.play(i,new Director(i));
      await preload();present();
      return {frames};
    },
    async frame(i){
      if(index<0)throw new Error('请先调用 begin');
      if(!Number.isInteger(i)||i<0||i>=frames)throw new RangeError('帧序号超出范围');
      const t=i/rate;
      if(t<a.demo.t)a.play(index,new Director(index));
      a.demo.seek(t);a.render(true);present();
    },
    end(){
      if(index<0)return;
      index=-1;a.exporting=false;document.documentElement.classList.remove('export');a.audio.silent?.(false);
      a.resize();a.home();a.last=performance.now();
    }
  });
}

