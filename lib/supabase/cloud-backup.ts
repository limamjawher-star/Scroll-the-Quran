import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {cloudConfig} from './cloud-config';
import {isBackupEnvelope,type BackupEnvelope} from './backup-format';

export type BackupHead={revision:string;updated_at:string};
export class BackupConflict extends Error {constructor(){super('Backup changed since it was checked');}}
export function createCloudClient():SupabaseClient{
 const config=cloudConfig();
 if(!config||typeof window==='undefined')throw Error('Cloud preview unavailable');
 return createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
async function owner(client:SupabaseClient){
 const {data,error}=await client.auth.getUser();
 if(error||!data.user||data.user.is_anonymous)throw Error('Sign in required');
 return data.user.id;
}
export async function readHead(client:SupabaseClient):Promise<BackupHead|null>{
 const id=await owner(client);
 const {data,error}=await client.from('ayati_private_backups').select('revision,updated_at').eq('user_id',id).maybeSingle();
 if(error)throw Error('Could not check backup');
 return data as BackupHead|null;
}
export async function writeBackup(client:SupabaseClient,expected:string|null,payload:BackupEnvelope):Promise<BackupHead>{
 if(!isBackupEnvelope(payload))throw Error('Invalid backup');
 const id=await owner(client);
 const revision=crypto.randomUUID();
 const table=client.from('ayati_private_backups');
 const result=expected===null
  ?await table.insert({user_id:id,revision,payload}).select('revision,updated_at').single()
  :await table.update({revision,payload}).eq('user_id',id).eq('revision',expected).select('revision,updated_at').maybeSingle();
 if(result.error?.code==='23505'||(!result.error&&!result.data))throw new BackupConflict();
 if(result.error||!result.data)throw Error('Backup failed');
 return result.data as BackupHead;
}
export async function downloadBackup(client:SupabaseClient,expected:string):Promise<BackupEnvelope>{
 const id=await owner(client);
 const {data,error}=await client.from('ayati_private_backups').select('payload').eq('user_id',id).eq('revision',expected).maybeSingle();
 if(error)throw Error('Download failed');
 if(!data)throw new BackupConflict();
 if(!isBackupEnvelope(data.payload))throw Error('Unsupported backup');
 return data.payload;
}
export async function deleteBackup(client:SupabaseClient,expected:string):Promise<void>{
 const id=await owner(client);
 const {data,error}=await client.from('ayati_private_backups').delete().eq('user_id',id).eq('revision',expected).select('revision').maybeSingle();
 if(error)throw Error('Deletion failed');
 if(!data)throw new BackupConflict();
}
