import {icon,img,fmt,button} from './icons.mjs';
import {FOES,TOWERS} from './catalog.mjs';
import {MAPS} from './net.mjs';
import {grid} from './interface.mjs';

export function report(a){
  const g=a.game,m=g.map,win=g.phase==='win',s=g.score;
  const elapsed=fmt(Math.floor(g.activeTime/60))+' 分 '+fmt(Math.floor(g.activeTime)%60)+' 秒';
  const kills=g.history.map(w=>w.kills),maximum=Math.max(1,...kills);
  const best=Object.entries(s.damage).sort((a,b)=>b[1]-a[1])[0];
  const breach=Object.entries(s.byEntry).sort((a,b)=>b[1]-a[1])[0];
  const text=win?(g.hp===m.integrity?'全线完整，未发生中枢泄漏。':'剩余威胁已清除，业务通路保持连通。'):breach?'入口 '+breach[0]+' 的突破累计造成 '+breach[1]+' 点损失。'+m.advice:'重新检查中枢前的布防。';
  const rows=[['设备部署 / 升级',s.built+' / '+s.upgrades],['设备损失 / 撤防',s.loss+' / '+s.sold],['技能 / 道具',s.skills+' / '+s.used],['算力 / 情报获取',s.earned+' / '+s.signals],
    ['累计隔离',Math.round(s.held)+' 节点秒'],['恢复耐久',Math.round(s.saved)]];
  const chart=Array.from({length:m.waves},(_,i)=>{
    const p=g.history[i];
    const detail=p?Object.entries(p.breach).map(([id,e])=>'　'+id+' 入口 '+Object.entries(e.foes).map(([type,n])=>FOES[type].name+'×'+n).join('、')).join(''):'';
    return `<div class="waveColumn" title="第 ${i+1} 波${p?'　清除 '+p.kills+'　完整度损失 '+p.loss+detail:''}">
      <div><i style="height:${p?Math.max(3,p.kills/maximum*100):0}%" class="${p?.loss?'damaged':''}"></i></div><small>${i+1}</small></div>`;
  }).join('');
  return `<section class="endBanner ${win?'won':'lost'}">
     <div class="sealMark">${icon(win?'shield':'shieldX')}</div>
     <div><small>事件报告　 /　SECTOR ${m.code}　·　${m.title}</small>
     <h2>${win?'防守成功':'中枢失守'}</h2></div>
     <div class="endCore"><strong>${g.hp}<em> / ${m.integrity}</em></strong><small>中枢完整度</small></div>
   </section>
   <div class="reportMetrics">${[['守住波次',s.waves+' / '+m.waves],['清除威胁',s.kills],['突破数量',s.leaks],['入口改道 / 仅变速',s.changes+' / '+s.speedChanges],['交战时长',elapsed]].map(([l,q])=>`<div><b>${q}</b><small>${l}</small></div>`).join('')}</div>
   <div class="reportGrid">
     <section><div class="reportTitle">各波清除量 <span><i></i>遭突破波次</span></div>
        <div class="historyChart">${chart}</div>
        <div class="best">${best?img(best[0]):img(m.boss)}<div><small>${best?'累计输出最高':'最终威胁'}</small><b>${best?TOWERS[best[0]].name+' · '+Math.round(best[1])+' 伤害':FOES[m.boss].name}</b></div></div>
     </section>
     <section><div class="reportTitle">防线记录</div>${grid(rows)}</section>
   </div>
   <div class="tipLine">${text}</div>
   <div class="reportActions">${button('exit','home','战区选择')}${button('orbit','restart','重新开始',win&&m.index<2?'':'primary')}
    ${win&&m.index<2?button('arrow','play:'+(m.index+1),'下一战区','primary'):''}</div>`;
}
export function saveRecord(a){
  const g=a.game,i=g.map.index;
  const r=a.records[i]||{win:false,best:0,runs:0};
  r.runs++;
  if(g.phase==='win'){r.win=true;r.best=Math.max(r.best,g.hp)}
  a.records[i]=r;
  try{localStorage.setItem('xiyu.scores',JSON.stringify(a.records))}catch{}
}
