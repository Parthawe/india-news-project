import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canonicalRelease, validEdition } from './daily-core.ts';

const editions = {
  en: {
    locale: 'en-IN', alternate: 'hi', languageSwitch: 'हिन्दी',
    daily: 'Daily official updates', type: 'Official release brief',
    publisher: 'Press Information Bureau (PIB)', published: 'Published by PIB',
    selected: 'Selected for the daily edition', ministry: 'Issuing ministry',
    sourceLanguage: 'Headline language', context: 'Source and scope',
    scope: 'PIB is the Government of India’s press information office. This brief records its original headline and publication details. The release presents the government’s account.',
    source: 'Read the original PIB release',
    languages: { en: 'English', hi: 'Hindi', mr: 'Marathi' },
  },
  hi: {
    locale: 'hi-IN', alternate: 'en', languageSwitch: 'English',
    daily: 'रोज़ के आधिकारिक अपडेट', type: 'सरकारी विज्ञप्ति का संक्षिप्त विवरण',
    publisher: 'पत्र सूचना कार्यालय (PIB)', published: 'PIB की प्रकाशन तिथि',
    selected: 'दैनिक अंक के लिए चयन की तिथि', ministry: 'विज्ञप्ति जारी करने वाला मंत्रालय',
    sourceLanguage: 'शीर्षक की भाषा', context: 'स्रोत और दायरा',
    scope: 'पत्र सूचना कार्यालय भारत सरकार के प्रेस संबंधी कामकाज का कार्यालय है। इस पृष्ठ पर उसका मूल शीर्षक और प्रकाशन का विवरण दिया गया है। विज्ञप्ति में सरकार का पक्ष है।',
    source: 'PIB की मूल विज्ञप्ति पढ़ें',
    languages: { en: 'अंग्रेज़ी', hi: 'हिन्दी', mr: 'मराठी' },
  },
};

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => value.replace(/[&<>"']/g, char => entities[char]);

function renderPage(item, selectedDate, lang, base) {
  const labels = editions[lang];
  const formatDate = new Intl.DateTimeFormat(labels.locale, { dateStyle: 'long', timeZone: 'Asia/Kolkata' });
  const date = value => `<time datetime="${value}">${formatDate.format(new Date(`${value}T12:00:00Z`))}</time>`;
  const title = escape(item.title);
  const source = canonicalRelease(item.url).url;
  const alternateUrl = `${base}/${labels.alternate}/briefs/${item.id}/`;

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${labels.type} · ${labels.publisher}">
  <title>${title} · Unfiltered India News</title>
  <link rel="icon" href="${base}/brand/uin-icon.svg">
  <link rel="alternate" hreflang="${labels.alternate}" href="${alternateUrl}">
  <link rel="stylesheet" href="${base}/pages.css">
  <style>
    :root { color-scheme: light dark; --paper: #f9f6f0; --ink: #25231f; --muted: #59554e; --line: #d6d0c6; --accent: #9e2729; }
    @media (prefers-color-scheme: dark) { :root { --paper: #201f1e; --ink: #f4efe7; --muted: #cbc4ba; --line: #57534d; --accent: #ffadab; } }
    body { margin: 0; padding: 0 20px 40px; background: var(--paper); color: var(--ink); font: 1rem/1.6 "Source Sans", "Noto Sans Devanagari", system-ui, sans-serif; }
    .brief-header, main { width: min(100%, 49rem); margin-inline: auto; }
    .brief-header { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: 4px 24px; padding-block: 16px; border-bottom: 1px solid var(--line); }
    .brief-header a { color: var(--ink); }
    .brief-brand { font-size: 1.18rem; font-weight: 700; text-decoration: none; }
    .brief-back { display: inline-block; margin-block: 20px; }
    .brief-lead { border-top: 3px solid var(--accent); padding-top: 22px; }
    .brief-kicker { margin: 0 0 10px; color: var(--accent); font-size: .875rem; font-weight: 700; }
    h1, h2 { font-family: "Source Serif", "Noto Serif Devanagari", Georgia, serif; }
    h1 { margin: 0; font-size: clamp(1.8rem, 5vw, 3.45rem); line-height: 1.15; text-wrap: pretty; overflow-wrap: anywhere; }
    h2 { margin: 0 0 .5rem; font-size: 1.5rem; line-height: 1.3; }
    .brief-attribution { color: var(--muted); }
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: 12px 24px; margin-block: 24px; padding-block: 16px; border-block: 1px solid var(--line); }
    dt { color: var(--muted); font-size: .9rem; }
    dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
    p { max-width: 58ch; }
    a { color: var(--accent); text-underline-offset: .18em; }
    a:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
    .brief-source { display: inline-block; min-height: 44px; padding-top: 8px; font-weight: 700; }
  </style>
</head>
<body>
  <header class="brief-header">
    <a class="brief-brand" href="${base}/${lang}/">Unfiltered India News</a>
    <a href="${alternateUrl}" hreflang="${labels.alternate}" lang="${labels.alternate}">${labels.languageSwitch}</a>
  </header>
  <main>
    <a class="brief-back" href="${base}/${lang}/#daily-news">${labels.daily}</a>
    <article class="official-brief" data-official-brief="${item.id}">
      <header class="brief-lead">
        <p class="brief-kicker">${labels.type}</p>
        <h1 lang="${item.language}" dir="auto">${title}</h1>
        <p class="brief-attribution">${labels.publisher}</p>
      </header>
      <dl>
        <div><dt>${labels.published}</dt><dd>${date(item.publishedDate)}</dd></div>
        <div><dt>${labels.selected}</dt><dd>${date(selectedDate)}</dd></div>
        <div><dt>${labels.sourceLanguage}</dt><dd>${labels.languages[item.language]}</dd></div>
        ${item.ministry.trim() ? `<div><dt>${labels.ministry}</dt><dd dir="auto">${escape(item.ministry)}</dd></div>` : ''}
      </dl>
      <section aria-labelledby="brief-scope">
        <h2 id="brief-scope">${labels.context}</h2>
        <p>${labels.scope}</p>
        <a class="brief-source" href="${source}">${labels.source}</a>
      </section>
    </article>
  </main>
</body>
</html>
`;
}

export async function publishOfficialBriefPages(root, edition, base) {
  if (!validEdition(edition)) throw new Error('Invalid official brief edition');
  if (base !== '' && !/^\/[a-z0-9-]+$/.test(base)) throw new Error('Invalid official brief site prefix');

  await Promise.all(edition.items.flatMap(item => Object.keys(editions).map(async lang => {
    const folder = join(root, lang, 'briefs', item.id);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'index.html'), renderPage(item, edition.date, lang, base), 'utf8');
  })));
}
