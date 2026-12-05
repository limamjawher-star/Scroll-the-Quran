import type {Metadata} from 'next';
import {ProgressiveReaderPreview} from '@/components/reader/ProgressiveReaderPreview';
export const metadata:Metadata={title:'AYATI — Progressive reader preview',robots:{index:false,follow:false}};
export default function Page(){return <ProgressiveReaderPreview/>;}
