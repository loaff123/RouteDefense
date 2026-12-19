import {MAPS} from './net.mjs';
import {FOES} from './catalog.mjs';
import {icon,crest,button,img,fmt} from './icons.mjs';
import {chinese,languageButton} from './locale.mjs';

const emblems=[
 '<path d="M7 48V23l15-8 11 7v28m-26-27 13 7 13-8M20 30v25m4-41V8l12-6 18 10v28l-9 6V20L24 9M45 20l9-8M12 30v12m15-12v12m3-28 10 6m-6 1 6 4m-6 2 6 4m-6 2 6 4M4 50l15 8 21-11"/>',
 '<path d="M3 35c9-14 31-25 50-22 11 4-5 28-30 34C9 51-3 48 3 35Zm18 9 8-25m7 23-6-24 15 9m-16-8L16 28m0 0 7 16 21-15M15 29C10 17 13 8 20 8c12-1 28 17 29 32 1 17-13 18-25 8"/><circle cx="30" cy="16" r="5"/><circle cx="14" cy="29" r="4"/><circle cx="22" cy="45" r="4"/><circle cx="45" cy="28" r="4"/>',
 '<path d="M31 4 12 15v7l-6 4v17l24 13 24-13V26l-6-4v-7L31 4ZM12 15l18 10 18-10M30 25v14M12 22v8l18 10 18-10v-8M6 35l24 13 24-13M30 48v8M20 15l11-6 10 6-11 6-10-6Z"/>'
];
export function emblem(i){return `<svg viewBox="0 0 60 60" class="emblem" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${emblems[i]}</svg>`}
export const demos=[
 {name:'分段取舍',duration:20,hint:'隔离西边界，使门户流量经 DMZ 互联掉头汇流。',unit:'gate'},
 {name:'旁路直通',duration:18,hint:'洪泛团冲垮汇聚网闸。降级专线协议，分散压力。',unit:'flood'},
 {name:'蛰影现身',duration:20,hint:'首领锁死运维环。释放冗余切换，抢救加密设备。',unit:'shade'}
];
export function homePage(a){
  const map=MAPS[a.sector];
  return `<div class="homeShade"></div>
    <header class="homeHead">
      <div class="homeBrand">${crest}<b>汐域</b><span>守护进程</span></div>
      <div class="nav">
        <span class="online"><i></i>系统在线</span>
        ${languageButton()}
        ${button('book','manual','作战手册','headHelp')}
        ${button(a.audio.muted?'mute':'volume','sound','','square','声音设置  M')}
        ${button('options','settings','','square','终端设置')}
        ${document.fullscreenEnabled?button('expand','full','','square','全屏切换'):''}
      </div>
    </header>
    <div class="homeWrap">
      <div class="homeContent">
        <div class="eyebrow"><i></i> 汐域防卫系统 <span> / </span> 动态路由塔防</div>
        <h1>${chinese?'<span>网络安全</span><em>攻防战</em><small>ROUTE<br>DEFENSE</small>':'<span>ROUTE</span><em>DEFENSE</em>'}</h1>
        <p>蛰影已潜入汐域。调度防线，守住数据中枢。</p>
        <div class="zoneTitle"><b>选择战区</b><i></i><span>SECTORS　/　03</span></div>
        <div class="zones">
          ${MAPS.map(m=>`<button class="zone ${a.sector===m.index?'chosen':''}" data-act="sector:${m.index}" style="--sector:${m.accent}" aria-label="${m.title}" aria-pressed="${m.index===a.sector}">
              ${emblem(m.index)}
              <div class="zoneName"><small>S${m.code} / ${chinese?m.en:'SECTOR'}</small><strong>${m.title}</strong></div>
              <div class="zoneMeta"><b>${m.short}</b><span>${m.waves} 波</span></div>
              <div class="choice">${icon(a.sector===m.index?'tick':a.records[m.index]?.win?'shield':'arrow')}</div>
            </button>`).join('')}
        </div>
        <div class="sectorInfo" style="--sector:${map.accent}"><span>${icon('network')}${map.entries.length} 入口 · ${map.exits.length} 中枢 · ${map.nodes.length} 交换节点</span><span>${a.records[map.index]?.win?'最佳完整度 '+a.records[map.index].best+' / '+map.integrity:'最终威胁　'+FOES[map.boss].name}</span></div>
        <div class="launchGroup"><button class="btn primary connect" data-act="play:${map.index}">接入战场 ${icon('arrow')}</button>
          ${button('film','demos','实战演示','watch')}</div>
      </div>

    </div>
    <footer class="homeFoot"><span><i></i> XIYU　/　NETWORK OPERATIONS</span>
      <span>${icon('pulse')} 路由服务在线　·　本地模拟</span></footer>`;
}
export function demoGallery(){
  return `<div class="panelTitle">${icon('film')}<strong>实战演示</strong>${button('cross','close','','bare','关闭')}</div>
    <p>三次实时战斗回放，可随时暂停或退出。</p>
    <div class="reels">${demos.map((d,i)=>`<button class="reel" data-act="demo:${i}" style="--sector:${MAPS[i].accent}">
      <div class="reelArt">${img(d.unit)}<span>0${i+1}</span></div>
      <div class="reelName"><h3>${d.name}</h3><span>${d.duration} 秒</span></div>
      <b>${MAPS[i].title}</b><p>${d.hint}</p>
      <div class="reelGo">${icon('play')} 播放演示</div>
    </button>`).join('')}</div>`;
}

