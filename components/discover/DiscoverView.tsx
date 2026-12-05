'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Search,
  X,
} from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import { QuranSourceCredit, VerseTranslation } from '@/components/reader/VerseTranslation';
import { cn } from '@/lib/utils';
import { SourceStudyAssistant } from './SourceStudyAssistant';
import { discoverAyahs, readingSuggestions, TOPICS, type TopicId, type SearchLanguage } from '@/lib/domain/discovery';

export function DiscoverView() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    jumpToAyah,
    openDeepStudy,
    isBookmarked,
    toggleBookmark,
  } = useAyati();

  const [query, setQuery] = useState('');
  const [page,setPage]=useState(0);
  const [topic,setTopic]=useState<TopicId|undefined>();
  const [language,setLanguage]=useState<SearchLanguage>('all');
  const deferredQuery=useDeferredValue(query);
  const results=useMemo(()=>discoverAyahs(adapter,deferredQuery,language,topic),[adapter,deferredQuery,language,topic]);
  const pageCount=Math.max(1,Math.ceil(results.length/18));
  const currentPage=Math.min(page,pageCount-1);
  const searchLabel = locale === 'ar' ? 'ابحث بالنص أو اسم السورة أو رقم الآية' : locale === 'fr' ? 'Rechercher le texte, une sourate ou une référence' : 'Search text, surah name, or ayah reference';
  const nextLabel=locale==='ar'?'التالي':locale==='fr'?'Suivant':'Next';
  const previousLabel=locale==='ar'?'السابق':locale==='fr'?'Précédent':'Previous';
  const suggestions=useMemo(()=>readingSuggestions(adapter,snapshot),[adapter,snapshot]);
  const labels={
   en:{resume:'Continue reading',saved:'Revisit saved ayah',topic:'Explore by words',all:'All',language:'Search language',note:'Literal text matches in the Quran and published translations, not a scholarly thematic classification.',clear:'Clear filters'},
   fr:{resume:'Reprendre la lecture',saved:'Revoir un verset enregistré',topic:'Explorer par mots',all:'Tous',language:'Langue de recherche',note:'Correspondances textuelles du Coran et des traductions publiées, pas une classification thématique savante.',clear:'Effacer les filtres'},
   ar:{resume:'تابع القراءة',saved:'راجع آية محفوظة',topic:'استكشف بالكلمات',all:'الكل',language:'لغة البحث',note:'مطابقات نصية في القرآن والترجمات المنشورة، وليست تصنيفاً موضوعياً تفسيرياً.',clear:'مسح الفلاتر'},
  }[locale];


  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-5xl px-5 py-8 pb-28 sm:px-8 md:py-10 md:pb-12">
      {/* Section Header */}
      <header className="max-w-2xl space-y-2">
        <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
          {t.discover.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.discover.subtitle}
        </p>
      </header>

      <SourceStudyAssistant />
      {!query&&!topic&&<section className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={()=>jumpToAyah(suggestions.current.id,false)} className="rounded-3xl bg-[#102C26] p-5 text-start text-[#F7F4EB]"><span className="text-xs text-[#D6B981]">{labels.resume}</span><span className="mt-2 block text-lg font-semibold">{adapter.getSurah(suggestions.current.surahNumber)?.localizedName[locale]} · {suggestions.current.id}</span><ArrowUpRight className="mt-3 h-4 w-4"/></button>
        {suggestions.bookmark&&<button type="button" onClick={()=>jumpToAyah(suggestions.bookmark!.id,false)} className="ayati-surface rounded-3xl p-5 text-start"><span className="text-xs opacity-75">{labels.saved}</span><span className="mt-2 block text-lg font-semibold">{suggestions.bookmark.id}</span><Bookmark className="mt-3 h-4 w-4"/></button>}
      </section>}
      {/* Search & Interactive Theme Filters */}
      <div className="mt-7 space-y-4">
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7B75] dark:text-[#8E9D96]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {setQuery(e.target.value);setPage(0);}}
            placeholder={searchLabel}
            aria-label={t.discover.title}
            className="min-h-[54px] w-full rounded-2xl border border-[#DDD6C3] bg-[#FBF9F4] py-3 ps-11 pe-11 text-sm text-[#102C26] placeholder:text-[#768680] focus:border-[#286652] focus:outline-none focus:ring-2 focus:ring-[#286652]/20 dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:placeholder:text-[#7F8E88] dark:focus:border-[#D6B981]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {setQuery('');setPage(0);}}
              aria-label={t.discover.searchClear}
              className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B7B75] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#252E2A]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium">{labels.language}<select value={language} onChange={e=>{setLanguage(e.target.value as SearchLanguage);setPage(0);}} className="min-h-11 rounded-xl border border-[#D8D1BE] bg-transparent px-3"><option value="all">{labels.all}</option><option value="ar">العربية</option><option value="en">English</option><option value="fr">Français</option></select></label>
          {(topic||language!=='all'||query)&&<button type="button" onClick={()=>{setTopic(undefined);setLanguage('all');setQuery('');setPage(0);}} className="min-h-11 text-xs underline">{labels.clear}</button>}
        </div>
        <section aria-label={labels.topic} className="space-y-2">
          <h2 className="text-sm font-semibold">{labels.topic}</h2>
          <div className="flex flex-wrap gap-2">{TOPICS.map(item=><button key={item.id} type="button" aria-pressed={topic===item.id} onClick={()=>{setTopic(v=>v===item.id?undefined:item.id);setPage(0);}} className={cn('min-h-11 rounded-full border px-4 text-xs font-medium',topic===item.id?'border-[#286652] bg-[#286652] text-white':'border-[#D8D1BE] dark:border-[#3B4841]')}>{item.labels[locale]}</button>)}</div>
          <p className="text-xs leading-relaxed opacity-80">{labels.note}</p>
        </section>
        <p className="text-xs font-medium text-[#64766F] dark:text-[#8E9D96]">
          <span aria-live="polite" className="tabular-nums">{results.length}</span>{' '}
          {t.discover.resultsCount}
        </p>
      </div>

      {/* Results Editorial Feed */}
      {results.length === 0 ? (
        <div className="mt-12 ayati-surface rounded-3xl px-6 py-12 text-center dark:border-[#2B3430] dark:bg-[#1B211E]">
          <h2 className="text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.discover.noResultsTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {t.discover.noResultsBody}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {results.slice(currentPage*18,(currentPage+1)*18).map((ayah) => {
            const surah = adapter.getSurah(ayah.surahNumber);
            const saved = isBookmarked(ayah.id);

            return (
              <article
                key={ayah.id}
                className="flex flex-col justify-between ayati-surface rounded-2xl p-6 transition-colors hover:border-[#C7BFA8] dark:border-[#28312D] dark:bg-[#1B211E] dark:hover:border-[#3A4741]"
              >
                <div>
                  {/* Quiet Unboxed Metadata */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                      <span>{surah?.localizedName[locale]}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{ayah.id}</span>

                    </div>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(ayah)}
                      aria-label={
                        saved
                          ? `${t.reader.bookmarked} ${ayah.id}`
                          : `${t.reader.bookmark} ${ayah.id}`
                      }
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                        saved
                          ? 'text-[#286652] dark:text-[#D6B981]'
                          : 'text-[#64766F] hover:bg-[#EFECE1] dark:text-[#909E98] dark:hover:bg-[#242C28]'
                      )}
                    >
                      <Bookmark
                        className={cn('h-4 w-4', saved && 'fill-current')}
                      />
                    </button>
                  </div>

                  {/* Arabic Script Preview */}
                  <p
                    dir="rtl"
                    lang="ar"
                    translate="no"
                    className="quran-script mt-4 text-right text-xl leading-[2.05] text-[#102C26] dark:text-[#F5F1E6]"
                  >
                    {ayah.arabicText}
                  </p>

                  {/* Translation Preview */}
                  <VerseTranslation ayah={ayah} className="mt-3 font-serif text-sm leading-relaxed text-[#41534D] dark:text-[#B4C0BA]" />
                  <div className="mt-2"><QuranSourceCredit /></div>
                </div>

                {/* Action Footer */}
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ECE7D8] pt-4 dark:border-[#262E2A]">
                  <button
                    type="button"
                    onClick={() => jumpToAyah(ayah.id, false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#102C26] transition-colors hover:text-[#286652] whitespace-nowrap shrink-0 dark:text-[#F7F4EB] dark:hover:text-[#D6B981]"
                  >
                    <span>{t.discover.readInFlow}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#286652] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:text-[#D6B981] dark:hover:bg-[#242C28]"
                  >
                    <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.discover.openStudy}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pageCount>1 && <nav aria-label={t.discover.title} className="mt-6 flex items-center justify-between gap-3 text-sm"><button type="button" disabled={currentPage===0} className="min-h-11 rounded-xl border border-[#D8D1BE] px-4 disabled:opacity-40" onClick={()=>{setPage(currentPage-1);window.scrollTo({top:0,behavior:'auto'});}}>{previousLabel}</button><span aria-live="polite">{currentPage+1} / {pageCount}</span><button type="button" disabled={currentPage===pageCount-1} className="min-h-11 rounded-xl border border-[#D8D1BE] px-4 disabled:opacity-40" onClick={()=>{setPage(currentPage+1);window.scrollTo({top:0,behavior:'auto'});}}>{nextLabel}</button></nav>}
    </div>
  );
}
