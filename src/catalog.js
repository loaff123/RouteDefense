// 同一份设备表驱动部署、升阶、战斗和手册。
export const TOWERS = {
  wall:{name:'防火墙',role:'阻挡',surface:'链路 / 节点',color:'#65c7ff',cost:65,
    text:'在普通链路上拦截并还击。在节点上隔离道路，同时拦截紧邻的过路敌人。',
    base:{hp:540,cap:3,hit:28,period:.8},
    upgrades:[{name:'阵列拒止',price:80,hp:920,cap:5,hit:38,period:.8,
      text:'加宽阻挡阵列，每次同时反击最多 3 个被拦截目标。'}]},
  honey:{name:'蜜罐',role:'诱敌',surface:'普通链路',color:'#ffba4e',cost:45,
    text:'吸引附近蠕虫、洪泛团前来攻击，勒索者优先向它开火。免疫加密，主动诱捕可定身被吸引者。',
    base:{hp:265,cap:2,range:2.65,root:3,cd:18,skill:'诱捕'},
    upgrades:[{name:'镜像池',price:65,intel:2,hp:450,range:3.6,cap:4,root:4,cd:15,
      text:'扩大诱敌半径，每诱捕一个目标，恢复 70 生命。'},
      {name:'熔断诱饵',price:65,intel:2,hp:315,range:2.8,root:3,cd:16,
        text:'诱捕时对被捕目标造成 145 伤害。被摧毁时在 1.8 格内再爆破一次。'}]},
  gate:{name:'网闸',role:'隔离',surface:'交换节点',color:'#52efd3',cost:32,intel:2,
    text:'截断节点，令敌人改道。自身无火力，受洪泛冲击。保持隔离可持续获取情报。',
    base:{hp:660},upgrades:[{name:'脉冲屏障',price:70,hp:980,
      text:'获得 150 护盾，之后每 8 秒刷新一次。加密会阻止刷新。'}]},
  gun:{name:'拦截器',role:'对空',surface:'设备平台',color:'#63b4ff',cost:90,
    text:'在定向扇区内狙击空中与地面目标，优先攻击最接近出口的可见敌人。选中后可以免费调整朝向。',
    base:{hp:235,range:3.65,arc:120,hit:34,period:.6},
    upgrades:[{name:'贯穿轨炮',price:95,intel:2,hp:335,range:4.45,arc:110,hit:51,period:.63,
      text:'沿弹道贯穿整列目标，射线上其余目标受到 75% 伤害，能波及伪装者。'},
      {name:'压制矩阵',price:90,intel:2,hp:350,range:3.85,arc:140,hit:23,period:.26,
        text:'快速连射，命中后减速 38%，持续 1.25 秒。首领减速减半。'}]},
  sand:{name:'沙箱',role:'检测',surface:'设备平台',color:'#bda3ff',cost:115,
    text:'持续检测范围内的潜伏目标并发射地面溅射脉冲。能识别木马、蛰影，不能攻击空中单位。',
    base:{hp:260,range:2.6,hit:48,period:1.32,splash:1.16},
    upgrades:[{name:'回响扫描',price:105,hp:365,range:3.05,hit:65,period:1.25,splash:1.38,
      text:'扩大检测和爆破范围，0.46 秒后在命中位置产生 34 点余震。'}]},
  medic:{name:'修复进程',role:'治疗',surface:'设备平台',color:'#55edac',cost:85,
    text:'自动治疗范围内受损比例最高的其他友塔。冗余切换为范围内设备及自身解除加密并提供 6 秒护盾。',
    base:{hp:245,range:2.75,heal:16,count:1,skill:'冗余切换',cd:22,barrier:160},
    upgrades:[{name:'双路热备',price:90,hp:360,range:3.1,heal:24,count:2,cd:19,barrier:245,
      text:'同时治疗两座友塔，扩大冗余切换范围，提高护盾强度并缩短冷却。'}]}
};
export const ITEMS={
  seal:{name:'应急隔离器',role:'隔离',surface:'直通节点',color:'#61eed2',cost:0,intel:3,cd:24,duration:12,hp:320,
    text:'隔离一个可用节点 12 秒。有 320 耐久，能被冲毁，不产出情报，不可治疗或升级。'},
  slow:{name:'协议降级',role:'减速',surface:'链路区域',color:'#ffd073',cost:0,intel:3,cd:22,duration:11,range:2.25,
    text:'使半径 2.25 格内的链路与节点使用旧协议 11 秒。地面速度减半，木马显形，并重新计算路线。'},
  backup:{name:'备份还原',role:'恢复',surface:'受损友塔',color:'#73ecba',cost:45,cd:14,
    text:'恢复一座友塔 45% 的最大生命并解除加密。也可对仅被加密的友塔使用。'}
};
export const CARDS={...TOWERS,...ITEMS};
export const keys=Object.keys(CARDS);
export const NODE_GAP=9;
export function stats(type, branch=0) {
  const d=TOWERS[type];
  return d?{...d.base,...(d.upgrades[branch-1]||{})}:ITEMS[type];
}
export function price(type,tile) {
  const d=CARDS[type];
  return {cpu:d.cost,intel:type==='wall'&&tile?.kind==='node'?2:d.intel||0};
}
export function fits(type,t) {
  if(!t)return false;
  if(type==='gate'||type==='seal')return t.kind==='node';
  if(type==='honey')return t.kind==='link';
  if(type==='wall'||type==='slow')return t.kind==='node'||t.kind==='link';
  if(type==='backup')return t.kind==='node'||t.kind==='link'||t.kind==='pad';
  return t.kind==='pad';
}
export function inCone(t,p){
  const dx=p.x-t.x,dz=p.z-t.z,d2=dx*dx+dz*dz;
  if(d2>t.s.range*t.s.range)return false;
  if(!t.s.arc)return true;
  const a=t.angle;
  return dx*Math.sin(a)+dz*Math.cos(a)>=Math.sqrt(d2)*Math.cos(t.s.arc*Math.PI/360)-1e-8;
}
export function specLines(s){
  const rows=[['耐久',s.hp]];
  if(s.cap)rows.push(['阻挡容量',s.cap]);
  if(s.range)rows.push(['半径',s.range+' 格'+(s.arc?'  ·  '+s.arc+'°':'')]);
  if(s.hit)rows.push(['攻击',s.hit+' / '+s.period+' 秒']);
  if(s.splash)rows.push(['溅射半径',s.splash+' 格']);
  if(s.heal)rows.push(['治疗 / 秒',s.heal+' × '+s.count]);
  if(s.barrier)rows.push(['护盾',s.barrier+' · 6 秒']);
  if(s.root)rows.push(['定身',s.root+' 秒']);
  if(s.cd)rows.push(['主动冷却',s.cd+' 秒']);
  return rows;
}
export const FOES={
  worm:{name:'蠕虫',role:'复制 · 近战',hp:72,speed:1.04,load:1,leak:1,loot:3,hit:25,period:1,color:'#ff5c69',
    text:'首次到达直通交换节点时复制一个 65% 生命的同伴，副本不能复制。被阻挡时撕咬防线。'},
  flood:{range:3.5,name:'洪泛团',role:'重甲 · 冲闸',hp:335,speed:.76,load:2,leak:2,loot:7,hit:58,period:1.28,color:'#ff7451',
    text:'消耗 2 个阻挡位。离开主路，从可通行一侧冲击附近的隔离设备，每击 132。突破后重新寻路。'},
  horse:{name:'木马',role:'伪装 · 载荷',hp:125,speed:1.3,load:1,leak:2,loot:4,color:'#ec76ed',
    text:'伪装时不能被单体锁定。经过旧链路、被检测或阻挡后暴露。未显形就被波及消灭，会在 1.8 格内引爆 96 点载荷。'},
  ransom:{range:2.85,name:'勒索者',role:'远程 · 加密',hp:158,speed:.91,load:1,leak:2,loot:6,hit:37,period:2.8,color:'#ff72bd',
    text:'移动中远攻 2.85 格内的设备，加密 1.65 秒。优先攻击蜜罐，其次压制未加密的设备。'},
  air:{name:'伪热点',role:'飞行 · 突防',hp:82,speed:1.48,load:0,leak:2,loot:4,color:'#ff935b',
    text:'沿无线层直飞最近的中枢，无视地面道路、协议与阻挡。用拦截器覆盖入口与核心间的直线。'},
  shell:{range:2.35,name:'加壳器',role:'群体护盾',hp:220,speed:.8,load:1,leak:2,loot:6,color:'#ffc947',
    text:'每 4 秒为半径 2.35 格内的其他威胁补充可破坏的护盾。集中火力清掉支援或用范围攻击磨穿护盾。'},
  swarm:{name:'万傀',role:'首领 · 僵尸网络',hp:4200,speed:.51,load:3,leak:16,loot:60,hit:148,period:1.45,boss:true,color:'#ff5358',
    phases:['聚合','虫潮'],text:'洪峰对隔离节点预警后造成 360 点冲击，直接冲毁应急隔离器。生命低于 60% 时在队伍中释放成群蠕虫。'},
  mirage:{name:'蜃楼',role:'首领 · 路由欺骗',hp:5050,speed:.5,load:3,leak:18,loot:65,hit:145,period:1.4,boss:true,color:'#cd7fff',
    phases:['伪路由','路由风暴'],text:'最多制造两次临时路由黑洞，每次截断道路 8 秒。生命低于 55% 时发动路由风暴，周期性削弱邻近设备的护盾并造成伤害。'},
  shade:{name:'蛰影',role:'首领 · 核心入侵',hp:5850,speed:.48,load:3,leak:20,loot:80,hit:162,period:1.36,boss:true,color:'#ff446e',
    phases:['潜伏','提权','破坏'],text:'潜伏时需要检测。生命低于 72% 或入场 10 秒后提权，护甲减伤 25% 并释放木马。低于 40% 或 20 秒后锁死前方一段运维环 10 秒。'}
};
export const codes={W:'worm',F:'flood',T:'horse',R:'ransom',A:'air',S:'shell',K:'boss'};
export const hpFactor=(index,wave)=>1+index*.075+(wave-1)*.078;
export const foeHP=(type,index,wave,clone=false)=>Math.round(FOES[type].hp*(FOES[type].boss?1:hpFactor(index,wave))*(clone?.65:1));

