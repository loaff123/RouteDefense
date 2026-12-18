// 仅向回环地址提供游戏文件。优先复用相同的源，让 Chrome 可以读取上次的战绩和设置。
import {createServer} from 'node:http';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,extname} from 'node:path';
import {spawn} from 'node:child_process';
const root=fileURLToPath(new URL('.',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.txt':'text/plain; charset=utf-8'};
const app=createServer((req,res)=>{
  const end=code=>{res.writeHead(code);res.end()};
  if(req.method!=='GET'&&req.method!=='HEAD')return end(405);
  let name;
  try{name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{return end(400)}
  if(name==='/')name='/index.html';
  if(!/^\/(?:index\.html|style\.css|(?:src|assets|vendor)\/[\w.-]+)$/.test(name))return end(404);
  const file=join(root,name),type=mime[extname(file)];
  try{
    if(!type||!statSync(file).isFile())return end(404);
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{return end(404)}
});
const host='127.0.0.1';
app.once('error',e=>{
  if(!['EADDRINUSE','EACCES'].includes(e.code))throw e;
  app.listen(0,host);
});
app.once('listening',()=>{
  const url='http://127.0.0.1:'+app.address().port+'/index.html';
  console.log('\n  汐域 · 网络安全攻防战\n  '+url+'\n  保持此窗口开启，关闭窗口可停止服务。\n');
  if(process.argv.includes('--no-open'))return;
  const chrome=[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean)
    .map(p=>join(p,'Google','Chrome','Application','chrome.exe')).find(existsSync);
  const child=spawn(chrome||'chrome.exe',[url],{detached:true,stdio:'ignore',windowsHide:false});
  child.on('error',()=>console.log('  未找到 Chrome，请在浏览器中打开上方地址。'));
  child.unref();
});
app.listen(42737,host);
