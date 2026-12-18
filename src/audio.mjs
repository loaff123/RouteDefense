// 原创音序与合成器。仅处理游戏内部事件，在首次用户手势后才创建音频设备。
import {clamp} from './net.mjs';
const freq=n=>440*2**((n-69)/12);
const tracks=[
  // 机房．升起的九和弦与跳动的短拨弦
  {bpm:96,base:38,chords:[[0,3,7,14],[-5,-2,2,10],[-2,2,5,12],[-7,-4,0,7]],
    line:[7,null,14,15,null,19,null,null,17,null,14,null,10,null,null,12],pulse:[0,6,10],air:330,wind:1100},
  // 跨海光纤．交错的 3+3+2 低音、长延迟与海浪
  {bpm:108,base:41,chords:[[0,3,7,10],[-2,2,5,12],[-4,0,3,7],[-5,-2,2,5]],
    line:[19,null,null,15,null,19,null,22,null,20,null,15,null,14,12,null],pulse:[0,3,6,8,11,14],air:164,wind:540},
  // 工控．低音踏板、切分金属声和逐层上升的脉冲
  {bpm:118,base:35,chords:[[0,3,7,12],[1,5,8,12],[0,3,7,14],[-2,2,5,10]],
    line:[12,null,7,null,13,12,null,7,null,null,19,null,20,null,15,null],pulse:[0,4,7,10,12],air:91,wind:1910}
];
const bus=(ctx,dest,value=1)=>{
  const n=ctx.createGain();n.gain.value=value;if(dest)n.connect(dest);return n;
};
const ramp=(param,value,now,span=.035)=>{
  param.cancelScheduledValues(now);param.setTargetAtTime(value,now,span);
};
export class Sound{
  constructor(){
    this.muted=false;this.level=.54;this.music=.77;this.effects=.75;
    this.current=null;this.cinematic=false;this.last=new Map();this.id=0;
    try{
      const pref=JSON.parse(localStorage.getItem('xiyu.sound'));
      if(pref){
        this.muted=!!pref.muted;
        for(const k of ['level','music','effects'])if(Number.isFinite(pref[k]))this[k]=clamp(pref[k],0,1);
      }
    }catch{}
  }
  save(){
    const {level,music,effects,muted}=this;
    try{localStorage.setItem('xiyu.sound',JSON.stringify({level,music,effects,muted}))}catch{}
  }
  unlock(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
    if(!window.AudioContext||this.failed)return;
    try{
      const c=this.ctx=new AudioContext({latencyHint:'interactive'});
      const limit=this.limit=c.createDynamicsCompressor();
      limit.threshold.value=-14;limit.knee.value=8;limit.ratio.value=6;limit.attack.value=.003;limit.release.value=.145;
      const out=this.master=bus(c,c.destination,0);
      limit.connect(out);
      this.score=bus(c,limit,0);this.fx=bus(c,limit,0);
      this.pad=bus(c,this.score,.91);this.rhythm=bus(c,this.score,1.04);
      // 将重复的武器瞬态与通路、首领和技能告警分别混音。
      this.weapons=bus(c,this.fx,.75);
      const rumble=c.createBiquadFilter();rumble.type='lowpass';rumble.frequency.value=3800;
      rumble.connect(this.weapons);this.body=rumble;
      this.echo=c.createDelay(1.4);this.echo.delayTime.value=.33;
      const damp=c.createBiquadFilter();damp.type='lowpass';damp.frequency.value=2640;
      const fb=bus(c,this.echo,.29);this.echo.connect(damp);
      damp.connect(fb);damp.connect(bus(c,this.score,.27));
      const buffer=this.noise=c.createBuffer(2,Math.ceil(c.sampleRate*2.71),c.sampleRate);
      let val=52142;
      for(let k=0;k<2;k++){
        const data=buffer.getChannelData(k);
        for(let i=0;i<data.length;i++){val=(Math.imul(val,1664525)+1013904223)>>>0;data[i]=val/2147483648-1}
      }
      const flow=c.createBufferSource();flow.buffer=buffer;flow.loop=true;
      this.room=c.createBiquadFilter();this.room.type='bandpass';this.room.frequency.value=280;this.room.Q.value=.88;
      flow.connect(this.room);this.room.connect(bus(c,this.pad,.061));flow.start();
      this.sync();c.resume().catch(()=>{});
    }catch{this.failed=true;this.ctx=null}
  }
  sync(){
    const c=this.ctx;if(!c)return;
    ramp(this.master.gain,this.muted||this.cinematic?0:this.level,c.currentTime,.009);
    ramp(this.score.gain,this.music*(this.pause?.54:1.09),c.currentTime);
    ramp(this.fx.gain,this.effects,c.currentTime);
  }
  silent(yes){this.cinematic=yes;this.sync()}
  set(k,value){this[k]=value;this.save();this.sync()}
  output(src,dest,at,dur,amp,attack,pan=0,echo=false,tail=.7){
    const c=this.ctx,n=bus(c,null,0),v=n.gain;
    src.connect(n);
    v.setValueAtTime(0,at);v.linearRampToValueAtTime(amp,at+attack);
    if(tail<.95)v.exponentialRampToValueAtTime(Math.max(.0001,amp*tail),at+Math.max(attack,dur*.4));
    v.exponentialRampToValueAtTime(.00005,at+dur);v.setValueAtTime(0,at+dur+.01);
    let end=n;
    if(pan){
      end=c.createStereoPanner();end.pan.value=clamp(pan,-.93,.93);n.connect(end);
    }
    end.connect(dest);if(echo)end.connect(this.echo);
  }
  note(dest,t,hz,dur,vol,wave='sine',until=0,pan=0,attack=.006,echo=false,tail=.5){
    const o=this.ctx.createOscillator();o.type=wave;o.frequency.setValueAtTime(hz,t);
    if(until)o.frequency.exponentialRampToValueAtTime(until,t+dur*.81);
    this.output(o,dest,t,dur,vol,attack,pan,echo,tail);
    o.start(t);o.stop(t+dur+.02);
  }
  rush(dest,t,center,dur,gain,q=1.15,pan=0,attack=.003){
    const c=this.ctx,src=c.createBufferSource(),b=c.createBiquadFilter();
    src.buffer=this.noise;src.loop=true;b.type='bandpass';b.frequency.value=center;b.Q.value=q;
    src.connect(b);this.output(b,dest,t,dur,gain,attack,pan,false,.32);
    src.start(t,(t*.77)%2.36);src.stop(t+dur+.02);
  }
  playStep(cfg,i,at,sp,underFire,boss){
    const {base,chords,line,pulse,wind}=cfg,beat=i%16,bar=Math.floor(i/16),p=this.pad,r=this.rhythm;
    const chord=chords[(bar>>1)%4],root=base+chord[0];
    if(i%32===0){
      for(const [j,v] of chord.entries()){
        const f=freq(base+12+v),pos=(j-1.5)*.38;
        this.note(p,at+.018*j,f,sp*42,.046,j===1?'triangle':'sine',f*1.003,pos,sp*4,false,.7);
        this.note(p,at+.12+.012*j,f*2.007,sp*34,.013,'sine',f*1.997,-pos,sp*6.5,true,.58);
      }
      this.note(p,at,freq(root),sp*42,.085,'sine',0,0,sp*1.85,false,.66);
      this.rush(p,at,wind,sp*23,.047,1.24,bar%4?-.66:.66,sp*8);
    }
    if(i%8===0){
      const n=chord[(bar+beat/8)%4]+base+24;
      this.note(p,at,freq(n),sp*8,.032,'sine',0,beat?.67:-.65,.047,true);
      if(cfg===tracks[1])this.note(p,at+sp*1.5,freq(n+7),sp*6,.018,'sine',0,beat?-.71:.7,.026,true);
    }
    if(!underFire){
      if(beat%4===2&&bar%4<3){
        const n=base+24+chord[(bar+(beat>>2))%4];
        this.note(r,at,freq(n),sp*7.3,.047,'sine',0,Math.sin(i)*.6,.017,true,.36);
        this.note(r,at,freq(n)*2.004,.44,.017,'sine',0,Math.cos(i)*.62,.004,true,.22);
      }
      return;
    }
    if(pulse.includes(beat)||boss&&beat%4===0){
      this.note(r,at,118,.24,.17,'sine',40,0,.002,false,.34);
      this.rush(r,at,810,.063,.043,1.1);
      this.note(r,at+.026,freq(root+(beat===6?7:0)),sp*3.2,.103,'triangle',0,0,.012);
      if(cfg===tracks[2])this.rush(r,at+.042,612,.089,.18,3.5,beat%2?.25:-.26);
    }
    if(beat===4||beat===12){
      this.rush(r,at,1530,.196,.124,.8,.17);
      this.note(r,at,198,.164,.049,'triangle',126);
    }
    if(beat%4===2||boss&&beat%2)this.rush(r,at,5800,.074,.059,.81,beat<8?-.31:.36);
    if(beat%4===1&&bar%4===3)this.rush(r,at,wind*2,.16,.033,5,beat<8?.53:-.5);
    const step=line[(beat+(bar%4===3?8:0))%16];
    if(step!==null&&(bar%8!==6||boss)){
      const pitch=base+12+step+(bar%8===7&&beat>7?12:0),f=freq(pitch);
      const pos=.44*Math.sin(i*1.7);
      // 企业网是玻璃质感的拨弦，骨干是较长的双声部，工控网则突出金属短音。
      if(cfg===tracks[0]){
        this.note(r,at,f,sp*4.5,.065,'triangle',0,pos,.01,true,.33);
        this.note(r,at,f*2.005,.41,.044,'sine',0,-pos,.003,true,.21);
        this.note(r,at,f*3.011,.19,.016,'sine',0,pos,.003,false,.13);
      }else if(cfg===tracks[1]){
        this.note(r,at,f,sp*5.2,.07,'sine',0,.29,.017,true,.49);
        this.note(r,at+.006,f*2.006,sp*3.5,.041,'triangle',0,-.49,.021,true,.26);
        this.note(r,at+sp*.7,f*.996,sp*4,.034,'sine',0,-.42,.039,false,.42);
      }else{
        this.note(r,at,f,sp*3.76,.06,'triangle',0,pos,.006,true,.38);
        this.note(r,at,f*1.997,.19,.037,'sine',0,-.32,.002,false,.19);
        this.note(r,at,f*3.17,.078,.023,'sine',0,.26,.002,false,.17);
      }
    }
    if(boss&&beat%2===0)this.note(r,at,freq(root+12+chord[(beat>>1)%4]-chord[0]),sp*1.6,.034,'triangle',0,.37,.006);
  }

  cue(kind,pan=0,tag=''){
    const c=this.ctx;if(!c||this.cinematic||this.muted||!this.effects)return;
    const t=c.currentTime+.005;
    const delay={heal:.59,hit:.15,kill:.19,claw:.2,loss:.31,spawn:.39,lock:.3,rail:.152,burstGun:.131,shot:.108,orb:.25,deflect:.22,bash:.15,pulse:.224};
    if(t-(this.last.get(kind)??-2)<(delay[kind]||.078))return;
    this.last.set(kind,t);
    const weapon=kind in delay||['orb','echo','kill','reveal'].includes(kind);
    const dest=weapon?this.body:this.fx;
    const note=(hz,d=.18,v=.09,f=0,o='sine',offset=0,attack=.003)=>this.note(dest,t+offset,hz,d,v,o,f,pan,attack,false,.28);
    const ring=(hz,d=.36,v=.08,offset=0)=>note(hz,d,v,0,'sine',offset,.007);
    const air=(hz,d=.22,v=.12,q=1,offset=0)=>this.rush(weapon?this.weapons:this.fx,t+offset,hz,d,v,q,pan);
    const arp=(midi,d=.081,v=.069,life=.43)=>midi.forEach((n,j)=>ring(freq(n),life,v,j*d));
    const thump=(v=.17)=>{note(126,.29,v,34);air(285,.34,v*1.85,.97)};
    switch(kind){
      case 'tap':note(875,.065,.047,553);air(2350,.033,.032);break;
      case 'pick':note(582,.085,.067,885);ring(1268,.104,.026,.035);break;
      case 'reject':note(183,.13,.081,139,'triangle');note(156,.15,.074,128,'triangle',.102);break;
      case 'open':arp([69,76],.043,.045,.27);break;
      case 'cancel':note(668,.103,.055,301);break;
      case 'build':thump(.107);air(2054,.181,.098);arp(tag==='seal'?[69,76,81]:[57,64,71],.056,.068);break;
      case 'turn':note(658,.138,.051,740);break;
      case 'upgrade':arp([62,69,74,78,81],.059,.091,.61);air(1800,.41,.075);break;
      case 'recycle':arp([77,72,65],.046,.061);break;
      case 'route':arp([69,74,76,81],.068,.06);note(195,.31,.064,391,'triangle');break;
      case 'wave':arp([50,57,64,69],.096,.085,.69);air(980,.48,.097);break;
      case 'clear':arp([62,69,76,78],.139,.082,.68);break;
      case 'win':arp([50,57,62,66,69,76,78,81],.129,.111,1.51);ring(146.83,1.9,.134,.77);ring(220,1.85,.083,.77);break;
      case 'lossEnd':thump(.225);arp([53,51,48,46,41],.19,.159,1.41);break;
      case 'spawn':ring(311,.094,.017);air(1640,.09,.034);break;
      case 'hit':air(3340,.043,.07,1.3);note(227,.059,.021,153);break;
      case 'loss':air(850,.088,.082,1.7);note(142,.111,.041,78);break;
      case 'shot':air(3120,.086,.116);note(372,.058,.056,205,'triangle');ring(1064,.074,.021);break;
      case 'burstGun':
        air(2840,.052,.107,1.4);air(3150,.041,.069,1.6,.048);
        note(524,.051,.041,374,'triangle');note(608,.038,.029,406,'triangle',.047);break;
      case 'rail':
        air(2250,.163,.17,.54);air(774,.214,.111,1.44,.027);note(151,.172,.084,49);
        note(1218,.082,.043,285,'triangle');ring(886,.192,.029,.014);ring(1567,.181,.018,.018);break;
      case 'orb':ring(784,.144,.027);ring(1175,.177,.019,.027);air(1760,.16,.073,2.1);break;
      case 'pulse':case 'echo':thump(kind==='echo'?.064:.109);ring(294,.184,.036);air(2048,.192,.106,.79);break;
      case 'bash':note(142,.193,.078,84,'triangle');air(570,.11,.136);break;
      case 'lock':air(1620,.127,.092);ring(342,.152,.045);break;
      case 'heal':ring(739.99,.19,.022);ring(1108.73,.24,.019,.052);break;
      case 'intel':ring(1510,.24,.03);ring(1968,.21,.024,.045);break;
      case 'reveal':air(4920,.16,.072,3);ring(1480,.146,.034);ring(1760,.151,.028,.051);break;
      case 'deflect':ring(933,.235,.04);air(2650,.125,.075);break;
      case 'claw':air(1690,.122,.107);note(216,.118,.044,110,'triangle');break;
      case 'clone':note(292,.071,.043,345,'triangle');note(440,.088,.038,518,'triangle',.062);break;
      case 'encrypt':
        for(let j=0;j<4;j++){note(393-29*j,.096,.04,0,'triangle',j*.058);air(1450,.054,.09,1.4,j*.058)}
        ring(734,.34,.025);ring(718,.33,.021);break;
      case 'crash':thump(.19);air(1580,.22,.136);ring(208,.32,.068);break;
      case 'shell':note(225,.28,.046,255);ring(657,.31,.044,.09);ring(987,.27,.027,.14);break;
      case 'kill':air(1090,.158,.109);note(188,.097,.043,86);air(3360,.087,.046,3,.021);break;
      case 'payload':case 'burst':case 'destroy':thump(.207);air(1090,.43,.13);note(410,.39,.085,79,'triangle');break;
      case 'bossDown':thump(.25);air(1470,.94,.128);arp([38,45,50,57,62],.139,.122,.79);break;
      case 'breach':note(322,.42,.102,89,'triangle');note(306,.361,.094,87,'triangle',.182);break;
      case 'warning':case 'boss':case 'phase':{
        const f=tag==='shade'?98:tag==='mirage'?123.47:110;
        for(let j=0;j<3;j++){
          note(f*2,.36,.101,f*1.84,'triangle',j*.255,.02);
          note(f*2.04,.37,.076,f*1.89,'triangle',j*.255,.02);
        }
        if(kind!=='warning'){thump(.19);note(f,.94,.151,39)}
        break;
      }
      case 'aggro':air(638,.13,.111);note(156,.18,.051,137,'triangle');break;
      case 'storm':case 'shock':thump(.202);note(390,.47,.076,64,'triangle');air(770,.64,.182);break;
      case 'backup':arp([65,69,72,77],.052,.071);break;
      case 'slow':note(780,.662,.1,88,'triangle');arp([81,76,69,64],.097,.065);break;
      case 'protect':note(137,.53,.081,412);arp([62,69,74,76,81],.063,.072,.85);break;
      case 'trap':note(896,.39,.091,176,'triangle');air(1770,.231,.106,2);break;
    }
  }
  update(app){
    const c=this.ctx;if(!c||this.cinematic)return;
    const t=c.currentTime,g=app.game,index=app.sector;
    const pause=!!(app.modal||app.paused);
    const active=!!(g?.active&&!pause),boss=!!g?.boss;
    const track=tracks[index];
    if(this.current!==g||this.index!==index){
      this.current=g;this.index=index;this.id=0;this.last.clear();this.next=t+.023;this.count=0;
      ramp(this.room.frequency,track.air,t,.38);this.echo.delayTime.setTargetAtTime(45/track.bpm,t,.1);
    }
    if(pause!==this.pause){this.pause=pause;this.sync()}
    if(g&&g.mark>this.id){
      for(const f of g.fx)if(f.id>this.id)this.cue(f.kind,(f.x/(g.map.w-1)-.5)*1.22,f.type||g.boss?.type);
      const l=g.log[0];
      if(l?.id>this.id&&l.tone==='alert'&&/不足|无法|暂无|剩余|封死|不可|请选择|需选择|冷却中/.test(l.msg))this.cue('reject');
      this.id=g.mark;
    }
    if(c.state!=='running'||this.muted)return;
    if(this.next<t)this.next=t+.012;
    const step=15/(track.bpm+(boss?6:0));
    while(this.next<t+.142){
      this.playStep(track,this.count++,this.next,step,active,boss);this.next+=step;
    }
  }
}

