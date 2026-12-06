'use client';
import {useReaderAyati} from '@/components/providers/AyatiProvider';
export function VerifiedContentStatus({error,retry}:{error:boolean;retry:()=>void}){
 const {locale}=useReaderAyati();
 const labels={en:{loading:'Verifying Quran content…',error:'The requested content could not be verified or loaded.',retry:'Try again'},fr:{loading:'Vérification du contenu…',error:'Le contenu demandé n’a pas pu être vérifié ou chargé.',retry:'Réessayer'},ar:{loading:'جارٍ التحقق من المحتوى…',error:'تعذر التحقق من المحتوى المطلوب أو تحميله.',retry:'حاول مرة أخرى'}}[locale];
 return <div data-testid="verified-content-status" role={error?'alert':'status'} className="ayati-surface rounded-2xl p-4 text-sm">
  <p>{error?labels.error:labels.loading}</p>
  {error&&<button type="button" onClick={retry} className="mt-3 min-h-11 rounded-lg border px-4 focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]">{labels.retry}</button>}
 </div>;
}
