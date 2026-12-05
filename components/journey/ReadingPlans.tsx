'use client';
import {useMemo,useState} from 'react';
import {useAyati} from '@/components/providers/AyatiProvider';
import {PLAN_IDS,planSessions,emptyLibrary,type PlanId} from '@/lib/domain/library';

export function ReadingPlans(){
 const {adapter,snapshot,locale,libraryAction,jumpToAyah,hydrated}=useAyati();
 const library=snapshot.library??emptyLibrary();
 const [selected,setSelected]=useState<PlanId>('quran-30');
 const sessions=useMemo(()=>planSessions(adapter,selected),[adapter,selected]);
 const plan=library.plans.find(p=>p.id===selected);
 const completed=plan?.completed??0;
 const current=sessions[completed];
 const labels={
 en:{title:'Structured reading plans',short:'7 short-surah sessions',full:'Complete Quran',session:'Session',open:'Open reading session',confirm:'Confirm session read',done:'Plan completed',note:'Confirm only after reading the entire session. This is your own record, not a test of comprehension.',old:'Previous plan records are retained in your local data export. They are not converted into completed sessions.',unit:'ayahs',description:'30 sessions follow juz boundaries; 60 and 90 sessions divide the Quran by ayah count.'},
 fr:{title:'Plans de lecture structurés',short:'7 séances de sourates courtes',full:'Coran complet',session:'Séance',open:'Ouvrir la séance',confirm:'Confirmer la lecture',done:'Plan terminé',note:'Confirmez uniquement après lecture de toute la séance. Il s’agit de votre suivi personnel.',old:'Les anciens plans sont conservés dans votre export local, sans conversion en séances terminées.',unit:'versets',description:'30 séances suivent les juz ; 60 et 90 répartissent le Coran par nombre de versets.'},
 ar:{title:'خطط قراءة منظمة',short:'٧ جلسات للسور القصيرة',full:'ختم القرآن',session:'جلسة',open:'افتح جلسة القراءة',confirm:'تأكيد إتمام القراءة',done:'اكتملت الخطة',note:'أكّد بعد قراءة الجلسة كاملة. هذا سجل شخصي وليس اختباراً للفهم.',old:'سجلات الخطط السابقة محفوظة في التصدير المحلي دون تحويلها إلى جلسات مكتملة.',unit:'آيات',description:'٣٠ جلسة حسب الأجزاء، و٦٠ أو ٩٠ جلسة حسب عدد الآيات.'}
 }[locale];
 return <section className="ayati-surface space-y-4 rounded-3xl p-5 sm:p-6" aria-label={labels.title}>
  <h2 className="text-xl font-semibold">{labels.title}</h2>
  <p className="text-xs opacity-80">{labels.description}</p>
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{PLAN_IDS.map(id=><button key={id} type="button" aria-pressed={selected===id} onClick={()=>setSelected(id)} className={'min-h-14 rounded-xl border p-2 text-sm font-semibold '+(selected===id?'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]':'border-[#D8D1BE]')}>{id==='short-7'?labels.short:labels.full+' · '+id.split('-')[1]}</button>)}</div>
  <p className="text-sm font-medium">{completed} / {sessions.length} {labels.session}</p>
  <div role="progressbar" aria-label={labels.title} aria-valuenow={completed} aria-valuemin={0} aria-valuemax={sessions.length} className="h-2 overflow-hidden rounded-full bg-[#E8E2D2] dark:bg-[#303A34]"><div className="h-full bg-[#286652] dark:bg-[#D6B981]" style={{width:completed/sessions.length*100+'%'}}/></div>
  {current?<><p dir="ltr" className="text-xl font-semibold">{current[0]} – {current.at(-1)}</p><p className="text-xs">{current.length} {labels.unit}</p><div className="flex flex-wrap gap-2"><button disabled={!hydrated} type="button" onClick={()=>{libraryAction({type:'open-session',id:selected,index:completed});jumpToAyah(current[0],false);}} className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">{labels.open}</button><button type="button" disabled={!hydrated||plan?.opened!==completed} onClick={()=>libraryAction({type:'complete-session',id:selected,index:completed})} className="min-h-11 rounded-xl border border-[#D8D1BE] px-4 text-sm font-semibold disabled:opacity-40">{labels.confirm}</button></div></>:<p role="status">{labels.done}</p>}
  <p className="text-xs leading-relaxed opacity-80">{labels.note}</p>
  {snapshot.planEnrollments.length>0&&<p className="text-xs opacity-80">{labels.old}</p>}
 </section>;
}
