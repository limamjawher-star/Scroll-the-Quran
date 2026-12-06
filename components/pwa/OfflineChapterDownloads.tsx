'use client';
import {useEffect,useRef,useState} from 'react';
import {useAyati} from '@/components/providers/AyatiProvider';
import {chapterDownloadBytes,supportsChapterCache} from '@/lib/quran/chapter-cache-access';
import {downloadOfflineChapter,checkOfflineChapter,removeOfflineChapter,clearOfflineChapters} from '@/lib/quran/offline-chapters';

const copy={
 en:{title:'Offline chapter downloads (experimental)',note:'Choose a surah to save its Arabic text and both translations. The complete offline Quran installation above is still needed to open the app without internet. Study packs and audio are not downloaded. Browser storage may be evicted.',chapter:'Surah to download',size:'Uncompressed file size, including shared metadata',download:'Download chapter',check:'Verify chapter files',remove:'Remove chapter files',clear:'Remove all chapter downloads',confirm:'Remove all downloaded chapter files from this device? Your bookmarks, reflections and complete offline Quran will remain.',cancel:'Cancel download',open:'Open chapter reader',unchecked:'Chapter files not checked',busy:'Verifying and saving chapter files…',ready:'Chapter files verified',missing:'Chapter files are missing or damaged',error:'Could not finish the chapter operation. Check the files or try again.',unsupported:'Secure chapter storage is unavailable in this browser.',removed:'Chapter files removed',cancelled:'Operation cancelled. Check files before relying on them offline.'},
 fr:{title:'Téléchargement des sourates hors ligne (expérimental)',note:'Choisissez une sourate pour enregistrer son texte arabe et ses deux traductions. L’installation complète du Coran hors ligne ci-dessus reste nécessaire pour ouvrir l’application sans Internet. Les commentaires et l’audio ne sont pas téléchargés. Le navigateur peut effacer les fichiers.',chapter:'Sourate à télécharger',size:'Taille non compressée, métadonnées partagées incluses',download:'Télécharger la sourate',check:'Vérifier les fichiers de la sourate',remove:'Supprimer les fichiers de la sourate',clear:'Supprimer toutes les sourates téléchargées',confirm:'Supprimer toutes les sourates téléchargées sur cet appareil ? Vos favoris, réflexions et le Coran hors ligne complet seront conservés.',cancel:'Annuler le téléchargement',open:'Ouvrir le lecteur par sourate',unchecked:'Fichiers non vérifiés',busy:'Vérification et enregistrement des fichiers…',ready:'Fichiers de la sourate vérifiés',missing:'Fichiers manquants ou endommagés',error:'Impossible de terminer cette opération. Vérifiez les fichiers ou réessayez.',unsupported:'Le stockage sécurisé des sourates est indisponible dans ce navigateur.',removed:'Fichiers supprimés',cancelled:'Opération annulée. Vérifiez les fichiers avant de les utiliser hors ligne.'},
 ar:{title:'تنزيل السور دون اتصال (تجريبي)',note:'اختر سورة لحفظ نصها العربي وترجمتيها. يلزم تثبيت القرآن الكامل دون اتصال أعلاه لفتح التطبيق دون إنترنت. لا يتم تنزيل التفسير أو الصوت. قد يحذف المتصفح الملفات.',chapter:'السورة المراد تنزيلها',size:'حجم الملفات دون ضغط، بما في ذلك البيانات المشتركة',download:'تنزيل السورة',check:'تحقق من ملفات السورة',remove:'حذف ملفات السورة',clear:'حذف جميع السور المنزلة',confirm:'هل تريد حذف جميع ملفات السور المنزلة على هذا الجهاز؟ ستبقى المفضلة والتأملات والقرآن الكامل دون اتصال.',cancel:'إلغاء التنزيل',open:'افتح قارئ السور',unchecked:'لم يتم التحقق من الملفات',busy:'جارٍ التحقق من الملفات وحفظها…',ready:'تم التحقق من ملفات السورة',missing:'ملفات السورة مفقودة أو تالفة',error:'تعذر إكمال العملية. تحقق من الملفات أو حاول مرة أخرى.',unsupported:'التخزين الآمن للسور غير متاح في هذا المتصفح.',removed:'تم حذف ملفات السورة',cancelled:'تم إلغاء العملية. تحقق من الملفات قبل استخدامها دون اتصال.'}
};
type Status='unchecked'|'busy'|'ready'|'missing'|'error'|'removed'|'cancelled';
type Operation='download'|'check'|'remove'|'clear';
const button='min-h-11 rounded-xl border border-[#D8D1BE] px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:opacity-50 dark:border-[#303A34] dark:focus-visible:ring-[#D6B981]';
export function OfflineChapterDownloads(){
 const {adapter,locale}=useAyati();
 const l=copy[locale];
 const [surah,setSurah]=useState(1);
 const [status,setStatus]=useState<Status>('unchecked');
 const [progress,setProgress]=useState(0);
 const [operation,setOperation]=useState<Operation>();
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>{pending.current?.abort();pending.current=null;},[]);
 const supported=supportsChapterCache();
 const run=async(kind:Operation)=>{
  if(!supported||pending.current)return;
  if(kind==='clear'&&!window.confirm(l.confirm))return;
  const controller=new AbortController();pending.current=controller;
  setOperation(kind);setProgress(0);setStatus('busy');
  const timeout=window.setTimeout(()=>controller.abort(),120000);
  let result:Status='error';
  try{
   if(kind==='download'){
    await downloadOfflineChapter(surah,controller.signal,n=>{if(pending.current===controller&&!controller.signal.aborted)setProgress(n);});
    result='ready';
   }else if(kind==='check'){
    result=await checkOfflineChapter(surah,controller.signal)?'ready':'missing';
   }else if(kind==='remove'){
    await removeOfflineChapter(surah);result='removed';
   }else{
    await clearOfflineChapters();result='removed';
   }
  }catch{/* The visible state reports failure rather than a false completion. */}
  finally{
   window.clearTimeout(timeout);
   if(pending.current===controller){
    pending.current=null;setOperation(undefined);setStatus(controller.signal.aborted?'cancelled':result);
   }
  }
 };
 const busy=status==='busy';
 return <section aria-label={l.title} className="space-y-3 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
  <h3 className="text-sm font-semibold">{l.title}</h3>
  <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">{l.note}</p>
  {!supported?<p role="status" className="text-xs">{l.unsupported}</p>:<>
   <label className="block text-xs font-medium">{l.chapter}
    <select aria-label={l.chapter} disabled={busy} value={surah} onChange={e=>{setSurah(Number(e.target.value));setStatus('unchecked');setProgress(0);}} className="ayati-select mt-1 block min-h-11 w-full rounded-xl px-3 text-sm">
     {adapter.listSurahs().map(s=><option key={s.number} value={s.number}>{s.number}. {locale==='ar'?s.arabicName:s.transliteration}</option>)}
    </select>
   </label>
   <p className="text-xs">{l.size}: {(chapterDownloadBytes(surah)/1024).toFixed(1)} KiB</p>
   <p data-testid="offline-chapter-status" data-state={status} role={status==='error'||status==='missing'?'alert':'status'} className="text-xs font-medium">{l[status]}{busy&&operation==='download'?' '+progress+' / 4':''}</p>
   <div className="flex flex-wrap gap-2">
    <button type="button" disabled={busy} onClick={()=>void run('download')} className={button}>{l.download}</button>
    <button type="button" disabled={busy} onClick={()=>void run('check')} className={button}>{l.check}</button>
    <button type="button" disabled={busy} onClick={()=>void run('remove')} className={button}>{l.remove}</button>
    <button type="button" disabled={busy} onClick={()=>void run('clear')} className={button}>{l.clear}</button>
    {busy&&(operation==='download'||operation==='check')&&<button type="button" onClick={()=>pending.current?.abort()} className={button}>{l.cancel}</button>}
    {status==='ready'&&<button type="button" onClick={()=>window.location.assign('/?chapters=1&ayah='+surah+'%3A1')} className={button}>{l.open}</button>}
   </div>
  </>}
 </section>;
}
