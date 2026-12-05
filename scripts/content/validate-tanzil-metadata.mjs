import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TextDecoder } from 'node:util';
import { AYAH_COUNTS } from './validate-tanzil.mjs';
import { SOURCES } from './check-phase2-snapshot.mjs';
import { verifyBytes } from './acquire-tanzil.mjs';

// Strict parser for the specific pinned Tanzil metadata XML format, not a general XML parser.
export function parseMetadata(xml) {
  if (!xml.includes('<quran type="metadata" version="1.0" copyright="(C) 2008-2009 Tanzil.info" license="cc-by">') || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Unexpected official metadata edition or unsafe XML');
  function rows(section,tag,expected) {
    const matches=[...xml.matchAll(new RegExp('<'+section+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+section+'>','g'))];
    if (matches.length!==1) throw new Error('Missing or duplicate section: '+section);
    const lines=matches[0][1].trim().split(/\r?\n/);
    if(lines.length!==expected) throw new Error('Incorrect row count: '+section);
    return lines.map((line,i)=>{
      const row=new RegExp('^<'+tag+'\\s+([^<>]+?)\\s*\\/>$').exec(line.trim());
      if(!row) throw new Error('Unexpected row: '+section);
      const attrs={};
      const raw=row[1].trim();
      const attributes=[...raw.matchAll(/([a-z]+)="([^"<>&]*)"/g)];
      if(attributes.map(m=>m[0]).join(' ')!==raw) throw new Error('Unexpected attributes: '+section);
      for(const m of attributes){if(Object.hasOwn(attrs,m[1]))throw new Error('Duplicate attribute');attrs[m[1]]=m[2];}
      if(attrs.index!==String(i+1))throw new Error('Nonsequential index: '+section);
      return attrs;
    });
  }
  function integer(value, label) {
    if(!/^(0|[1-9]\d*)$/.test(value??'') || !Number.isSafeInteger(Number(value)))throw new Error('Invalid integer: '+label);
    return Number(value);
  }
  let offset=0;
  const surahs=rows('suras','sura',114).map((s,i)=>{
    const ayahCount=integer(s.ayas,'ayas'), start=integer(s.start,'start'), order=integer(s.order,'order'), rukuCount=integer(s.rukus,'rukus');
    if(ayahCount!==AYAH_COUNTS[i]||start!==offset||order<1||order>114||rukuCount<1||!s.name||!s.tname||!s.ename||!['Meccan','Medinan'].includes(s.type))throw new Error('Invalid surah metadata: '+s.index);
    offset+=ayahCount;
    return {number:i+1,ayahCount,start,arabicName:s.name,transliteration:s.tname,englishName:s.ename,revelationPlace:s.type.toLowerCase(),revelationOrder:order,rukuCount};
  });
  if(offset!==6236||new Set(surahs.map(s=>s.revelationOrder)).size!==114)throw new Error('Invalid canonical totals or revelation order');
  function partitions(section,tag,count,startsAtFirst=true) {
    let previous=-1;
    return rows(section,tag,count).map((r,i)=>{
      const surahNumber=integer(r.sura,'sura'),ayahNumber=integer(r.aya,'aya'),s=surahs[surahNumber-1];
      if(!s||ayahNumber<1||ayahNumber>s.ayahCount)throw new Error('Invalid boundary: '+section);
      const ordinal=s.start+ayahNumber-1;
      if(ordinal<=previous||(startsAtFirst&&i===0&&ordinal!==0))throw new Error('Nonsequential boundaries: '+section);
      previous=ordinal;
      return {index:i+1,surahNumber,ayahNumber,ordinal,...(section==='sajdas'?{type:r.type}:{})};
    });
  }
  const juz=partitions('juzs','juz',30);
  const hizbQuarters=partitions('hizbs','quarter',240);
  const manzils=partitions('manzils','manzil',7);
  const rukus=partitions('rukus','ruku',556);
  const pages=partitions('pages','page',604);
  const sajdas=partitions('sajdas','sajda',15,false);
  if(surahs.reduce((n,s)=>n+s.rukuCount,0)!==rukus.length||sajdas.some(s=>!['recommended','obligatory'].includes(s.type)))throw new Error('Invalid ruku totals or sajda types');
  if(juz.some((j,i)=>j.ordinal!==hizbQuarters[i*8].ordinal))throw new Error('Juz and hizb boundaries disagree');
  return {schemaVersion:1,source:'https://tanzil.net/docs/quran_metadata',edition:'Tanzil Quran Metadata XML v1.0',copyright:'(C) 2008-2009 Tanzil.info',license:'cc-by',surahs,juz,hizbQuarters,manzils,rukus,pages,sajdas};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const root = resolve(process.argv[2] || '.');
    const source = SOURCES[1];
    const bytes = readFileSync(resolve(root, source.path));
    verifyBytes(bytes, source);
    const result = parseMetadata(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
    const output = resolve(root, 'data/quran/generated/tanzil-metadata.json');
    const serialized = JSON.stringify({...result, sourceSha256:source.sha256}, null, 2) + '\n';
    mkdirSync(dirname(output), {recursive:true});
    writeFileSync(output, serialized);
    console.log(JSON.stringify({surahs:result.surahs.length,ayahs:result.surahs.reduce((n,s)=>n+s.ayahCount,0),juz:result.juz.length,pages:result.pages.length,hizbQuarters:result.hizbQuarters.length,manzils:result.manzils.length,rukus:result.rukus.length,sajdas:result.sajdas.length}, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
