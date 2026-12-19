import {opening} from './opening.mjs';
import {chinese,languageButton,markup} from './locale.mjs';
import {colors,place,dist2,point,roadChanged} from './net.mjs';
import {keys,CARDS,TOWERS,ITEMS,FOES,specLines,NODE_GAP,fits,inCone} from './catalog.mjs';
import {hidden,coverage,attackPower} from './game.mjs';
import {icon,img,crest,fmt,money,button} from './icons.mjs';

export const $=id=>document.getElementById(id);
export const sec=n=>Number(n).toFixed(1);
const dir=['南','东南','东','东北','北','西北','西','西南'];
export const dirName=a=>dir[(Math.round(a*4/Math.PI)%8+8)%8];
export const grid=(rows,cls='')=>`<div class="facts ${cls}">${rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
export const title=(sym,name,action='')=>`<div class="panelTitle">${icon(sym)}<strong>${name}</strong>${action}</div>`;
const close=()=>button('cross','cancel','','bare close','取消 / Esc');
const moneyTag=(n,j)=>`<span class="cost">${money(n,j)}</span>`;
const placeText=(k,map)=>map.tiles.get(k).name+' · '+place(k);
const tag=(t,color)=>`<span class="tag" style="--tag:${color}">${t}</span>`;
const patch=document.createElement('template');
// 只写发生变化的文本、属性。高速变化的血量和倒计时不能打断鼠标按下与松开之间的同一次点击。
function reconcile(el,src){
  const n=Math.max(el.childNodes.length,src.childNodes.length);
  for(let i=0;i<n;i++){
    const a=el.childNodes[i],b=src.childNodes[i];
    if(!b){while(el.childNodes.length>i)el.lastChild.remove();break}
    if(!a){el.append(b.cloneNode(true));continue}
    if(a.nodeName!==b.nodeName||a.namespaceURI!==b.namespaceURI){a.replaceWith(b.cloneNode(true));continue}
    if(b.nodeType===3){if(a.data!==b.data)a.data=b.data;continue}
    for(const attr of [...a.attributes])if(!b.hasAttribute(attr.name))a.removeAttribute(attr.name);
    for(const attr of b.attributes)if(a.getAttribute(attr.name)!==attr.value)a.setAttribute(attr.name,attr.value);
    reconcile(a,b);
  }
}
export function paint(id,html){
  const e=$(id);if(e.lastSource===html&&e.lastChinese===chinese)return;
  e.lastSource=html;e.lastChinese=chinese;
  html=markup(html);
  if(!e.hasChildNodes()||!html){e.innerHTML=html;return}
  patch.innerHTML=html;reconcile(e,patch.content);
}
function top(g,a){
  const hp=Math.ceil(g.hp),pct=100*hp/g.map.integrity;
  return `<div class="brand">${crest}<div><strong>${g.map.title}</strong><small>汐域　/　SECTOR ${g.map.code}</small></div></div>
    <div class="meters">
      <div class="meter cpu" title="算力 · 部署与维护设备">${icon('chip')}算力 <b id="cpu">${g.cpu}</b></div>
      <div class="meter intel" title="情报 · 隔离、分支与战术道具">${icon('intel')}情报 <b id="intel">${g.intel}</b></div>
      <div class="meter core ${pct<=30?'low':''}" title="任一出口失守都会降低完整度">${icon('shield')}中枢完整度 <b id="hp">${hp}<em> / ${g.map.integrity}</em></b><div class="meterBar"><i style="width:${pct}%"></i></div></div>
      <div class="meter wave">${icon('pulse')}波次 <b id="wave">${fmt(g.wave)}<em> / ${g.map.waves}</em></b></div>
    </div>
    <div class="nav">
      ${a.exporting?'':languageButton()}
      ${button('aim','reset','','square','视角复位  F')}
      ${button('book','manual','','square','作战手册  H')}
      ${button(a.audio.muted?'mute':'volume','sound','','square','音量与静音  M')}
      <span class="rule"></span>
      ${button(a.paused?'play':'pause','pause','','square '+(a.paused?'on':''),a.paused?'继续  Space':'暂停  Space')}
      ${button('speed','speed',a.speed+'×','speed','切换速度  V')}
      ${a.demo?button('exit','exitDemo','退出演示','exitDemo'):button('menu','menu','','square','战斗菜单  Esc')}
    </div>`;
}
function dock(g,a){
  const ui=a.ui,paused=a.paused;
  const cards=keys.map((k,i)=>{
    const d=CARDS[k],cool=g.cool[k],item=ITEMS[k],on=ui.tool===k;
    const low=g.cpu<d.cost||g.intel<(d.intel||0);
    const middle=item&&k!=='seal'?icon(k,'itemPic'):img(k);
    const where=k==='wall'?'链路 / 节点':d.surface.replace('设备','').replace('普通','').replace('交换','').replace('受损','');
    return `<button class="card ${on?'active':''} ${item?'item':''} ${low?'poor':''}" data-card="${k}" aria-label="${d.name}" style="--tint:${d.color}">
      <span class="cardKey">${i+1}</span><span class="cardInfo">${item?icon('timer')+(cool?Math.ceil(cool):d.cd)+'s':d.role}</span>
      <div class="cardArt">${middle}</div><strong>${d.name}</strong><div class="cardBase"><span>${where}</span>${moneyTag(d.cost,k==='wall'&&ui.preview?.type===k?ui.preview.intel:d.intel)}</div>
      ${cool?`<div class="cool" style="height:${cool/d.cd*100}%"></div>`:''}
      </button>`;
  });
  const autoBtn=button('auto','auto',a.auto?'自动接入':'手动接入','auto '+(a.auto?'autoOn':''),'自动开始下一波，间隔 6 秒');
  let end='';
  if(a.demo)end=`<div class="demoMeter"><span>实战演示　${fmt(g.map.index+1)}</span><b>${fmt(Math.floor(a.demo.t))}<small> / ${a.demo.duration} s</small></b><div class="track"><i style="width:${(a.demo.t/a.demo.duration*100)}%"></i></div></div>`;
  else{
    const action=paused?'pause':g.active?'flight':'start',text=paused?'继续战斗':g.active?'威胁 '+g.waveLeft:'开始波次';
    end=`<div class="roundActions">${button(paused||!g.active?'play':'radar',action,text,'launch '+(!g.active||paused?'primary':'live'),g.active&&!paused?'切换空中航线':'快捷键 Enter')}
      ${autoBtn}</div>`;
  }
  return `<div class="cardSet">${cards.slice(0,6).join('')}</div><div class="cardSet items">${cards.slice(6).join('')}</div>${end}`;
}
function forecast(g,a){
  const next=g.forecast,active=g.active;
  const compact=a.compact;
  const list=g.map.entries.map((t,i)=>{
    const lineup=Object.entries(next[i]);
    const r=g.net.routes[i];
    return `<div class="forecastEntry" style="--path:${colors[t.id]}"><div class="entryTitle"><span>${t.id}</span><strong>${t.name}</strong><em>→ ${r.exit}</em></div>
    <div class="foes">${lineup.length?lineup.map(([k,n])=>`<button data-act="foe:${k}" title="${FOES[k].name} · ${FOES[k].role}">${img(k)}<span>${FOES[k].name}</span><b>×${n}</b></button>`).join(''):'<small>'+ (active?'无后续信号':'本波静默')+'</small>'}</div></div>`;
  }).join('');
  const boss=g.boss;
  const heading=title('traffic','流量预报',button('chevron','compact','','bare '+(compact?'rotate':''),'收放预报'));
  const hp=boss?boss.hp/boss.max*100:0;
  const warning=boss&&g.warnings.find(w=>w.owner===boss);
  const threat=warning?`<span class="bossAlert">${icon('warn')}${warning.label}　${sec(warning.ttl)} 秒</span>`:'';
  const status=boss?`<button class="boss panel" data-act="boss">${img(boss.type)}
    <div><b>${boss.d.name} · ${boss.d.phases[boss.phase]}</b><div class="track"><i style="width:${hp}%"></i></div>
    <small>${Math.ceil(hp)}%　${boss.hp} / ${boss.max}</small></div>${threat}</button>`:'';
  const count=g.active?'待接入 '+g.queue.length:'总计 '+g.current.queue.length;
  const alert=g.current.boss||g.current.peak;
  return `<div class="panel forecast">${heading}${compact?'':`<div class="subTitle ${alert?'orange':''}"><span>${g.current.name}</span><span>${count}</span></div>${list}`}</div>${status}`;
}
function compare(g,p){
  if(!p.net||!p.prev)return '';
  const change=(a,b)=>{
    const delta=Math.round((Number(sec(b))-Number(sec(a)))*10)/10;
    const display=delta?'<span class="times"><i>'+sec(a)+'</i>→'+sec(b)+'</span>':sec(b);
    return `<td>${display}<small class="${delta>0?'good':delta<0?'bad':''}">${delta>0?'+':''}${delta?sec(delta):'持平'}</small></td>`;
  };
  return `<div class="compare"><table><thead><tr><th>入口</th><th>通行 / 秒</th><th>覆盖 / 秒</th></tr></thead>
    <tbody>${p.net.routes.map((r,i)=>{
      const old=g.net.routes[i],affected=p.change.includes(r.id),exit=old.exit!==r.exit?old.exit+'→'+r.exit:'→'+r.exit;
      return `<tr><td style="color:${colors[r.id]}">${r.id} ${exit}<small>${affected?(roadChanged(old,r)?'改道':'变速'):'原路'}</small></td>
       ${change(old.secs,r.secs)}${change(p.prev[i],p.after[i])}</tr>`;
    }).join('')}</tbody></table></div>`;
}
function preview(g,ui){
  const p=ui.preview,tool=ui.tool,turn=tool==='turn',sell=tool==='sell';
  const type=sell||turn?p?.there?.type:tool,d=CARDS[type];if(!d)return '';
  const selecting=!p?.tile;
  const gun=type==='gun'&&!sell;
  let help=d.text;
  if(type==='wall')help='普通链路阻挡 3 个单位，节点部署另耗 2 情报并隔离。';
  if(gun)help=(turn?'':'选定平台后，')+'指向目标并单击锁定。按 R 旋转 45°。';
  if(sell)help='退还 55% 已投入算力。'+(p.there?.node?'解除隔离后，旁路保护 '+NODE_GAP+' 秒。':'已投入的情报不退还。');
  const cost=sell?'退还 '+moneyTag(p?.refund,0):turn?'无消耗':moneyTag(p?.cpu||d.cost,p?.intel||d.intel);
  const position=selecting?'选择'+d.surface:placeText(p.k,g.map);
  const heading=title(sell?'exit':turn?'turn':ITEMS[type]?'radar':'pad',(sell?'撤下 ':'')+d.name,close());
  const live=p&&!p.ok?`<div class="reject">${icon('warn')}${p.reason}</div>`:'';
  const rotation=gun&&!selecting?`<div class="orientation">${button('turn','ccw','','mini flip','逆时针 45°')}<span>${dirName(p.angle)} · ${p.ghost?.s.arc||120}°</span>${button('turn','cw','','mini','顺时针 45°')}</div>`:'';
  const metrics=p&&!turn&&!sell&&p.ghost?.s?.hit?grid(specLines(p.ghost.s).slice(1,3)):'';
  const critical=p?.net!==g.net||p?.change?.length||p?.ghost?.s?.hit||turn||sell;
  const cmp=p?.prev&&critical?compare(g,p):'';
  if(ui.hint?.type===tool&&!ui.hint?.done&&(!p?.tile||p.k===ui.hint.k)){
    help='建议位置 '+place(ui.hint.k)+'。'+(tool==='gun'?ui.hint.text:help);
  }
  const routeHint=g.map.index===0&&p?.k===g.map.byName['西边界']&&p.net.closed.has(p.k)
    &&p.change.includes('A')&&p.net.routes.every(r=>r.path.includes(g.map.byName['东边界']))?'A 经 DMZ 互联，与 B 汇流。':'';
  const turns=p?.turns?'<b class="good">预计 '+p.turns+' 个在途目标掉头。</b>':'';
  const desc=cmp?`<p class="micro">${routeHint}${p?.change.length?'实线当前，虚线预计。':''}${turns}按 1 格/秒估算，覆盖取可开火射界并集。</p>`:'';
  const label=gun&&ui.aiming?'按此朝向部署':sell?'确认撤下':turn?'确认转向':ITEMS[type]?'确认投放':'确认部署';
  return `<div class="panel detail preview">${heading}<div class="where">${position}</div>
    <p>${help}</p>${rotation}${cmp||metrics}${desc}${live}
    <div class="price">${cost}</div>
    ${selecting?'<div class="tipLine">拖放或点选地块以预览</div>':
    button('tick','confirm',turn?'确认转向':label,(p.ok&&ui.locked?'primary':'disabled')+' stretch')}
    ${button('','cancel','取消','stretch mutedBtn')}</div>`;
}

function towerPanel(g,t){
  const d=CARDS[t.type],s=t.s,upgrade=t.branch?s.name:'基础型';
  const life=Math.ceil(t.hp)+' / '+s.hp;
  const status=t.crypto?'加密 '+sec(t.crypto)+'s':t.shield?'护盾 '+Math.ceil(t.shield):t.node?'隔离中':'在线';
  const items=specLines(s).slice(1);
  if(t.type==='gun')items[0]=['射界',dirName(t.angle)+' · '+s.arc+'° / '+s.range+' 格'];
  if(t.node)items.push([t.temp?'有效期':'下一份情报',Math.ceil(t.temp?t.ttl:14-t.signal)+' 秒']);
  if(t.s.hit)items.push(['战果',Math.round(t.total)+' 伤害 / '+t.kill+' 击退']);
  const ups=!t.branch&&!t.temp?d.upgrades.map((up,i)=>{
    const low=g.cpu<up.price||g.intel<(up.intel||0);
    return `<button class="upgrade ${low?'poor':''}" data-act="upgrade:${i+1}">
        ${img(t.type,i+1)}<span><b>${up.name}${moneyTag(up.price,up.intel)}</b><small>${up.text}</small></span></button>`;
  }).join(''):'';
  const active=s.skill?button(t.type==='honey'?'radar':'shield','skill',s.skill+(t.cd?' · '+Math.ceil(t.cd)+'s':''),'stretch '+(t.cd||t.crypto?'disabled':'primary')):'';
  return `<div class="panel detail deviceDetail">
    ${title('chip',d.name+(t.temp?'':t.branch?' Ⅱ':' Ⅰ'),close())}
    <div class="unitSummary">${img(t.type,t.branch)}<div><strong>${t.temp?'临时设备':upgrade}</strong><span class="${t.crypto?'bad':'good'}">${status}</span></div></div>
    <div class="health"><span>耐久</span><b>${life}</b></div><div class="track"><i style="width:${100*t.hp/s.hp}%"></i></div>
    ${grid(items)}
    ${ups?`<div class="subTitle"><span>升级至 Ⅱ 级</span><span>${d.upgrades.length>1?'选择一项分支':''}</span></div>${ups}`:`<p>${s.text||d.text}</p>`}
    ${active}
    ${t.type==='gun'?button('turn','reaim','调整朝向','stretch'):''}
    ${t.temp?'':button('exit','sell','撤下　+'+Math.floor(t.spent*.55)+' 算力','stretch mutedBtn')}
  </div>`;
}
function inspect(g,o){
  if(o.s)return towerPanel(g,o);
  if(o.d){
    const d=o.d,trace=g.traceEnemy(o);
    const entries=[['生命值',Math.ceil(o.hp)+' / '+o.max],['护盾',Math.ceil(o.shield)],['入口',o.entry],['基础速度',d.speed+' 格/秒'],['完整度损失',d.leak]];
    entries.push(['当前目标',trace.name+(trace.seconds==null?'':' · '+sec(trace.seconds)+' 秒')]);
    if(o.slow)entries.push(['压制剩余',sec(o.slow)+' 秒']);
    if(o.root)entries.push(['定身剩余',sec(o.root)+' 秒']);
    if(d.range)entries.push([o.type==='ransom'?'射程':o.type==='shell'?'护盾半径':'冲闸感知',d.range+' 格']);
    if(d.hit)entries.push([o.siege>=20?'强攻':'攻击',attackPower(o)+' / '+d.period+'秒']);
    if(o.block)entries.push(['正被阻挡',CARDS[o.block.type].name]);
    if(o.target&&!o.target.dead)entries.push(['攻击目标',place(o.target.k)+' '+CARDS[o.target.type].name]);
    const stage=d.boss?d.phases[o.phase]+(o.type==='shade'&&o.phase===0&&!hidden(o)?' · 已检测':''):hidden(o)?'伪装':o.revealed?'已显形':o.siege>=20?'持续强攻':o.goal?(o.goal.node?'转向隔离点':'被蜜罐诱引'):o.fly?'无线层':'链路层';
    return `<div class="panel detail">${title('radar',d.name,close())}
      <div class="unitSummary enemy">${img(o.type)}<div><strong>${stage}</strong><span>${d.role}</span></div></div>
      ${grid(entries)}<p class="micro">白点标记当前路径。${trace.seconds==null?'交战结束后重新寻路。':'按当前协议与基础速度估算，未计交战。'}</p><p>${d.text}</p>${button('book','foe:'+o.type,'查阅档案','stretch')}</div>`;
  }
  const info={
    pad:'可部署拦截器、沙箱和修复进程。高架平台不能通行。',
    block:o.name+'占用的区域。不可通行，也不可部署设备。',
    exit:'此处是中枢。抵达此处的威胁会扣减全域完整度。',
    entry:'威胁接入点。不可部署设备，必须保持到中枢的通路。',
    node:'可在直通节点部署网闸、防火墙或应急隔离器。解除隔离后有 '+NODE_GAP+' 秒保护间隔。',
    link:'可部署防火墙和蜜罐。它们阻挡敌人进入交战，但不会切断道路。'
  };
  const old=o.road&&g.net.weight[o.k]>1;
  const surface=o.kind==='node'?(g.net.closed.has(o.k)?'已隔离':g.gaps.has(o.k)?'旁路保护 '+sec(g.gaps.get(o.k))+' 秒':'直通'):g.net.closed.has(o.k)?'道路锁定':'';
  const routes=g.net.routes.filter(r=>r.path.includes(o.k));
  const detail=routes.length&&o.road?grid(routes.map(r=>{
    const idx=g.net.routes.indexOf(r);
    return [r.id+' → '+r.exit,sec(r.secs)+' 秒 · 覆盖 '+sec(coverage(g.map,g.net,g.towers)[idx])+' 秒'];
  })):'';
  const types=keys.filter(k=>fits(k,o)&&k!=='backup');
  return `<div class="panel detail">${title('network',o.name,close())}
    <div class="where">${place(o.k)}　${surface?surface+(old?' · 旧协议':''):old?'旧链路':o.kind==='link'?'标准链路':o.id||''}</div>
    <p>${info[o.kind]}${old?'旧协议速度减半，并揭露木马。':''}</p>
    ${o.road?grid([['通行路线',routes.length?routes.map(r=>r.id+' → '+r.exit).join('　'):'暂无'],['单位通行',g.net.closed.has(o.k)?'已锁死':g.net.weight[o.k]+' 秒']]):''}
    ${detail}${types.map(k=>button('pad','place:'+k,CARDS[k].name,'stretch')).join('')}</div>`;
}
function brief(g,a){
  if(a.demo||a.briefClosed||g.active||g.wave>1)return '';
  return `<div class="panel brief">
    ${title('radar','战区简报',button('cross','dismiss','','bare','收起'))}
    <div class="bossIntro">${img(g.map.boss)}<div><small>第 ${g.map.waves} 波 · 首领</small><strong>${FOES[g.map.boss].name}</strong></div></div>
    <p>${g.map.story}</p>
    <div class="tipLine">${g.map.index===0?'将网闸拖到西边界，对比两路耗时。再在汇流点部署远程火力。':g.map.advice}</div>
    ${button('aim','hints','标出建议位置','stretch')}
    ${button('book','guide','防守入门','stretch mutedBtn')}</div>`;
}
// 波次间按实际突破和下一波流量给出建议，玩家可随时收起，不拦截地图输入。
function dispatch(g,a){
  if(a.demo||g.phase!=='ready'||g.wave<2)return '';
  const h=g.history.at(-1);if(!h)return '';
  const entries=Object.entries(h.breach).sort((a,b)=>b[1].loss-a[1].loss);
  const loss=entries.map(([id,b])=>`<div class="crossed"><b style="color:${colors[id]}">${id}</b><span>${Object.entries(b.foes).map(([k,n])=>FOES[k].name+' ×'+n).join('、')}</span><em>−${b.loss}</em></div>`).join('');
  const q=g.current.queue,air=q.filter(e=>e.type==='air');
  const leaked=t=>entries.some(([,b])=>b.foes[t]);
  const weak=g.towers.filter(t=>!t.temp&&t.hp<t.s.hp*.48).sort((a,b)=>a.hp/a.s.hp-b.hp/b.s.hp)[0];
  let advice,foe;
  if(g.current.boss){
    foe=g.map.boss;
    advice=['万傀会直接冲毁应急隔离器。在隔离点附近留修复进程，控制它释放的蠕虫。','蜃楼能让整段路断开。关注黑洞预警，两座核心都要有拦截火力。','蛰影潜伏时让沙箱照出它的位置。运维环锁死时，准备为另一侧的塔解密。'][g.map.index];
  }else if(g.current.peak){
    advice='三路洪峰同时接入。准备协议降级，优先投向聚在一起的地面敌人。';
  }else if(air.length&&(leaked('air')||!g.seen.has('air')||air.length>=6)){
    advice='有 '+air.length+' 个伪热点从 '+[...new Set(air.map(e=>e.entry))].join('、')+' 直飞。按 G 查航线，让拦截器的扇区顺着航线展开。';
  }else if(leaked('horse')){
    advice='本波有木马突破。在交叉火力的上游部署沙箱，或用防火墙让木马显形。';
  }else if(h.broken.some(t=>t.node)){
    advice='隔离点被攻破了。可让蜜罐吸引洪泛团，或退回核心附近用防火墙拖住来敌。';
  }else if(weak){
    const medic=g.towers.find(t=>t!==weak&&t.type==='medic'&&inCone(t,weak));
    advice=place(weak.k)+' 的'+CARDS[weak.type].name+'仅剩 '+Math.ceil(100*weak.hp/weak.s.hp)+'% 耐久。'+
      (medic?place(medic.k)+' 的修复进程已覆盖，开波后可治疗。危急时先用备份还原。':
       weak.type==='medic'?'无法治疗自身，可用备份还原，或让另一座修复进程支援。':'可用备份还原，或在附近部署修复进程。');
  }else if(entries.length){
    const id=entries[0][0],route=g.net.routes.find(r=>r.id===id);
    advice='检查 '+id+' 到 '+route.exit+' 的最后一段。试着让防火墙和沙箱的范围重叠，再用贯穿轨炮沿直道拦截。';
  }else{
    foe=q.find(e=>!g.seen.has(e.type))?.type;
    const text={worm:'蠕虫在直通节点复制，尽量在到达节点前拦截。',horse:'木马会伪装。用沙箱或阻挡使它显形，拦截器才能锁定它。',flood:'洪泛团会脱离主路冲闸。让火力覆盖通向闸门的相邻格。',ransom:'勒索者会加密平台。用蜜罐吸引攻击，或保留冗余切换解密。',shell:'加壳器会给同伴套盾。试试让沙箱的溅射覆盖整条队伍。'};
    advice=text[foe];
  }
  const head=title('pulse','第 '+(g.wave-1)+' 波小结',button('chevron','foldReport','','bare '+(a.foldReport?'rotate':''),'收放波次小结'));
  if(a.foldReport)return '<div class="panel dispatch folded">'+head+'</div>';
  return `<div class="panel dispatch">${head}
    <div class="subTitle"><span>击退 ${h.kills}　损失设备 ${h.broken.length}</span><b class="${h.loss?'bad':'good'}">${h.loss?'完整度 −'+h.loss:'无突破'}</b></div>
    <div class="income">本波获得 ${moneyTag(g.score.earned-h.earned,g.score.signals-h.signals)}</div>
    ${loss?'<div class="gaps">'+loss+'</div>':''}
    ${h.broken.length?'<p class="wrecks">离线记录　'+h.broken.map(t=>place(t.k)+' '+CARDS[t.type].name).join('、')+'</p>':''}
    ${advice?'<div class="tipLine">'+advice+'</div>':''}
    ${foe?button('book','foe:'+foe,'查阅'+FOES[foe].name,'stretch mutedBtn'):''}</div>`;
}
function right(g,a){
  const ui=a.ui;
  if(ui.tool)return preview(g,ui);
  if(ui.selected&&!ui.selected.dead)return inspect(g,ui.selected);
  if(ui.hint)return opening(g,ui.hint);
  return dispatch(g,a)||brief(g,a);
}
function signals(g,a){
  const pause=a.paused&&!a.modal?'<div class="signal paused">'+icon('pause')+(a.demo?' 演示已暂停':' 已暂停 · 可继续布防')+'</div>':'';
  const logs=g.log.filter(x=>g.time-x.born<x.duration&&(!x.msg.endsWith('即将失守')||g.at.has(x.k))&&(!x.msg.endsWith('预警')||g.warnings.some(w=>w.cells.includes(x.k))));
  const p=logs.find(l=>l.tone==='route'||l.msg.includes('预警')||l.msg.includes('旁路'));
  const secondary=logs.find(l=>l!==p&&!l.msg.includes('已清除   ')&&!(a.demo&&l.tone==='new'));
  return pause+[p,secondary||(!p?logs[0]:null)].filter(Boolean).slice(0,pause?1:2).map(e=>`<div class="signal ${e.tone}">${icon(e.tone==='alert'?'warn':e.tone==='route'?'network':e.tone==='ok'?'tick':'pulse')}${e.msg}</div>`).join('');
}
export function updateBattle(a,full=false){
  const g=a.game,u=a.ui;
  const tick=full||a.dirty||a.exporting||g.version!==a.paintVersion||g.frame-a.paintFrame>=6;
  if(tick){
    a.paintFrame=g.frame;a.paintVersion=g.version;a.dirty=false;
    paint('top',top(g,a));paint('left',forecast(g,a));paint('right',right(g,a));
    paint('dock',dock(g,a));paint('signal',signals(g,a));
    const start=a.auto&&g.phase==='ready'&&g.wave>1;
    const assist=u.locked&&u.preview&&!u.preview.ok?'当前操作不可用　·　请选择其他位置或按 Esc 取消':u.aiming?'指向地图并点击锁定朝向　/　R 旋转':u.locked?'Enter 确认　·　Esc 取消':u.tool?'点选或拖到高亮位置　·　Esc 取消':
      start?'下一波自动接入　'+Math.ceil(Math.max(0,6-g.readyTime))+' s':a.airGuide||u.airGuide?'空中航线已显示　·　快捷键 G':u.areas?'网段标注已显示　·　快捷键 L':'';
    paint('center',!a.demo&&assist?'<span class="assist">'+assist+'</span>':'');
    paint('keys',a.demo?`<b>实战演示  /  ${fmt(g.map.index+1)}</b><span>${a.demo.name}</span>`:'<span>中键环绕　Shift ＋ 中键平移</span><span>滚轮缩放　F 复位　L 标注</span>');
    paint('legend',`<span>${icon('node')}交换节点</span><span>${icon('road')}旧链路</span><span>${icon('pad')}设备平台</span><span>${icon('seal')}隔离中</span>`);
    const available=innerHeight-a.scale*316;
    $('legend').hidden=$('right').offsetHeight>available;
    $('keys').hidden=$('left').scrollHeight>available;
  }
  paint('caption',a.demo?`<div class="subtitle"><em>${fmt(a.demo.part)}</em><b>${a.demo.caption}</b></div>`:'');
  const p=$('pointer');p.hidden=!a.demo;
  if(a.demo){
    if(!p.hasChildNodes())p.innerHTML='<svg viewBox="0 0 40 44"><path d="M3 3 6 33 15 25 23 39 30 35 22 21 34 20Z" fill="#fff" stroke="#011423" stroke-width="2.6"/></svg>';
    a.demo.pointer=a.demo.placeCursor();
    p.style.transform='translate('+a.demo.pointer.x+'px,'+a.demo.pointer.y+'px)';
    p.classList.toggle('pressed',a.demo.pointer.pressed);
  }
  const drag=a.demo?.s.tool&&a.demo.t>a.demo.s.take&&a.demo.t<a.demo.s.drop?a.demo.pointer:a.drag?.moved?a.drag.at:null;
  if(drag&&u.tool&&CARDS[u.tool]){
    const symbol=ITEMS[u.tool]&&u.tool!=='seal'?icon(u.tool):img(u.tool);
    paint('carried','<div style="--tint:'+CARDS[u.tool].color+'">'+symbol+CARDS[u.tool].name+'</div>');
    $('carried').style.transform='translate('+Math.min(innerWidth-145*a.scale,drag.x+29*a.scale)+'px,'+Math.max(12*a.scale,drag.y-61*a.scale)+'px)';
  }else paint('carried','');
}
export function tooltip(a,k){
  const d=CARDS[k];if(!d||a.demo)return;
  const el=document.querySelector('[data-card="'+k+'"]');if(!el)return;
  const r=el.getBoundingClientRect(),n=$('tip');
  n.style.left=Math.max(12*a.scale,Math.min(innerWidth-305*a.scale,r.x+r.width/2-141*a.scale))+'px';
  const extra=k==='wall'?'节点隔离另耗 2 情报。':ITEMS[k]?'冷却 '+d.cd+' 秒。':'';
  paint('tip',`<div class="panel"><div class="tipHead"><strong>${d.name}</strong>${moneyTag(d.cost,d.intel)}</div><p>${d.text} ${extra}</p></div>`);
}

