import { test, expect } from '@playwright/test';
import availability from '../../lib/quran/study-availability.json';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';

test('study navigation, source references and structural context',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 const card=page.locator('article[data-ayah-id="1:1"]');
 await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
 await card.getByRole('button',{name:'Reflect 1:1',exact:true}).filter({visible:true}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByRole('tab',{name:'Tafsir',exact:true}).click();
 await expect(dialog.getByRole('link',{name:/Al-Muyassar/})).toHaveAttribute('href','https://quranenc.com/en/browse/arabic_moyassar/1-1');
 if(availability.muyassar)await expect(dialog.getByTestId('embedded-tafsir')).toBeVisible();
 else await expect(dialog.getByText('Embedded commentary is unavailable. Read directly at the publisher below.')).toBeVisible();
 await dialog.getByRole('tab',{name:'Word Study',exact:true}).click();
 if(availability.corpus){
   const annotations=dialog.getByTestId('corpus-annotations');
   await expect(annotations).toBeVisible();
   await expect(annotations.locator('details').first()).toContainText('Word 1');
   await annotations.locator('details').first().locator('summary').click();
   await expect(annotations.getByText('Grammar tag:',{exact:false}).first()).toBeVisible();
 }
 await expect(dialog.getByRole('link',{name:'Open full Arabic grammar and word meanings'})).toHaveAttribute('href','https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=1');
 await dialog.getByRole('button',{name:'Next study verse'}).click();
 await expect(dialog.getByRole('link',{name:'Open full Arabic grammar and word meanings'})).toHaveAttribute('href','https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=2');
 await dialog.getByRole('tab',{name:'Context',exact:true}).click();
 await expect(dialog.getByRole('region',{name:'Quran location'})).toBeVisible();
 await expect(dialog.getByText('Historical context requires a verified source and is not yet available.')).toBeVisible();
 await expect(dialog.getByRole('link',{name:'Tanzil Quran Metadata v1.0'})).toBeVisible();
});
