import * as T from '../vendor/three.module.min.js';
import {PI,TAU,WHITE,CERAMIC,BLUE,DEEP,STEEL,INK,ICE,AQUA,SUN,part,glow,group,halo,contact,surface} from './forge.mjs';
import {TOWERS,FOES,CARDS} from './catalog.mjs';

const C=glow, cyan=C('#5bf7fb'),gold=C('#ffc84f'),blue=C('#318eef'),white=C('#dbffff');
const signs=[-1,1];
const lamps=['#73a8ff','#ffb454','#62ffe6'];
function plinth(b,light,up){
  b.drum(INK,0,.052,0,.435,.1,.455,8,0,PI/8)
    .drum(STEEL,0,.112,0,.39,.068,.425,8,0,PI/8)
    .drum(C(light),0,.156,0,.378,.038,.38,8,0,PI/8)
    .drum(DEEP,0,.194,0,.4,.055,.408,8,0,PI/8);
  for(let i=0;i<4;i++){
    const a=(i+.5)*PI/2,x=Math.sin(a)*.34,z=Math.cos(a)*.34;
    b.box(up?WHITE:CERAMIC,x,.234,z,.176,.088,.107,.022,0,a);
    if(up)b.box(gold,x,.28,z,.07,.008,.072,0,0,a);
  }
}
function cross(b,c,x,y,z,r,face=false){
  if(face)b.box(c,x,y,z,r,.32*r,.025).box(c,x,y,z,r*.32,r,.028);
  else b.box(c,x,y,z,r,.022,r*.32).box(c,x,y,z,r*.32,.023,r);
}
export function towerModel(type,branch=0){
  const root=group(),body=group(root),s=branch,light=CARDS[type].color,id='def:'+type+':'+s+':';
  const up=!!s;
  const rig={root,body,nodes:[],lamps:[],type,branch};
  const piece=(tag,fn,x=0,y=0,z=0,parent=body)=>part(parent,id+tag,fn,x,y,z);
  const lamp=(p,c,r=.75,v=.6,parent=body)=>rig.lamps.push(halo(parent,...p,c,r,v));
  piece('base',b=>plinth(b,light,up));
  if(type==='gun'){
    const accent=s===1?SUN:s===2?'#4cffe1':'#56cfff';
    piece('motor',b=>{
      b.drum(BLUE,0,.296,0,.27,.19,.335,10).drum(STEEL,0,.413,0,.26,.09,.26)
        .drum(C(accent),0,.47,0,.23,.027,.23);
      for(const sign of signs)b.box(WHITE,.24*sign,.41,0,.128,.31,.33,.048)
        .box(DEEP,.24*sign,.559,0,.112,.067,.226,.014);
    });
    rig.head=group(body,0,.595,0);
    piece('housing',b=>{
      b.box(DEEP,0,.05,-.065,.58,.32,.57,.09).box(BLUE,0,.09,-.15,.62,.27,.44,.076);
      b.box(CERAMIC,0,.177,-.18,.39,.14,.407,.054);
      b.box(INK,0,.25,-.21,.19,.022,.264,.018);
      for(let i=0;i<3;i++)b.box(C(accent),0,.265,-.29+i*.075,.131,.013,.031);
      for(const sign of signs){
        b.box(WHITE,sign*.299,.05,-.02,.14,.29,.49,.055)
          .drum(STEEL,sign*.376,.038,-.069,.11,.029,.11,10,0,0,PI/2)
          .drum(C(accent),sign*.395,.038,-.069,.057,.018,.057,8,0,0,PI/2)
          .box(BLUE,sign*.25,.154,.135,.14,.114,.275,.032);
        if(up)b.box(WHITE,sign*.325,.239,-.205,.088,.14,.3,.025,-.34)
          .box(C(accent),sign*.325,.30,-.28,.055,.07,.14,.015,-.34);
      }
    },0,0,0,rig.head);
    rig.barrel=piece('barrel',b=>{
      for(const sign of signs){
        const x=sign*(s===1?.115:.14),length=s===1?.74:s===2?.50:.57;
        b.box(INK,x,.054,.12+length*.5,.15,.156,length,.025)
          .box(s===1?SUN:CERAMIC,x,.104,.15+length*.44,.134,.096,length*.85,.021)
          .box(C(accent),x,.157,.165+length*.43,.05,.013,length*.74)
          .box(BLUE,x,.056,.1+length,.19,.21,.129,.026)
          .box(INK,x,.056,.17+length,.15,.155,.045,.021)
          .box(C(accent),x,.056,.196+length,.089,.085,.02,.01);
        if(s===2)b.drum(DEEP,x,-.068,.32,.072,.59,.072,8,PI/2)
          .drum(C(accent),x,-.068,.635,.059,.049,.059,8,PI/2);
      }
      if(s===1)b.box(gold,0,.04,.436,.046,.056,.889);
    },0,0,0,rig.head);
    lamp([0,.05,s===1?.93:.76],accent,.55,.6,rig.barrel);
  }else if(type==='wall'){
    piece('brace',b=>{
      b.box(STEEL,0,.48,0,.48,.56,.32,.085)
        .box(BLUE,0,.611,-.01,.47,.699,.29,.075);
      b.box(WHITE,0,.97,0,.44,.085,.31,.045);
      for(const sign of signs)b.pin(DEEP,[sign*.31,.21,-.12],[sign*.18,.77,-.21],.058)
        .pin(CERAMIC,[sign*.31,.21,-.12],[sign*.25,.43,-.17],.072);
    });
    for(const sign of signs){
      rig.nodes.push(piece('shield'+sign,b=>{
        b.box(DEEP,0,.0,0,.268,.72,.42,.074)
          .box(WHITE,0,.034,.045,.253,.705,.398,.052)
          .box(BLUE,0,.025,.25,.181,.565,.048,.028)
          .box(cyan,0,.037,.28,.05,.468,.032,.012)
          .box(STEEL,0,-.271,.233,.245,.078,.114,.012)
          .box(STEEL,0,.314,.217,.245,.081,.104,.012);
        if(up)b.box(BLUE,.145*sign,.015,0,.096,.8,.35,.037)
          .box(gold,.145*sign,.411,0,.087,.046,.276,.014);
      },sign*.315,.62,.04));
    }
    rig.bash=piece('ram',b=>{
      b.box(BLUE,0,.0,.019,.359,.694,.218,.056)
        .box(WHITE,0,.101,.126,.268,.227,.057,.021)
        .box(INK,0,.111,.171,.287,.102,.063,.016)
        .box(cyan,0,.117,.207,.204,.04,.018)
        .box(CERAMIC,0,-.124,.168,.204,.205,.055,0,0,0,PI/4)
        .box(up?gold:blue,0,-.124,.203,.13,.13,.028,0,0,0,PI/4);
      if(up)b.box(WHITE,0,.352,0,.307,.131,.194,.03);
    },0,.59,.17);
  }else if(type==='gate'||type==='seal'){
    const temp=type==='seal',h=temp?.55:up?1:.84,r=temp?.246:.315;
    piece('rails',b=>{
      b.box(STEEL,0,.27,0,.69,.158,.46,.061);
      for(const a of signs)for(const z of signs)b.box(CERAMIC,a*r,.253,z*.198,.186,.115,.164,.031);
    });
    for(const sign of signs)rig.nodes.push(piece('door'+sign,b=>{
      b.box(BLUE,0,0,0,.198,h,.447,.04)
        .box(temp?STEEL:WHITE,sign*.037,.04,0,.167,h*.92,.49,.053)
        .box(cyan,-.104*sign,.015,0,.047,h*.87,.399,.018)
        .box(DEEP,0,h*.5+.024,0,.204,.055,.417,.021)
        .box(up?gold:cyan,0,h*.5+.055,0,.118,.016,.284,.006);
      for(let i=-1;i<=1;i++)b.box(STEEL,sign*.04,i*.113,.25,.084,.052,.031,0,0,0,-.23*sign);
      if(up)b.box(BLUE,.13*sign,.014,0,.106,h*.64,.31,.037);
    },sign*r,.28+h*.5,0));
    rig.beams=piece('grid',b=>{
      for(let i=0;i<5;i++)b.box(i===2?white:C('#ff654c'),0,.34+i*h*.207,0,r*1.6,.039,.08,.013);
    });
    if(up)piece('lock',b=>b.box(WHITE,0,1.24,0,.52,.143,.318,.026).box(gold,0,1.321,0,.288,.027,.13));
    lamp([0,.63,.05],'#ff623a',.92,.44);
  }else if(type==='honey'){
    piece('pot',b=>{
      b.drum('#512b21',0,.412,0,.287,.375,.298,6).drum(SUN,0,.336,0,.358,.126,.32,6);
      for(let i=0;i<3;i++)b.drum(i===2?WHITE:STEEL,0,.46+i*.121,0,.342,.067,.376,6)
        .drum(gold,0,.503+i*.121,0,.312,.05,.312,6);
      for(const sign of signs){
        b.pin(CERAMIC,[.31*sign,.35,0],[.456*sign,.82,0],.04)
          .gem(gold,.456*sign,.82,0,.061,.074,.061);
        if(s===2)b.box('#fb5a32',sign*.284,.55,.197,.126,.406,.153,.032,0,.54*sign);
      }
    });
    rig.head=piece('lure',b=>{
      b.gem(s===2?C('#ff693b'):gold,0,0,0,.191,.236,.191,1);
      for(let i=0;i<(s===1?6:3);i++){
        const a=TAU*i/(s===1?6:3);
        b.box(WHITE,.242*Math.sin(a),0,.242*Math.cos(a),.112,.106,.106,.02,0,a);
      }
    },0,.995,0);
    lamp([0,1,0],'#ff9824',1.1,.62);
  }else if(type==='sand'){
    const lilac='#a671fc';
    piece('base2',b=>{
      b.drum('#3c378b',0,.316,0,.315,.189,.37,8)
        .drum(C(lilac),0,.405,0,.291,.035,.294,8)
        .drum(CERAMIC,0,.452,0,.365,.062,.356,8)
        .drum(INK,0,.493,0,.264,.025,.275,8);
    });
    rig.head=piece('prism',b=>{
      b.gem(C(lilac),0,0,0,.225,.32,.225).gem(white,0,0,0,.133,.382,.133);
      for(const s of signs)b.pin(WHITE,[0,s*.31,0],[.22,0,0],.018);
    },0,.82,0);
    for(const sign of signs)rig.nodes.push(piece('ring'+sign,b=>{
      b.ring(sign===1?WHITE:'#6450c9',0,0,0,.37,.04,PI*.34,0,sign*.81,24,PI*1.65)
        .ring(C('#c9adff'),0,0,0,.333,.016,PI*.34,0,sign*.81,24,PI*1.7);
    },0,.83,0));
    if(up)piece('uplink',b=>{
      for(const sign of signs)b.box(WHITE,.372*sign,.742,0,.112,.615,.192,.034,0,0,-sign*.23)
        .box(C('#ce83ff'),.441*sign,1.053,0,.101,.09,.162,.016);
    });
    lamp([0,.85,0],lilac,1.34,.57);
  }else if(type==='medic'){
    const leaf=C('#35ffab');
    piece('dock',b=>{
      b.drum('#17666a',0,.356,0,.218,.265,.347,8).ring(leaf,0,.418,0,.263,.031)
        .drum(WHITE,0,.49,0,.26,.088,.237,8).drum(leaf,0,.573,0,.162,.132,.16,8);
      for(const sign of signs)b.box(WHITE,.307*sign,.382,0,.124,.298,.234,.033,0,0,.33*sign);
    });
    rig.head=piece('responder',b=>{
      b.box(CERAMIC,0,0,0,.56,.37,.45,.096)
        .box(WHITE,0,.137,0,.578,.17,.472,.069)
        .box('#064452',0,0,.222,.434,.315,.081,.043)
        .box('#08655e',0,.223,0,.407,.032,.359,.055);
      cross(b,leaf,0,.251,0,.289);cross(b,leaf,0,0,.275,.24,true);
      for(const sign of signs)b.box('#0ba385',.302*sign,0,0,.071,.215,.238,.028);
    },0,.824,0);
    for(const sign of signs)rig.nodes.push(piece('arm'+sign,b=>{
      b.pin(STEEL,[0,0,0],[.164*sign,-.09,0],.047).box(up?WHITE:'#1fc6a1',.161*sign,-.128,0,.124,.28,.159,.042)
        .drum(leaf,.161*sign,-.285,0,.046,.058,.055,8);
      if(up)b.ring(leaf,.161*sign,.033,0,.129,.02);
    },sign*.262,.819,0));
    lamp([0,.888,.256],'#18ffa4',.72,.49);
  }
  return rig;
}
export function animateTower(r,t,time){
  const u=t.recoil||0,hit=t.flash||0,wave=Math.sin(time*3.36+(t.id||0));
  r.body.rotation.z=hit*.114*wave;r.body.rotation.x=-hit*.078;
  switch(r.type){
    case 'gun':
      r.head.rotation.y=t.yaw??t.angle??0;r.barrel.position.z=-u*.174;r.barrel.rotation.x=-u*.098;
      r.head.rotation.x=.022*wave-u*.073;r.lamps[0].material.opacity=.36+u*.52;break;
    case 'wall':
      r.nodes.forEach((n,i)=>{n.rotation.y=(i*2-1)*(-.22-u*.46);n.position.z=.03+u*.14});
      r.bash.position.z=.17+u*.198;break;
    case 'seal':case 'gate':
      r.nodes.forEach((n,i)=>n.position.x=(i*2-1)*((r.type==='seal'?.246:.315)+.016*wave+.054*hit));
      r.beams.position.y=.034*Math.sin(time*5);r.lamps[0].material.opacity=.43+hit*.44;break;
    case 'honey':r.head.position.y=.99+.076*wave+u*.19;r.head.rotation.y=time*1.8+u*1.7;break;
    case 'sand':
      r.head.rotation.y=time*2.4;r.head.position.y=.82+.046*wave+.181*u;
      r.nodes.forEach((n,i)=>{n.rotation.y=(i*2-1)*(time*1.27+u*.9);n.position.y=.83+u*.076});
      r.lamps[0].material.opacity=.56+.42*u;break;
    case 'medic':
      r.head.position.y=.836+wave*.062+u*.052;
      r.nodes.forEach((n,i)=>{n.rotation.z=(i*2-1)*(.26*wave+.95*u);n.position.y=r.head.position.y});break;
  }
}


const RED='#de1740',HOT=C('#ff3149'),COAL='#30132d',PINK='#f3328c',ORANGE='#ff4a21',PURPLE='#77258e';
function visor(b,x,y,z,w,c=HOT){
  b.box(COAL,x,y,z,w,.122,.124,.038)
    .box(c,x,y,z+.071,w*.76,.053,.027);
  for(const s of signs)b.gem(white,x+s*w*.24,y+.005,z+.094,.035,.033,.018);
}
export function enemyModel(type){
  const root=group(),body=group(root),id='foe:'+type+':';
  const rig={root,body,nodes:[],arms:[],wings:[],type};
  const make=(tag,fn,x=0,y=0,z=0,parent=body)=>part(parent,id+tag,fn,x,y,z);
  if(type==='worm'){
    for(let i=0;i<3;i++)rig.nodes.push(make('segment'+i,b=>{
      const r=.224-i*.032;
      b.box(COAL,0,-.018,0,r*1.83,r*1.38,r*1.36,.073)
        .box(i===1?'#c11143':RED,0,.051,0,r*1.95,r*1.26,r*1.31,.08)
        .box(i===0?C('#ff604c'):HOT,0,.69*r,0,r*1.14,.047,.062,.022);
      for(const sign of signs)b.pin('#980c3a',[sign*r*.6,0,0],[sign*r*1.24,-.048,.05],.05,.036)
        .pin('#f83e55',[sign*r*1.24,-.048,.05],[sign*r*1.33,-.18,.075],.041,.011);
      if(!i){
        visor(b,0,0,.13,.39,white);
        for(const sign of signs)b.pin(RED,[sign*.136,-.03,.17],[sign*.092,-.156,.32],.061,.008);
      }
    },0,.231,.228-i*.233));
  }else if(type==='flood'){
    make('back',b=>{
      b.box(COAL,0,.374,0,.656,.4,.69,.122)
       .box('#9c1632',0,.548,-.036,.76,.37,.728,.105)
       .box(ORANGE,0,.648,-.063,.63,.22,.62,.093)
       .box(COAL,0,.759,-.053,.433,.037,.454,.048);
      for(let i=-1;i<=1;i++)b.box(C('#ff8742'),0,.785,-.053+i*.117,.314,.026,.06);
      for(const sign of signs)b.box(RED,.337*sign,.46,-.058,.157,.375,.6,.044)
        .box(C('#fc512b'),.406*sign,.51,-.058,.045,.122,.396);
    });
    rig.head=make('hammer',b=>{
      b.box('#6b1835',0,0,0,.578,.339,.334,.072)
        .box(ORANGE,0,-.063,.167,.596,.198,.098,.031)
        .box(INK,0,.069,.185,.446,.113,.072,.032)
        .box(gold,0,.059,.231,.325,.046,.015);
      for(const sign of signs)b.pin('#ff8857',[.247*sign,-.069,.105],[.223*sign,-.09,.323],.084,.029);
    },0,.392,.345);
    for(const sign of signs)for(const z of signs)rig.nodes.push(make('leg'+sign+z,b=>{
      b.pin(COAL,[0,0,0],[sign*.187,.04,z*.073],.088)
        .box(ORANGE,sign*.154,-.002,z*.084,.19,.165,.18,.04)
        .pin('#ad253e',[sign*.188,0,z*.085],[sign*.211,-.25,z*.117],.106,.058);
    },.242*sign,.257,z*.169));
  }else if(type==='horse'){
    rig.pack=make('package',b=>{
      b.box(CERAMIC,0,0,0,.471,.44,.5,.063)
        .box('#6684a3',0,.012,0,.49,.453,.139,.021)
        .box('#31527d',0,0,.239,.353,.219,.041,.014)
        .box(cyan,0,.022,.265,.265,.063,.015)
        .box(ICE,0,.25,0,.18,.025,.177,.017);
    },0,.338,0);
    rig.head=make('knight',b=>{
      b.gem(COAL,0,.044,0,.327,.349,.324,1).gem(PURPLE,0,.205,-.083,.276,.32,.241,1);
      b.box('#c1268e',0,.12,.211,.27,.178,.351,.066,.24);
      visor(b,0,.226,.204,.326,C('#ff90fa'));
      for(const sign of signs)b.pin(PINK,[.152*sign,.247,-.048],[.293*sign,.539,-.232],.079,.009)
        .pin(C('#ff77cd'),[.188*sign,.322,-.09],[.257*sign,.458,-.182],.031,.021);
    },0,.263,0);
    for(const s of signs)rig.nodes.push(make('fin'+s,b=>{
      b.gem('#da39a7',s*.114,0,0,.119,.25,.132,0,0,0,-s*.36);
      b.pin('#ff60c8',[s*.075,0,0],[s*.302,.034,-.348],.101,.016);
    },s*.165,.309,0));
  }else if(type==='ransom'){
    make('thorax',b=>{
      b.gem('#551961',0,.313,0,.34,.285,.351,1).gem('#981c88',0,.466,-.079,.27,.326,.256,1);
      b.ring(C('#ec48c3'),0,.453,0,.26,.026,0,0,0,8);
      visor(b,0,.36,.254,.348,C('#ff45cb'));
      for(const s of signs)b.pin(PINK,[.105*s,.49,-.137],[.32*s,.651,-.29],.085,.015);
    });
    for(const s of signs)for(let j=0;j<3;j++){
      const z=(j-1)*.195;
      rig.nodes.push(make('leg'+s+j,b=>{
        b.pin(PURPLE,[0,0,0],[s*.219,.08,z*.56],.042,.077)
          .pin(PINK,[s*.219,.08,z*.56],[s*.274,-.221,z*.84],.074,.009);
      },s*.168,.234,z*.64));
    }
    rig.head=make('tail',b=>{
      b.pin(COAL,[0,0,0],[0,.293,-.222],.056,.076)
        .pin('#b434b4',[0,.293,-.222],[0,.539,-.09],.08,.052)
        .pin(COAL,[0,.539,-.09],[0,.596,.149],.072,.094)
        .gem(C('#ff61ea'),0,.592,.179,.106,.105,.151,1);
    },0,.275,-.212);
  }else if(type==='air'){
    make('fuselage',b=>{
      b.wing('#a31342',[[0,.555],[-.185,-.167],[-.089,-.377],[.089,-.377],[.185,-.167]],-.075,.129)
        .gem(ORANGE,0,.048,.008,.182,.144,.458,0)
        .gem(C('#ffccb0'),0,.102,.116,.094,.096,.168)
        .drum(HOT,0,0,-.354,.084,.185,.046,8,PI/2);
    });
    for(const s of signs)rig.wings.push(make('jet'+s,b=>{
      b.wing(RED,[[0,.222],[s*.54,-.165],[s*.587,-.37],[s*.192,-.293],[0,-.15]],-.038,.084);
      b.wing(ORANGE,[[s*.117,.078],[s*.55,-.225],[s*.535,-.303],[s*.192,-.097]],.047,.034);
      b.pin(C('#ff9c45'),[.55*s,-.01,-.316],[.59*s,.104,-.527],.036,.005);
      b.pin(COAL,[s*.152,0,-.25],[s*.237,.209,-.36],.052,.014);
    },s*.071,0,0));
    halo(body,0,0,-.394,'#ff5838',.53,.83);
  }else if(type==='shell'){
    rig.head=make('core',b=>{
      b.gem(C('#ffbb39'),0,0,0,.219,.316,.218,1)
        .drum('#782644',0,-.241,0,.269,.144,.142,6)
        .drum('#bb5132',0,.236,0,.17,.147,.306,6)
        .ring(gold,0,.298,0,.201,.023,0,0,0,6);
    },0,.433,0);
    rig.crown=group(body,0,.432,0);
    for(let i=0;i<5;i++){
      const m=group(rig.crown);m.rotation.y=i*TAU/5;
      rig.nodes.push(make('petal',b=>{
        b.box('#c86824',0,0,0,.251,.365,.108,.043)
          .box(COAL,0,0,.058,.17,.207,.044,.021)
          .gem(gold,0,0,.087,.074,.085,.044)
          .box(gold,0,.161,0,.219,.04,.132,.019);
      },0,0,.316,m));
    }
    halo(body,0,.508,0,'#ffb32c',.81,.7);
  }else if(type==='swarm'){
    // 万傀 — 多足重型母巢与独立的从属核心
    make('fort',b=>{
      b.drum(COAL,0,.44,0,.661,.42,.515,10)
        .drum('#b81734',0,.745,0,.542,.348,.716,10)
        .drum(COAL,0,.96,0,.465,.166,.579,10)
        .ring(HOT,0,.932,0,.54,.043,0,0,0,10);
      for(let i=0;i<8;i++){
        const a=i*TAU/8,x=Math.sin(a),z=Math.cos(a);
        b.box(RED,x*.617,.698,z*.617,.369,.421,.19,.059,-.29,a)
          .box(C('#ff8130'),x*.72,.67,z*.72,.213,.084,.033,0,-.29,a);
      }
      visor(b,0,.687,.716,.687,gold);
    });
    rig.head=make('pilot',b=>{
      b.gem(C('#ff4032'),0,.04,0,.341,.458,.341,1)
        .ring('#ff9061',0,.185,0,.421,.039,0,0,0,8)
        .ring(HOT,0,.09,0,.347,.03,0,0,0,8)
        .gem(C('#fff4a6'),0,.403,0,.104,.086,.104);
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        b.pin(RED,[.327*Math.cos(a),-.074,.327*Math.sin(a)],[.49*Math.cos(a),.419,.49*Math.sin(a)],.124,.024);
      }
    },0,1.026,0);
    for(const s of signs)for(let i=-1;i<=1;i++){
      rig.nodes.push(make('leg'+s+i,b=>{
        b.pin(COAL,[0,0,0],[s*.43,.19,i*.163],.134,.117)
          .pin('#f03439',[s*.43,.19,i*.163],[s*.606,-.408,i*.364],.155,.036)
          .box('#ff653e',s*.441,.142,i*.173,.25,.25,.25,.074)
          .drum(COAL,s*.433,.231,i*.171,.108,.089,.108,8)
          .drum(HOT,s*.433,.281,i*.171,.069,.023,.069,8)
          .pin('#762034',[s*.524,-.107,i*.27],[s*.692,-.416,i*.361],.08,.032,4);
      },s*.384,.437,i*.309));
    }
    rig.crown=group(body,0,1.25,0);
    for(let i=0;i<4;i++){
      const a=PI*.5*i;
      rig.arms.push(make('mote',b=>b.gem(COAL,0,0,0,.137,.16,.137,1).ring(HOT,0,0,0,.156,.03)
        .gem(gold,0,.121,0,.055,.071,.055).pin(RED,[0,-.061,0],[0,-.294,0],.097,.01,4),Math.sin(a)*.826,0,Math.cos(a)*.826,rig.crown));
    }
    halo(body,0,1.244,0,'#ff3024',1.73,.72);
  }else if(type==='mirage'){
    // 蜃楼 — 双层相位轨道与错位的菱形光核
    rig.head=make('refractor',b=>{
      b.gem('#391551',0,0,0,.602,.89,.602)
        .gem(C('#bf55ff'),0,0,0,.382,.975,.383)
        .gem(white,0,.905,0,.099,.164,.099)
        .ring(C('#ba5cff'),0,.663,0,.281,.028,0,PI/4,0,4);
      for(let j=0;j<4;j++){
        const a=j*PI/2,x=Math.cos(a),z=Math.sin(a);
        b.pin('#b36bfe',[0,.912,0],[x*.594,.009,z*.594],.018,.034,4)
          .pin('#5a214f',[0,-.912,0],[x*.594,.009,z*.594],.023,.058,4);
      }
      for(const s of signs)b.ring(C('#ff96dd'),0,s*.162,0,.532,.041,0,PI/4,0,4);
      for(let j=0;j<4;j++){
        const a=j*PI/2;
        b.gem(C('#ffa1f6'),Math.sin(a)*.505,0,Math.cos(a)*.505,.122,.221,.122);
      }
    },0,1.101,0);
    for(const s of signs)rig.nodes.push(make('halo'+s,b=>{
      b.ring('#7730ae',0,0,0,.912,.101,0,0,0,18,PI*1.69)
        .ring(C('#fb86ec'),0,0,0,.984,.028,0,0,0,18,PI*1.69)
        .ring('#381250',0,0,0,.8,.029,0,0,0,12,PI*1.53);
      for(let j=0;j<12;j++){
        const a=j*.423;
        b.box(j%3===0?C('#61efff'):'#dda4fa',Math.cos(a)*.915,.091,Math.sin(a)*.915,.155,.047,.046,.012,0,-a);
      }
      for(let j=0;j<4;j++)b.gem('#e0a2ff',.9*Math.cos(j),0,.9*Math.sin(j),.11,.222,.11,1);
    },0,1.013,0));
    for(let j=0;j<7;j++){
      const a=j*TAU/7;
      rig.arms.push(make('kite',b=>b.gem('#bf3bbd',0,0,0,.139,.39,.14)
        .gem(C('#ffa3fc'),0,-.258,0,.072,.219,.076),Math.sin(a)*.607,.468,Math.cos(a)*.607));
    }
    halo(body,0,1.106,0,'#c54bff',2.34,.76);
  }else if(type==='shade'){
    // 蛰影 — 展开的刃翼和六片独立装甲，破坏阶段露出内层核心
    make('thorax',b=>{
      b.gem('#180d32',0,.77,0,.639,.808,.51,1)
       .gem('#8d1242',0,.79,.084,.512,.677,.504)
       .ring('#5b173e',0,.826,.45,.342,.086,PI/2,0,0,8)
       .ring(HOT,0,.826,.49,.315,.036,PI/2,0,0,8)
       .gem(C('#ff3459'),0,.826,.51,.229,.268,.172,1)
       .gem(white,0,.826,.627,.076,.164,.069)
       .gem('#610f37',0,.45,.129,.354,.54,.287)
       .pin(HOT,[0,.632,.465],[0,.085,.256],.068,.003,4);
      for(const s of signs){
        b.pin('#330920',[s*.327,.666,.2],[s*.619,.232,.484],.2,.043,5)
          .pin('#fa2253',[s*.331,.646,.263],[s*.646,.205,.568],.075,.002,4);
      }
      for(const s of signs)b.pin('#d51b47',[.16*s,1.18,.04],[.49*s,1.74,-.272],.171,.016)
        .pin(HOT,[s*.31,1.39,-.104],[s*.522,1.692,-.296],.051,.008);
    });
    rig.head=make('crown',b=>{
      b.gem('#c6214b',0,0,0,.48,.263,.366,1)
        .gem(COAL,0,-.049,.099,.431,.237,.33,1)
        .gem('#220720',0,.164,0,.284,.143,.245,1)
        .gem(HOT,0,.284,0,.143,.089,.112);
      for(const s of signs){
        b.pin('#d8173d',[s*.195,.121,.031],[s*.394,.471,-.146],.118,.01,5)
          .pin(C('#ff8743'),[s*.223,.216,.044],[s*.383,.48,-.117],.04,.003,4);
      }
      visor(b,0,-.024,.363,.49,C('#ff5b73'));
      b.gem(HOT,0,.174,.292,.073,.166,.094);
    },0,1.279,0);
    for(const s of signs)for(let i=0;i<3;i++){
      const l=1.04-i*.137;
      rig.wings.push(make('blade'+s+i,b=>{
        b.pin('#320e37',[0,0,0],[s*.621,l,-.504],.243,.009,4)
          .pin(i===1?'#cd1349':'#ed1548',[s*.112,.037,.05],[s*.684,l*1.123,-.49],.142,.006,4)
          .pin(HOT,[s*.184,.045,.116],[s*.592,l*.813,-.306],.044,.011,4)
          .gem('#ff637b',s*.313,l*.373,-.14,.061,.139,.061)
          .pin('#8f0e36',[s*.141,.116,-.049],[s*.492,l*1.13,-.63],.154,.004,4)
          .pin(HOT,[s*.273,l*.41,-.223],[s*.477,l*1.135,-.64],.036,.005,4)
          .pin('#ff2153',[s*.313,l*.42,.03],[s*.639,l*.63,-.167],.072,.005,4);
      },s*.369,.738-i*.131,-.149+i*.158));
      rig.nodes.push(make('armor'+s+i,b=>b.gem(i===1?RED:COAL,0,0,0,.149,.33,.184,1)
        .pin(HOT,[0,.192,.142],[s*.139,-.131,.132],.033,.018),s*.413,.941-i*.239,.144));
    }
    halo(body,0,.826,.63,'#ff194d',1.27,.72);
  }
  return rig;
}

export function animateEnemy(r,e,t,disguised=false){
  const f=e.fire||0,h=e.flash||0,u=e.phase||0;
  const morph=e.phaseAt==null?1:Math.min(1,Math.max(0,(t-e.phaseAt)/.54));
  const stage=Math.max(0,u-(1-morph)*(1-morph)),deploy=Math.sin(morph*PI);
  const q=t+(e.id||0)*.83,v=(e.walked??t)*9.5+q*2.7,w=Math.sin(q*4.8);
  r.body.rotation.y=e.yaw||0;r.body.rotation.z=h*.26*Math.cos(v);r.body.rotation.x=h*.19-f*.165;
  switch(r.type){
    case 'worm':
      r.nodes.forEach((n,i)=>{n.position.x=.056*Math.sin(v-1.55*i);n.position.y=.228+.04*Math.sin(v*1.44-i*.81)+f*(i===0?.092:0);
        n.rotation.y=.23*Math.cos(v-1.55*i);n.position.z=.228-i*.233+f*.168*(1-i/2)});
      break;
    case 'flood':
      r.nodes.forEach((n,i)=>{const a=v*(e.block?.3:1)+[0,PI,PI,0][i];n.rotation.x=.56*Math.sin(a);n.position.y=.257+.068*Math.max(0,Math.cos(a))});
      r.head.position.z=.344+f*.236;r.head.position.y=.394+f*.063;
      r.body.position.y=.017*Math.sin(v*2);break;
    case 'horse':
      r.pack.visible=disguised;r.pack.position.y=.326+.059*Math.sin(v);r.pack.rotation.y=.19*w;
      r.head.visible=!disguised;r.head.position.y=.286+.051*Math.sin(v);
      r.nodes.forEach((n,i)=>{n.visible=!disguised;n.rotation.z=(2*i-1)*(.17+.4*Math.sin(v))});break;
    case 'ransom':
      r.nodes.forEach((n,i)=>{n.rotation.x=.57*Math.sin(v+i*PI);n.position.y=.24+.053*Math.max(0,Math.cos(v+i*PI))});
      r.head.rotation.x=.13*w+f*.88;r.body.position.y=.021*Math.sin(v*2);break;
    case 'air':
      r.body.position.y=.07*w;r.body.rotation.z=.146*Math.sin(q*2.7);
      r.wings.forEach((n,i)=>n.rotation.z=(2*i-1)*(.19+.145*Math.sin(v*.84)));break;
    case 'shell':
      r.body.position.y=.04*w;r.crown.rotation.y=q*2;r.head.rotation.y=-q*3;
      r.nodes.forEach((n,i)=>{n.position.z=.312+.152*f;n.rotation.x=.16*Math.sin(q*4+i)-f*.69});break;
    case 'swarm':
      r.body.position.y=.053*Math.sin(v);r.crown.rotation.y=-q*2.4;r.head.rotation.y=q*1.47;
      r.head.position.y=1.026+stage*.172+Math.max(0,e.cast||0)*.169;
      r.crown.scale.setScalar(.32+stage*.78);
      r.nodes.forEach((n,i)=>{n.rotation.x=Math.sin(v+i*PI)*.35;n.position.y=.443+Math.max(0,Math.cos(v+i*PI))*.123});
      r.arms.forEach((n,i)=>{n.position.y=.17*Math.sin(q*4+i);n.visible=u>0});break;
    case 'mirage':
      r.head.rotation.y=-q*1.65;r.head.position.y=1.115+w*.073;
      r.body.position.y=.058*deploy+.15*(e.cast||0);
      r.head.scale.setScalar(1+stage*.12);
      r.nodes.forEach((n,i)=>{n.rotation.x=(2*i-1)*(.54+stage*.57)+w*.21;n.rotation.z=q*(i?1.4:-1.3);n.rotation.y=q*1.88});
      r.arms.forEach((n,i)=>{const a=i*TAU/7+q*(.69+stage*.17),d=.612+stage*.292;
        n.position.set(d*Math.sin(a),.47+.13*Math.sin(q*5+i),d*Math.cos(a));n.rotation.z=Math.sin(q+i)*.4});break;
    case 'shade':
      r.body.position.y=.127+.06*w+.146*deploy+.14*(e.cast||0);
      r.head.rotation.y=Math.sin(q*2)*.21;r.head.position.y=1.276+.05*stage+.063*deploy;
      r.wings.forEach((n,i)=>{const s=i<3?-1:1;n.rotation.z=-s*(.137+.095*w+(i%3)*(.104+.209*stage)+.073*stage+.164*deploy);
        n.rotation.x=.12*Math.cos(q*4+i)+.093*stage+f*.37;n.visible=u>0||i%3===0;
        n.scale.setScalar((i%3===0?1:Math.min(1,stage*1.42))*(1+.091*stage))});
      r.nodes.forEach((n,i)=>{n.rotation.z=(i<3?-1:1)*(.24*w+.37*stage);n.position.z=.14+stage*.135+.058*Math.sin(q*3+i);
        n.position.x=(i<3?-1:1)*(.413+stage*.087)});
      break;
  }
}
const damage=surface.clone();damage.onBeforeCompile=surface.onBeforeCompile;damage.customProgramCacheKey=surface.customProgramCacheKey;
damage.emissive.set('#ff765a');damage.emissiveIntensity=.73;
const spectral=new T.MeshBasicMaterial({color:'#ba6afa',transparent:true,opacity:.47,wireframe:true});
export function tint(r,state){
  if(r.tint===state)return;r.tint=state;
  r.root.traverse(m=>{if(m.isMesh)m.material=state==='hit'?damage:state==='cloak'?spectral:surface});
}

