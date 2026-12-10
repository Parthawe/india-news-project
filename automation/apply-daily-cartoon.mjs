import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';
import { loadDailyCartoons, renderCartoon, renderCartoonPage } from './daily-cartoon.mjs';
import { publicationName } from './publication.mjs';

export async function applyDailyCartoon(root, base) {
  const editions = await loadDailyCartoons(root);
  if (!editions.length) return;
  for (const lang of ['en','hi']) {
    const host = join(root, lang);
    const homePath = join(host,'index.html');
    const $home = load(await readFile(homePath,'utf8'));
    $home('[data-cartoon-feature-host], [data-daily-cartoon]').remove();
    $home('[data-editorial-front]').after(renderCartoon(editions[0], lang, base, true));
    await writeFile(homePath,$home.html());

    const $ = load(await readFile(join(host,'articles','index.html'),'utf8'));
    $('#main').html(renderCartoonPage(editions,lang,base));
    const title = `${lang==='hi'?'रोज़ का कार्टून':'The Daily Cartoon'} · ${publicationName}`;
    $('title').text(title);
    $('meta[property="og:title"],meta[name="twitter:title"]').attr('content',title);
    $('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')
      .attr('content',lang==='hi'?'मीरा के साथ ख़बरों पर संपादकीय व्यंग्य।':'Editorial satire about the news with Meera.');
    const alternate = lang==='hi'?'en':'hi';
    $('head [rel="alternate"][hreflang]').remove();
    $('head').append($('<link rel="alternate">').attr({hreflang:alternate,href:`${base}/${alternate}/cartoons/`}));
    $('.lang-switch,.menu-language').attr('href',`${base}/${alternate}/cartoons/`);
    const folder = join(host,'cartoons');
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,'index.html'),$.html());
  }
}
