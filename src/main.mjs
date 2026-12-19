import {Game,STEP,HZ} from './game.mjs';
import {MAPS,clamp,dist2,place,point} from './net.mjs';
import {keys,CARDS,ITEMS,TOWERS,inCone} from './catalog.mjs';
import {Theater} from './scene.mjs';
import {manualAction,manualHTML} from './manual.mjs';
import {markup,languageButton,switchLanguage} from './locale.mjs';
import {report,saveRecord} from './report.mjs';
import {nextHint} from './opening.mjs';
import {Sound} from './audio.mjs';
import {Director,installExport} from './director.mjs';
import {Nexus} from './nexus.mjs';
import {homePage,demoGallery} from './home.mjs';
import {icon,img,button,fmt} from './icons.mjs';
import {$,paint,updateBattle,tooltip,title,grid} from './interface.mjs';

const TAU=2*Math.PI;
const blankUI=()=>({tool:null,selected:null,hover:null,focus:null,preview:null,k:null,angle:0,locked:false,aiming:false,airGuide:false,areas:false});
const wrap=a=>(a%TAU+TAU)%TAU;
class App{
  constructor(){
    this.theater=new Theater($('stage'),$('labels'));
    this.audio=new Sound();
    try{this.theater.low=localStorage.getItem('xiyu.reduced')==='1'}catch{}
    this.exporting=false;this.demo=null;
    this.mode='';this.modal=null;this.ui=blankUI();
    this.clock=0;this.last=performance.now();this.bank=0;this.speed=1;
    this.records={};this.sector=0;
    try{this.records=JSON.parse(localStorage.getItem('xiyu.scores')||'{}')}catch{}
    this.resize();this.listen();this.home();
    $('boot').hidden=true;
    requestAnimationFrame(t=>this.loop(t));
  }
  resize(){
    const w=innerWidth,h=innerHeight;this.scale=Math.min(w/1600,h/900);
    document.documentElement.style.fontSize=this.scale+'px';
    this.theater.resize(w,h,this.scale,this.exporting);
    this.dirty=true;
  }
  play(index,demo=null){
    this.close();this.cancel();this.mode='battle';this.paused=false;this.speed=1;this.auto=false;
    this.hints=false;this.briefClosed=false;this.foldReport=false;this.compact=false;this.demo=demo;this.bank=0;
    this.sector=index;this.nexus=null;this.game=new Game(index);
    this.ui.airGuide=false;this.ui.areas=false;
    this.theater.use(this.game.map);
    this.previewStamp=null;this.paintVersion=-1;this.paintFrame=-1;this.dirty=true;this.overShown=false;this.outro=0;
    $('home').hidden=true;$('battle').hidden=false;$('labels').hidden=false;
    if(demo)demo.init(this);
    this.render(true);this.last=performance.now();
  }
  home(){
    this.cancel();this.close();this.demo=null;this.game=null;this.mode='home';
    this.paused=false;this.clock=0;
    $('home').hidden=false;$('battle').hidden=true;$('labels').hidden=true;
    this.zone(this.sector);
  }
  zone(index){
    this.sector=index;this.nexus=new Nexus(this.theater,index);
    paint('home',homePage(this));this.nexus.draw(this.clock);
  }
  open(name,body=''){
    this.modal=name;
    if(name==='menu')body=`${title('menu','战斗菜单',button('cross','close','','bare','返回'))}
      <p>汐域 / ${this.game.map.title}　·　第 ${this.game.wave} 波</p>
      ${button('play','close','继续战斗','primary stretch')}
      ${button('book','manual','作战手册','stretch')}
      ${this.game.wave===1&&!this.game.active?button('aim','togglePlan',this.hints?'结束布防提示':'开局布防参考','stretch'):''}
      ${button('volume','sound','声音设置','stretch')}
      ${button('orbit','restart','重新开始本图','stretch')}
      ${button('exit','home','返回战区选择','stretch')}`;
    if(name==='demos')body=demoGallery();
    if(name==='sound'||name==='settings'){
      const slider=(k,name)=>{
        const n=Math.round(this.audio[k]*100);
        return '<label class="settings">'+name+'<input aria-label="'+name+'" data-sound="'+k+'" id="'+(k==='level'?'volume':k)+'" type="range" min="0" max="100" value="'+n+'"><b>'+n+'%</b></label>';
      };
      body=title(name==='sound'?'sound':'options',name==='sound'?'声音设置':'终端设置',button('cross','close','','bare','返回'))+
        slider('level','主音量')+slider('music','配乐与环境')+slider('effects','战斗与界面')+
        button(this.audio.muted?'volume':'mute','mute',this.audio.muted?'打开声音  ·  M':'静音  ·  M','stretch')+
        '<div class="subTitle"><span>三维画质</span><span>逐帧导出始终使用精细画质</span></div>'+
        '<div class="row">'+button('aim','quality:full','精细','stretch '+(!this.theater.low?'on':''))+button('speed','quality:low','流畅','stretch '+(this.theater.low?'on':''))+'</div>'+
        '<p>精细模式保留多重采样抗锯齿。高分辨率下卡顿时，可降低渲染分辨率。</p>';
    }
    if(name==='result')body=report(this);
    $('modal').hidden=false;$('modal').innerHTML=languageButton()+'<div class="dialog '+name+'">'+markup(body)+'</div>';paint('tip','');
  }
  changeLanguage(){
    const scroll=['.dialog','.page','.rail'].map(sel=>[sel,document.querySelector(sel)?.scrollTop]);
    switchLanguage();
    if(this.mode==='home')paint('home',homePage(this));
    else this.render(true);
    if(this.modal){
      this.open(this.modal,this.modal==='manual'?manualHTML(this):'');
      for(const [sel,y] of scroll)if(y)document.querySelector(sel).scrollTop=y;
    }
    paint('tip','');
  }
  close(){this.modal=null;$('modal').hidden=true;$('modal').innerHTML='';this.last=performance.now();this.dirty=true}
  cancel(){
    const air=this.ui?.airGuide,areas=this.ui?.areas;this.ui=blankUI();this.ui.airGuide=!!air;this.ui.areas=!!areas;
    this.drag=null;this.middle=null;this.leftDown=null;this.dirty=true;paint('tip','');
  }
  select(o){
    this.cancel();this.ui.selected=o;this.dirty=true;
  }
  tool(k){
    this.cancel();this.ui.tool=k;
    this.dirty=true;
  }
  suggest(k){
    const g=this.game,t=g.map.tiles.get(k);
    if(!t)return Math.PI;
    const samples=g.net.routes.flatMap(r=>r.path.map(point));
    let score=-1,angle=0;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,s={...t,s:TOWERS.gun.base,angle:a};
      const n=samples.reduce((n,p)=>n+(inCone(s,p)?1:0),0);
      if(n>score){angle=a;score=n}
    }
    return angle;
  }
  target(k,lock=false){
    const u=this.ui;
    if(!u.tool)return;
    if(k!==u.k&&u.tool==='gun'&&k!=null){
      const hint=nextHint(this);
      u.angle=hint?.k===k&&hint.type==='gun'?hint.angle*Math.PI/4:this.suggest(k);
    }
    u.k=k;u.locked=lock;this.recheck(true);
    u.aiming=!!(u.tool==='gun'&&lock&&u.preview?.ghost);
    this.dirty=true;
  }
  recheck(force=false){
    const u=this.ui,g=this.game;
    if(!u.tool||u.k==null){u.preview=null;return}
    const stamp=[g.frame,g.version,u.k,u.angle,u.tool].join('/');
    if(!force&&this.previewStamp===stamp)return;
    this.previewStamp=stamp;u.preview=g.preview(u.tool,u.k,u.angle,true,u.subject?.id);
  }
  confirm(){
    const g=this.game,u=this.ui;
    if(!u.tool||u.k==null||!u.locked)return;
    const result=g.execute(u.tool,u.k,u.angle,u.subject?.id);
    if(!result.ok){this.recheck(true);this.dirty=true;return}
    if(result.tower&&this.paused)result.tower.age=.31;
    if(this.paused&&u.tool==='turn')result.there.yaw=u.angle;
    const q=result.tower||(u.tool==='turn'||u.tool==='backup'?g.at.get(u.k):null);
    this.cancel();this.briefClosed=true;
    if(q&&!this.demo&&!nextHint(this))this.select(q);
  }
  aimAt(x,y,lock){
    const u=this.ui,t=u.preview?.tile;if(!t)return;
    const p=this.theater.view.ground(x,y,.34),d=dist2(p,t);
    if(d>.18&&(lock||d<4.25**2))u.angle=wrap(Math.atan2(p.x-t.x,p.z-t.z));
    if(lock)u.aiming=false;
    this.recheck(true);this.dirty=true;
  }
  rotate(n){
    const u=this.ui;
    if(!u.locked||!['turn','gun'].includes(u.tool))return;
    u.angle=wrap((Math.round(u.angle*4/Math.PI)+n)*Math.PI/4);
    u.aiming=false;this.recheck(true);this.dirty=true;
  }
  action(action){
    const [a,param]=action.split(':'),g=this.game,u=this.ui;
    if(this.exporting||g?.over&&!this.modal&&!this.overShown)return;
    if(a==='language'){this.changeLanguage();return}
    if(this.demo&&!['exitDemo','pause','speed','sound','mute','close','manual','tab','unit','trialMap','trialReset','trial','reset','compact','quality'].includes(a))return;
    this.dirty=true;
    if(a!=='mute')this.audio.cue(['play','demos','demo','manual','sound','menu','settings'].includes(a)?'open':['cancel','close','exitDemo'].includes(a)?'cancel':'tap');
    switch(a){
      case 'cancel':this.cancel();break;
      case 'dismiss':this.briefClosed=true;break;
      case 'foldReport':this.foldReport=!this.foldReport;break;
      case 'togglePlan':this.close();this.action('hints');break;
      case 'hints':this.hints=!this.hints;this.briefClosed=!this.hints;this.cancel();break;
      case 'hintTool':{const h=nextHint(this);if(h&&!h.done)this.tool(h.type);break}
      case 'confirm':this.confirm();break;
      case 'cw':this.rotate(-1);break;
      case 'ccw':this.rotate(1);break;
      case 'place':{const k=u.selected?.k;this.tool(param);this.target(k,true);break}
      case 'upgrade':g.upgrade(u.selected,+param);break;
      case 'skill':g.skill(u.selected);break;
      case 'sell':case 'reaim':{
        const t=u.selected;if(!t?.s||t.dead)break;
        this.tool(a==='sell'?'sell':'turn');
        this.ui.subject=t;this.ui.angle=t.angle;
        this.target(t.k,true);this.ui.aiming=a==='reaim';break;
      }
      case 'compact':this.compact=!this.compact;break;
      case 'start':if(!this.paused&&!this.modal){g.start();this.briefClosed=true}break;
      case 'auto':this.auto=!this.auto;break;
      case 'flight':u.airGuide=!u.airGuide;break;
      case 'areas':u.areas=!u.areas;break;
      case 'boss':this.select(g.boss);break;
      case 'pause':if(!g.over){
        this.paused=!this.paused;this.last=performance.now();
        if(this.paused&&!this.demo)for(const t of g.towers)t.age=Math.max(t.age,.31);
      }break;
      case 'speed':this.speed=this.speed===1?2:this.speed===2?3:1;break;
      case 'reset':this.theater.view.reset();break;
      case 'close':this.close();break;
      case 'menu':this.open('menu');break;
      case 'restart':this.play(g.map.index);break;
      case 'home':case 'exitDemo':this.home();break;
      case 'play':this.play(+param);break;
      case 'sector':if(this.sector!==+param)this.zone(+param);break;
      case 'settings':this.open('settings');break;
      case 'quality':this.theater.low=param==='low';try{localStorage.setItem('xiyu.reduced',this.theater.low?'1':'0')}catch{}
        this.resize();this.render(true);this.open(this.modal);break;
      case 'full':
        if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
        else if(document.fullscreenEnabled)document.documentElement.requestFullscreen?.().catch(()=>{});
        break;
      case 'demos':this.open('demos');break;
      case 'demo':this.play(+param,new Director(+param));break;
      case 'manual':case 'guide':case 'foe':case 'tab':case 'unit':case 'trialMap':case 'trialReset':case 'trial':manualAction(this,a,param);break;
      case 'sound':this.open('sound');break;
      case 'mute':this.audio.set('muted',!this.audio.muted);this.audio.cue('tap');if(this.modal==='sound'||this.modal==='settings')this.open(this.modal);if(this.mode==='home')paint('home',homePage(this));break;
    }
  }
  hover(x,y){
    const u=this.ui;
    if(u.aiming){this.aimAt(x,y,false);return}
    const hit=this.theater.pick(this.game,x,y,u.tool);
    u.hover=hit.k;u.focus=hit.obj;
    if(u.tool&&!u.locked&&hit.k!==u.k)this.target(hit.k,false);
    $('stage').style.cursor=u.tool?'crosshair':hit.obj?'pointer':'default';
  }
  down(e){
    const x=e.clientX,y=e.clientY;
    if(this.exporting||this.modal||this.mode!=='battle'||this.demo||this.game.over)return;
    if(e.button===2){this.cancel();return}
    if(e.button===1&&e.target===$('stage')){
      e.preventDefault();this.middle={x,y,pan:e.shiftKey};$('stage').style.cursor='grabbing';return;
    }
    if(e.button!==0)return;
    const card=e.target.closest?.('[data-card]');
    if(card){
      e.preventDefault();this.tool(card.dataset.card);
      this.drag={x,y,at:{x,y},moved:false};return;
    }
    if(e.target===$('stage'))this.leftDown={x,y};
  }
  move(e){
    const x=e.clientX,y=e.clientY,m=this.middle;
    if(this.exporting||this.modal||this.mode!=='battle'||this.demo||this.game.over)return;
    if(m){
      const view=this.theater.view;
      if(m.pan||e.shiftKey)view.pan(x-m.x,y-m.y);else view.orbit(x-m.x,y-m.y);
      m.x=x;m.y=y;return;
    }
    if(this.drag){
      this.drag.at={x,y};
      if(Math.hypot(x-this.drag.x,y-this.drag.y)>5)this.drag.moved=true;
    }
    if(e.target===$('stage'))this.hover(x,y);
    else {this.ui.hover=null;this.ui.focus=null;if(!this.ui.locked&&this.ui.k!=null)this.target(null)}
  }
  up(e){
    if(e.button===1){this.middle=null;$('stage').style.cursor='default';return}
    if(e.button!==0||this.exporting||this.modal||this.mode!=='battle'||this.demo)return;
    const x=e.clientX,y=e.clientY,drag=this.drag,down=this.leftDown,u=this.ui;
    this.drag=null;this.leftDown=null;
    if(e.target!==$('stage')){if(drag?.moved)this.cancel();return}
    if(!drag&&!down)return;
    const p=this.theater.pick(this.game,x,y,u.tool,e.shiftKey);
    if(u.aiming){this.aimAt(x,y,true);return}
    if(u.tool){
      if(u.tool==='sell'||u.tool==='turn'){this.cancel();return}
      if(p.k==null){this.cancel();return}
      if(u.locked&&u.k===p.k&&!drag&&u.preview?.ok){this.confirm();return}
      this.target(p.k,true);
    }else this.select(p.obj);
  }
  key(e){
    if(this.exporting||e.repeat||e.altKey||e.ctrlKey||e.metaKey||this.game?.over&&!this.modal)return;
    if(e.target.matches?.('.langSwitch:focus-visible')&&['Enter','Space'].includes(e.code))return;
    const code=e.code;
    if(code==='Escape'){
      if(this.modal&&this.modal!=='result'){this.close();return}
      if(this.demo){this.home();return}
      if(this.mode==='battle'&&!this.modal){
        if(this.ui.tool||this.ui.selected)this.cancel();else this.open('menu');
      }
      return;
    }
    if(code==='KeyM'){this.action('mute');return}
    if(this.modal)return;
    if(code==='KeyH'){this.action('manual');return}
    if(this.mode!=='battle')return;
    if(['Space','Enter'].includes(code))e.preventDefault();
    if(code==='Space')this.action('pause');
    if(code==='KeyV')this.action('speed');
    if(code==='KeyF')this.action('reset');
    if(this.demo)return;
    if(code==='KeyG')this.action('flight');
    if(code==='KeyL')this.action('areas');
    if(code==='KeyR')this.rotate(e.shiftKey?1:-1);
    if(code==='KeyQ')this.action('skill');
    if(code==='Enter'){
      if(this.ui.tool)this.confirm();else if(this.paused)this.action('pause');else this.action('start');
    }
    if(/^Digit[1-9]$/.test(code))this.tool(keys[+code.slice(-1)-1]);
  }
  listen(){
    window.addEventListener('resize',()=>{this.resize();this.render(true)});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&!this.exporting&&!this.demo&&!this.modal&&this.game?.active&&!this.paused){
        this.paused=true;this.dirty=true;
      }
      this.last=performance.now();
    });
    window.addEventListener('contextmenu',e=>e.preventDefault());
    window.addEventListener('pointerdown',e=>{
      if(this.exporting)return;this.audio.unlock();
      if(e.button===0&&(e.target.closest?.('[data-card]')||e.target===$('stage')&&this.mode==='battle'&&!this.demo))this.audio.cue('pick');
      this.down(e)
    });
    $('modal').addEventListener('input',e=>{
      const s=e.target,k=s.dataset.sound;if(!k||this.exporting)return;
      this.audio.set(k,s.valueAsNumber/100);s.nextElementSibling.textContent=s.value+'%';
    });
    $('modal').addEventListener('change',e=>{if(e.target.dataset.sound)this.audio.cue('pick')});
    window.addEventListener('pointermove',e=>this.move(e));
    window.addEventListener('pointerup',e=>this.up(e));
    window.addEventListener('pointercancel',()=>{this.middle=this.drag=this.leftDown=null});
    window.addEventListener('blur',()=>{this.middle=this.drag=this.leftDown=null});
    window.addEventListener('keydown',e=>{if(!this.exporting)this.audio.unlock();this.key(e)});
    window.addEventListener('click',e=>{
      const el=e.target.closest?.('[data-act]');
      if(el){e.preventDefault();this.action(el.dataset.act)}
      else if(e.target===$('modal')&&this.modal!=='result')this.close();
    });
    $('dock').addEventListener('pointerover',e=>{
      const k=e.target.closest?.('[data-card]')?.dataset.card;
      if(k&&!this.drag&&!this.ui.tool)tooltip(this,k);
    });
    $('dock').addEventListener('pointerout',e=>{
      if(!e.relatedTarget?.closest?.('[data-card]'))paint('tip','');
    });
    $('stage').addEventListener('wheel',e=>{
      if(this.demo||this.modal||this.mode!=='battle'||this.exporting)return;
      e.preventDefault();this.theater.view.dolly(e.clientX,e.clientY,e.deltaY);
    },{passive:false});
  }
  advance(dt){
    const g=this.game;
    if(!g||this.paused||this.modal)return;
    if(g.over){this.outro=Math.min(1.38,this.outro+dt);return}
    if(this.demo){
      const t=this.demo.t+dt*this.speed;
      if(t>=this.demo.duration){this.home();this.open('demos')}
      else this.demo.seek(t);
      return;
    }
    this.bank+=dt*this.speed;
    while(this.bank>=STEP-1e-10&&!g.over){
      this.bank-=STEP;
      if(this.auto&&g.phase==='ready'&&g.wave>1&&g.readyTime>=6&&!this.ui.tool)g.start();
      g.step();
    }
  }
  render(full=false){
    if(this.mode==='home'){this.nexus.draw(this.clock);return}
    const u=this.ui,g=this.game;
    if(u.selected?.dead||u.subject?.dead)this.cancel();
    this.ui.hint=nextHint(this);
    this.recheck();
    this.theater.draw(g,this.ui,this.demo?.t??(g.time+this.outro));
    updateBattle(this,full);
    if(g.over&&!this.overShown&&!this.demo&&!this.modal&&this.outro>=1.32){this.overShown=true;saveRecord(this);this.open('result')}
  }
  loop(t){
    requestAnimationFrame(t=>this.loop(t));
    const dt=clamp((t-this.last)/1000,0,.2);this.last=t;
    if(this.exporting)return;
    this.clock+=dt;
    this.advance(dt);
    this.render();this.audio.update(this);
  }
}
export const app=new App();
installExport(app);

