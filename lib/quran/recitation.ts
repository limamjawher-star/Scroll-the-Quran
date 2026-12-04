// Published Al Quran Cloud ayah-CDN mapping. Streaming only: no redistribution,
// downloading or offline caching of recordings. Commercial release needs rights review.
export const RECITATION_TERMS = 'https://alquran.cloud/terms-and-conditions';
export const RECITATION_DOCS = 'https://alquran.cloud/cdn';
export const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي', bitrate: 128 },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', arabicName: 'محمود خليل الحصري', bitrate: 128 },
] as const;
export type ReciterId = typeof RECITERS[number]['id'];
export type RecitationMode = 'single' | 'repeat' | 'continuous';
export function recitationUrl(reciter: ReciterId, ordinal: number): string {
  const edition = RECITERS.find(r=>r.id===reciter);
  if(!edition || !Number.isInteger(ordinal) || ordinal<0 || ordinal>=6236) throw new Error('Invalid canonical recitation reference');
  return 'https://cdn.islamic.network/quran/audio/'+edition.bitrate+'/'+edition.id+'/'+(ordinal+1)+'.mp3';
}
export function nextRecitationOrdinal(ordinal: number, mode: RecitationMode): number | null {
  if(!Number.isInteger(ordinal)||ordinal<0||ordinal>=6236) return null;
  if(mode==='repeat') return ordinal;
  if(mode==='continuous' && ordinal<6235) return ordinal+1;
  return null;
}
export const RECITATION_PREVIEW_ENABLED = process.env.NEXT_PUBLIC_RECITATION_PREVIEW === 'true';
