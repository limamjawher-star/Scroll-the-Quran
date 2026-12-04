'use client';

import { useAyati } from '@/components/providers/AyatiProvider';
import { Sheet } from '@/components/ui/Sheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { ArabicFontScale, ThemePreference } from '@/lib/storage/types';

export function ReadingPreferences({open,onClose}:{open:boolean;onClose:()=>void}){
  const {locale,t,snapshot,updatePreferences,setArabicFontScale,setTheme}=useAyati();
  const p=snapshot.preferences;
  const labels={
    en:{title:'Reading preferences',translation:'Translation',arabic:'Arabic only',font:'Arabic text size',focus:'Focus mode',appearance:'Appearance'},
    fr:{title:'Préférences de lecture',translation:'Traduction',arabic:'Arabe uniquement',font:'Taille du texte arabe',focus:'Mode concentration',appearance:'Apparence'},
    ar:{title:'تفضيلات القراءة',translation:'الترجمة',arabic:'العربية فقط',font:'حجم الخط العربي',focus:'وضع التركيز',appearance:'المظهر'},
  }[locale];
  return <Sheet open={open} onClose={onClose} title={labels.title} closeLabel={t.settings.cancel}>
    <div className="space-y-6">
      <div className="space-y-2"><h3 className="text-sm font-semibold">{labels.translation}</h3>
        <SegmentedControl<'ar'|'en'|'fr'> value={p.showTranslation?p.translationLanguage:'ar'} onChange={v=>updatePreferences(v==='ar'?{showTranslation:false}:{showTranslation:true,translationLanguage:v})} options={[{value:'ar',label:labels.arabic},{value:'en',label:'English'},{value:'fr',label:'Français'}]} ariaLabel={labels.translation} fullWidth/>
      </div>
      <div className="space-y-2"><h3 className="text-sm font-semibold">{labels.font}</h3>
        <SegmentedControl<ArabicFontScale> value={p.arabicFontScale} onChange={setArabicFontScale} options={[{value:'sm',label:'A'},{value:'md',label:'A+'},{value:'lg',label:'A++'},{value:'xl',label:'A+++'}]} ariaLabel={labels.font} fullWidth/>
      </div>
      <div className="space-y-2"><h3 className="text-sm font-semibold">{labels.appearance}</h3>
        <SegmentedControl<ThemePreference> value={p.theme} onChange={setTheme} options={[{value:'light',label:t.settings.themeLight},{value:'dark',label:t.settings.themeDark},{value:'system',label:t.settings.themeSystem}]} ariaLabel={labels.appearance} fullWidth/>
      </div>
      <button type="button" aria-pressed={p.focusMode} onClick={()=>updatePreferences({focusMode:!p.focusMode})} className="ayati-surface flex min-h-14 w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold">
        {labels.focus}<span aria-hidden="true" className={'relative h-7 w-12 rounded-full '+(p.focusMode?'bg-[#286652] dark:bg-[#D6B981]':'bg-[#D5CEBC] dark:bg-[#313C37]')}><span className={'absolute top-1 h-5 w-5 rounded-full bg-white '+(p.focusMode?'end-1':'start-1')}/></span>
      </button>
    </div>
  </Sheet>;
}
