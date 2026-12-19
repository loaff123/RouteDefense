import {phrases} from './english.mjs';

// The simulation also uses its messages to time audio cues and expire warnings.
// Translate only at the last step before presenting them, including canvas HUD text.
export let chinese = globalThis.document?.documentElement.lang === 'zh-CN';
const keys = Object.keys(phrases).sort((a,b)=>b.length-a.length);
const pattern = new RegExp(keys.map(key=>key.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')).join('|'),'g');
const replace = key=>phrases[key];

export function display(text){
  if(chinese || !text || !/[\u3000、。\u4e00-\u9fff]/.test(text)) return text;
  if(Object.hasOwn(phrases,text)) return phrases[text];
  // Plural labels and wave numbers depend on the numbers in the live game.
  return text.replace(/第 (\d+) 波已清除/g,'Wave $1 cleared')
    .replace(/第 (\d+) 波小结/g,'Wave $1 report')
    .replace(/第 (\d+) 波参数/g,'Wave $1 stats')
    .replace(/第 (\d+) 波/g,'Wave $1')
    .replace(/1 中枢 ·/g,'1 core ·')
    .replace(/([0-9]+) 交换节点/g,'$1 nodes')
    .replace(/([0-9]+) 波/g,'$1 waves')
    .replace(/([0-9]+) 个在途目标掉头。/g,'$1. ')
    .replace(/有 1 个伪热点从/g,'One Rogue AP from')
    .replace(/(\d+) 伤害 \/ (\d+) 击退/g,'$1 DMG / $2 kills')
    .replace(/^(.+?)隔离(?=   |$)/g,'$1 isolated')
    .replace(pattern,replace)
    .replace(/ +\./g,'.');
}

// Apply translations to visible text and accessible labels. SVG paths, actions,
// classes and simulation identifiers stay exactly as the renderer emitted them.
export function markup(source){
  if(chinese || !source)return source;
  return source.replace(/(aria-label="|title=")([^"]*)(")|(^|>)([^<>]*)(?=<|$)/g,
    (_,attribute,value,quote,open,body)=>attribute
      ? attribute+display(value)+quote
      : open+display(body));
}

export function languageButton(){
  return '<button data-act="language" class="btn langSwitch" lang="'+(chinese?'en':'zh-CN')+'">'+
    (chinese?'English':'中文')+'</button>';
}

export function switchLanguage(){
  chinese=!chinese;
  document.documentElement.lang=chinese?'zh-CN':'en';
  document.title=chinese?'网络安全攻防战 · 汐域':'Route Defense · Xiyu';
  document.getElementById('stage').ariaLabel=chinese?'三维网络战场':'3D network battlefield';
  document.querySelector('meta[name="description"]').content=chinese
    ?'汐域守护进程 · 三维动态路由塔防。隔离节点，维持连通，守住中枢。'
    :'Close gates, reroute threats and defend the cores in three 3D tower defense sectors.';
  const url=new URL(location.href);
  url.searchParams.set('lang',chinese?'zh':'en');
  // A sandboxed iframe on a game portal can disallow history changes.
  try{history.replaceState(history.state,'',url)}catch{}
}
