// Stage only client files. Use .js so static hosts serve modules with a JavaScript MIME type.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const staging=join(root,'scratch','publish');
mkdirSync(staging,{recursive:true});
const out=mkdtempSync(join(staging,'web-'));
for(const folder of ['src','assets','vendor'])mkdirSync(join(out,folder));
const files=(folder,re)=>readdirSync(join(root,folder)).filter(f=>re.test(f)).map(f=>folder+'/'+f);
for(const path of ['index.html',...files('src',/^[\w-]+\.mjs$/)]){
  const text=readFileSync(join(root,path),'utf8').replace(/\.mjs(?=['"])/g,'.js');
  writeFileSync(join(out,path.replace(/\.mjs$/,'.js')),text);
}
for(const path of ['style.css','THIRD_PARTY_NOTICES.txt','vendor/three.core.min.js',
  'vendor/three.module.min.js','vendor/THREE-LICENSE.txt','assets/crest.svg',...files('assets',/^[\w-]+\.webp$/)]){
  copyFileSync(join(root,path),join(out,path));
}
console.log(out);
