import type {QuranContentAdapter} from './types';
import {referenceOrdinal,partitionAt,type CanonicalMetadata} from './chapter-metadata';

export type CanonicalReference={id:string;surahNumber:number;ayahNumber:number;juzNumber:number;pageNumber:number};
export interface ReferenceCatalog{
 getReference(id:string):CanonicalReference|undefined;
 listReferences():readonly CanonicalReference[];
}
export type ReferenceSource=ReferenceCatalog|QuranContentAdapter;
export function referenceCatalog(source:ReferenceSource):ReferenceCatalog{
 if('getReference' in source&&'listReferences' in source)return source;
 return {getReference:id=>source.getAyahById(id),listReferences:()=>source.getAllAyahs()};
}
/** Only canonical metadata, no verse text or invented placeholder records. */
export function metadataReferenceCatalog(metadata:CanonicalMetadata):ReferenceCatalog{
 const records:CanonicalReference[]=[];
 for(const s of metadata.surahs){
  for(let ayah=1;ayah<=s.ayahCount;ayah++){
   const ordinal=s.start+ayah-1;
   const juzNumber=partitionAt(metadata.partitions.juz,ordinal);
   const pageNumber=partitionAt(metadata.partitions.page,ordinal);
   if(juzNumber===undefined||pageNumber===undefined||ordinal!==records.length)throw Error('Invalid reference metadata');
   records.push({id:s.number+':'+ayah,surahNumber:s.number,ayahNumber:ayah,juzNumber,pageNumber});
  }
 }
 if(records.length!==metadata.coverage)throw Error('Incomplete reference metadata');
 return {getReference:id=>{const i=referenceOrdinal(metadata,id);return i===undefined?undefined:records[i];},listReferences:()=>records};
}
