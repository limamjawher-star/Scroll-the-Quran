import {normalizeSearch} from '../quran/runtime-provider';
import {referenceCatalog,type ReferenceSource} from '../quran/reference-catalog';
import type {TopicId} from './discovery';

/** undefined means complete textual search is required; [] is a valid empty reference result. */
export function referenceDiscovery(source:ReferenceSource,query:string,topic?:TopicId):string[]|undefined{
 if(topic)return undefined;
 const q=normalizeSearch(query);
 const refs=referenceCatalog(source);
 if(!query.trim())return refs.listReferences().map(a=>a.id);
 if(/^\d+:\d+$/.test(q)){const ref=refs.getReference(q);return ref?[ref.id]:[];}
 if(/^\d+$/.test(q))return refs.listReferences().filter(a=>a.surahNumber===Number(q)).map(a=>a.id);
 const juz=/^(?:juz|جزء|juzʼ|juz')\s+(\d+)$/.exec(q);
 if(juz)return refs.listReferences().filter(a=>a.juzNumber===Number(juz[1])).map(a=>a.id);
 return undefined;
}
