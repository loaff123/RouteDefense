import {colors,key,clamp,dist2,point,tileOf,place} from './net.mjs';
import {deckY} from './terrain.mjs';
import {hidden} from './game.mjs';
import {fits,CARDS} from './catalog.mjs';
import {chinese,display} from './locale.mjs';

const navy='rgba(4,15,31,.94)',pale='#e7f5ff',green='#52fdd1',red='#ff6873',mint='#6dfff0',amber='#ffce66';
const sq=(p,x,y)=>(p.x-x)**2+(p.y-y)**2;
const hpHeight=e=>e.d?(e.fly?1.69:e.d.boss?2.91:e.type==='worm'?.59:.91):e.node?1.48:e.s.range?1.46:1.14;
const screen=(view,o,h=0)=>{
  const at=(o.d&&view.actors?.get(o.id)?.pivot.position)||o;
  return view.world(at.x,at.z,h);
};
const font='"Microsoft YaHei UI","Microsoft YaHei","Noto Sans SC",sans-serif';
export function pick(view,g,x,y,tool,ignoreUnits=false){
  const pos=view.ground(x,y),cell=view.ground(x,y,.133);
  const s=view.scale;
  if(!ignoreUnits&&(!tool||tool==='backup')){
    let best=null,min=1e9;
    for(const t of tool==='backup'?g.towers:[...g.towers,...g.enemies]){
      if(t.dead)continue;
      const h=t.d?.boss?1.98:hpHeight(t);
      const p=screen(view,t,t.fly?1.36:h*.57);
      const d=Math.min(sq(p,x,y),sq(screen(view,t,t.fly?1.36:h*.31),x,y));
      const r=s*(t.fly?.47:t.d?.boss?.68:t.d?.39:.454);
      if(d<r*r&&d<min){best=t;min=d}
    }
    if(best)return {k:best.k??(best.fly?null:tileOf(best)),obj:best,pos};
  }
  const a=Math.round(cell.x),b=Math.round(cell.z);
  let k=a>=0&&a<g.map.w&&b>=0&&b<g.map.h?key(a,b):null;
  if(tool&&tool!=='sell'&&tool!=='turn'||!tool&&!g.map.tiles.get(k)?.road){
    const p=view.ground(x,y,.317);
    const u=Math.round(p.x),v=Math.round(p.z),t=u>=0&&u<g.map.w?g.map.tiles.get(key(u,v)):null;
    if(t?.kind==='pad'&&(!tool||fits(tool,t)))k=t.k;
  }
  return {k,obj:(!ignoreUnits&&g.at.get(k))||g.map.tiles.get(k)||null,pos};
}
export class Overlay{
  constructor(canvas,view){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.view=view}
  resize(w,h){
    this.ratio=Math.min(devicePixelRatio,2,3840/w,2160/h);
    this.canvas.width=Math.round(w*this.ratio);this.canvas.height=Math.round(h*this.ratio);
    this.ctx.setTransform(this.ratio,0,0,this.ratio,0,0);
  }
  rect(x,y,w,h,r,fill,stroke=null){
    const c=this.ctx;c.beginPath();c.roundRect(x,y,w,h,r);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.stroke()}
  }
  line(x,y,a,b,color,w=1){
    const c=this.ctx;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  text(msg,x,y,sz,color=pale,weight=650){
    const c=this.ctx;c.font=weight+' '+sz+'px '+font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(msg,x,y);
  }
  available(x,y,w,h){
    return !this.bounds.some(b=>Math.abs(x-b.x)<(w+b.w)*.5&&Math.abs(y-b.y)<(h+b.h)*.5);
  }
  pill(msg,p,color,opt={}){
    msg=display(msg);
    const c=this.ctx,s=this.view.ui,size=(opt.size||13)*s;
    c.font='650 '+size+'px '+font;
    const h=size+8*s,w=c.measureText(msg).width+16*s;
    let x=p.x,y=p.y;
    const inside=(u,v)=>v-h/2>=75*s&&v+h/2<=this.view.height-144*s&&u-w/2>0&&u+w/2<this.view.width;
    if(opt.avoid){
      const hard=opt.avoid==='hard';
      const d=w*.64+3*s;
      const offsets=hard?[[0,0],[0,-11*s],[0,-h-3*s],[-d,0],[d,0],[0,-h*2-4*s],[d,-h],[-d,-h]]:[[0,0],[0,-8*s],[0,-14*s]];
      const possible=offsets.find(([i,j])=>inside(x+i,y+j)&&this.available(x+i,y+j,w+2*s,h+s));
      if(!possible)return;
      x+=possible[0];y+=possible[1];
      if(Math.abs(possible[0])>0||Math.abs(possible[1])>h*.86)this.line(p.x,p.y+5*s,x,y,color+'a6',1.15*s);
    }
    if(!inside(x,y))return;
    c.lineWidth=s;
    this.rect(x-w*.5,y-h*.5,w,h,4*s,opt.bg||navy,opt.border?color+'94':null);
    this.text(msg,x,y+.4*s,size,color);
    this.bounds.push({x,y,w,h});
    if(opt.hit)this.targets.push({x,y,w,h,k:opt.hit.k});
  }
  tag(t,isExit,compact){
    const {view:v,ctx:c}=this,s=v.ui;
    const p=screen(v,t,isExit?.025:1.39);
    const col=colors[t.id];let x=p.x,y=p.y+(isExit?21:-18)*s;
    if(y<84*s||y>v.height-148*s||x<4||x>v.width-4)return;
    if(!isExit&&Math.abs(x-v.width*.5)<405*s)y=Math.max(y,133*s);
    if(isExit&&this.withCaption&&Math.abs(x-v.width/2)<340*s){
      if(y>v.height-182*s)return;
      y=Math.min(y,v.height-232*s);
    }
    const size=14*s,h=25*s;
    c.font='bold '+size+'px '+font;
    const name=compact?'':display(t.name);
    const w=compact?25*s:c.measureText(name).width+41*s;
    if(!compact&&v.zoom<1.28){
      const shift=clamp(x,265*s+w/2,v.width-296*s-w/2);
      if(Math.abs(x-shift)<90*s)x=shift;
    }
    this.line(p.x,p.y,x,y,col,1.4*s);
    c.lineWidth=s;this.rect(x-w*.5,y-h*.5,w,h,5*s,navy,col+'91');
    this.rect(x-w*.5+2*s,y-h*.5+2*s,21*s,21*s,3.8*s,col);
    this.text(t.id,x-w*.5+12.5*s,y+.3*s,14*s,'#051628',850);
    if(name)this.text(name,x+12*s,y+.3*s,size,col,700);
    this.bounds.push({x,y,w,h});this.targets.push({x,y,w,h,k:t.k});
  }
  tagAt(x,y){
    return this.targets?.find(a=>Math.abs(x-a.x)<a.w/2&&Math.abs(y-a.y)<a.h/2)?.k;
  }
  healthAt(x,y){
    return this.lifeHits?.find(a=>Math.abs(x-a.x)<a.w/2&&Math.abs(y-a.y)<a.h/2)?.obj;
  }
  life(o,game,ui){
    const v=this.view,s=v.ui,unit=!!o.d,boss=unit&&o.d.boss;
    const f=o.hp/(unit?o.max:o.s.hp),active=o===ui.selected||o===ui.focus||v.zoom>1.62;
    const p=screen(v,o,hpHeight(o));
    const b=this.bossSpace;
    const inFront=b&&unit&&!boss&&Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.y-b.y)<b.h/2;
    if(inFront)p.x=b.x+(p.x>b.x?1:-1)*(b.w/2+.22*v.scale);
    const w=clamp(v.scale*(boss?1.36:unit?(inFront?.35:.462):.63),s*(boss?56:unit?18:23),s*(boss?122:unit?50:65));
    const h=(boss?6:3.7)*s;
    let {x,y}=p;
    if(y<71*s||y>v.height-132*s||x<0||x>v.width)return;
    const col=unit?(boss?'#fe4966':'#ff595d'):f<.34?'#ff8950':green;
    const shield=o.shield>0?3.4*s:0,badge=!unit&&o.branch?20*s:0;
    const frameW=w+badge+3.2*s,frameH=h+2.9*s+shield;
    if(o.shield)y-=s*2.2;
    const start=y;
    let free=false;
    for(const [dx,dy] of [[0,0],[0,-1],[0,1],[0,-2],[0,-3],[-.74,-1],[.74,-1],[-.88,0],[.88,0],[0,-4],[0,-5],[0,2],[0,-6]]){
      x=p.x+dx*frameW;y=start+dy*frameH;
      if(y<77*s||y>v.height-148*s)continue;
      if(this.available(x+badge/2,y-shield/2,frameW,frameH)){free=true;break}
    }
    if(!free){x=p.x;y=start}
    if(Math.abs(x-p.x)>s*5||Math.abs(y-start)>s*14)this.line(p.x,start+2*s,x,y,col+'9e',1.12*s);
    const len=Math.max(0,w*f);
    this.rect(x-w*.5-1.2*s,y-h/2-1.3*s,w+2.4*s,h+2.6*s,1.96*s,'rgba(2,10,21,.95)');
    if(len>0)this.rect(x-w*.5,y-h/2,len,h,1.23*s,col);
    if(o.shield>0){
      const shield=clamp(o.shield/(unit?100:245),.06,1);
      this.rect(x-w*.5,y-h*.5-s*3.6,w*shield,s*2.8,1*s,unit?'#ffcb6f':'#60dfff');
    }
    this.bounds.push({x:x+badge/2,y:y-shield/2,w:frameW,h:frameH});
    this.lifeHits.push({x,y,w:frameW,h:frameH+1.4*s,obj:o});
    let label='',tint=pale;
    if(unit){
      if(o.root){label='定身';tint=amber}
      else if(hidden(o)){label=o.type==='shade'?'潜伏':'伪装';tint='#c9dbff'}
      else if(o.type==='shade'&&o.phase===0&&o.detect){label='显形';tint=green}
      else if(o.siege>=20){label='强攻';tint=red}
      else if(o.goal?.node){label='冲闸';tint=red}
      else if(o.flipped!=null&&game.time-o.flipped<1.38&&game.routeFlash&&game.time-game.routeFlash.at<1.4){label='掉头';tint=mint}
      else if(o.block&&(o===ui.focus||o===ui.selected)){label='阻挡';tint='#ffb05e'}
      else if(o.slow&&active){label='压制';tint='#6cfff0'}
      else if(o.fly){label='空中';tint=amber}
    }else{
      if(o.branch){
        const k=(o.type==='gun'||o.type==='honey')?(o.branch===1?'ⅡA':'ⅡB'):'Ⅱ';
        this.rect(x+w*.5+1.5*s,y-6.4*s,18.5*s,12.8*s,2*s,'rgba(10,23,35,.85)');
        this.text(k,x+w*.5+10.5*s,y+.33*s,10.6*s,amber,850);
      }
      if(o.crypto>0){label='加密';tint='#ff87f3'}
      else if(o.temp){label='应急 '+Math.ceil(o.ttl)+'s';tint=amber}
      else if(o.node){label=chinese?'隔离':'Isolated';tint='#ff9c7b'}
      else if(active&&o.shield>0){label='盾 '+Math.ceil(o.shield);tint='#6ee9ff'}
      else if(o.s.cap&&o.blocks.some(e=>!e.dead&&e.block===o)){
        const n=o.blocks.reduce((n,e)=>n+(e.block===o&&!e.dead?e.d.load:0),0);
        label='拦截 '+n+'/'+o.s.cap;tint=amber;
      }
    }
    if(label){
      const important=o.node||o.crypto||boss||o===ui.selected||o===ui.focus||o.goal?.node;
      this.labels.push({label,x,y:y-shield-14.7*s,tint,important});
    }
  }
  paint(g,ui,time){
    const {ctx:c,view:v}=this,w=v.width,h=v.height,s=v.ui;
    this.bounds=[];this.targets=[];this.labels=[];this.lifeHits=[];this.bossSpace=null;c.clearRect(0,0,w,h);
    if(g.surge>0){
      const grad=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,w*.57);
      grad.addColorStop(0,'rgba(255,0,45,0)');grad.addColorStop(1,'rgba(255,30,57,'+g.surge*.48+')');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    }
    this.withCaption=g.demo;
    const compact=v.zoom>1.36&&g.active;
    for(const p of [...g.map.entries,...g.map.exits])this.tag(p,p.kind==='exit',compact);
    if(g.map.index===1&&v.zoom<=1.4)this.pill('公网流  ›››',v.world(9,5,-.4),'#cbb9ff',{size:12});
    if(g.map.index===2&&v.zoom<=1.65)this.pill('气 隙   /   AIR GAP',v.world(8,5.5,-.76),'#ffbe78',{size:12});
    if(ui.areas||!g.active&&g.map.index===0&&ui.preview?.change?.includes('A')){
      for(const [label,x,z] of g.map.tags){
        if(!ui.areas&&label!=='DMZ 互联')continue;
        const base=v.world(x,z,.086);
        const pos={x:base.x,y:base.y-23*s};
        if(pos.y<113*s||pos.y>h-158*s)continue;
        this.line(base.x,base.y,pos.x,pos.y,'#abd5e9a8',1.2*s);
        this.pill(label,pos,'#c6e4ff',{size:13,border:true,avoid:'hard'});
      }
    }
    for(const q of g.warnings){
      const p=screen(v,point(q.cells[0]),.78);
      this.pill('!  '+q.label+'  '+q.ttl.toFixed(1),p,'#ffffff',{bg:'#ce183f',avoid:'hard',size:13.5});
    }
    for(const q of g.effects){
      const p=screen(v,point(q.k),q.type==='slow'?.16:.98);
      const [a,col]=q.type==='slow'?['降级',amber]:q.type==='lock'?['锁死',red]:['黑洞','#ed8cff'];
      this.pill(a+' '+Math.ceil(q.ttl)+'s',p,col,{avoid:'hard',size:12.5,border:true});
    }
    for(const n of g.map.nodes){
      if(g.at.has(n.k))continue;
      const ready=!g.active&&!ui.tool||['gate','seal','wall'].includes(ui.tool)||ui.hover===n.k;
      const gap=g.gaps.get(n.k);
      if(!gap&&!ready)continue;
      const p=screen(v,n,.163);p.y+=v.scale*.4+8*s;
      if(ui.hint?.k===n.k&&!ui.locked)p.y+=17*s;
      this.pill(gap?'旁路 '+Math.ceil(gap)+'s':n.name,p,gap?amber:'#7ff7d9',{hit:n,size:12.4,avoid:'soft'});
    }
    const hint=ui.hint;
    if(hint&&!hint.done&&(!ui.tool||ui.tool===hint.type)&&!ui.locked){
      const t=g.map.tiles.get(hint.k),p=screen(v,t,deckY(t)+.1);
      const radius=v.scale*.56+s*Math.sin(time*4)*3;
      c.lineWidth=s*2.5;c.strokeStyle=amber;
      c.beginPath();c.arc(p.x,p.y,radius,0,2*Math.PI);c.stroke();
      this.pill(hint.n+'　'+hint.name+' · '+place(hint.k),{x:p.x,y:p.y-radius-17*s},amber,{border:true,hit:t,avoid:'hard',size:13.8});
    }
    const chief=g.boss;
    if(chief){
      const p=screen(v,chief,1.32);
      this.life(chief,g,ui);
      this.bossSpace={...p,w:v.scale*1.31,h:v.scale*1.53};
      this.bounds.push(this.bossSpace);
    }
    for(const t of g.towers)if(!t.dead)this.life(t,g,ui);
    for(const e of g.enemies)if(!e.dead&&e!==chief)this.life(e,g,ui);
    this.labels.sort((a,b)=>Number(!!b.important)-Number(!!a.important));
    for(const q of this.labels)this.pill(q.label,q,q.tint,{size:11.6,avoid:q.important?'hard':'soft'});
    for(const a of g.fx){
      if(a.kind!=='loss'&&a.kind!=='intel')continue;
      const f=(g.time-a.born)/a.duration;
      const p=screen(v,a,1.22+f*.98),intel=a.kind==='intel';
      c.globalAlpha=clamp((1-f)*2,0,1);
      this.pill(intel?'+1 情报':(a.shield?'盾 ':'')+'−'+Math.ceil(a.num),{x:p.x+s*18,y:p.y},intel?'#d7acff':a.shield?'#85eaff':'#ff9984',{size:12,avoid:'soft'});
      c.globalAlpha=1;
    }
    if(ui.aiming&&ui.preview?.tile){
      const p=ui.preview,t=p.tile;
      const angle=p.angle,origin=screen(v,t,.42),end=v.world(t.x+1.67*Math.sin(angle),t.z+1.67*Math.cos(angle),.42);
      const r=Math.atan2(end.y-origin.y,end.x-origin.x);
      c.save();c.translate(end.x,end.y);c.rotate(r);c.beginPath();c.moveTo(10*s,0);c.lineTo(-9*s,-7*s);c.lineTo(-5*s,0);c.lineTo(-9*s,7*s);c.closePath();
      c.lineWidth=3*s;c.strokeStyle=navy;c.stroke();c.fillStyle=green;c.fill();c.restore();
    }
    if(ui.cursor){
      const {x,y,pressed}=ui.cursor;
      c.save();c.translate(x,y);c.scale(s*(pressed?.86:1),s*(pressed?.86:1));
      this.rect(-12,-12,24,24,12,pressed?'rgba(79,250,218,.66)':'rgba(97,247,214,.19)',mint);
      c.beginPath();c.moveTo(0,0);c.lineTo(4,27);c.lineTo(11,19);c.lineTo(18,31);c.lineTo(23,28);c.lineTo(16,16);c.lineTo(26,14);c.closePath();
      c.fillStyle='#ffffff';c.strokeStyle='#04172b';c.lineWidth=2.7;c.stroke();c.fill();c.restore();
    }
  }
}

