'use client';
import {useRef,useState} from 'react';
import {useAyati} from '@/components/providers/AyatiProvider';
import {MAX_IMPORT_BYTES,parseRestoreFile,previewRestore,type RestoreData,type RestorePreview,type ConflictChoice} from '@/lib/domain/restore';

export function RestoreBackupPanel(){
 const {snapshot,adapter,locale,hydrated,restorePreview}=useAyati();
 const [incoming,setIncoming]=useState<RestoreData|null>(null);
 const [preview,setPreview]=useState<RestorePreview|null>(null);
 const [choice,setChoice]=useState<ConflictChoice>('local');
 const [accepted,setAccepted]=useState(false);
 const [error,setError]=useState(false);
 const [busy,setBusy]=useState(false);
 const [submitted,setSubmitted]=useState(false);
 const loading=useRef(false);
 const labels={
 en:{title:'Restore or merge a backup',note:'Choose an AYATI JSON export from this or another device, including a downloaded cloud backup. Nothing is uploaded. Only choose a backup that belongs to you. Keep a copy of your current export first.',file:'Backup file',preview:'Preview merge',local:'Keep this device’s version when records differ',incoming:'Use the backup’s version when records differ',choice:'Conflicting records',added:'New records to add',bookmarks:'Bookmarks',reflections:'Reflections',reviews:'Reviews',collections:'Collections',visits:'Visited ayahs',conflicts:'Conflicts',warning:'This is a merge, not an exact restore. Previously deleted items may return. Missing records never delete local data. Device preferences and current reading position stay unchanged. Close other AYATI tabs before merging.',agree:'I reviewed the merge and want to apply it on this device.',apply:'Apply merge',cancel:'Cancel import',stale:'Local data changed. Preview again before applying.',success:'Merge applied to the local library.',error:'Invalid, unsupported or oversized backup, or collections cannot be combined. No local data was changed. Use a valid version 2 AYATI export; rename duplicate collection names or reduce the collection count first.'},
 fr:{title:'Restaurer ou fusionner une sauvegarde',note:'Choisissez un export JSON AYATI de votre appareil ou une sauvegarde cloud téléchargée. Aucun envoi. Utilisez uniquement votre propre sauvegarde. Exportez d’abord vos données actuelles.',file:'Fichier de sauvegarde',preview:'Aperçu de la fusion',local:'Garder la version de cet appareil en cas de différence',incoming:'Utiliser la version de la sauvegarde en cas de différence',choice:'Enregistrements en conflit',added:'Nouveaux éléments',bookmarks:'Favoris',reflections:'Réflexions',reviews:'Révisions',collections:'Collections',visits:'Versets visités',conflicts:'Conflits',warning:'Fusion, pas restauration exacte. Des éléments supprimés peuvent réapparaître. Les éléments absents ne sont pas supprimés. Préférences et position de lecture inchangées. Fermez les autres onglets AYATI.',agree:'J’ai vérifié la fusion et souhaite l’appliquer sur cet appareil.',apply:'Appliquer la fusion',cancel:'Annuler',stale:'Données locales modifiées. Refaire l’aperçu.',success:'Fusion appliquée à la bibliothèque locale.',error:'Sauvegarde invalide, trop volumineuse ou collections incompatibles. Aucune modification. Utilisez un export AYATI version 2 et vérifiez les noms et le nombre de collections.'},
 ar:{title:'استعادة أو دمج نسخة احتياطية',note:'اختر ملف JSON من آياتي أو نسخة سحابية محمّلة. لا يتم رفع أي بيانات. اختر نسختك الخاصة فقط وصدّر بياناتك الحالية أولاً.',file:'ملف النسخة الاحتياطية',preview:'معاينة الدمج',local:'احتفظ بنسخة هذا الجهاز عند الاختلاف',incoming:'استخدم النسخة الاحتياطية عند الاختلاف',choice:'السجلات المتعارضة',added:'عناصر جديدة',bookmarks:'العلامات',reflections:'التأملات',reviews:'المراجعات',collections:'المجموعات',visits:'الآيات التي تمت زيارتها',conflicts:'التعارضات',warning:'هذا دمج وليس استعادة مطابقة. قد تعود عناصر محذوفة سابقاً. غياب عنصر لا يحذفه محلياً. تبقى التفضيلات وموضع القراءة كما هي. أغلق تبويبات آياتي الأخرى.',agree:'راجعت الدمج وأريد تطبيقه على هذا الجهاز.',apply:'تطبيق الدمج',cancel:'إلغاء',stale:'تغيرت البيانات المحلية. أعد المعاينة.',success:'تم دمج المكتبة المحلية.',error:'نسخة غير صالحة أو كبيرة أو مجموعات متعارضة. لم تتغير البيانات. استخدم تصديراً صالحاً من الإصدار ٢ وراجع أسماء المجموعات وعددها.'}
 }[locale];
 const button='min-h-11 rounded-xl border border-[#D8D1BE] px-4 py-2 text-xs font-semibold disabled:opacity-40 dark:border-[#3B4841]';
 const applied=submitted&&preview!==null&&snapshot===preview.result;
 const stale=preview!==null&&snapshot!==preview.base&&!applied;
 const reset=()=>{setIncoming(null);setPreview(null);setChoice('local');setAccepted(false);setError(false);setSubmitted(false);};
 function prepare(data:RestoreData,mode:ConflictChoice){
  setAccepted(false);setSubmitted(false);setError(false);
  try{setPreview(previewRestore(snapshot,data,mode));}catch{setPreview(null);setError(true);}
 }
 return <section aria-label={labels.title} className="ayati-surface space-y-4 rounded-3xl p-5 sm:p-6">
  <h2 className="text-sm font-semibold">{labels.title}</h2><p className="text-xs leading-relaxed opacity-80">{labels.note}</p>
  <label className="block text-xs">{labels.file}<input type="file" accept=".json,application/json" disabled={!hydrated||busy} className="mt-2 block w-full text-xs file:me-3 file:min-h-11 file:rounded-lg file:border-0 file:px-3" onChange={async e=>{
   const file=e.target.files?.[0];e.target.value='';
   if(!file||loading.current)return;
   loading.current=true;setBusy(true);reset();
   try{if(file.size>MAX_IMPORT_BYTES)throw Error('File too large');setIncoming(parseRestoreFile(await file.text(),adapter));}catch{setError(true);}finally{loading.current=false;setBusy(false);}
  }}/></label>
  {incoming&&!applied&&<>
   <fieldset className="space-y-2 text-xs"><legend className="mb-2 font-semibold">{labels.choice}</legend>
    {(['local','incoming'] as const).map(mode=><label key={mode} className="flex min-h-11 items-center gap-2"><input type="radio" name="restore-conflict-choice" checked={choice===mode} onChange={()=>{setChoice(mode);setPreview(null);setAccepted(false);setSubmitted(false);}}/>{labels[mode]}</label>)}
   </fieldset>
   <button type="button" className={button} disabled={!hydrated} onClick={()=>prepare(incoming,choice)}>{labels.preview}</button>
  </>}
  {preview&&!applied&&<div className="space-y-3">
   <p className="text-xs font-semibold">{labels.added}</p>
   <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">{(Object.keys(preview.added) as (keyof typeof preview.added)[]).map(k=><div key={k} className="rounded-xl border border-[#D8D1BE] p-3 dark:border-[#3B4841]"><dt>{labels[k]}</dt><dd className="mt-1 text-lg font-semibold">{preview.added[k]}</dd></div>)}</dl>
   <p data-testid="restore-conflict-count" className="text-sm font-semibold">{labels.conflicts}: {preview.conflicts.length}</p>
   {preview.conflicts.length>0&&<details className="text-xs"><summary className="cursor-pointer py-2">{labels.choice}</summary><ul className="max-h-40 overflow-y-auto break-all">{preview.conflicts.map((c,i)=><li key={i}>{c.kind} · {c.key}</li>)}</ul></details>}
   <p className="text-xs leading-relaxed">{labels.warning}</p>
   <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} disabled={stale}/>{labels.agree}</label>
   {stale&&<p role="alert" className="text-xs">{labels.stale}</p>}
   <button type="button" className={button} disabled={!accepted||stale||submitted||!hydrated} onClick={()=>{setSubmitted(true);restorePreview(preview);}}>{labels.apply}</button>
  </div>}
  {applied&&<p role="status" className="text-sm font-semibold">{labels.success}</p>}
  {error&&<p role="alert" className="text-xs text-red-700 dark:text-red-300">{labels.error}</p>}
  {(incoming||error)&&<button type="button" className={button} onClick={reset}>{labels.cancel}</button>}
 </section>;
}
