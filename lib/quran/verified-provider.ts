import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';
import { RuntimeQuranContentAdapter } from './runtime-provider';
export {normalizeSearch} from './runtime-provider';
export {TRANSLATION_EDITIONS,TRANSLATION_TERMS,TANZIL_SOURCE} from './source-info';
// Synchronous adapter for source verification and server-side tooling; browser uses reader packs.
export class VerifiedQuranContentAdapter extends RuntimeQuranContentAdapter {
 constructor(){super({arabic,english,french});}
}
