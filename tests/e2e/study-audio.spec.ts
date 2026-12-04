import { test, expect } from '@playwright/test';

test('recitation preview exposes native controls and canonical source URLs',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  // No fake media is treated as a successful playback test. Verify UI wiring without downloading audio.
  await page.route('https://cdn.islamic.network/**',route=>route.abort());
  await page.goto('/?autostart=1');
  await page.getByRole('button',{name:'Listen to ayah'}).click();
  const media=page.getByTestId('recitation-audio');
  await expect(media).toHaveAttribute('controls','');
  await expect(media).toHaveAttribute('src',/ar\.alafasy\/1\.mp3$/);
  await page.getByRole('combobox',{name:'Reciter',exact:true}).selectOption('ar.husary');
  await expect(media).toHaveAttribute('src',/ar\.husary\/1\.mp3$/);
  await page.getByRole('combobox',{name:'Playback',exact:true}).selectOption('repeat');
  await page.getByRole('combobox',{name:'Speed',exact:true}).selectOption('1.25');
  expect(await media.evaluate(el=>(el as HTMLAudioElement).playbackRate)).toBe(1.25);
  await page.getByRole('button',{name:'Close recitation'}).click();
  await expect(media).toHaveCount(0);
});
