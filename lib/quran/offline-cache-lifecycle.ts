/** Serialize writes across tabs when Web Locks is available; otherwise per tab. */
let tail:Promise<unknown>=Promise.resolve();
export async function withChapterCacheMutation<T>(work:()=>Promise<T>,signal?:AbortSignal):Promise<T>{
 const run=async()=>{
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  return work();
 };
 if(typeof navigator!=='undefined'&&navigator.locks)return await navigator.locks.request('ayati-offline-chapter-mutation',{mode:'exclusive',signal},run);
 const next=tail.then(run,run);
 tail=next.catch(()=>undefined);
 return next;
}
export async function storageEstimate(){
 try{
  if(typeof navigator==='undefined'||!navigator.storage?.estimate)return undefined;
  const {usage,quota}=await navigator.storage.estimate();
  return typeof usage==='number'&&typeof quota==='number'&&Number.isFinite(usage)&&Number.isFinite(quota)?{usage,quota}:undefined;
 }catch{return undefined;}
}
export function isQuotaError(error:unknown){return error instanceof DOMException&&error.name==='QuotaExceededError';}
