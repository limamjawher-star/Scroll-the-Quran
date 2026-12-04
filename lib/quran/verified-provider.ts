import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';
import { CONTENT_SOURCE_REGISTRY } from './registry';
import { READING_PLANS } from './reading-plans';
import { RECITATION_PREVIEW_ENABLED, RECITATION_TERMS } from './recitation';
import type { AyahRecord, QuranContentAdapter, SurahMetadata, DiscoveryThemeId, ContentSourceEntry } from './types';

export const TRANSLATION_EDITIONS = {
  en: { name: english.source.edition.title, description: english.source.edition.description, version: english.source.edition.version, url: english.source.editionPage, sourceId: english.source.edition.key },
  fr: { name: french.source.edition.title, description: french.source.edition.description, version: french.source.edition.version, url: french.source.editionPage, sourceId: french.source.edition.key },
} as const;
export const TRANSLATION_TERMS = 'https://quranenc.com/en/home/about/conditions';
export const TANZIL_SOURCE = { url: 'https://tanzil.net/', edition: arabic.source.edition, notice: arabic.source.copyrightNotice, sha256: arabic.source.sha256 } as const;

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

export class VerifiedQuranContentAdapter implements QuranContentAdapter {
  readonly adapterId='ayati-tanzil-quranenc-v1';
  readonly verificationStatus='verified' as const;
  private readonly surahs: SurahMetadata[];
  private readonly ayahs: AyahRecord[];
  private readonly byId: Map<string, AyahRecord>;
  private searchIndex?: string[];
  constructor() {
    if (arabic.surahs.length!==114 || arabic.ayahs.length!==6236 || english.records.length!==6236 || french.records.length!==6236) throw new Error('Required Quran content is incomplete');
    this.surahs=arabic.surahs.map(s=>({
      number:s.number, arabicName:s.arabicName, transliteration:s.transliteration,
      localizedName:{en:s.transliteration,ar:s.arabicName,fr:s.transliteration},
      revelationPlace:s.revelationPlace==='meccan'?'meccan':'medinan',
      totalAyahCount:s.ayahCount,phase1SlotCount:s.ayahCount,juzStart:s.juzStart,themes:[],
    }));
    this.ayahs=arabic.ayahs.map((a,i)=>{
      const en=english.records[i],fr=french.records[i];
      if(en.id!==a.id || fr.id!==a.id || a.ordinal!==i || !a.arabicText || !en.translation || !fr.translation) throw new Error('Content alignment failure at '+a.id);
      return {
        id:a.id,surahNumber:a.surahNumber,ayahNumber:a.ayahNumber,juzNumber:a.juzNumber,pageNumber:a.pageNumber,
        arabicText:a.arabicText,translation:{en:en.translation,fr:fr.translation,ar:''},
        translationFootnotes:{en:en.footnotes,fr:fr.footnotes},translationSourceId:'quranenc',
        themes:[],tafsir:{sourceId:'unavailable',sourceName:'',excerpt:unavailable,verificationStatus:'placeholder'},
        words:[],contextSummary:unavailable,relatedAyahIds:[],audioDurationSeconds:0,
        verificationStatus:'verified',placeholderNotice:noText,
      };
    });
    this.byId=new Map(this.ayahs.map(a=>[a.id,a]));
    if(this.byId.size!==6236)throw new Error('Duplicate canonical references');
  }
  private getSearchIndex(): string[] {
    return this.searchIndex ??= this.ayahs.map(a=>{
      const s=arabic.surahs[a.surahNumber-1];
      return normalizeSearch([s.arabicName,s.transliteration,s.englishName,a.arabicText,a.translation.en,a.translation.fr].join(' '));
    });
  }
  getSourceRegistry(){return registry;}
  listSurahs(){return this.surahs;}
  getSurah(n:number){return this.surahs[n-1];}
  getAyahsBySurah(n:number){const s=arabic.surahs[n-1];return s?this.ayahs.slice(s.start,s.start+s.ayahCount):[];}
  getAyahById(id:string){return this.byId.get(id);}
  getAllAyahs(){return this.ayahs;}
  searchAyahs(query:string,theme:DiscoveryThemeId|'all'='all'){
    if(theme!=='all')return []; // No invented thematic associations.
    const q=normalizeSearch(query);
    if(!q)return this.ayahs;
    if(/^\d+:\d+$/.test(q)){const a=this.getAyahById(q);return a?[a]:[];}
    if(/^\d+$/.test(q))return this.getAyahsBySurah(Number(q));
    const juz=/^(?:juz|جزء|juzʼ|juz')\s+(\d+)$/.exec(q);
    if(juz)return this.ayahs.filter(a=>a.juzNumber===Number(juz[1]));
    const index=this.getSearchIndex();
    return this.ayahs.filter((_,i)=>index[i].includes(q));
  }
  listReadingPlans(){return READING_PLANS;}
}
