type Arabic=typeof import('../../data/quran/generated/tanzil-arabic-v1.1.json');
type English=typeof import('../../data/quran/generated/english_rwwad.json');
type French=typeof import('../../data/quran/generated/french_rashid.json');
export type ReaderPacks={arabic:Arabic;english:English;french:French};
import { CONTENT_SOURCE_REGISTRY } from './registry';
import { READING_PLANS } from './reading-plans';
import { RECITATION_PREVIEW_ENABLED, RECITATION_TERMS } from './recitation';
import type { AyahRecord, QuranContentAdapter, SurahMetadata, DiscoveryThemeId, ContentSourceEntry } from './types';

import { TRANSLATION_EDITIONS } from './source-info';
import type {CanonicalReference} from './reference-catalog';

const unavailable = { en: 'Verified study resource not yet available.', ar: 'المصدر التفسيري الموثّق غير متاح بعد.', fr: 'La ressource d’étude vérifiée n’est pas encore disponible.' };
const noText = { en: '', ar: '', fr: '' };

// Normalize a separate search key only. Never modify the canonical display text.
export function normalizeSearch(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u08d3-\u08ff]/gu, '').replace(/[\u0640\u06d6-\u06ed]/gu, '').replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0)-0x660)).replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0)-0x6f0)).toLowerCase().trim();
}
const registry: ContentSourceEntry[] = CONTENT_SOURCE_REGISTRY.filter(e=>e.id !== 'ayati-phase1-placeholder' && e.id !== 'quranenc-translations-v1').map(e=>e.id==='tanzil-uthmani-v1.1'?{...e,version:'1.1 — source checksum matched',integrationPhase:'Phase 2 (Active)'}:e);
for (const e of Object.values(TRANSLATION_EDITIONS)) registry.push({
  id:e.sourceId,name:e.name,providerUrl:e.url,contentType:'translation',version:e.version,
  licenseNotes:'QuranEnc republication terms: preserve text and footnotes; credit source and publisher; retain edition version and update when revised.',
  commercialPermissionStatus:'verified-compatible',attributionRequired:e.description+' · QuranEnc.com',
  offlineCachingPolicy:'Verbatim copies subject to QuranEnc publication conditions.',
  integrationPhase:'Phase 2 (Active)',activeInPhase1:false,
});

registry.push({
  id:'quranenc-tafsir-source-links',name:'QuranEnc — Al-Mukhtasar & Al-Muyassar',providerUrl:'https://quranenc.com/en/browse/arabic_mokhtasar',contentType:'tafsir',version:'External publisher links; local edition not verified',
  licenseNotes:'Read at source. No commentary copied into AYATI while edition provenance is unresolved.',
  commercialPermissionStatus:'verification-required',attributionRequired:'QuranEnc.com and original tafsir publishers',
  offlineCachingPolicy:'External links only; no commentary cached.',integrationPhase:'Phase 2C (source links)',activeInPhase1:false,
});
registry.push({
  id:'alqurancloud-stream-preview',name:'Al Quran Cloud — recitation streaming',providerUrl:RECITATION_TERMS,contentType:'audio',version:'Ayah CDN; Alafasy and Al-Husary',
  licenseNotes:'Free educational streaming preview only. Commercial recording rights review required.',
  commercialPermissionStatus:'verification-required',attributionRequired:'Al Quran Cloud / Islamic Network and named reciters',
  offlineCachingPolicy:'No AYATI offline audio cache or redistribution.',integrationPhase:RECITATION_PREVIEW_ENABLED?'Phase 2C (preview enabled)':'Phase 2C (preview disabled)',activeInPhase1:false,
});

registry.push({
  id:'quranic-corpus-v0.4',name:'Quranic Arabic Corpus — linguistic annotations',providerUrl:'https://corpus.quran.com/',contentType:'morphology',version:'0.4 — pinned verbatim mirror',
  licenseNotes:'Kais Dukes, GNU GPL; original copyright notices preserved. Separate linguistic corpus, not replacement Quran text.',
  commercialPermissionStatus:'verification-required',attributionRequired:'Quranic Arabic Corpus · Kais Dukes · 2011; Tanzil Quran Text v1.0.2; source link and original notices.',
  offlineCachingPolicy:'On-demand chapter data; excluded from offline reader cache.',integrationPhase:'Phase 4 (on-demand annotations when validated files are present)',activeInPhase1:false,
});
registry.push({
  id:'quranenc-muyassar-v1.0.1',name:'Al-Muyassar — Arabic commentary',providerUrl:'https://quranenc.com/en/browse/arabic_moyassar',contentType:'tafsir',version:'1.0.1 — public catalogue edition; local acquisition conditional',
  licenseNotes:'QuranEnc publication conditions; verbatim text, footnotes, publisher and edition attribution. No unverified copies.',
  commercialPermissionStatus:'verification-required',attributionRequired:'King Fahd Complex for Printing the Holy Quran in Madinah · QuranEnc.com',
  offlineCachingPolicy:'On-demand local chapter if verified; otherwise external publisher link.',integrationPhase:'Phase 4 (source-gated viewer)',activeInPhase1:false,
});

export function buildVerifiedAyahRecord(a:Arabic['ayahs'][number],en:English['records'][number],fr:French['records'][number]):AyahRecord{
  return {
      id:a.id,surahNumber:a.surahNumber,ayahNumber:a.ayahNumber,juzNumber:a.juzNumber,pageNumber:a.pageNumber,
      arabicText:a.arabicText,translation:{en:en.translation,fr:fr.translation,ar:''},
      translationFootnotes:{en:en.footnotes,fr:fr.footnotes},translationSourceId:'quranenc',
      themes:[],tafsir:{sourceId:'unavailable',sourceName:'',excerpt:unavailable,verificationStatus:'placeholder'},
      words:[],contextSummary:unavailable,relatedAyahIds:[],audioDurationSeconds:0,
      verificationStatus:'verified',placeholderNotice:noText,
    };
}
export function buildSurahMetadata(surahs:Arabic['surahs']):SurahMetadata[]{
  return surahs.map(s=>({
      number:s.number, arabicName:s.arabicName, transliteration:s.transliteration,
      localizedName:{en:s.transliteration,ar:s.arabicName,fr:s.transliteration},
      revelationPlace:s.revelationPlace==='meccan'?'meccan':'medinan',
      totalAyahCount:s.ayahCount,phase1SlotCount:s.ayahCount,juzStart:s.juzStart,themes:[],
    }));
}
export class RuntimeQuranContentAdapter implements QuranContentAdapter {
  readonly adapterId='ayati-tanzil-quranenc-v1';
  readonly verificationStatus='verified' as const;
  private readonly surahs: SurahMetadata[];
  private readonly byId = new Map<string, number>();
  private readonly records = new Map<number, AyahRecord>();
  private readonly chapters = new Map<number, AyahRecord[]>();
  private allAyahs?: AyahRecord[];
  private searchIndex?: string[];
  constructor(private readonly packs:ReaderPacks) {
    const {arabic,english,french}=packs;
    if (arabic.surahs.length!==114 || arabic.ayahs.length!==6236 || english.records.length!==6236 || french.records.length!==6236) throw new Error('Required Quran content is incomplete');
    this.surahs=buildSurahMetadata(arabic.surahs);
    // Check every source reference before making the adapter available, but
    // instantiate rich records only when requested by a reader or search.
    for(let i=0;i<arabic.ayahs.length;i++){
      const a=arabic.ayahs[i],en=english.records[i],fr=french.records[i];
      if(en.id!==a.id||fr.id!==a.id||a.ordinal!==i||!a.arabicText||!en.translation||!fr.translation||this.byId.has(a.id))throw Error('Content alignment failure at '+a.id);
      this.byId.set(a.id,i);
    }
  }
  private recordAt(i:number):AyahRecord{
    const cached=this.records.get(i);if(cached)return cached;
    const {arabic,english,french}=this.packs;
    const a=arabic.ayahs[i],en=english.records[i],fr=french.records[i];
    const record=buildVerifiedAyahRecord(a,en,fr);
    this.records.set(i,record);return record;
  }
  private references?: CanonicalReference[];
  private referenceAt(i:number):CanonicalReference{
    const {id,surahNumber,ayahNumber,juzNumber,pageNumber}=this.packs.arabic.ayahs[i];
    return {id,surahNumber,ayahNumber,juzNumber,pageNumber};
  }
  getReference(id:string){const i=this.byId.get(id);return i===undefined?undefined:this.referenceAt(i);}
  listReferences(){return this.references??=this.packs.arabic.ayahs.map((_,i)=>this.referenceAt(i));}
  getMaterializedRecordCount(){return this.records.size;}
  private getSearchIndex(): string[] {
    const {arabic,english,french}=this.packs;
    return this.searchIndex ??= arabic.ayahs.map((a,i)=>{
      const s=arabic.surahs[a.surahNumber-1];
      return normalizeSearch([s.arabicName,s.transliteration,s.englishName,a.arabicText,english.records[i].translation,french.records[i].translation].join(' '));
    });
  }
  getSourceRegistry(){return registry;}
  listSurahs(){return this.surahs;}
  getSurah(n:number){return this.surahs[n-1];}
  getAyahsBySurah(n:number){
    const s=this.packs.arabic.surahs[n-1];if(!s)return [];
    const cached=this.chapters.get(n);if(cached)return cached;
    const chapter=Array.from({length:s.ayahCount},(_,i)=>this.recordAt(s.start+i));
    this.chapters.set(n,chapter);return chapter;
  }
  getAyahById(id:string){const i=this.byId.get(id);return i===undefined?undefined:this.recordAt(i);}
  getAllAyahs(){return this.allAyahs??=this.packs.arabic.ayahs.map((_,i)=>this.recordAt(i));}
  searchAyahs(query:string,theme:DiscoveryThemeId|'all'='all'){
    if(theme!=='all')return []; // No invented thematic associations.
    const q=normalizeSearch(query);
    if(!q)return this.getAllAyahs();
    if(/^\d+:\d+$/.test(q)){const a=this.getAyahById(q);return a?[a]:[];}
    if(/^\d+$/.test(q))return this.getAyahsBySurah(Number(q));
    const juz=/^(?:juz|جزء|juzʼ|juz')\s+(\d+)$/.exec(q);
    if(juz)return this.packs.arabic.ayahs.flatMap((a,i)=>a.juzNumber===Number(juz[1])?[this.recordAt(i)]:[]);
    const index=this.getSearchIndex();
    return index.flatMap((key,i)=>key.includes(q)?[this.recordAt(i)]:[]);
  }
  listReadingPlans(){return READING_PLANS;}
}
