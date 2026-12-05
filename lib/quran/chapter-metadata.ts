export type Partition={ordinal:number;index:number};
export type ChapterRange={number:number;start:number;ayahCount:number};
export type CanonicalMetadata={schemaVersion:1;coverage:6236;surahs:ChapterRange[];partitions:{juz:Partition[];page:Partition[];hizb:Partition[]}};
export function referenceOrdinal(metadata:CanonicalMetadata,id:string):number|undefined{
 const m=/^([1-9]\d{0,2}):([1-9]\d{0,2})$/.exec(id);
 if(!m)return;
 const s=metadata.surahs[Number(m[1])-1],n=Number(m[2]);
 return s&&s.number===Number(m[1])&&n<=s.ayahCount?s.start+n-1:undefined;
}
export function ordinalReference(metadata:CanonicalMetadata,ordinal:number):string|undefined{
 if(!Number.isInteger(ordinal)||ordinal<0||ordinal>=metadata.coverage)return;
 const s=metadata.surahs.find(s=>ordinal>=s.start&&ordinal<s.start+s.ayahCount);
 return s?s.number+':'+(ordinal-s.start+1):undefined;
}
export function partitionAt(partitions:readonly Partition[],ordinal:number):number|undefined{
 if(!Number.isInteger(ordinal)||ordinal<0||ordinal>=6236)return;
 let lo=0,hi=partitions.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(partitions[mid].ordinal<=ordinal)lo=mid+1;else hi=mid;}
 return partitions[lo-1]?.index;
}
