import { renderCartoonDesign, renderConcernDesk, renderChintu } from './cartoon-desk.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';
import { loadDailyCartoons, renderCartoon, renderCartoonPage, renderStoryCartoon } from './daily-cartoon.mjs';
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

    for (const slug of new Set(editions.map(edition => edition.storySlug))) {
      const storyPath = join(host,'stories',slug,'index.html');
      const original = await readFile(storyPath,'utf8').catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      if (!original) continue;
      const $story = load(original);
      const headline = $story('main h1').first();
      const header = headline.closest('header');
      $story('[data-story-cartoon]').remove();
      const placement = header.length ? header : headline.next('[data-story-coverage]').addBack().last();
      placement.after(renderStoryCartoon(editions,slug,lang,base));
      const updated = $story.html();
      if (updated !== original) await writeFile(storyPath,updated);
    }

    const $ = load(await readFile(join(host,'articles','index.html'),'utf8'));
    $('#main').html(renderCartoonPage(editions,lang,base));
    const title = `${lang==='hi'?'रोज़ का कार्टून':'The Daily Cartoon'} · ${publicationName}`;
    $('title').text(title);
    $('meta[property="og:title"],meta[name="twitter:title"]').attr('content',title);
    $('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')
      .attr('content',lang==='hi'?'ख़बरों पर संपादकीय व्यंग्य।':'Editorial satire about the news.');
    const alternate = lang==='hi'?'en':'hi';
    $('head [rel="alternate"][hreflang]').remove();
    $('head').append($('<link rel="alternate">').attr({hreflang:alternate,href:`${base}/${alternate}/cartoons/`}));
    $('.lang-switch,.menu-language').attr('href',`${base}/${alternate}/cartoons/`);
    const folder = join(host,'cartoons');
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,'index.html'),$.html());
    for (const [route,render,en,hi] of [
      ['design',renderCartoonDesign,'Cartoon design system','कार्टून की चित्र शैली'],
      ['concerns',renderConcernDesk,'Voice a concern','अपनी चिंता लिखें'],
      ['chintu',renderChintu,'The long way round · Chintu’s Take','इतना लंबा चक्कर · चिंटू की नज़र से'],
    ]) {
      $('#main').html(render(lang,base));
      const title = `${lang==='hi'?hi:en} · ${publicationName}`;
      $('title').text(title);
      $('meta[property="og:title"],meta[name="twitter:title"]').attr('content',title);
      const alternateLink = `${base}/${alternate}/cartoons/${route}/`;
      $('head [rel="alternate"][hreflang], .lang-switch, .menu-language').attr('href',alternateLink);
      $('head script[src$="/cartoon-desk.js"]').remove();
      if (route !== 'chintu') $('head').append($('<script defer></script>').attr('src',`${base}/cartoon-desk.js`));
      const routeFolder = join(folder,route);
      await mkdir(routeFolder,{recursive:true});
      await writeFile(join(routeFolder,'index.html'),$.html());
    }
  }
}
