import test from 'node:test';
import assert from 'node:assert/strict';
import { studyReference, parseCorpusVerse, groupCorpusWords, CORPUS_SOURCE } from '../../lib/quran/study-resources';

const fixture=()=>({surah:2,source:{version:'0.4',gitBlob:CORPUS_SOURCE.blob,sha256:'a'.repeat(64),notice:'Synthetic fixture only: Copyright (C) 2011 Kais Dukes'},records:{'2:54':[{word:1,segment:1,form:'TEST',tag:'N',features:'TEST'},{word:1,segment:2,form:'',tag:'PRON',features:'TEST'},{word:2,segment:1,form:'TEST',tag:'V',features:'TEST'}]}});
test('publisher URL uses actual surah-ayah format and corpus reference',()=>{
 const r=studyReference(2,255);
 assert.equal(r.muyassar,'https://quranenc.com/en/browse/arabic_moyassar/2-255');
 assert.equal(r.corpus,'https://corpus.quran.com/wordbyword.jsp?chapter=2&verse=255');
 assert.throws(()=>studyReference(0,1));assert.throws(()=>studyReference(2,0));
});
test('annotation parser preserves empty source forms and ordered segments',()=>{
 const result=parseCorpusVerse(fixture(),2,54);
 assert.equal(result.segments[1].form,'');
 assert.deepEqual(groupCorpusWords(result.segments).map(w=>w.segments.length),[2,1]);
});
test('rejects wrong source, missing verse and sequence gaps',()=>{
 const wrong={...fixture(),source:{...fixture().source,gitBlob:'other'}};assert.throws(()=>parseCorpusVerse(wrong,2,54));
 assert.throws(()=>parseCorpusVerse(fixture(),2,55));
 const gap=fixture();gap.records['2:54'][1].segment=4;assert.throws(()=>parseCorpusVerse(gap,2,54));
});
