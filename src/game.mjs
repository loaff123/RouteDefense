import {MAPS,key,X,Z,point,place,dist2,clamp,field,network,validate,choose,walk,edgeCosts,tileOf,within,differences,roadChanged,position} from './net.mjs';
import {TOWERS,ITEMS,CARDS,NODE_GAP,price,stats,fits,inCone,FOES,foeHP} from './catalog.mjs';
import {schedule} from './waves.mjs';

export const HZ=60, STEP=1/HZ;
const alive=e=>!e.dead;
// 只保留退场时的姿势，避免残影引用仍会变化的索敌、阻挡和其他战斗对象。
function departing(o){
  const {id,type,k,d,node,branch,phase,phaseAt,cast,yaw,angle,age,fly,fire,recoil,walked,clone,u,v,t}=o;
  return {id,type,k,d,node,branch,phase,phaseAt,cast,yaw,angle,age,fly,fire,recoil,walked,clone,u,v,t,covered:!!d&&hidden(o)};
}
const mapChannel=(m,k)=>m.index===2&&(X(k)===4||X(k)===12)&&Z(k)>=3&&Z(k)<=8;
const first=(a,b)=>a.left-b.left||a.id-b.id;
const decay=(v,dt=STEP)=>v>dt+1e-9?v-dt:0;
const sec=n=>Number(n).toFixed(1);
export const aim=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
function rotate(a,b,r){
  const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));
  return a+clamp(d,-r,r);
}
// 缺乏输出时，即使治疗高过单个攻塔者的基础伤害也能结束交战。
export function attackPower(e,target=e.pressing){
  const hit=e.type==='flood'&&target?.node?132:e.d.hit;
  return hit*(1+Math.max(0,Math.floor((e.siege+1e-7)/5)-3));
}
export function hidden(e){
  return (e.type==='horse'&&!e.revealed||e.type==='shade'&&e.phase===0)&&e.detect<=0;
}
// 覆盖只计算可开火的远程塔并取并集。同一段路有多座塔也只计一次。
// 每格两侧各四个采样点，按行进时间积分，朝向和旧协议都参与计算。
export function coverage(map,f,towers){
  const guns=towers.filter(t=>(t.type==='gun'||t.type==='sand')&&!t.crypto&&alive(t));
  return f.routes.map(r=>{
    let time=0;
    for(let i=1;i<r.path.length;i++){
      const u=r.path[i-1],v=r.path[i],x=X(u),z=Z(u),dx=X(v)-x,dz=Z(v)-z;
      for(let j=0;j<8;j++){
        const d=(j+.5)/8,p={x:x+dx*d,z:z+dz*d};
        if(guns.some(g=>inCone(g,p)))time+=f.weight[j<4?u:v]/8;
      }
    }
    return time;
  });
}
export class Game {
  constructor(index=0){
    this.map=MAPS[index];this.frame=0;this.time=0;this.serial=0;this.version=0;
    this.phase='ready';this.wave=1;this.waveTime=0;this.activeTime=0;
    this.cpu=this.map.funds;this.intel=this.map.intel;this.hp=this.map.integrity;
    this.towers=[];this.at=new Map();this.enemies=[];this.fx=[];this.log=[];
    this.gaps=new Map();this.cool={seal:0,slow:0,backup:0};this.effects=[];this.warnings=[];
    this.actions=[];this.seen=new Set();this.mark=0;this.readyTime=0;this.surge=0;
    this.history=[];this.score={kills:0,loss:0,leaks:0,built:0,upgrades:0,sold:0,saved:0,changes:0,speedChanges:0,
      earned:0,signals:0,held:0,blocked:0,used:0,skills:0,damage:{},byType:{},byEntry:{},waves:0};
    this.income=0;this.fragments=0;this.demo=false;this.current=schedule(this.map,1);this.queue=[];
    this.net=network(this.map);this.paths=new Map();
  }
  get over(){return this.phase==='win'||this.phase==='loss'}
  get active(){return this.phase==='battle'}
  get boss(){return this.enemies.find(e=>e.d.boss&&!e.dead)}
  get waveLeft(){return this.queue.length+this.enemies.length}
  get now(){return this.active?this.waveTime:0}
  get progress(){return this.active?1-this.queue.length/Math.max(1,this.current.queue.length):0}
  get forecast(){
    const src=this.active?this.queue:this.current.queue;
    return this.map.entries.map(p=>{
      const row={};
      for(const q of src)if(q.entry===p.id)row[q.type]=(row[q.type]||0)+1;
      return row;
    });
  }
  event(kind,pos,duration=.5,info={}){
    const fx={kind,x:pos.x,z:pos.z,y:pos.y??.45,duration,born:this.time,id:++this.mark,...info};
    this.fx.push(fx);return fx;
  }
  notice(msg,tone='info',duration=3,k=-1){
    this.log.unshift({msg,tone,born:this.time,duration,k,id:++this.mark});
    if(this.log.length>90)this.log.pop();
  }
  addFunds(n){this.cpu+=n;this.score.earned+=n}
  addIntel(n){this.intel+=n;this.score.signals+=n}
  start(){
    if(this.phase!=='ready')return false;
    this.queue=this.current.queue.map(q=>({...q}));this.phase='battle';
    this.waveTime=0;this.version++;this.history.push({kills:0,loss:0,breach:{},broken:[],earned:this.score.earned,signals:this.score.signals});
    this.notice('第 '+this.wave+' 波  ·  '+this.current.name,this.current.boss||this.current.peak?'alert':'info',2.3);
    this.event('wave',this.map.entries[0],.9);
    return true;
  }
  finish(){
    this.score.waves=this.wave;
    if(this.wave>=this.map.waves){
      this.phase='win';this.event('win',this.map.exits[0],1.4);return;
    }
    const gain=[26,40,50][this.map.index]+Math.floor(this.wave/3)*3;
    this.addFunds(gain);this.addIntel(this.current.peak?3:1);
    this.notice('第 '+this.wave+' 波已清除   +'+gain+' 算力   +'+(this.current.peak?3:1)+' 情报','ok',4);
    this.event('clear',this.map.exits[0],.8);
    this.wave++;this.phase='ready';this.waveTime=0;this.readyTime=0;
    this.current=schedule(this.map,this.wave);this.version++;
    this.warnings=[];this.actions=[];
  }
  topology(extra={}){
    const nodes=this.towers.filter(t=>t.node&&!t.dead&&t.k!==extra.remove).map(t=>t.k);
    let slowed=[];
    for(const b of this.effects)(b.type==='slow'?slowed:nodes).push(...b.cells);
    if(extra.shut)nodes.push(...extra.shut);
    if(extra.degraded)slowed=slowed.concat(extra.degraded);
    return network(this.map,nodes,slowed);
  }
  reroute(reason,pointK,f=this.topology()){
    const old=this.net, changed=differences(old,f);
    this.net=f;this.paths.clear();this.version++;this.orderNow=true;
    for(const e of this.enemies)if(!e.fly&&!e.dead){
      e.goal=null;this.steer(e,f);this.remaining(e);
    }
    if(changed.length){
      const msg=changed.map(r=>{
        const a=old.routes.find(s=>s.id===r.id),redirect=roadChanged(a,r);
        if(redirect)this.score.changes++;else this.score.speedChanges++;
        return r.id+'→'+r.exit+(redirect?'  ':' 变速 ')+sec(a.secs)+' → '+sec(r.secs)+'s';
      }).join('   ');
      this.notice(reason+'   '+msg,'route',3.3,pointK);
      this.routeFlash={at:this.time,ids:changed.map(r=>r.id)};
    }else if(reason)this.notice(reason,'info',2,pointK);
    this.event('route',point(pointK),1.05,{ids:changed.map(r=>r.id)});
  }
  // 所有可能截断道路的命令均为只读试算；execute 再核验，绝不信任旧的预览。
  preview(type,k,angle=0,detail=true,expectedId=null){
    const tile=this.map.tiles.get(k),there=this.at.get(k);
    let out={type,k,tile,angle,ok:false,net:this.net,cpu:0,intel:0,change:[],affected:[],there};
    const bad=(reason,where=k)=>Object.assign(out,{reason,where});
    if(this.over)return bad('本次防守已结束');
    if(!tile)return bad('请在战区内选择位置');
    const sell=type==='sell',turn=type==='turn';
    if(sell||turn){
      if(!there||there.temp||expectedId!=null&&there.id!==expectedId)return bad('设备已离线');
      if(turn&&there.type!=='gun')return bad('请选择拦截器');
      if(sell){out.refund=Math.floor(there.spent*.55);if(there.node)out.net=this.topology({remove:k})}
      if(turn)out.ghost={...there,angle};
    }else{
      if(!CARDS[type])return bad('指令不可用');
      if(!fits(type,tile))return bad((tile.kind==='entry'||tile.kind==='exit'?'出入口不可部署':'需选择'+CARDS[type].surface));
      if(type!=='backup'&&type!=='slow'&&there)return bad('此处已有设备');
      if(type==='backup'&&(!there||there.temp||there.dead))return bad('需选择一座友塔');
      if(type==='backup'&&there.hp>=there.s.hp&&!there.crypto)return bad('设备完好，无需还原');
      if(this.net.closed.has(k)&&type!=='backup'&&type!=='slow')return bad('道路已被锁定');
      Object.assign(out,price(type,tile));
      if(type==='slow'){
        out.affected=within(this.map,k,ITEMS.slow.range);
        out.net=this.topology({degraded:out.affected});
      }else if(type!=='backup'){
        out.ghost={...point(k),type,k,angle,s:stats(type),node:tile.kind==='node'};
        if(out.ghost.node){
          if(this.gaps.has(k))return bad('旁路保护中 · '+sec(this.gaps.get(k))+' 秒后可再隔离');
          out.net=this.topology({shut:[k]});
        }
      }
    }
    if(out.net!==this.net){
      out.change=differences(this.net,out.net).map(r=>r.id);
      const err=validate(this.map,out.net,this.enemies);
      if(err){out.blocked=err.keys||[err.k];return bad(err.reason,err.k)}
      if(detail)out.turns=this.enemies.filter(e=>!e.dead&&!e.fly&&!e.block&&e.t>0&&choose(out.net,e)===e.u).length;
    }
    if(detail){
      const next=this.towers.filter(t=>!(t.k===k&&(sell||turn)));
      if(out.ghost)next.push(out.ghost);
      if(type==='backup'){
        const i=next.indexOf(there);next[i]={...there,crypto:0};
      }
      out.prev=coverage(this.map,this.net,this.towers);out.after=coverage(this.map,out.net,next);
    }
    if(this.cool[type]>0)return bad('冷却剩余 '+sec(this.cool[type])+' 秒');
    if(this.cpu<out.cpu)return bad('算力不足 · 还需 '+(out.cpu-this.cpu));
    if(this.intel<out.intel)return bad('情报不足 · 还需 '+(out.intel-this.intel));
    out.ok=true;
    return out;
  }
  execute(type,k,angle=0,expectedId=null){
    const p=this.preview(type,k,angle,false,expectedId);
    if(!p.ok){this.notice(p.reason,'alert',2.1,p.where);return p}
    this.cpu-=p.cpu;this.intel-=p.intel;
    if(ITEMS[type]){this.cool[type]=ITEMS[type].cd;this.score.used++}
    if(type==='sell'){
      this.cpu+=p.refund;this.score.sold++;this.remove(p.there,true);
    }else if(type==='turn'){
      p.there.angle=angle;p.there.aim=null;this.event('turn',p.tile,.46);
    }else if(type==='backup'){
      const t=p.there;
      this.heal(t,Math.ceil(t.s.hp*.45));t.crypto=0;
      this.event('backup',t,.86);this.notice(CARDS[t.type].name+' · 备份还原完成','ok',2,k);
    }else if(type==='slow'){
      this.effects.push({type,k,cells:p.affected,ttl:ITEMS.slow.duration});
      this.reroute('旧协议生效',k,p.net);this.event('slow',p.tile,1.2,{r:ITEMS.slow.range});
    }else{
      const t=this.createTower(type,k,angle);
      if(t.node)this.reroute(p.tile.name+'隔离',k,p.net);
      this.event('build',t,.72,{node:t.node,type});if(!t.temp)this.score.built++;
      p.tower=t;
    }
    this.version++;this.orderNow=true;return p;
  }
  createTower(type,k,angle=0,branch=0){
    const s=stats(type,branch);
    const t={...point(k),id:++this.serial,k,type,s,branch,hp:s.hp,angle,yaw:angle,
      node:this.map.tiles.get(k).kind==='node',temp:type==='seal',ttl:s.duration||0,
      spent:CARDS[type].cost+(s.price||0),age:0,crypto:0,shield:0,shieldLife:0,cd:0,fire:0,flash:0,
      dead:false,blocks:[],signal:0,recoil:0,lastDamage:-10,kill:0,total:0,cycle:0};
    this.towers.push(t);this.at.set(k,t);this.paths.clear();return t;
  }
  upgrade(t,branch=1){
    const up=TOWERS[t?.type]?.upgrades[branch-1];
    if(!t||this.at.get(t.k)!==t||t.dead||t.branch||!up||this.over)return false;
    if(this.cpu<up.price||this.intel<(up.intel||0)){
      this.notice(this.cpu<up.price?'升级算力不足':'分支情报不足','alert');return false;
    }
    this.cpu-=up.price;this.intel-=up.intel||0;t.spent+=up.price;
    const old=t.s;t.branch=branch;t.s=stats(t.type,branch);
    t.hp+=t.s.hp-old.hp;
    if(t.type==='gate'){t.shield=150;t.shieldLife=8;t.cycle=8}
    this.score.upgrades++;this.version++;this.orderNow=true;
    this.notice(CARDS[t.type].name+' Ⅱ · '+up.name,'ok',2,t.k);this.event('upgrade',t,.9);
    return true;
  }
  skill(t){
    if(!t||t.dead||this.over||!t.s?.skill||this.at.get(t.k)!==t)return false;
    if(t.crypto||t.cd){this.notice(t.crypto?'设备加密中，无法释放':'技能冷却中','alert',2,t.k);return false}
    const r=t.s.range;
    if(t.type==='honey'){
      const lured=this.enemies.filter(e=>!e.dead&&!e.fly&&(e.goal===t||e.block===t||e.target===t)&&dist2(e,t)<=r*r+.75);
      if(!lured.length){this.notice('诱捕范围内暂无被诱目标','alert',2,t.k);return false}
      for(const e of lured){
        e.root=t.s.root;this.event('tether',t,.55,{to:this.loc(e),color:'#ffb74d'});
        if(t.branch===2)this.hurtEnemy(e,145,t);
      }
      if(t.branch===1)this.heal(t,lured.length*70);
      this.notice('诱捕 · 锁定 '+lured.length+' 个目标','ok',2,t.k);
    }else{
      let n=0;
      for(const q of this.towers)if(!q.dead&&!q.temp&&dist2(t,q)<=r*r){
        q.shield=Math.max(t.s.barrier,q.shield);q.shieldLife=6;
        if(q.crypto)n++;q.crypto=0;
        this.event('clean',q,.84);
      }
      this.notice('冗余切换 · 解除 '+n+' 处加密 · 护盾在线','ok',3,t.k);
    }
    t.cd=t.s.cd;t.recoil=1;this.score.skills++;this.version++;
    this.event(t.type==='honey'?'trap':'protect',t,1.05,{r});return true;
  }
  remove(t,sold=false,expired=false){
    if(t.dead)return;
    t.dead=true;this.at.delete(t.k);
    this.towers=this.towers.filter(alive);this.orderNow=true;this.version++;
    for(const e of this.enemies){
      if(e.block===t)e.block=null;if(e.target===t)e.target=null;if(e.goal===t){e.goal=null;this.steer(e,this.net)}
    }
    if(!sold&&!expired&&!t.temp){
      this.score.loss++;this.history.at(-1)?.broken.push({type:t.type,k:t.k,node:t.node});
    }
    if(t.node){
      this.gaps.set(t.k,NODE_GAP);
      const n=this.map.tiles.get(t.k).name;
      this.reroute(n+(sold?'撤防':expired?'到期':'被攻破')+' · 旁路直通',t.k);
    }else if(!sold)this.notice(CARDS[t.type].name+' 被摧毁 · '+place(t.k),'alert',2.5,t.k);
    this.event(sold||expired?'recycle':'destroy',t,.78,{exit:departing(t)});
    if(!sold&&t.type==='honey'&&t.branch===2)this.blast(t,1.8,145,t,'burst');
  }
  heal(t,amount){
    const n=Math.min(t.s.hp-t.hp,amount);
    t.hp+=n;this.score.saved+=n;return n;
  }
  hurtTower(t,n,from,encrypt=0){
    if(!t||t.dead)return;
    const stop=Math.min(t.shield,n);t.shield-=stop;
    const hit=n-stop;t.hp=Math.max(0,t.hp-hit);t.flash=1;t.lastDamage=this.time;
    if(encrypt&&t.type!=='honey'&&!t.temp){t.crypto=Math.max(t.crypto,encrypt);this.version++}
    this.event('loss',t,.83,{num:hit||stop,shield:!hit,source:from?.id});
    if(stop)this.event('deflect',t,.36);
    if(t.hp<=0)this.remove(t);
    else if(t.node&&t.hp/t.s.hp<.36&&t.hp+hit>=t.s.hp*.36)this.notice(this.map.tiles.get(t.k).name+' 即将失守','alert',2.3,t.k);
  }
  loc(o){return {x:o.x,z:o.z,y:o.fly?1.38:o.d?.boss?1.06:o.d?.39:o.type==='gun'?.88:.68}}
  blast(p,r,n,owner,kind='pulse'){
    this.event(kind,p,.45,{r});
    for(const e of this.enemies)if(!e.fly&&!e.dead&&dist2(e,p)<=r*r)this.hurtEnemy(e,n,owner);
  }
  hurtEnemy(e,n,t){
    if(e.dead)return;
    if(e.type==='shade'&&e.phase>0)n=Math.round(n*.75);
    const absorbed=Math.min(e.shield,n);e.shield-=absorbed;n-=absorbed;
    const dealt=Math.min(e.hp,n)+absorbed;
    e.hp=Math.max(0,e.hp-n);e.flash=1;
    if(t){t.total+=dealt;this.score.damage[t.type]=(this.score.damage[t.type]||0)+dealt}
    if(e.hp>0)return;
    e.dead=true;e.block=null;
    this.event(e.d.boss?'bossDown':'kill',this.loc(e),e.d.boss?1.35:.55,{color:e.d.color,type:e.type,yaw:e.yaw,phase:e.phase,exit:departing(e)});
    if(t)t.kill++;
    this.score.kills++;if(this.history.length)this.history.at(-1).kills++;this.score.byType[e.type]=(this.score.byType[e.type]||0)+1;
    this.addFunds(e.clone?1:e.d.loot);
    if(e.d.boss){this.addIntel(3);this.notice(e.d.name+' 已清除','ok',3)}
    else if(['ransom','shell','flood'].includes(e.type)&&++this.fragments>=4){this.fragments=0;this.addIntel(1)}
    if(e.type==='horse'&&hidden(e)){
      this.event('payload',e,.78,{r:1.8});
      for(const q of [...this.towers])if(dist2(q,e)<=1.8**2)this.hurtTower(q,96,e);
      this.notice('木马载荷引爆','alert',2,tileOf(e));
    }
  }

  spawn(type,entry,opts={}){
    const d=FOES[type], fly=type==='air',u=opts.k??this.map.byName[entry],v=opts.v??this.net.next[u];
    const max=foeHP(type,this.map.index,this.wave,opts.clone);
    const e={type,d,id:++this.serial,entry,fly,u,v,t:opts.t||0,x:X(u),z:Z(u),phase:0,hp:max,max,
      age:0,clone:!!opts.clone,copied:!!opts.clone,dead:false,flash:0,target:null,block:null,goal:null,
      shield:0,root:0,detect:0,revealed:false,slow:0,wait:opts.wait||0,osc:0,pace:0,
      cd:type==='ransom'?.48:.24,special:type==='shell'?.36:type==='swarm'?2.1:3.2,
      fire:0,siege:0,pressing:null,immune:null,held:0,armor:false,burst:0,cast:0,heading:0,walked:0};
    if(fly){
      e.end=this.map.exits.slice().sort((a,b)=>dist2(a,e)-dist2(b,e))[0];
      e.heading=aim(e,e.end);
    }else{
      position(e);e.heading=v>=0?aim(point(u),point(v)):0;
    }
    e.yaw=e.heading;
    this.remaining(e);
    this.enemies.push(e);this.orderNow=true;
    if(!opts.quiet)this.event(d.boss?'boss':'spawn',e,d.boss?1.6:.58,{color:d.color,type});
    if(!this.seen.has(type)){
      this.seen.add(type);
      if(!opts.quiet)this.notice((d.boss?'首领入侵 · ':'识别新威胁 · ')+d.name+'  /  '+d.role,d.boss?'alert':'new',3.2,u);
    }
    return e;
  }
  remaining(e){
    if(e.fly){e.left=Math.sqrt(dist2(e,e.end));return}
    const [a,b]=edgeCosts(this.net,e);e.left=Math.min(a,b);
  }
  leak(e){
    const lost=Math.min(this.hp,e.d.leak);
    e.dead=true;this.hp-=lost;
    this.score.leaks++;this.score.byEntry[e.entry]=(this.score.byEntry[e.entry]||0)+lost;
    const h=this.history.at(-1);
    if(h){
      h.loss+=lost;
      const b=h.breach[e.entry]??={loss:0,foes:{}};
      b.loss+=lost;b.foes[e.type]=(b.foes[e.type]||0)+1;
    }
    this.event('breach',e,1.15,{r:1.8,exit:departing(e)});this.surge=1;
    this.notice(e.d.name+' 突破 · 完整度 −'+lost,'alert',2.3);
    if(!this.hp){this.phase='loss';this.event('lossEnd',e,1.4)}
  }
  steer(e,f){
    const next=choose(f,e);
    if(e.t>0&&next===e.u){
      // 同一条边交换端点。反向行进不会丢失分数格，也不会从阻断点穿过。
      [e.u,e.v]=[e.v,e.u];e.t=1-e.t;e.flipped=this.time;
    }else if(!e.t)e.v=next;
    if(e.v>=0)e.heading=aim(point(e.u),point(e.v));
  }
  // 读取当前寻路场，包含已走过的半条边和暂时脱离主路的攻塔命令。
  traceEnemy(e){
    const from={x:e.x,z:e.z};
    if(e.fly)return {path:[from,e.end],name:e.end.id,seconds:e.left/e.d.speed};
    if(e.block&&!e.block.dead)return {path:[from,e.block],name:'受阻 · '+place(e.block.k)};
    const goal=e.goal&&!e.goal.dead?e.goal:null;
    const f=goal?this.targetField(goal):this.net;
    const ahead=walk(f,e.t>0&&e.v>=0?e.v:e.u);
    const path=[from,...ahead.map(point)];
    if(goal){
      path.push(goal);
      return {path,name:(goal.node?'冲闸':'诱饵')+' · '+place(goal.k)};
    }
    return {path,name:this.map.tiles.get(ahead.at(-1))?.id||'重选中',seconds:e.left/e.d.speed};
  }
  targetField(t){
    if(!this.paths.has(t.id)){
      const goals=this.map.adj[t.k].filter(k=>!this.net.closed.has(k)&&this.map.tiles.get(k).kind!=='exit');
      const closed=[...this.net.closed,...this.map.exits.map(x=>x.k)];
      this.paths.set(t.id,field(this.map,closed,this.net.slow,goals));
    }
    return this.paths.get(t.id);
  }
  orders(){
    const honey=this.towers.filter(t=>t.type==='honey');
    const gates=this.towers.filter(t=>t.node);
    for(const e of this.enemies){
      if(e.dead||e.fly||e.block||!(e.type==='worm'||e.type==='flood'))continue;
      let goal=null;
      for(const group of [honey,e.type==='flood'?gates:[]]){
        let best=Infinity;
        for(const t of group){
          const lure=t.type==='honey', r=lure?t.s.range:e.d.range;
          if(dist2(e,t)>r*r)continue;
          const f=this.targetField(t);
          const cost=Math.min(...edgeCosts(f,e));
          if(cost<=r*1.5&&cost<best){goal=t;best=cost}
        }
        if(goal)break;
      }
      if(goal!==e.goal||e.v<0&&!goal){
        e.goal=goal;
        this.steer(e,goal?this.targetField(goal):this.net);
        if(goal)this.event('aggro',e,.62,{to:this.loc(goal),color:goal.node?'#ff7855':'#ffc458'});
      }
    }
  }
  arrive(e){
    if(this.net.cost[e.u]===0){this.leak(e);return}
    if(e.type==='worm'&&!e.copied&&this.map.tiles.get(e.u).kind==='node'&&!this.net.closed.has(e.u)){
      e.copied=true;
      this.spawn('worm',e.entry,{clone:true,k:e.u,wait:.48,quiet:true});
      this.event('clone',e,.55,{color:'#ff667f'});
    }
    const f=e.goal&&!e.goal.dead?this.targetField(e.goal):this.net;
    e.v=f.next[e.u];
    if(e.v<0&&f!==this.net&&f.cost[e.u]!==0){e.goal=null;e.v=this.net.next[e.u]}
    if(e.v>=0)e.heading=aim(point(e.u),point(e.v));
  }
  move(e){
    let fuel=e.d.speed*STEP*(e.slow?(e.d.boss?.81:.62):1);
    if(e.fly){
      const d=Math.sqrt(dist2(e,e.end));
      if(d<=fuel){e.x=e.end.x;e.z=e.end.z;this.leak(e);return}
      e.x+=(e.end.x-e.x)*fuel/d;e.z+=(e.end.z-e.z)*fuel/d;e.walked+=fuel;
    }else{
      while(fuel>1e-9&&e.v>=0&&!e.dead){
        const k=tileOf(e),rate=this.net.weight[k],edge=e.t<.5?.5:1;
        const delta=Math.min(edge-e.t,fuel/rate);
        fuel-=delta*rate;e.t+=delta;e.walked+=delta;
        if(e.t>=1-1e-9){
          e.u=e.v;e.t=0;e.x=X(e.u);e.z=Z(e.u);this.arrive(e);
        }else{
          if(Math.abs(e.t-.5)<1e-9)e.t=.5;
          position(e);
          if(this.net.weight[tileOf(e)]>1&&e.type==='horse')e.revealed=true;
        }
      }
    }
    this.remaining(e);
  }
  detect(e,scanners){
    if(!['shade','horse'].includes(e.type))return;
    const h=hidden(e);
    if(scanners.some(t=>!t.dead&&!t.crypto&&inCone(t,e)))e.detect=.28;
    if(e.type==='horse'&&(e.detect||this.net.weight[tileOf(e)]>1||e.block))e.revealed=true;
    if(h&&!hidden(e))this.event('reveal',e,.56);
  }
  block(){
    const walls=this.towers.filter(t=>t.s.cap);
    for(const t of walls)t.blocks=t.blocks.filter(e=>!e.dead&&e.block===t);
    for(const e of this.enemies){
      if(e.fly||e.dead||e.block||e.wait)continue;
      for(const t of walls){
        if(t===e.immune||t===e.goal&&t.type==='honey')continue;
        const d=dist2(e,t);
        if(d>(t.node?1.07:.61)**2)continue;
        if(t.node&&!this.map.adj[t.k].includes(tileOf(e)))continue;
        const load=t.blocks.reduce((s,q)=>s+q.d.load,0);
        if(load+e.d.load>t.s.cap)continue;
        t.blocks.push(e);e.block=t;e.held=0;e.goal=null;
        this.steer(e,this.net);
        if(e.type==='horse')e.revealed=true;
        this.score.blocked++;this.event('lock',e,.28,{to:this.loc(t)});
        break;
      }
    }
  }
  melee(e,t){
    const siege=t.node&&e.type==='flood';
    const n=attackPower(e,t);
    e.cd=e.d.period;e.fire=1;e.target=t;
    this.event(siege?'crash':'claw',this.loc(e),siege?.46:.29,{to:this.loc(t),color:e.d.color});
    this.hurtTower(t,n,e);
  }
  enemyStep(e,scanners){
    if(e.dead)return;
    for(const q of ['wait','root','detect','slow','cd','special','cast'])e[q]=decay(e[q]);
    e.flash=decay(e.flash,STEP*5.5);e.fire=decay(e.fire,STEP*3.1);e.age+=STEP;
    if(e.wait)return;
    if(e.immune&&dist2(e,e.immune)>1.45**2)e.immune=null;
    if(e.block?.dead)e.block=null;
    if(e.goal?.dead){e.goal=null;this.steer(e,this.net)}
    this.detect(e,scanners);
    if(e.d.boss)this.bossStep(e);
    if(e.type==='shell'&&!e.special&&!e.root){
      e.special=4;e.fire=1;
      for(const b of this.enemies)if(b!==e&&!b.dead&&dist2(b,e)<=e.d.range**2){
        b.shield=Math.max(b.shield,Math.round(58+this.wave*3));
        this.event('tether',this.loc(e),.56,{to:this.loc(b),color:'#ffcb67'});
      }
      this.event('shell',e,.66,{r:e.d.range});
    }
    if(e.block){
      e.held+=STEP;
      if(!e.d.hit&&e.held>=3.5){e.immune=e.block;e.block=null;this.steer(e,this.net)}
    }
    const target=e.block||e.goal&&dist2(e,e.goal)<=1.035**2&&this.map.adj[e.goal.k].includes(tileOf(e))&&e.goal;
    const pressing=e.d.hit&&target||null;
    if(pressing!==e.pressing){e.siege=0;e.pressing=pressing}
    if(pressing&&!e.root){
      e.siege+=STEP;
      if(Math.round(e.siege*HZ)===20*HZ){
        this.notice(e.d.name+'持续强攻 '+place(pressing.k)+' · 请补充火力','alert',3,pressing.k);
        this.event('aggro',e,.7,{to:this.loc(pressing),color:'#ff6b59'});
      }
    }
    if(e.type==='ransom'&&!e.root){
      const rank=t=>(t.type==='honey'?0:t.crypto?40:15)+dist2(t,e);
      e.target=e.block||this.towers.filter(t=>dist2(t,e)<=e.d.range**2).sort((a,b)=>rank(a)-rank(b))[0];
      if(e.target&&!e.cd){
        const q=e.target;
        e.fire=1;e.cd=e.d.period;
        this.event('encrypt',this.loc(e),.44,{to:this.loc(q)});
        this.hurtTower(q,attackPower(e,q),e,1.65);
      }
    }
    if(target){
      if(e.d.hit&&e.type!=='ransom'&&!e.cd&&!e.root)this.melee(e,target);
    }else if(!e.root&&!e.cast)this.move(e);
    const face=target||e.type==='ransom'&&e.fire>0&&e.target;
    e.yaw=rotate(e.yaw,face?aim(e,face):e.heading,STEP*(e.d.boss?4:11));
  }
  towerStep(t){
    if(t.dead)return;
    const s=t.s;
    if(t.crypto>0)return;
    if(t.type==='gate'&&t.branch&&!t.cycle){
      t.cycle=8;t.shield=Math.max(t.shield,150);t.shieldLife=8;this.event('clean',t,.55);
    }
    if(t.fire>0)return;
    if(t.type==='medic'){
      const targets=this.towers.filter(q=>q!==t&&!q.temp&&!q.dead&&q.hp<q.s.hp&&inCone(t,q))
        .sort((a,b)=>(a.hp/a.s.hp)-(b.hp/b.s.hp)).slice(0,s.count);
      if(!targets.length)return;
      for(const q of targets){
        this.heal(q,s.heal/4);this.event('heal',this.loc(t),.31,{to:this.loc(q)});
      }
      t.fire=.25;t.recoil=.64;return;
    }
    if(t.type==='wall'){
      const targets=t.blocks.filter(e=>alive(e)&&e.block===t).sort(first).slice(0,t.branch?3:1);
      if(!targets.length)return;
      t.fire=s.period;t.recoil=1;
      for(const e of targets){this.event('bash',this.loc(t),.32,{to:this.loc(e)});this.hurtEnemy(e,s.hit,t)}
      return;
    }
    if(t.type!=='gun'&&t.type!=='sand')return;
    const gun=t.type==='gun';
    const e=this.enemies.filter(e=>alive(e)&&inCone(t,e)&&(gun?!hidden(e):!e.fly)).sort(first)[0];
    if(!e)return;
    t.target=e;t.recoil=1;t.fire=s.period;
    const p=this.loc(t),q=this.loc(e);
    if(gun){
      const a=aim(t,e);t.aim=a;
      const dx=Math.sin(a),dz=Math.cos(a);
      const color=t.branch===1?'#ffda71':t.branch===2?'#50ffe8':'#68dfff';
      if(t.branch===1){
        const end={x:t.x+dx*s.range,z:t.z+dz*s.range,y:q.y};
        this.event('rail',p,.27,{to:end,color});
        for(const o of this.enemies)if(o!==e&&alive(o)){
          const x=o.x-t.x,z=o.z-t.z,projection=x*dx+z*dz;
          if(projection>0&&projection<=s.range&&Math.abs(x*dz-z*dx)<.43&&inCone(t,o)){
            this.hurtEnemy(o,Math.round(s.hit*.75),t);this.event('hit',this.loc(o),.28,{color});
          }
        }
      }else this.event(t.branch===2?'burstGun':'shot',p,.21,{to:q,color});
      if(t.branch===2)e.slow=1.25;
      this.hurtEnemy(e,s.hit,t);this.event('hit',q,.3,{color});
    }else{
      // 抛物弹按命中时的实际地面位置结算，并保留余震的落点。
      this.event('orb',p,.24,{to:q});
      this.actions.push({type:'pulse',x:q.x,z:q.z,at:this.time+.24,r:s.splash,n:s.hit,owner:t});
      if(t.branch)this.actions.push({type:'echo',x:q.x,z:q.z,at:this.time+.7,r:s.splash,n:34,owner:t});
    }
  }

  // 首领只会预报可落地的改道。生效瞬间再测入口和在途位置，若有冲突重新选点并重新预警。
  warning(e,type,preferred=null){
    if(this.warnings.some(w=>w.owner===e))return false;
    let cells=[];
    if(type==='surge'){
      cells=this.towers.filter(t=>t.node).map(t=>t.k);
      if(!cells.length)return false;
    }else{
      const start=e.t>0?e.v:e.u;
      const ahead=walk(this.net,start),group=type==='lock'?2:1,candidates=[];
      const allowed=k=>this.map.tiles.get(k)?.kind==='link'&&!this.net.closed.has(k);
      const add=arr=>{
        if(!arr.every(allowed))return;
        const f=this.topology({shut:arr});
        if(validate(this.map,f,this.enemies))return;
        const changes=differences(this.net,f);
        if(!changes.length)return;
        const i=ahead.indexOf(arr[0]);
        const inChannel=type==='lock'&&arr.every(k=>mapChannel(this.map,k));
        const score=(i>=1?80:0)+changes.length*12-Math.abs(i-3)*3+arr.length*3+(inChannel?24:0);
        candidates.push({arr,score});
      };
      if(preferred&&preferred.every(allowed))add(preferred);
      if(!candidates.length){
        for(let i=1;i+group<=ahead.length;i++)add(ahead.slice(i,i+group));
        if(!candidates.length)for(const r of this.net.routes)for(let i=1;i+group<=r.path.length;i++)add(r.path.slice(i,i+group));
        if(!candidates.length&&group===2)for(const k of ahead.slice(1))add([k]);
      }
      cells=candidates.sort((a,b)=>b.score-a.score)[0]?.arr||[];
      if(!cells.length)return false;
    }
    const label={surge:'洪峰冲击',hole:'伪路由黑洞',lock:'运维环锁死'}[type];
    const ttl=type==='surge'?1.9:2.35;
    this.warnings.push({type,owner:e,cells,label,ttl,span:ttl});
    this.notice(e.d.name+' · '+label+'预警','alert',ttl,cells[0]);
    this.event('warning',point(cells[0]),ttl);e.cast=Math.max(e.cast,.58);
    return true;
  }
  resolveWarning(w){
    const {type,owner,cells}=w;
    if(owner.dead)return;
    if(type==='surge'){
      for(const k of cells){
        const t=this.at.get(k);
        this.event('shock',point(k),.8,{r:1.4});
        if(t?.node)this.hurtTower(t,t.temp?t.hp+t.shield:360,owner);
      }
      return;
    }
    const f=this.topology({shut:cells});
    if(cells.some(k=>this.net.closed.has(k))||validate(this.map,f,this.enemies)||!differences(this.net,f).length){
      if(!this.warning(owner,type))owner.special=1;
      return;
    }
    if(type==='lock')owner.locked=true;
    if(type==='hole')owner.holes=(owner.holes||0)+1;
    this.effects.push({type,k:cells[0],cells,ttl:type==='hole'?8:10});
    this.reroute(w.label,cells[0],f);
    this.event('shock',point(cells[0]),1.1,{r:1.6});
  }
  bossStep(e){
    const hp=e.hp/e.max;
    const stage=n=>{
      e.phase=n;e.phaseAt=this.time;e.cast=.62;this.event('phase',e,1.2,{r:2.8,color:e.d.color});
      this.notice(e.d.name+' · '+e.d.phases[n],'alert',2.4,tileOf(e));
    };
    const summon=(type,n)=>{
      for(let i=0;i<n;i++)this.spawn(type,e.entry,{k:e.u,v:e.v,t:e.t,wait:.08+i*.42});
    };
    if(e.type==='swarm'){
      if(!e.special){e.special=this.warning(e,'surge')?8:1.5}
      if(hp<=.6&&e.phase===0){stage(1);summon('worm',5)}
      if(e.phase&&hp<=.29&&!e.burst){e.burst=1;summon('worm',3)}
    }
    if(e.type==='mirage'){
      if(!e.special&&(e.holes||0)<2)e.special=this.warning(e,'hole')?16:1.45;
      if(hp<=.55&&!e.phase){stage(1);e.storm=0}
      if(e.phase){
        e.storm=decay(e.storm);
        if(!e.storm){
          e.storm=4.5;this.event('storm',e,1.2,{r:3.65});
          for(const t of [...this.towers])if(dist2(t,e)<3.65**2){t.shield*=.25;this.hurtTower(t,48,e)}
        }
      }
    }
    if(e.type==='shade'){
      if(!e.phase&&(hp<=.72||e.age>=10)){stage(1);summon('horse',4)}
      else if(e.phase===1&&(hp<=.4||e.age>=20)){stage(2);e.special=0}
      if(e.phase===2&&!e.special&&!e.locked)e.special=this.warning(e,'lock')?13.5:1.45;
      if(e.phase>0){
        e.burst=decay(e.burst);
        if(!e.burst){
          e.burst=4.25;this.event('shock',e,.8,{r:2.25});
          for(const t of [...this.towers])if(dist2(t,e)<2.25**2)this.hurtTower(t,55,e);
        }
      }
    }
  }
  timers(){
    for(const [k,v] of this.gaps){const n=decay(v);if(n)this.gaps.set(k,n);else{this.gaps.delete(k);this.version++}}
    for(const k of Object.keys(this.cool))this.cool[k]=decay(this.cool[k]);
    for(const t of [...this.towers]){
      t.age+=STEP;
      const encrypted=t.crypto;
      for(const c of ['cd','crypto','fire','shieldLife','cycle'])t[c]=decay(t[c]);
      if(encrypted&&!t.crypto)this.version++;
      if(!t.shieldLife)t.shield=0;
      t.flash=decay(t.flash,STEP*5);t.recoil=decay(t.recoil,STEP*3.8);
      t.yaw=rotate(t.yaw,t.recoil&&t.aim!=null?t.aim:t.angle,STEP*14);
      if(t.temp){
        t.ttl=decay(t.ttl);
        if(!t.ttl)this.remove(t,false,true);
      }else if(t.node&&this.active){
        this.score.held+=STEP;t.signal+=STEP;
        if(t.signal>=14-1e-8){t.signal=0;this.addIntel(1);this.event('intel',t,.98)}
      }
    }
    for(const b of [...this.effects]){
      b.ttl=decay(b.ttl);
      if(!b.ttl){
        this.effects=this.effects.filter(a=>a!==b);
        this.reroute(b.type==='slow'?'协议复原':b.type==='hole'?'黑洞消散':'运维环恢复',b.k);
      }
    }
    for(const w of [...this.warnings]){
      w.ttl=decay(w.ttl);
      if(!w.ttl||w.owner.dead){
        this.warnings=this.warnings.filter(a=>a!==w);
        this.resolveWarning(w);
      }
    }
  }
  step(){
    if(this.over)return;
    this.frame++;this.time=this.frame*STEP;this.surge=decay(this.surge,STEP*1.5);
    this.fx=this.fx.filter(a=>this.time-a.born<=a.duration);
    this.timers();
    if(!this.active){this.readyTime+=STEP;return}
    this.activeTime+=STEP;this.waveTime+=STEP;
    if(this.waveTime<=55){
      this.income+=1.05*STEP;
      if(this.income>=1){this.income--;this.addFunds(1)}
    }
    while(this.queue.length&&this.queue[0].t<=this.waveTime+1e-8){
      const q=this.queue.shift();this.spawn(q.type,q.entry);this.version++;
    }
    if(this.actions.length){
      const now=this.actions.filter(a=>a.at<=this.time+1e-8);
      if(now.length){
        this.actions=this.actions.filter(a=>a.at>this.time+1e-8);
        for(const a of now)this.blast(a,a.r,a.n,a.owner,a.type);
      }
    }
    if(this.orderNow||this.frame%9===0){this.orderNow=false;this.orders()}
    this.block();
    const scanners=this.towers.filter(t=>t.type==='sand');
    const count=this.enemies.length;
    for(let i=0;i<count;i++){this.enemyStep(this.enemies[i],scanners);if(this.over)return}
    for(const t of this.towers)this.towerStep(t);
    this.enemies=this.enemies.filter(alive);
    if(!this.waveLeft&&!this.demo)this.finish();
  }
}

