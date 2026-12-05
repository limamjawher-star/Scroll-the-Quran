'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Check,Lock} from 'lucide-react';
import {priceFor,formatPrice,annualSavingsCents,type BillingInterval} from '@/lib/domain/membership';

export function PricingComparison(){
 const [interval,setInterval]=useState<BillingInterval>('monthly');
 const free=['Complete Quran — all 6,236 ayahs','Published translations and available tafsir','Bookmarks, collections and private reflections','Reading plans and memorization practice','Core offline Quran reader','Guest access — no account required'];
 const planned=['Advanced learning journeys','Enhanced vocabulary and study practice','Advanced reading insights','Additional personalization tools'];
 return <section className="space-y-6" aria-label="Membership plans">
  <div className="mx-auto flex w-fit gap-1 rounded-xl border border-[#D8D1BE] p-1" role="group" aria-label="Billing interval">
   {(['monthly','annual'] as const).map(period=><button type="button" key={period} aria-pressed={interval===period} onClick={()=>setInterval(period)} className={'min-h-11 rounded-lg px-5 text-sm font-semibold '+(interval===period?'bg-[#102C26] text-white dark:bg-[#D6B981] dark:text-[#102C26]':'')}>{period==='monthly'?'Monthly':'Annual'}</button>)}
  </div>
  <div className="grid gap-5 md:grid-cols-2">
   <article className="ayati-surface flex flex-col space-y-5 rounded-3xl p-6 sm:p-8">
    <div><h2 className="font-serif text-3xl">Free</h2><p className="mt-2 text-sm opacity-80">The Quran and your everyday reading tools.</p></div>
    <p className="text-4xl font-semibold">USD 0</p>
    <ul className="flex-1 space-y-3 text-sm">{free.map(item=><li key={item} className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#286652] dark:text-[#D6B981]" aria-hidden="true"/>{item}</li>)}</ul>
    <Link href="/" className="rounded-xl bg-[#102C26] p-3 text-center font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">Start reading free</Link>
   </article>
   <article className="flex flex-col space-y-5 rounded-3xl bg-[#102C26] p-6 text-[#F7F4EB] sm:p-8">
    <div><p className="text-xs font-semibold tracking-widest text-[#D6B981]">PLANNED MEMBERSHIP</p><h2 className="mt-2 font-serif text-3xl">AYATI Plus</h2><p className="mt-2 text-sm text-[#E4DCC6]">Optional future tools for deeper study.</p></div>
    <div><p data-testid="plus-price" className="text-4xl font-semibold">{formatPrice(priceFor(interval))}</p><p className="mt-1 text-sm text-[#E4DCC6]">per {interval==='monthly'?'month':'year'} · Proposed pricing</p>{interval==='annual'&&<p className="mt-2 text-xs text-[#D6B981]">Proposed annual saving: {formatPrice(annualSavingsCents())} versus 12 monthly payments.</p>}</div>
    <ul className="flex-1 space-y-3 text-sm">{planned.map(item=><li key={item} className="flex items-start gap-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D6B981]" aria-hidden="true"/>{item}</li>)}</ul>
    <p className="rounded-xl border border-[#D6B981]/60 p-3 text-center text-sm font-semibold">Plus is not available for purchase yet</p>
    <p className="text-xs leading-relaxed text-[#E4DCC6]">No checkout, payment, trial or renewal is active. Features and prices may change before launch.</p>
   </article>
  </div>
 </section>;
}
