export type CloudConfig={url:string;key:string};
export function resolveCloudConfig(enabled:string|undefined,url:string|undefined,key:string|undefined):CloudConfig|null{
 if(enabled!=='true'||!url||!key||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
 try{
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||! /^[a-z0-9]+\.supabase\.co$/.test(parsed.hostname)||parsed.port||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)return null;
  return {url:parsed.origin,key};
 }catch{return null;}
}
export function cloudConfig(){
 return resolveCloudConfig(process.env.NEXT_PUBLIC_AYATI_CLOUD_PREVIEW,process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
