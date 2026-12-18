import {key,place} from './net.mjs';
import {CARDS} from './catalog.mjs';
import {button,icon,img} from './icons.mjs';

// 仅给出开局建议，绝不执行购买。顺序不影响正常布防或通关条件。
const plans=[
 [
   ['gate',4,5,'先看 A 到核心的耗时。这里能让 A 改过 DMZ 互联，东侧需要接住两路流量。'],
   ['gun',3,3,'炮口朝东北，指向 A 入口下方的弯道。让拦截器同时覆盖入口和横向道路。',3],
   ['sand',5,3,'守住 A 的转角，顺带检测伪装木马。洪泛团往网闸走时，这里还能继续开火。'],
   ['sand',11,3,'东侧的敌人会在这里汇流。用沙箱拦截成群的蠕虫。']
 ],
 [
   ['sand',3,6,'A 经过西岸专线。把沙箱放在专线出口，兼顾分流前的转角。'],
   ['gun',3,8,'朝北指向西岸专线，覆盖直道。后面需要在西侧补充防空。',4],
   ['sand',15,6,'在东岸接住 B 与 C。两支队伍将在这里相遇。'],
   ['gun',15,8,'朝北指向汇聚节点，覆盖从旧专线过来的敌人。',4],
   ['wall',4,7,'在西岸转角布置阻挡。下一波可在东岸追加一道防火墙。']
 ],
 [
   ['sand',5,7,'A 与 B 先从西环下来。用沙箱同时覆盖狭道和环路。'],
   ['gun',3,8,'朝北，守住西侧直道和 A 的低空航路。',4],
   ['sand',13,7,'C 到 Y 距离很短。沙箱提前揭露木马，防止它们直接入侵。'],
   ['gun',11,8,'朝北覆盖东环。不要把全部资源投向同一侧。',4]
 ]
];
const after=[
  '可开始第一波。之后优先加强西侧检测，第 6 波前在核心附近补对空拦截器。',
  '可开始第一波。两岸都要留防空火力，按 G 查看直飞线路。第 10 波将有三路洪峰。',
  '可开始第一波。优先升级西环拦截器，再为 C 的直飞航线补防。第 12 波三路洪峰。'
];
export function nextHint(a){
  const g=a.game;if(!a.hints||!g||g.active||g.wave!==1||a.demo)return null;
  const plan=plans[g.map.index];
  const n=plan.findIndex(([,x,z])=>!g.at.has(key(x,z)));
  if(n<0)return {done:true,text:after[g.map.index]};
  const [type,x,z,text,angle]=plan[n];
  return {type,x,z,text,angle,k:key(x,z),name:CARDS[type].name,n:n+1,count:plan.length};
}
export function opening(g,h){
  return `<div class="panel brief opening">
    <div class="panelTitle">${icon('aim')}<strong>开局布防参考</strong>${button('cross','hints','','bare','结束提示')}</div>
    ${h.done?'<div class="good">已有设备覆盖建议位置</div>':`<div class="bossIntro">${img(h.type)}<div>
     <small>步骤 ${h.n} / ${h.count}　·　${place(h.k)}</small><strong>${h.name}</strong></div></div>`}
    <p>${h.text}</p>
    ${h.done?'':`<div class="tipLine">把底栏的${h.name}拖到标记处，核对预览后确认。也可以自行选位。</div>
      ${button('aim','hintTool','选择'+h.name,'primary stretch')}`}
    ${button('','hints','结束提示','stretch mutedBtn')}
  </div>`;
}

