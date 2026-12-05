import {loadCanonicalMetadata,type ChapterLoaderOptions} from './load-reader-chapter';
import {resolvePreviewReference,loadPreviewChapter,previewVerse} from './progressive-reader';
import type {AyatiLocalSnapshot} from '../storage/types';

export async function loadInitialPassage(
 requested:string|null,
 readSnapshot:()=>Promise<AyatiLocalSnapshot>,
 options:ChapterLoaderOptions={}
){
 const [metadata,snapshot]=await Promise.all([loadCanonicalMetadata(options),readSnapshot()]);
 if(options.signal?.aborted)throw Error('Startup cancelled');
 const id=resolvePreviewReference(metadata,requested,snapshot.progress.lastAyahId);
 const surah=Number(id.split(':')[0]);
 const preferences=snapshot.preferences;
 const chapter=await loadPreviewChapter(surah,preferences.showTranslation?preferences.translationLanguage:'ar',options);
 const verse=previewVerse(chapter,id);
 if(!verse||options.signal?.aborted)throw Error('Verified startup passage unavailable');
 return {id,surah:metadata.surahs[surah-1],preferences,verse};
}
export type InitialPassage=Awaited<ReturnType<typeof loadInitialPassage>>;
