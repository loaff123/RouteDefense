import {MAPS,X,Z,colors,place,network,validate,differences} from './net.mjs';
import {FOES,ITEMS,TOWERS,CARDS,stats,specLines,foeHP,NODE_GAP} from './catalog.mjs';
import {schedule} from './waves.mjs';
import {title,grid,sec} from './interface.mjs';
import {icon,button,img,money,fmt} from './icons.mjs';

const tabs=['防守入门','设备手册','威胁档案','战术道具','协议与状态','战区试算'];
const symbols=['radar','chip','warn','backup','book','network'];
const tag=(name,value)=>`<span class="factPill">${name}<b>${value}</b></span>`;
function intro(){
  const steps=[
    ['gate','试算改道','把网闸从底栏拖到西边界。实线为现有道路，虚线为候选路径。观察 A 多走的时间，并确认能在东侧接住两路流量。'],
    ['gun','重叠射界','在 A 入口下方的平台放拦截器，指向东北的弯道。单击锁定朝向，再确认部署。用沙箱覆盖东西两侧的汇流点。'],
    ['wall','守住薄弱点','点击开始波次。用普通链路的防火墙牵制，再让远程塔输出。洪泛团会主动攻闸，留够算力修塔或改用旁路。'],
    ['medic','保持防线在线','加密会使攻击和治疗中断。修复进程能治疗其他设备，主动技能还能解除加密。每波前检查左右入口与空中预报。']
  ];
  return `<div class="introGrid">
    <div><div class="manualHeader">守护进程 · 第一次布防</div>
    <p>蛰影将恶意程序混入业务流量。你可以阻挡入侵，却必须为每个入口和每个在途地面目标保留通路。完整度归零即失守，守完最后一波即胜利。</p>
    <div class="lessons">${steps.map(([k,name,text],i)=>`<article>${img(k)}<div><strong><i>0${i+1}</i>${name}</strong><p>${text}</p></div></article>`).join('')}</div></div>
    <section class="controls"><div class="manualHeader">操作速查</div>
    ${grid([['环绕视角','中键拖动'],['平移视角','Shift ＋ 中键'],['缩放 / 复位','滚轮 / F'],['部署或投放','拖放卡片 · 再确认'],['点选卡片','1 — 9'],['选中地块','Shift ＋ 左键'],['确认 / 开波','Enter'],['取消 / 战斗菜单','Esc 或右键取消'],['旋转拦截器','R / Shift ＋ R'],['使用选中塔技能','Q'],['暂停 / 变速','空格 / V'],['空中航线 / 网段标注','G / L'],['手册 / 静音','H / M']])}
    <div class="tipLine">准备期没有倒计时。点“手动接入”可切换自动模式，后续波次间隔 6 秒。暂停时仍能布防。点敌人查看白色行进轨迹。</div></section></div>`;
}
function devices(id){
  const d=TOWERS[id];
  const branches=[0,...d.upgrades.map((_,i)=>i+1)];
  return `<div class="entryLead">${img(id)}<div><small>设备档案　/　${d.role} · ${d.surface}</small><h2>${d.name}</h2><p>${d.text}</p></div>
    <div class="tagCost">${money(d.cost,d.intel)}${id==='wall'?'<small>节点另耗 2 情报</small>':''}</div></div>
    <div class="branchGrid" style="--count:${branches.length}">
    ${branches.map(j=>{
      const s=stats(id,j);
      return `<div class="variant ${j?'':'base'}">
       <div class="branchHead">${img(id,j)}<div><small>${j?'Ⅱ 级 · '+(branches.length>2?'分支 '+(j===1?'A':'B'):'升级'):'Ⅰ 级 · 部署'}</small>
       <h3>${s.name||d.name}</h3></div></div>
       <div class="tagCost">${j?money(s.price,s.intel):money(d.cost,d.intel)}</div>
       ${grid(specLines(s))}
       <p>${s.text||d.text}</p>
      </div>`;
    }).join('')}</div>
    <div class="tipLine">${d.upgrades.length>1?'同一设备只能选择一个分支。':''}${d.base.skill?'选中后按 Q 或点击“'+d.base.skill+'”释放。':''}升级仅补充新增的最大耐久。撤下退还 55% 已付算力，情报不退。</div>`;
}
const extended={
  worm:'蜜罐能把它从主路吸引来。若蠕虫在抵达第一个直通节点前就被消灭，不会留下副本。',
  flood:'在 3.5 格内搜索隔离点，沿可通行边接近；每 1.28 秒冲击一次。若相邻链路上的防火墙先截停它，必须先打穿防火墙。',
  horse:'伪装外形为浅色封装包。检查交战区的检测覆盖，避免贯穿或溅射先触发载荷；一旦显形，本次入侵不再伪装。',
  ransom:'加密不会撤掉节点隔离或清空阻挡。用备份还原清除单点加密，或用冗余切换保护一组塔。',
  air:'按 G 查看无线层航线。对地沙箱、防火墙和旧协议都不能影响它；要预留定向火力。',
  shell:'每轮护盾量为 58 ＋ 当前波次 × 3。护盾可被打破，刷新取较高值。它不会为自己加盾。',
  swarm:'第 14 波。洪峰预警 1.9 秒，护盾可以代受伤害。生命低于 29% 时再次释放蠕虫，务必保护节点。',
  mirage:'第 15 波。路由风暴每 4.5 秒清除 3.65 格内友塔现有护盾的 75% 并造成 48 伤害。留意各入口的目标核心。',
  shade:'第 16 波。潜伏时必须用沙箱保持检测，提权后每 4.25 秒冲击 2.25 格内设备。破坏前观察锁定预警，检查两侧的备用火力。'
};
function threats(id,a){
  const d=FOES[id],boss=d.boss;
  const map=boss?MAPS.find(m=>m.boss===id):MAPS[a.sector];
  const w=boss?map.waves:a.game?.wave||1;
  const hp=foeHP(id,map.index,w);
  const rows=[['生命值',hp],['基础速度',d.speed+' 格/秒'],['阻挡占用',d.load||'无线层'],['突破损失','−'+d.leak+' 完整度'],['击退回收','+'+d.loot+' 算力']];
  if(d.hit)rows.push(['常规攻击',d.hit+' / '+d.period+' 秒']);
  return `<div class="enemyReader">
    <section class="threatArt" style="--tint:${d.color}"><i></i>${img(id)}<span>${boss?'BOSS　/　':'THREAT　/　'}${id.toUpperCase()}</span></section>
    <section><small class="overline">${map.title} · 第 ${w} 波参数</small><h2>${d.name}</h2>
    <div class="redText">${d.role}</div>
    ${grid(rows)}
    <p>${d.text}</p>
    ${boss?`<div class="phases">${d.phases.map(p=>'<b>'+p+'</b>').join('<i>→</i>')}</div>`:''}
    <div class="tipLine">${extended[id]}</div></section>
  </div>`;
}
function items(){
  return `<div class="manualHeader">应急响应 · 投放前先确认范围</div>
    <div class="branchGrid itemShelf" style="--count:3">${Object.entries(ITEMS).map(([id,d])=>`<article class="variant" style="--tint:${d.color}">
      <div class="toolArt">${id==='seal'?img(id):icon(id)}</div>
      <h3>${d.name}</h3><div class="tagCost">${money(d.cost,d.intel)}</div>
      ${grid([['适用目标',d.surface],['冷却',d.cd+' 秒'],['生效时长',d.duration?d.duration+' 秒':'立即']])}
      <p>${d.text}</p></article>`).join('')}</div>
      <div class="tipLine">确认时会重新检查资源、位置与连通性。无效操作不会花费资源或触发冷却。应急隔离器也会触发旁路保护。</div>`;
}
function rules(){
  const notes=[
    ['network','地形与代价','十字平台只能架设远程及修复设备。灰蓝链路可阻挡，金色斜纹为旧链路，速度减半并揭露木马。设施、公网流与气隙不可通过。无线层直飞最近中枢。'],
    ['node','隔离与旁路','绿色菱形节点可直通。放置防火墙、网闸或应急隔离器会截断整格。撤下、击毁或过期后旁路直通，'+NODE_GAP+' 秒内不能再次隔离。首领改道前先预警，红色锁定或紫色黑洞消失后重新通行。'],
    ['pulse','路由与覆盖','各入口选择通行时间最少的路，在途中也能掉头。每段边的两半分别按所在格协议计时。预览以标准 1 格/秒估算，覆盖取可开火拦截器和沙箱射界的并集，不含阻挡、隐身与未来冷却。'],
    ['shield','阻挡与优先级','火力优先锁定沿可用路线最靠近出口的有效目标。超出容量的敌人可通过。能攻塔的敌人会反击阻挡塔，木马和加壳器被拦 3.5 秒后脱离。节点防火墙也会拦截相邻路敌。原地攻打同一设备 20 秒后，攻击翻倍，之后每 5 秒再加一份基础伤害。'],
    ['radar','检测与隐匿','伪装木马和潜伏蛰影不能被单体主动锁定，但可以被贯穿或溅射波及。木马经检测、阻挡或旧协议后一直显形。蛰影离开沙箱覆盖后会恢复潜伏，直至提权。'],
    ['backup','护盾、加密与治疗','护盾先于生命吸收伤害，同类刷新取更高值。加密时停止攻击、检测、治疗和释放技能，阻挡与隔离保留。修复进程不治疗自身或临时隔离器。用冗余切换或备份还原清除加密。'],
    ['chip','算力','每波交战前 55 秒，每秒积累 1.05 算力。击退敌人和完成波次获得额外算力。撤下返还已投入算力的 55%（向下取整），被毁不退款。'],
    ['intel','情报','完成非最终波获得 1 情报，三路洪峰为 3。每击退 4 个洪泛团、勒索者或加壳器获得 1 情报。交战中每处常设隔离每 14 秒产出 1 情报。情报和算力不能互换。']
  ];
  return `<div class="protocols">${notes.map(([i,t,p])=>`<article><h3>${icon(i)}${t}</h3><p>${p}</p></article>`).join('')}</div>`;
}

// 战区试算调用正式路由器，隔离集合独立，不修改当前对局。
export function diagram(map,f,base=null){
  const ux=k=>X(k)*22+23,uz=k=>Z(k)*22+22;
  const lines=[];
  for(const k of map.roads){
    for(const v of map.adj[k])if(v>k)lines.push(`<path d="M${ux(k)} ${uz(k)}L${ux(v)} ${uz(v)}" stroke="${map.tiles.get(k).old||map.tiles.get(v).old?'#bb793b':'#3e5c79'}" stroke-width="6"/>`);
  }
  const routes=(net,old)=>net.routes.map(r=>{
    const d={A:-3,B:3,C:0}[r.id]+(old?(r.id==='A'?-2.6:2.6):0);
    return `<polyline points="${r.path.map(k=>(ux(k)+d)+','+(uz(k)+d)).join(' ')}" stroke="${colors[r.id]}" stroke-width="${old?2.36:2.4}" ${old?'stroke-dasharray="4 3" opacity="1"':''} stroke-linejoin="round"/>`;
  }).join('');
  const nodes=map.nodes.map(n=>{
    const blocked=f.closed.has(n.k);
    return `<g transform="translate(${ux(n.k)} ${uz(n.k)})" data-act="trial:${n.k}" class="mapNode"><title>${n.name}</title>
      <circle r="11" fill="transparent"/><path d="M0-8 8 0 0 8-8 0Z" fill="#091628" stroke="${blocked?'#ff6f78':'#57f5c4'}" stroke-width="2.5"/>
      ${blocked?'<path d="M-3-3L3 3M3-3L-3 3" stroke="#ff6f78" stroke-width="1.8"/>':''}</g>`;
  }).join('');
  const heads=[...map.entries,...map.exits].map(t=>`<circle cx="${ux(t.k)}" cy="${uz(t.k)}" r="10.25" fill="${colors[t.id]}"/><text x="${ux(t.k)}" y="${uz(t.k)+4.3}" fill="#09182c">${t.id}</text>`).join('');
  return `<svg class="diagram" viewBox="0 0 ${map.w*22+25} ${map.h*22+22}" fill="none" text-anchor="middle">
   ${map.index===1?'<path d="M0 132H440" stroke="#af8efb52" stroke-width="13"/>':map.index===2?'<rect x="147" y="102" width="104" height="82" fill="#fe964715" rx="9" stroke="#ff89498c" stroke-dasharray="4 4"/>':''}
   ${lines.join('')}${base?routes(base,false):''}${routes(f,!!base)}${nodes}${heads}</svg>`;
}
function trials(a){
  const m=MAPS[a.trialMap],base=network(m),f=network(m,a.shut);
  const changed=differences(base,f);
  return `<div class="trialHead"><div>${MAPS.map(map=>button('','trialMap:'+map.index,map.title,a.trialMap===map.index?'on':'')).join('')}</div>
    <span>按 1 格/秒试算 · 不影响对局</span>${button('orbit','trialReset','复位')}</div>
    <div class="trialGrid"><div class="mapReader">${diagram(m,f,a.shut.length?base:null)}
      <p>点选菱形节点试算隔离。实线保留原路，虚线显示试算路径。</p>
      <div class="triggers">${m.nodes.map(n=>button('node','trial:'+n.k,n.name,a.shut.includes(n.k)?'blocked':'')).join('')}</div>
    </div>
    <div><h2>${m.title}</h2><p>${m.story}</p>
    <div class="routeData">${f.routes.map((r,i)=>{
      const orig=base.routes[i];
      return `<div style="--path:${colors[r.id]}"><strong>${r.id}　${r.name}</strong><span>→ ${r.exit}</span><b>${sec(r.secs)} s</b>
        <small>${changed.includes(r)?'原 → '+orig.exit+'　'+sec(orig.secs)+'s':'未变'}</small></div>`;
    }).join('')}</div>
    <div class="tipLine ${a.trialError?'bad':''}">${a.trialError||m.advice}</div>
    <p class="muted">${m.exits.map(q=>q.id+' '+q.name).join('　 /　 ')}<br>${m.flood?'三路洪峰 · 第 '+m.flood+' 波　 /　 ':''}第 ${m.waves} 波 · ${FOES[m.boss].name}</p></div></div>`;
}
export function manualHTML(a){
  const tab=a.page;
  const list=tab===1?TOWERS:tab===2?FOES:null;
  const id=list?(a.unit in list?a.unit:Object.keys(list)[0]):null;
  const content=tab===0?intro():tab===1?devices(id):tab===2?threats(id,a):tab===3?items():tab===4?rules():trials(a);
  const rail=list?`<div class="rail">${Object.entries(list).map(([k,d])=>`<button class="${k===id?'on':''}" data-act="unit:${k}">${img(k)}${d.name}${d.boss?'<small>首领</small>':''}</button>`).join('')}</div>`:'';
  return `${title('book','作战手册',button('cross','close','','bare','关闭手册'))}
    <div class="tabs">${tabs.map((t,i)=>button(symbols[i],'tab:'+i,t,tab===i?'on':'')).join('')}</div>
    <div class="manualBody">${rail}<div class="page">${content}</div></div>`;
}
export function manualAction(a,cmd,param){
  const n=+param;
  if(['manual','foe','guide'].includes(cmd)){
    a.page=cmd==='foe'?2:0;a.unit=param||null;a.trialMap=a.sector;a.shut=[];a.trialError='';
  }else if(cmd==='tab'){a.page=n;a.unit=null}
  else if(cmd==='unit')a.unit=param;
  else if(cmd==='trialMap'||cmd==='trialReset'){
    if(cmd==='trialMap')a.trialMap=n;
    a.shut=[];a.trialError='';
  }else if(cmd==='trial'){
    const m=MAPS[a.trialMap],nodes=a.shut.includes(n)?a.shut.filter(k=>k!==n):[...a.shut,n];
    const err=validate(m,network(m,nodes));
    a.trialError=err?'拒绝隔离 · '+err.reason:'';
    if(!err)a.shut=nodes;
  }
  a.open('manual',manualHTML(a));
}

