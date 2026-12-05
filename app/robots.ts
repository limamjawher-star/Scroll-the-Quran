import type {MetadataRoute} from 'next';
import {publicSiteOrigin} from '@/lib/quran/public-links';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{
 const origin=publicSiteOrigin(process.env.AYATI_PUBLIC_SITE_URL);
 const enabled=Boolean(origin&&process.env.AYATI_PUBLIC_INDEXING==='true');
 return enabled?{rules:{userAgent:'*',allow:['/about','/quran','/social-card'],disallow:['/data/','/api/']},sitemap:origin+'/sitemap.xml'}:{rules:{userAgent:'*',disallow:'/'}};
}
