// 汐域 / 逻辑坐标以格心为整数点，x 向东，z 向南。图不依赖渲染器。
export const key = (x, z) => z * 32 + x;
export const X = k => k & 31, Z = k => k >> 5;
export const point = k => ({x:X(k), z:Z(k)});
export const dist2 = (a,b) => (a.x-b.x)**2 + (a.z-b.z)**2;
export const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
export const lerp = (a,b,t) => a+(b-a)*t;
export const colors = {A:'#ff6b65',B:'#ffcb52',C:'#d998ff',X:'#54fff1',Y:'#63dfef'};
export const place = k => String.fromCharCode(65+X(k)) + (Z(k)+1);
export const OLD_WEIGHT = 2;
const maps = [
  {
    title:'分段内网', short:'企业内网', en:'INTRANET', code:'01', waves:14, w:17,h:11,
    boss:'swarm', accent:'#45eed8', funds:360, intel:6, integrity:20, flood:0,
    story:'门户与邮件网关同时告警。隔离西边界，让 A 经 DMZ 互联与 B 汇流。封住核心前置，两路都将绕向外环。',
    advice:'先在东侧准备火力，再隔离西边界。留一支拦截器朝向核心上空，提防绕过地面的伪热点。',
    entries:[['A','门户网站',3,0],['B','邮件网关',13,0]], exits:[['X','核心数据库',8,10]],
    paths:[
      // DMZ 与办公、业务两个纵向网段
      [3,0,3,2,13,2,13,0],[4,2,4,7,12,7,12,2],
      [1,5,15,5],[1,5,1,9,15,9,15,5],[8,7,8,10]
    ],
    nodes:[['西边界',4,5],['东边界',12,5],['核心前置',8,8]],
    old:[[5,5,11,5],[1,6,1,7]],
    platforms:[[2,1],[4,1],[6,1],[10,1],[12,1],[14,1],[3,3],[5,3],[8,3],[11,3],[13,3],
      [2,4],[7,4],[9,4],[14,4],[2,6],[5,6],[7,6],[9,6],[11,6],[14,6],
      [3,7],[13,7],[5,8],[7,8],[9,8],[11,8],[2,8],[14,8]],
    tags:[['DMZ 互联',8,2],['办公网段',4,3],['业务网段',12,3],['旧系统网段',1,6],['灾备环',14,9]],
    region:(x,z)=>z===2?'DMZ 互联':x===1?'旧系统网段':z===9||x===15?'灾备环':z===5?'旧协议互联':z>=7?'核心网段':x<8?'办公网段':'业务网段'
  },
  {
    title:'骨干流域',short:'跨网骨干',en:'BACKBONE',code:'02',waves:15,w:19,h:11,
    boss:'mirage',accent:'#ac91ff',funds:500,intel:7,integrity:20,flood:10,
    story:'跨网专线遭遇洪泛。A 默认走专线隧道，C 与 B 通过旧专线抵达 Y。切断汇聚节点，两路将转向 X。',
    advice:'两岸都要留防空火力。洪泛团会冲向闸门，准备跨岸支援，或放开旁路分担压力。',
    entries:[['A','互联网',0,1],['C','分支专线',10,0],['B','云端互联',18,2]],
    exits:[['X','数据中心 X',2,10],['Y','数据中心 Y',16,10]],
    paths:[[0,1,4,1,4,7],[4,2,18,2],[10,0,10,2],[14,2,14,7],
      [2,10,2,7,16,7,16,10],[2,10,6,10,6,7],[16,10,12,10,12,7],
      [7,2,7,0,10,0],[14,2,14,0,17,0,17,2]],
    nodes:[['专线隧道',4,5],['汇聚节点',14,5],['西岸分流',2,8],['东岸分流',16,8]],
    old:[[14,4],[4,10,5,10],[13,10,14,10],[15,0,16,0]],
    platforms:[[1,2],[2,0],[3,2],[5,1],[6,3],[8,1],[9,3],[11,1],[12,3],[13,1],[15,1],[17,3],
      [3,4],[5,4],[13,4],[15,4],[3,6],[5,6],[7,6],[11,6],[13,6],[15,6],
      [1,7],[17,7],[3,8],[5,8],[7,8],[9,8],[11,8],[13,8],[15,8],[1,9],[4,9],[14,9],[17,9]],
    tags:[['跨域路由',8,2],['旧专线',14,4],['西岸备份',5,10],['东岸备份',13,10]],
    region:(x,z)=>z<3?'跨域路由':z<=6?x<9?'专线隧道':'旧专线':z===7?'双活主干':x<9?'西岸备份':'东岸备份'
  },
  {
    title:'气隙深层',short:'工业控制',en:'AIR GAP',code:'03',waves:16,w:17,h:12,
    boss:'shade',accent:'#ffac55',funds:560,intel:7,integrity:20,flood:12,
    story:'中央气隙隔开两条狭道。A 和 B 共享西环，C 从东环下行。封闭西环，A 将走老工控总线，B 切向 Y。',
    advice:'核心前的枢纽控制整条窄道。沙箱能让潜伏首领显形，留好冗余切换，在运维环被锁时守住另一侧。',
    entries:[['A','运维跳板机',0,3],['B','办公网下行',8,0],['C','供应商远程维护',16,5]],
    exits:[['X','过程控制核心',5,11],['Y','安全联锁核心',11,11]],
    paths:[[0,3,4,3],[8,0,8,2],[16,5,12,5],[4,2,12,2],[5,11,4,11,4,2],[11,11,12,11,12,2],
      [1,3,1,9,15,9,15,5],[4,2,4,0,6,0,6,2],[10,2,10,0,12,0,12,2]],
    nodes:[['西环网桥',4,5],['东环网桥',12,7],['过程枢纽',4,10],['联锁枢纽',12,10]],
    old:[[9,2,10,2],[1,5,1,7],[15,6,15,8],[11,0]],
    platforms:[[2,2],[3,1],[5,1],[7,1],[9,1],[11,1],[13,2],[14,4],[13,6],[15,4],
      [2,4],[3,5],[5,3],[5,5],[7,3],[9,3],[11,3],[11,5],[11,7],[13,7],
      [2,7],[3,8],[5,7],[7,8],[9,8],[11,8],[14,8],[2,10],[5,10],[7,10],[9,10],[11,10],[14,10]],
    tags:[['运维环',6,2],['老工控总线',1,6],['安全总线',15,7]],
    region:(x,z)=>x<3||x>13?'老工控总线':z>9?'过程控制网':'运维环'
  }
];

function trace(line,fn) {
  let [x,z]=line;
  fn(key(x,z));
  for(let i=2;i<line.length;i+=2){
    const a=line[i],b=line[i+1];
    if(x!==a&&z!==b) throw Error('图边必须正交');
    while(x!==a||z!==b){
      const prev=key(x,z);
      x+=Math.sign(a-x);z+=Math.sign(b-z);
      fn(key(x,z),prev);
    }
  }
}
function makeMap(data,index) {
  const tiles=new Map(), roads=[], pads=[], byName={}, adj=[];
  const ensure=k=>{
    if(!tiles.has(k)){
      const t={...point(k),k,kind:'link',road:true,old:false};
      t.name=data.region(t.x,t.z);
      tiles.set(k,t);roads.push(k);adj[k]=[];
    }
  };
  for(const l of data.paths)trace(l,(k,p)=>{
    ensure(k);
    if(p!=null&&!adj[k].includes(p)){adj[k].push(p);adj[p].push(k)}
  });
  for(const l of data.old)trace(l,k=>tiles.get(k).old=true);
  const mark=(kind,id,name,x,z)=>{
    const k=key(x,z), t=tiles.get(k);
    if(!t||t.kind!=='link')throw Error('特殊地块重叠 '+name);
    Object.assign(t,{id,kind,name});
    byName[id]=k;byName[name]=k;
    return t;
  };
  const entries=data.entries.map(v=>mark('entry',...v));
  const exits=data.exits.map(v=>mark('exit',...v));
  const nodes=data.nodes.map(([n,x,z])=>mark('node',n,n,x,z));
  for(const [x,z] of data.platforms){
    const k=key(x,z);
    if(tiles.has(k)) throw Error('平台重叠 '+data.title+' '+x+','+z);
    tiles.set(k,{x,z,k,kind:'pad',name:'设备平台',road:false});pads.push(k);
  }
  const blocks=[];
  for(let z=0;z<data.h;z++)for(let x=0;x<data.w;x++){
    const k=key(x,z);
    if(tiles.has(k))continue;
    let name=['数据设施','通信设施','工控设施'][index];
    if(index===1&&z===5) name='公网流';
    if(index===2&&x>=6&&x<=10&&z>=4&&z<=7)name='中央气隙';
    const b={x,z,k,kind:'block',name,road:false};
    tiles.set(k,b);blocks.push(k);
  }
  for(const k of roads)adj[k].sort((a,b)=>b-a);
  return {...data,index,entries,exits,nodes,tiles,byName,roads,blocks,pads,adj,len:data.h*32};
}
export const MAPS=maps.map(makeMap);

// 边的前后半段分别使用各自格子的协议，故驻留与单位速度无关的耗时可严格相加。
export function field(map, shut=[], degraded=[], targets=map.exits.map(e=>e.k)) {
  const cost=new Float64Array(map.len),next=new Int16Array(map.len).fill(-1);
  const weight=new Uint8Array(map.len), closed=new Set(shut);
  cost.fill(Infinity);
  for(const k of map.roads) weight[k]=map.tiles.get(k).old?OLD_WEIGHT:1;
  for(const k of degraded)weight[k]=OLD_WEIGHT;
  const open=[];
  for(const k of targets)if(!closed.has(k)&&weight[k]){open.push(k);cost[k]=0}
  // 反向多源 Dijkstra。确定的并列次序避免无关操作引起等价路线来回跳动。
  while(open.length) {
    let b=0;
    for(let i=1;i<open.length;i++){
      const u=open[i],v=open[b];
      if(cost[u]<cost[v]||(cost[u]===cost[v]&&u<v))b=i;
    }
    const u=open[b];open[b]=open[open.length-1];open.pop();
    for(const v of map.adj[u]){
      if(closed.has(v))continue;
      const d=cost[u]+(weight[u]+weight[v])/2;
      if(d<cost[v]){
        if(!isFinite(cost[v]))open.push(v);
        cost[v]=d;next[v]=u;
      }
    }
  }
  return {weight,cost,next,closed};
}
export function walk(f,k){
  const path=[];
  if(isFinite(f.cost[k]))while(k!==-1){path.push(k);k=f.next[k]}
  return path;
}
export function network(map,shut=[],degraded=[]){
  const f=field(map,shut,degraded);
  f.routes=map.entries.map(({k,id,name})=>{
    const path=walk(f,k);
    return {k,id,name,path,exit:map.tiles.get(path.at(-1))?.id,secs:f.cost[k]};
  });
  f.slow=new Set(degraded);
  return f;
}
export function tileOf(e){return e.t<.5?e.u:e.v}
export function edgeCosts(f,e){
  const {u,v,t}=e;
  if(v<0||t===0)return [f.cost[u],Infinity];
  const a=f.weight[u],b=f.weight[v],left=Math.min(.5,t)*a+Math.max(0,t-.5)*b;
  return [f.cost[u]+left,f.cost[v]+(a+b)*.5-left];
}
export function choose(f,e) {
  if(!e.t||e.v<0) return f.next[e.u];
  const [back,front]=edgeCosts(f,e);
  return back<front-1e-8?e.u:e.v;
}
export function validate(map,f,enemies=[]) {
  const sealed=f.routes.filter(r=>!r.exit);
  if(sealed.length)return {k:sealed[0].k,keys:sealed.map(r=>r.k),reason:'将封死入口 '+sealed.map(r=>r.id+' · '+r.name).join('、')};
  for(const e of enemies){
    if(e.fly||e.dead)continue;
    const here=tileOf(e);
    if(f.closed.has(here))return {k:here,reason:place(here)+' 格内仍有在途目标，暂不能截断'};
    const [a,b]=edgeCosts(f,e);
    if(!isFinite(a)&&!isFinite(b))return {k:here,reason:'会困住 '+place(here)+' 的在途目标'};
  }
  return null;
}
export const roadChanged=(a,b)=>a.path.length!==b.path.length||a.path.some((k,i)=>k!==b.path[i]);
export function differences(a,b){
  return b.routes.filter((r,i)=>{
    const s=a.routes[i];
    return r.secs!==s.secs||roadChanged(r,s);
  });
}
export function within(map,k,r){
  const p=map.tiles.get(k);
  return map.roads.filter(v=>dist2(p,map.tiles.get(v))<=r*r&&['link','node'].includes(map.tiles.get(v).kind));
}
export function position(e){
  const {u,v,t}=e;
  e.x=lerp(X(u),X(v),t);e.z=lerp(Z(u),Z(v),t);
}

