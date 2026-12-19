const paths={
  chip:'M5 5h14v14H5z M9 9h6v6H9z M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3',
  intel:'m12 2 9 8-9 12-9-12 9-8Zm-9 8h18M12 2 8 10l4 12 4-12-4-8Z',
  shield:'m12 2 8.5 3v6c0 5-4.3 9-8.5 11C7.8 20 3.5 16 3.5 11V5l8.5-3Zm-4.2 9.6 3.1 3 5.4-5.9',
  pulse:'M1 12h5l3-9 5 18 3-9h6',
  aim:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m9-10v12M6 12h12M8 8h8v8H8z',
  book:'M12 6v15c-3-3-6-3-10-2V4c4-1 7-1 10 2 3-3 6-3 10-2v15c-4-1-7-1-10 2ZM6 8h2m8 0h2',
  volume:'M3 9h4l5-5v16l-5-5H3ZM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
  pause:'M8 5v14m8-14v14',
  speed:'m4 5 7 7-7 7m9-14 7 7-7 7',
  play:'M6 3v18l15-9Z',
  menu:'M3 6h18M3 12h18M3 18h18',
  options:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z',
  cross:'M5 5l14 14M19 5 5 19',
  arrow:'M3 12h18m-7-7 7 7-7 7',back:'M21 12H3m7-7-7 7 7 7',
  exit:'M10 3H3v18h7m-1-9h13m-5-5 5 5-5 5',
  chevron:'m7 10 5 5 5-5',tick:'m4 13 5 5L20 6',
  orbit:'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5M12 7v5l3 2',
  slow:'m3 4 9 5 9-5M3 10l9 5 9-5M3 16l9 5 9-5',
  backup:'M3 4v6h6M4 10a8.7 8.7 0 1 1 .7 6M12 7v5h4',
  seal:'m12 2 9 5v10l-9 5-9-5V7l9-5Zm-4 6 8 8m-8 0 8-8',
  film:'M3 3h18v18H3zM7 3v18M17 3v18M3 8h4M3 16h4M17 8h4m-4 8h4M10 9l4 3-4 3Z',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  traffic:'M2 17h3l3-8 3 12L15 3l3 12h4',
  radar:'M21 12a9 9 0 1 1-9-9M12 7a5 5 0 1 0 5 5m-5 0 8-8M11 11h2v2h-2z',
  warn:'M12 2 1 21h22L12 2Zm0 7v5m0 3v.5',
  pin:'m4 20 5-16 11 11-8 .5L9 22l-5-2Z',
  node:'m12 2 10 10-10 10L2 12 12 2Zm0 6 4 4-4 4-4-4 4-4Z',
  pad:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m9-9v10M7 12h10',
  road:'M7 5 2 19m12-14L9 19m12-14-5 14',
  network:'M3 4h6v6H3zM15 14h6v6h-6zM15 3h6v6h-6zM9 7h6M6 10v7h9',
  timer:'M12 5a8 8 0 1 0 .01 0M10 2h4m-2 3V3m0 6v5m7-7 2-2',
  turn:'M5 9a8 8 0 1 1 0 6M5 3v6h6M9 13l7-3-2 7-2-3-3-1Z',
  upgrade:'M4 11l8-7 8 7M4 19l8-7 8 7',
  sound:'M3 10v4m5-9v14m5-17v20m5-16v12m4-9v6',
  auto:'M4 10a8 8 0 0 1 13-4l3 3m0-6v6h-6m6 5a8 8 0 0 1-13 4l-3-3m0 6v-6h6',
  shieldX:'M12 2l9 4v5c0 5-5 9-9 11C8 20 3 16 3 11V6l9-4Zm-3 7 6 6m-6 0 6-6'
};
export function icon(name,cls=''){
  return '<svg aria-hidden="true" class="ico '+cls+'" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(name==='pause'?3:1.85)+'" stroke-linejoin="round" stroke-linecap="round" fill="'+(name==='play'?'currentColor':'none')+'"><path d="'+(paths[name]||paths.node)+'"/></svg>';
}
export const img=(type,branch=0,cls='')=>'<img class="portrait '+cls+'" src="./assets/'+type+(branch||'')+'.webp" alt="" draggable="false">';
export const crest='<img class="crest" src="./assets/crest.svg" alt="">';
export const fmt=n=>String(n).padStart(2,'0');
export const money=(cpu,intel)=>[cpu?'<span class="cpu">'+icon('chip')+cpu+'</span>':'',intel?'<span class="intel">'+icon('intel')+intel+'</span>':''].join('');
export const button=(name,action,label='',cls='',hint='')=>'<button data-act="'+action+'" aria-label="'+(hint||label)+'" class="btn '+cls+'"'+(hint?' title="'+hint+'"':'')+'>'+(name?icon(name):'')+label+'</button>';

