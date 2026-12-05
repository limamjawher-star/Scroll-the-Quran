'use client';
import {useState} from 'react';
import {useAyati} from '@/components/providers/AyatiProvider';
import {dueReviews,emptyLibrary,type ReviewCard,type ReviewGrade} from '@/lib/domain/library';
import {QuranSourceCredit} from '@/components/reader/VerseTranslation';

function PracticeCard({card}:{card:ReviewCard}){
 const {adapter,locale,libraryAction}=useAyati();
 const ayah=adapter.getAyahById(card.ayahId);
 const [revealed,setRevealed]=useState(false);
 const labels={en:{prompt:'Recall the ayah from memory, then reveal the original.',reveal:'Reveal ayah',again:'Again',hard:'Difficult',good:'Recalled',note:'Self-assessed recall, not verified memorization.'},fr:{prompt:'Récitez de mémoire, puis révélez le texte original.',reveal:'Afficher le verset',again:'À revoir',hard:'Difficile',good:'Rappel réussi',note:'Auto-évaluation, pas une mémorisation certifiée.'},ar:{prompt:'استذكر الآية ثم أظهر النص الأصلي.',reveal:'أظهر الآية',again:'أعد المراجعة',hard:'صعب',good:'استذكرت',note:'تقييم ذاتي وليس إثباتاً للحفظ.'}}[locale];
 if(!ayah)return null;
 return <div className="rounded-2xl border border-[#D8D1BE] p-5 dark:border-[#3B4841] space-y-4">
  <p className="font-semibold">{adapter.getSurah(ayah.surahNumber)?.localizedName[locale]} · {ayah.id}</p>
  {!revealed?<><p className="text-sm opacity-80">{labels.prompt}</p><button type="button" onClick={()=>setRevealed(true)} className="min-h-11 rounded-xl bg-[#102C26] px-5 text-sm font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">{labels.reveal}</button></>:<>
  <p lang="ar" dir="rtl" translate="no" className="quran-script text-2xl leading-[2.2]">{ayah.arabicText}</p><QuranSourceCredit/>
  <div className="grid grid-cols-3 gap-2">{(['again','hard','good'] as ReviewGrade[]).map(grade=><button type="button" key={grade} onClick={()=>libraryAction({type:'rate-review',ayahId:card.ayahId,grade,expectedReviews:card.reviews})} className="min-h-11 rounded-xl border border-[#D8D1BE] px-2 text-xs font-semibold dark:border-[#3B4841]">{labels[grade]}</button>)}</div></>}
  <p className="text-xs opacity-80">{labels.note}</p>
 </div>;
}
export function Memorization(){
 const {snapshot,adapter,libraryAction,locale,hydrated}=useAyati();
 const library=snapshot.library??emptyLibrary();
 const due=dueReviews(library).filter(c=>adapter.getAyahById(c.ayahId));
 const [reference,setReference]=useState('');
 const [invalid,setInvalid]=useState(false);
 const labels={en:{title:'Memorization practice',ref:'Ayah reference',add:'Add to review',due:'Due for review',queue:'Review queue',empty:'No reviews due. Add a verse to begin.',invalid:'Enter a valid ayah reference, for example 1:1.',remove:'Remove review',next:'Next review',note:'Review intervals increase from one to thirty days according to your own recall ratings.'},fr:{title:'Pratique de mémorisation',ref:'Référence du verset',add:'Ajouter à la révision',due:'À réviser',queue:'File de révision',empty:'Aucune révision prévue. Ajoutez un verset.',invalid:'Saisissez une référence valide, par exemple 1:1.',remove:'Retirer de la révision',next:'Prochaine révision',note:'Les intervalles augmentent de un à trente jours selon votre auto-évaluation.'},ar:{title:'تدريب الحفظ',ref:'مرجع الآية',add:'أضف للمراجعة',due:'للمراجعة',queue:'قائمة المراجعة',empty:'لا توجد مراجعات مستحقة. أضف آية للبدء.',invalid:'أدخل مرجع آية صالحاً مثل 1:1.',remove:'إزالة المراجعة',next:'المراجعة القادمة',note:'تزداد فترات المراجعة من يوم إلى ثلاثين يوماً حسب تقييمك الذاتي.'}}[locale];
 return <section aria-label={labels.title} className="ayati-surface rounded-3xl p-5 space-y-5">
  <h2 className="text-xl font-semibold">{labels.title}</h2><p className="text-xs opacity-80">{labels.note}</p>
  <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();const ref=reference.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0));if(!adapter.getAyahById(ref)){setInvalid(true);return;}libraryAction({type:'add-review',ayahId:ref});setReference('');setInvalid(false);}}>
   <label className="min-w-0 flex-1 text-xs">{labels.ref}<input value={reference} onChange={e=>{setReference(e.target.value);setInvalid(false);}} placeholder="1:1" maxLength={12} className="mt-1 block min-h-11 w-full rounded-xl border border-[#D8D1BE] bg-transparent px-3 text-sm" required/></label><button disabled={!hydrated} type="submit" className="min-h-11 rounded-xl bg-[#102C26] px-4 text-xs font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">{labels.add}</button>
  </form>
  {invalid&&<p role="alert" className="text-xs text-red-700 dark:text-red-300">{labels.invalid}</p>}
  <p className="text-sm font-semibold">{labels.due}: {due.length}</p>
  {due[0]?<PracticeCard key={due[0].ayahId+':'+due[0].reviews} card={due[0]}/>:<p className="text-sm opacity-80">{labels.empty}</p>}
  {library.reviews.length>0&&<details><summary className="cursor-pointer text-sm font-semibold">{labels.queue} ({library.reviews.length})</summary><ul className="mt-3 divide-y divide-[#E2DCCB] dark:divide-[#303A34]">{library.reviews.map(c=><li key={c.ayahId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"><span>{c.ayahId} · {labels.next}: {c.due}</span><button type="button" aria-label={labels.remove+' '+c.ayahId} onClick={()=>libraryAction({type:'remove-review',ayahId:c.ayahId})} className="min-h-11 underline">{labels.remove}</button></li>)}</ul></details>}
 </section>;
}
