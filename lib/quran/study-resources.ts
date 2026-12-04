// Linguistic annotations are a separate corpus, never a replacement Quran text.
export const CORPUS_SOURCE = {
  name:'Quranic Arabic Corpus', version:'0.4', author:'Kais Dukes',
  website:'https://corpus.quran.com/', license:'https://corpus.quran.com/license.jsp',
  blob:'b91cec6e95d5e0306550b4aedacc7380dc71152a',
} as const;
export type CorpusSegment={word:number;segment:number;form:string;tag:string;features:string};
export type CorpusVerse={segments:CorpusSegment[];notice:string;sha256:string};
export function studyReference(surah:number,ayah:number){
  if(!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(ayah)||ayah<1||ayah>286)throw Error('Invalid study reference');
  return {id:surah+':'+ayah,mukhtasar:'https://quranenc.com/en/browse/arabic_mokhtasar/'+surah+'-'+ayah,muyassar:'https://quranenc.com/en/browse/arabic_moyassar/'+surah+'-'+ayah,seraj:'https://quranenc.com/en/browse/arabic_seraj/'+surah+'-'+ayah,corpus:'https://corpus.quran.com/wordbyword.jsp?chapter='+surah+'&verse='+ayah};
}
function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
export function parseCorpusVerse(value:unknown,surah:number,ayah:number):CorpusVerse{
  const ref=studyReference(surah,ayah);
  if(!object(value)||value.surah!==surah||!object(value.source)||!object(value.records))throw Error('Unexpected study data');
  const source=value.source;
  if(source.version!==CORPUS_SOURCE.version||source.gitBlob!==CORPUS_SOURCE.blob||typeof source.sha256!=='string'||!/^[a-f0-9]{64}$/.test(source.sha256)||typeof source.notice!=='string'||!source.notice.includes('Copyright (C) 2011 Kais Dukes'))throw Error('Invalid study source');
  const rows=value.records[ref.id];
  if(!Array.isArray(rows)||!rows.length)throw Error('Study reference not available');
  let w=0,p=0;
  const segments:CorpusSegment[]=rows.map((row:unknown)=>{
    if(!object(row)||typeof row.word!=='number'||typeof row.segment!=='number'||!Number.isInteger(row.word)||!Number.isInteger(row.segment)||typeof row.form!=='string'||typeof row.tag!=='string'||typeof row.features!=='string'||!row.form||!row.tag)throw Error('Invalid annotation row');
    if(!((row.word===w&&row.segment===p+1)||(row.word===w+1&&row.segment===1)))throw Error('Invalid annotation order');
    w=row.word;p=row.segment;
    return {word:w,segment:p,form:row.form,tag:row.tag,features:row.features};
  });
  return {segments,notice:source.notice,sha256:source.sha256};
}
export function groupCorpusWords(segments:CorpusSegment[]){
  const groups:{position:number;segments:CorpusSegment[]}[]=[];
  for(const segment of segments){
    const last=groups.at(-1);
    if(last?.position===segment.word)last.segments.push(segment);
    else groups.push({position:segment.word,segments:[segment]});
  }
  return groups;
}
