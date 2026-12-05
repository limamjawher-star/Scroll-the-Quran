import type { AyatiLocalSnapshot } from '../storage/types';
import { pruneEmptyDeletions, sanitizeDeletions } from '../storage/tombstones';

export const MAX_BACKUP_BYTES=900*1024;
export type BackupEnvelope={format:'ayati-backup-v1';includesReflections:boolean;snapshot:AyatiLocalSnapshot};
export function buildBackup(snapshot:AyatiLocalSnapshot,includeReflections:boolean):BackupEnvelope{
 if(snapshot.schemaVersion!==2)throw Error('Unsupported local snapshot');
 const cleanDeletions=snapshot.deletions?sanitizeDeletions(snapshot.deletions):undefined;
 const filteredDeletions=cleanDeletions
  ?pruneEmptyDeletions({
     ...cleanDeletions,
     reflections:includeReflections?cleanDeletions.reflections:{},
    })
  :undefined;
 // Deliberately omit old placeholder records and all auth/session state.
 const payload:BackupEnvelope={format:'ayati-backup-v1',includesReflections:includeReflections,snapshot:{
  schemaVersion:2,preferences:snapshot.preferences,progress:snapshot.progress,bookmarks:snapshot.bookmarks,
  reflections:includeReflections?snapshot.reflections:[],planEnrollments:snapshot.planEnrollments,library:snapshot.library,
  ...(filteredDeletions?{deletions:filteredDeletions}:{}),
 }};
 const json=JSON.stringify(payload);
 if(new TextEncoder().encode(json).byteLength>MAX_BACKUP_BYTES)throw Error('Backup exceeds size limit');
 return JSON.parse(json) as BackupEnvelope;
}
export function isBackupEnvelope(value:unknown):value is BackupEnvelope{
 if(!value||typeof value!=='object')return false;
 const v=value as Partial<BackupEnvelope>;
 const s=v.snapshot;
 const hasHiddenReflectionTombstones=
  !v.includesReflections &&
  !!s?.deletions &&
  typeof s.deletions==='object' &&
  !!s.deletions.reflections &&
  Object.keys(s.deletions.reflections).length>0;
 return v.format==='ayati-backup-v1'&&typeof v.includesReflections==='boolean'&&!!s&&s.schemaVersion===2&&
  !!s.preferences&&typeof s.preferences==='object'&&!!s.progress&&typeof s.progress==='object'&&
  Array.isArray(s.bookmarks)&&Array.isArray(s.reflections)&&Array.isArray(s.planEnrollments)&&
  (v.includesReflections||s.reflections.length===0)&&!hasHiddenReflectionTombstones&&
  new TextEncoder().encode(JSON.stringify(v)).byteLength<=MAX_BACKUP_BYTES;
}
// Only used to download an opaque backup file. Do not import into live state until deep validation exists.
