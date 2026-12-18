import {codes} from './catalog.mjs';

// 每列对应地图中的实际入口顺序。空格在两组之间留出反应时间，/ 表示长间隔。
const waves=[
  [
    ['门户探针','WWW WWW',''],
    ['邮件散播','WW W','WWW WW'],
    ['伪造封装','WTW TW','WW TWW'],
    ['洪泛试探','FWW WW','WWT TWW'],
    ['加密勒索','WRW TW T','FWW RWW'],
    ['无线越界','AWT WAW','WFW TAW'],
    ['混合感染','WFTR WSTW FW','WRFW ATW RW'],
    ['过载转发','SFWW AWRT WTW','FW WTSW TA'],
    ['东侧洪流','TRA WTWF WA','FFWR SWWT RFTW'],
    ['负载迁移','FAW SFW TTR AF','RSW WTT RWW AFA'],
    ['横向渗透','TTRW SFF TWRA AW','WRFS WWFT WTSA AF'],
    ['空地夹击','AAWW FSRF TWTA AR','WFSW RFWF AATW SA'],
    ['失陷集群','FSRFW TAWTF RRWS FWWA','SWFFR WAAWF TSRT FRWT'],
    ['万傀入侵','SRK WWTF / RSWW TAF','FRWW ASTW / FTRW AA']
  ],[
    ['专线回波','WWW WW','WW W',''],
    ['双活告警','WW TWW','WT TW','WW WW'],
    ['隧道拥塞','FWW TWW','WTW W','WW FW'],
    ['勒索扩散','RTW WTW','WWT RW','FWW RW'],
    ['高空扫描','AWF WA','WTW TAW','WAW RF'],
    ['护盾节点','SWW TW F','WRFT A','SFW WW T'],
    ['专线突刺','FTWR TW AW','RSW WW T','WWF SR TAW'],
    ['镜像流量','WTFW RSTW AA','ARWT FWW TA','STF WWRA WF'],
    ['破盾压制','SRFW WTAF RT','WFTW RFW ST','RAWW AFTT RF'],
    ['三路洪峰','FWWR STWW FWA TF','WFST FWRW ASTW FW','FSWW FRWT ATFW TWA'],
    ['伪装渗漏','TTRW WTFW SAA','STTW WTRF RA','TASW TTFW RAA'],
    ['空域风暴','AAWS TFRW WAA F','WRTA ATFS WWTA','FWRA RFFA ASW'],
    ['反向代理','SFFR WTAW ARTF WT','FRWT SAAW TFW AR','RSFF TWWT RTAF WW'],
    ['骨干过载','FRSW AFTW RWRF AWST','SFFA ARFW TTWF RTA','WFRA FSFT WRTW ASTW'],
    ['蜃楼入侵','SFRW AFTW / TTWA RW','WFK TWR / SFTW RA','RWFW SFTW / ARWA TW']
  ],[
    ['深层探测','WWW WW','WTW','WW W'],
    ['跳板劫持','FWW TW','WTT W','TWW WW'],
    ['办公区失陷','RWT WF','WWR TWW','FTW RWW'],
    ['维护窗口','AWT WW A','WTW FTA','WRF WAW'],
    ['协议伪造','WSFW TWW','SRW TWT','RTF AWW'],
    ['潜伏载荷','TTWR FTW A','TWFS WWTT','ATRF WTT A'],
    ['联锁压力','RTWA SWW F','WSFT WTAW','FFRW TWRS A'],
    ['总线争夺','WSFR AWTA FT','FSWW RAFW TA','WRFT AWST FT'],
    ['越权请求','RFWT RSFW TA','TRRW SWTW AA','ASWT RFWF TW'],
    ['远程接管','TFWA FSWF ARA','TTWR AAST FWF','WAFS RFTW RWA'],
    ['无线渗透','AAWR FSTW TAFW','AASW TFRW RAA','RFTA WFSR ATAW'],
    ['三路洪峰','FRWS FWTW AFSW TTAR','STWR FSWF WRTA WAFT','FWSR TFWF ARST FAWW'],
    ['伪装重放','TTSF WART RAAT WT','SWTW TTRW FRTF WA','WTRT SAFF TAAR FT'],
    ['窄道搏杀','FRFS WATW RTFF TWAS','WSRF FART WFWT RAW','SFFR TWWT AASF TRWT'],
    ['控制权争夺','SFFR ARWT TFAS WFRW AT','ARFS TWFR SWTA FTWR F','FRSW TFWA SFFR WATA WT'],
    ['蛰影现身','WKSF RWW / TFTW RSF A','FTWR SAA / WFRT WTT SA','SRFT WWA / SRWF TAW FT']
  ]
];
export function schedule(map,n){
  const [name,...lines]=waves[map.index][n-1], queue=[],peak=map.flood===n;
  const spacing=peak?.64:n<=3?1.3:n<=6?1.12:n===map.waves?1.26:.94;
  map.entries.forEach((entry,i)=>{
    let t=peak?0:i*(n===1?2.1:.54);
    for(const c of lines[i]){
      if(c===' '){t+=peak?.28:1.04;continue}
      if(c==='/'){t+=2.35;continue}
      const type=c==='K'?map.boss:codes[c];
      if(!type)throw Error('波次代号有误 '+c);
      queue.push({t:Math.round(t*100)/100,entry:entry.id,type});
      t+=spacing*(c==='F'?1.21:1);
    }
  });
  return {name,queue:queue.sort((a,b)=>a.t-b.t),peak,boss:n===map.waves};
}

