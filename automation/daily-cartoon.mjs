import { cartoonDeskLinks } from './cartoon-desk.mjs';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const sha256 = value => createHash('sha256').update(value).digest('hex');
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasText = value => typeof value === 'string' && value.trim().length > 0;
const bilingual = (value, keys) => ['en','hi'].every(lang => keys.every(key => hasText(value?.[lang]?.[key])));
const publicURL = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
};

export function cartoonRevision(edition) {
  const { review, ...content } = edition;
  return sha256(JSON.stringify(content));
}

export async function loadDailyCartoons(root, assets = root, now = new Date()) {
  const folder = join(root, 'editorial', 'cartoons');
  const filenames = await readdir(folder).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const day = now.toLocaleDateString('en-CA', {timeZone:'Asia/Kolkata'});
  const editions = [];
  const dates = new Set();
  for (const filename of filenames.filter(file => file.endsWith('.json')).sort().reverse()) {
    const edition = JSON.parse(await readFile(join(folder, filename), 'utf8'));
    const { date, slug, imageSha256, storySlug, sources, review } = edition;
    if (typeof date !== 'string' || !dayPattern.test(date) || new Date(date).toJSON()?.slice(0,10) !== date || typeof slug !== 'string' || !slugPattern.test(slug) ||
      filename !== `${date}-${slug}.json` || typeof storySlug !== 'string' || !slugPattern.test(storySlug) ||
      dates.has(date) || !bilingual(edition, ['title','caption','alt','context']) ||
      !Array.isArray(sources) || !sources.length || !sources.every(source => publicURL(source.url) && bilingual(source, ['label'])) ||
      review?.decision !== 'publish' || !['ai_editorial','human_editorial'].includes(review.type) ||
      review.humanReviewed !== (review.type === 'human_editorial') || !hasText(review.note) ||
      !Number.isFinite(Date.parse(review.at)) || Date.parse(review.at) > now.getTime() ||
      review.revision !== cartoonRevision(edition)) {
      throw Error(`Invalid reviewed cartoon: ${filename}`);
    }
    if (sha256(await readFile(join(assets,'images','cartoons',slug+'.webp'))) !== imageSha256) {
      throw Error(`Cartoon artwork changed after review: ${filename}`);
    }
    dates.add(date);
    if (date <= day) editions.push(edition);
  }
  return editions;
}

export function renderCartoon(edition, lang, base = '', featured = false) {
  const local = edition[lang];
  const hi = lang === 'hi';
  const title = escape(local.title);
  const story = `${base}/${lang}/stories/${edition.storySlug}/`;
  const image = `<img src="${base}/images/cartoons/${edition.slug}.webp" alt="${escape(local.alt)}" width="1080" height="720" loading="lazy" decoding="async">`;
  const caption = `<figcaption>“${escape(local.caption)}”</figcaption>`;
  if (featured) {
    return `<section class="cartoon-feature" data-daily-cartoon data-feed-top-only aria-labelledby="cartoon-feature-title">
  <div class="cartoon-feature-copy"><p class="editorial-kicker">${hi?'व्यंग्य चित्र':'Editorial cartoon'}</p>
  <h2 id="cartoon-feature-title"><a href="${base}/${lang}/cartoons/#${edition.slug}">${title}</a></h2>
  <a class="cartoon-feature-link" href="${base}/${lang}/cartoons/">${hi?'सभी कार्टून':'All cartoons'} <span aria-hidden="true">↗</span></a></div>
  <figure class="cartoon-art"><div class="cartoon-material" data-paper="paper" data-grain="fine">${image}</div>${caption}</figure>
</section>`;
  }
  const sources = edition.sources.map(source => `<li><a href="${escape(source.url)}">${escape(source[lang].label)}</a></li>`).join('');
  return `<article class="cartoon-entry" id="${edition.slug}">
  <p class="cartoon-date"><time datetime="${edition.date}">${escape(new Intl.DateTimeFormat(hi?'hi-IN':'en-IN',{dateStyle:'long',timeZone:'UTC'}).format(new Date(edition.date)))}</time></p>
  <h2>${title}</h2><figure class="cartoon-art"><div class="cartoon-material" data-paper="paper" data-grain="fine">${image}</div>${caption}</figure>
  <details><summary>${hi?'इसके पीछे की खबर':'The news behind the cartoon'}</summary>
  <p>${escape(local.context)}</p><ul>${sources}<li><a href="${story}">${hi?'हमारी रिपोर्ट पढ़ें':'Read our reporting'}</a></li></ul></details>
  <p class="cartoon-credit">${hi?'मूल एआई-सहायित संपादकीय व्यंग्य। संवाद काल्पनिक है।':'Original AI-assisted editorial satire. The dialogue is fictional.'}</p>
</article>`;
}

export function renderCartoonPage(editions, lang, base = '') {
  const hi = lang === 'hi';
  return `<section class="cartoon-desk" data-cartoon-desk>
  <header class="page-head"><p class="editorial-kicker">${hi?'संपादकीय व्यंग्य':'Editorial satire'}</p>
  <h1>${hi?'रोज़ का कार्टून':'The Daily Cartoon'}</h1>
  <p class="lead">${hi?'मीरा ख़बरों में छूटे छोटे मगर ज़रूरी सवाल पूछती है।':'Meera asks the small question that makes the news look different.'}</p>
  ${cartoonDeskLinks(lang,base)}</header>
  ${editions.map(edition => renderCartoon(edition, lang, base)).join('')}
</section>`;
}
