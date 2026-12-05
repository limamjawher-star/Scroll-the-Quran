import manifest from './reader-pack-manifest.json';
const {arabic,english,french}=manifest.sources;
export const TRANSLATION_EDITIONS = {
  en:{name:english.edition.title,description:english.edition.description,version:english.edition.version,url:english.editionPage,sourceId:english.edition.key},
  fr:{name:french.edition.title,description:french.edition.description,version:french.edition.version,url:french.editionPage,sourceId:french.edition.key},
} as const;
export const TRANSLATION_TERMS='https://quranenc.com/en/home/about/conditions';
export const TANZIL_SOURCE={url:'https://tanzil.net/',edition:arabic.edition,notice:arabic.copyrightNotice,sha256:arabic.sha256} as const;
