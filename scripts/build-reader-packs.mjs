import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const root=process.cwd();
const entries={arabic:'tanzil-arabic-v1.1.json',english:'english_rwwad.json',french:'french_rashid.json'};
const packs={};
const sources={};
for(const [key,file] of Object.entries(entries)){
 const bytes=readFileSync(join(root,'data/quran/generated',file));
 const sha256=createHash('sha256').update(bytes).digest('hex');
 const path='/data/reader/'+key+'-'+sha256+'.json';
 const output=join(root,'public',path.slice(1));
 mkdirSync(join(root,'public/data/reader'),{recursive:true});
 if(!existsSync(output)||!readFileSync(output).equals(bytes))writeFileSync(output,bytes);
 packs[key]={path,sha256,bytes:bytes.length};
 sources[key]=JSON.parse(bytes.toString('utf8')).source;
}
const manifest={schemaVersion:1,packs,sources};
const target=join(root,'lib/quran/reader-pack-manifest.json');
const serialized=JSON.stringify(manifest,null,2)+'\n';
if(!existsSync(target)||readFileSync(target,'utf8')!==serialized)writeFileSync(target,serialized);
console.log('Reader packs: '+Object.values(packs).reduce((sum,p)=>sum+p.bytes,0)+' bytes, three immutable source bundles');
