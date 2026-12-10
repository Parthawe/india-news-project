import { applyDailyCartoon } from './apply-daily-cartoon.mjs';
import { applyAdSense } from './apply-adsense.mjs';
import {applyPublicationBrand} from './apply-publication-brand.mjs';
import { articleIllustration } from './article-illustrations.mjs';
import { illustrationHTML } from './illustrations.mjs';
import {applyStoryCoverage} from './apply-story-coverage.mjs';
import {renderStoryCoverageSummary,reviewedStorySamples} from './story-coverage.mjs';
import {newsCoverageInfo,renderNewsCoverage} from './news-labels.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from 'cheerio';

const editions = ['en', 'hi'];
const templateSlug = 'india-canada-energy-dialogue';
const sourceIdPattern = /^[a-z][a-z0-9-]{1,39}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (value, max) => typeof value === 'string' && value === value.trim() && value.length > 0 && value.length <= max;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value).toJSON()?.slice(0, 10) === value;

function evidenceURL(value) {
  if (!text(value, 900)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && url.hostname.includes('.');
  } catch {
    return false;
  }
}

export function editorialRevision(brief) {
  const approvedContent = [brief.slug, brief.date, brief.sources, brief.en, brief.hi];
  return createHash('sha256').update(JSON.stringify(approvedContent)).digest('hex');
}

export function validateEditorialBrief(brief, now = new Date()) {
  if (!brief || !slugPattern.test(brief.slug ?? '') || !text(brief.slug, 72) || !date(brief.date)) {
    throw Error('Editorial brief needs a URL-safe slug and a publication date');
  }
  const reviewed = Date.parse(brief.review?.at);
  if (brief.review?.decision !== 'publish' || !Number.isFinite(reviewed) || reviewed > now.getTime() ||
      new Date(reviewed).toISOString() !== brief.review.at ||
      brief.date < new Date(reviewed).toISOString().slice(0, 10) || !text(brief.review?.note, 600) || brief.review?.revision !== editorialRevision(brief)) {
    throw Error(brief.slug + ': missing current editorial decision');
  }
  if (!Array.isArray(brief.sources) || brief.sources.length < 2 || brief.sources.length > 8) {
    throw Error(brief.slug + ': cite between two and eight examined sources');
  }
  const ids = new Set(), urls = new Set(), origins = new Set();
  for (const source of brief.sources) {
    if (!sourceIdPattern.test(source?.id ?? '') || !sourceIdPattern.test(source.origin ?? '') ||
        !text(source.name, 140) || !evidenceURL(source.url) || ids.has(source.id) || urls.has(source.url)) {
      throw Error(brief.slug + ': invalid or duplicate evidence source');
    }
    ids.add(source.id);
    urls.add(source.url);
    origins.add(source.origin);
  }
  if (origins.size < 2 || new Set(brief.sources.map(source => new URL(source.url).hostname.replace(/^www\./, ''))).size < 2) {
    throw Error(brief.slug + ': use two independent evidence origins');
  }
  for (const lang of editions) {
    const copy = brief[lang];
    if (!text(copy?.topic, 90) || !text(copy.title, 180) || !text(copy.dek, 350) ||
        !Array.isArray(copy.sections) || copy.sections.length < 2 || copy.sections.length > 5) {
      throw Error(brief.slug + ': missing ' + lang + ' edition');
    }
    const used = new Set();
    for (const section of copy.sections) {
      if (!text(section?.heading, 100) || !text(section.text, 1900) ||
          !Array.isArray(section.sources) || section.sources.length === 0 ||
          new Set(section.sources).size !== section.sources.length || !section.sources.every(id => ids.has(id))) {
        throw Error(brief.slug + ': each section needs valid evidence references');
      }
      section.sources.forEach(id => used.add(id));
    }
    if (used.size !== ids.size) throw Error(brief.slug + ': use every listed source in each edition');
  }
  if (!/\p{Script=Devanagari}/u.test(brief.hi.title) || brief.hi.sections.some(section => !/\p{Script=Devanagari}/u.test(section.text))) {
    throw Error(brief.slug + ': Hindi copy is missing');
  }
  return brief;
}

function dateLabel(value, lang) {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value));
}

function briefImage($, brief, lang, base, thumbnail = false) {
  const illustration = articleIllustration(brief);
  if (!illustration) return null;
  const figure = $(illustrationHTML(illustration, lang, base, thumbnail)).attr('data-article-image', '');
  if (thumbnail) figure.find('img').attr('sizes', '(max-width: 600px) 88px, 144px');
  return figure;
}

function appendStoryRow($, list, { slug, title, topic, brief, date }, lang, base, now) {
  const row = $('<li class="editorial-story-row"></li>').appendTo(list);
  const text = $('<div></div>').appendTo(row);
  const meta = $('<p class="editorial-row-topic"></p>').text(topic).appendTo(text);
  meta.append(' · ', $('<time></time>').attr('datetime', date).text(dateLabel(date, lang)));
  const headline = $(list.hasClass('editorial-previous') ? '<h3></h3>' : '<h2></h2>').appendTo(text);
  $('<a></a>').attr('href', `${base}/${lang}/stories/${slug}/`).text(title).appendTo(headline);
  text.append(renderStoryCoverageSummary(slug, lang, base, +now));
  const figure = briefImage($, brief, lang, base, true);
  if (figure) {
    figure.find('img').attr('sizes', '(max-width: 600px) 76px, 112px');
    row.append(figure);
  }
}

function storyEntry(brief, lang) {
  return { slug: brief.slug, title: brief[lang].title, topic: brief[lang].topic, date: brief.date, brief };
}

function energyEntry(lang) {
  return { slug: templateSlug, title: lang === 'hi' ? 'भारत–कनाडा ऊर्जा वार्ता' : 'India–Canada energy talks',
    topic: lang === 'hi' ? 'ऊर्जा' : 'Energy', date: '2026-12-08', brief: { slug: templateSlug } };
}

function insertEditionHero($, front, briefs, reviews, lang, base, now) {
  const hi = lang === 'hi';
  const t = (en, hindi) => hi ? hindi : en;
  const candidates = briefs.filter(brief => reviews.has(brief.slug)).map(brief => {
    const event = reviews.get(brief.slug);
    const mix = newsCoverageInfo(event.comparison[0], +now, undefined, [event]);
    return { brief, mix };
  });
  const distinctRatings = ({ mix }) => ['left','centre','right'].filter(key => mix.counts[key] > 0).length;
  const { brief, mix } = candidates.find(candidate => distinctRatings(candidate) > 1)
    ?? candidates.find(candidate => distinctRatings(candidate) > 0)
    ?? candidates[0] ?? { brief: briefs[0] };
  const hero = $('<section class="edition-hero" data-edition-hero data-feed-top-only aria-labelledby="edition-hero-title"></section>');
  const intro = $('<div class="edition-hero-intro"></div>').appendTo(hero);
  $('<p class="edition-hero-kicker"></p>').text(t('The coverage desk','कवरेज डेस्क')).appendTo(intro);
  $('<h2 id="edition-hero-title"></h2>').text(t('The story from several sides', 'एक खबर, कई नज़रिए')).appendTo(intro);
  $('<p></p>').text(t('See how different newsrooms cover the same story.', 'देखें कि अलग-अलग न्यूज़रूम एक ही खबर कैसे दिखाते हैं।')).appendTo(intro);
  $('<a class="edition-hero-action" href="#today-stories"></a>').text(t('Browse today’s stories','आज की खबरें देखें')).appendTo(intro);
  const card = $('<article class="edition-hero-card"></article>').appendTo(hero);
  const url = `${base}/${lang}/stories/${brief.slug}/`;
  const figure = briefImage($, brief, lang, base);
  if (figure) {
    figure.find('img').attr({ loading: 'eager', sizes: '(max-width: 700px) 68px, 440px' });
    card.append(figure);
  }
  $('<p class="editorial-row-topic"></p>').text(brief[lang].topic).appendTo(card);
  const title = reviews.get(brief.slug)?.title[lang] ?? brief[lang].title;
  $('<h3></h3>').append($('<a></a>').attr('href', url).text(title)).appendTo(card);
  if (mix?.scope === 'comparison') {
    const coverage = $('<div class="edition-hero-coverage news-labels"></div>')
      .attr('data-review-expires', new Date(mix.expiresAt).toISOString()).appendTo(card);
    $('<div data-review-current></div>').append(renderNewsCoverage(mix, 'unassessed', lang)).appendTo(coverage);
    $('<p data-review-unavailable hidden></p>').text(t('Comparison pending', 'तुलना बाकी')).appendTo(coverage);
  }
  $('<a class="edition-hero-comparison"></a>').attr('href', mix ? url + '#story-coverage' : url)
    .text(mix ? t('Compare the reports', 'रिपोर्टों की तुलना करें') : t('Read the story', 'पूरी खबर पढ़ें')).appendTo(card);
  $('[data-edition-hero]').remove();
  front.attr('id', 'today-stories');
  const feed = front.closest('[data-news-feed]');
  if (feed.length) feed.prepend(hero);
  else front.before(hero);
}

async function coveragePair(root, briefs, reviews, now) {
  const slugs = new Map(briefs.map(brief => [brief.slug, brief]));
  const candidates = await Promise.all([...reviews.values()].map(async event => {
    if (!slugs.has(event.id)) {
      if (!slugPattern.test(event.id)) return null;
      const editionsExist = await Promise.all(editions.map(lang =>
        stat(join(root, lang, 'stories', event.id, 'index.html'))
          .then(file => file.isFile())
          .catch(error => {
            if (error.code === 'ENOENT') return false;
            throw error;
          })
      ));
      if (editionsExist.includes(false)) return null;
    }
    const mix = newsCoverageInfo(event.comparison[0], +now, undefined, [event]);
    if (mix.scope !== 'comparison') return null;
    const latest = Math.max(...event.comparison.map(article => Date.parse(article.publishedAt)));
    const both = Boolean(mix.counts.left && mix.counts.right);
    return { event, mix, latest, both, brief: slugs.get(event.id) };
  }));
  const ranked = candidates.filter(Boolean).sort((a, b) => Number(b.both) - Number(a.both) || b.latest - a.latest);
  return ['left','right'].map(side => {
    const opposite = side === 'left' ? 'right' : 'left';
    const story = ranked.find(({ mix: { counts } }) => counts[side] > Math.max(counts[opposite], counts.centre));
    return { side, story };
  });
}

function insertCoveragePair($, readingList, pair, lang, base) {
  $('[data-edition-coverage-pair]').remove();
  if (!pair.some(item => item.story)) return;
  const t = (en, hi) => lang === 'hi' ? hi : en;
  const section = $('<section class="edition-coverage-pair" data-edition-coverage-pair data-feed-top-only aria-labelledby="edition-coverage-pair-title"></section>');
  const header = $('<header></header>').appendTo(section);
  $('<h2 id="edition-coverage-pair-title"></h2>').text(t('Uneven coverage', 'कवरेज में अंतर')).appendTo(header);
  $('<p></p>').text(t('Compare the mix of publishers in each reviewed sample. Shares include publishers without a current rating.', 'हर समीक्षित नमूने में प्रकाशकों का वितरण देखें। हिस्सेदारी में बिना मौजूदा रेटिंग वाले प्रकाशक भी शामिल हैं।')).appendTo(header);
  const grid = $('<div class="edition-coverage-pair-grid"></div>').appendTo(section);
  for (const { side, story } of pair) {
    const label = side === 'left' ? t('More Left-rated publishers', 'वाम रेटिंग वाले प्रकाशक ज़्यादा') : t('More Right-rated publishers', 'दक्षिण रेटिंग वाले प्रकाशक ज़्यादा');
    const card = $('<article class="edition-coverage-pair-card"></article>').attr('data-pair-side', side).appendTo(grid);
    if (!story) {
      $('<h3></h3>').text(label).appendTo(card);
      $('<p></p>').text(t('A current comparison for this side is pending.', 'इस पक्ष के लिए मौजूदा तुलना की प्रतीक्षा है।')).appendTo(card);
      continue;
    }
    const { event, mix, brief } = story;
    const art = brief ? briefImage($, brief, lang, base) : $(illustrationHTML({id:event.id==='cop31-outcome'?'heat':event.id,title:event.title.en},lang,base));
    if (art) {
      art.find('img').attr('sizes', '(max-width: 600px) 90vw, 420px');
      card.append(art);
    }
    const copy = $('<div class="edition-coverage-pair-copy"></div>').appendTo(card);
    $('<p class="edition-pair-category" data-review-current></p>').text(label).appendTo(copy);
    $('<h3></h3>').append($('<a></a>').attr('href', `${base}/${lang}/stories/${event.id}/#story-coverage`).text(event.title[lang])).appendTo(copy);
    $('<p class="edition-pair-scope"></p>').text(event.scope[lang]).appendTo(copy);
    copy.attr('data-review-expires', new Date(mix.expiresAt).toISOString());
    $('<div class="edition-pair-mix news-labels" data-review-current></div>').append(renderNewsCoverage(mix, 'unassessed', lang)).appendTo(copy);
    $('<p class="edition-pair-scope" data-review-unavailable hidden></p>').text(t('This comparison is due for review.', 'इस तुलना की फिर से समीक्षा होनी है।')).appendTo(copy);
  }
  const links = $('<div class="edition-coverage-pair-links"></div>').appendTo(section);
  $('<a></a>').attr('href', `${base}/${lang}/coverage-gaps/`).text(t('Explore uneven coverage', 'कवरेज के अंतर देखें')).appendTo(links);
  $('<a></a>').attr('href', `${base}/${lang}/method/#coverage-gaps`).text(t('How we compare', 'तुलना की विधि')).appendTo(links);
  readingList.after(section);
}

function fillStory($, brief, lang, base) {
  const copy = brief[lang];
  const title = copy.title + ' · Unfiltered India News';
  const label = lang === 'hi' ? { home: 'मुखपृष्ठ', sources: 'स्रोत' } : { home: 'Home', sources: 'Sources' };
  const story = $('<article class="editorial-article" data-editorial-article></article>');
  const header = $('<header class="page-head"></header>').appendTo(story);
  $('<a></a>').attr('href', `${base}/${lang}/`).text(label.home).appendTo(header);
  $('<p class="editorial-kicker"></p>').text(copy.topic).appendTo(header);
  $('<h1></h1>').text(copy.title).appendTo(header);
  $('<p class="lead"></p>').text(copy.dek).appendTo(header);
  $('<p class="editorial-meta"></p>').append($('<time></time>').attr('datetime', brief.date).text(dateLabel(brief.date, lang))).appendTo(header);
  const body = $('<div class="editorial-article-body"></div>').appendTo(story);
  const figure = briefImage($, brief, lang, base);
  if (figure) body.append(figure);
  const byId = new Map(brief.sources.map(source => [source.id, source]));
  const linked = source => $('<li></li>').append($('<a></a>').attr('href', source.url).text(source.name));
  for (const section of copy.sections) {
    const node = $('<section></section>').appendTo(body);
    $('<h2></h2>').text(section.heading).appendTo(node);
    $('<p></p>').text(section.text).appendTo(node);
    const list = $('<ul class="editorial-citations"></ul>').attr('aria-label', label.sources).appendTo(node);
    for (const id of section.sources) list.append(linked(byId.get(id)));
  }
  const aside = $('<aside class="editorial-sources"></aside>').appendTo(body);
  $('<h2></h2>').text(label.sources).appendTo(aside);
  const sources = $('<ul></ul>').appendTo(aside);
  for (const source of brief.sources) sources.append(linked(source));
  $('#main').empty().append(story);
  $('title').text(title);
  $('meta[property="og:title"], meta[name="twitter:title"]').attr('content', title);
  $('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').attr('content', copy.dek);
}

async function writeArchive(root, template, briefs, lang, base, now) {
  const $ = load(template.replaceAll('stories/' + templateSlug, 'articles'));
  const title = lang === 'hi' ? 'समाचार लेख' : 'News articles';
  const article = $('<article class="editorial-article"></article>');
  const header = $('<header class="page-head"></header>').appendTo(article);
  $('<h1></h1>').text(title).appendTo(header);
  const list = $('<ul class="editorial-article-body editorial-story-list"></ul>').appendTo(article);
  const entries = briefs.map(brief => storyEntry(brief, lang));
  entries.push(energyEntry(lang));
  entries.sort((a, b) => b.date.localeCompare(a.date));
  for (const entry of entries) {
    appendStoryRow($, list, entry, lang, base, now);
  }
  $('#main').empty().append(article);
  $('title').text(title + ' · Unfiltered India News');
  $('meta[property="og:title"], meta[name="twitter:title"]').attr('content', title);
  $('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').attr('content', title);
  const output = join(root, lang, 'articles');
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'index.html'), $.html());
}

export async function publishEditorial(root, base = '/india-news-project', now = new Date()) {
  if (base !== '' && !/^\/[a-z0-9-]+$/.test(base)) throw Error('Invalid editorial site prefix');
  const folder = join(root, 'editorial', 'briefs');
  const names = await readdir(folder).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const dateToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const readBrief = async name => {
    const brief = validateEditorialBrief(JSON.parse(await readFile(join(folder, name), 'utf8')), now);
    if (name !== `${brief.date}-${brief.slug}.json` || brief.slug === templateSlug) throw Error('Unexpected editorial filename: ' + name);
    return brief;
  };
  const briefs = (await Promise.all(names.filter(name => name.endsWith('.json')).map(readBrief)))
    .filter(brief => brief.date <= dateToday)
    .sort((a, b) => b.date.localeCompare(a.date) || b.review.at.localeCompare(a.review.at) || a.slug.localeCompare(b.slug));
  if (!briefs.length) return { published: 0 };
  if (new Set(briefs.map(brief => brief.slug)).size !== briefs.length) throw Error('Duplicate editorial story slug');
  const reviews = new Map(reviewedStorySamples(+now).map(sample => [sample.id, sample]));
  const pair = await coveragePair(root, briefs, reviews, now);

  for (const lang of editions) {
    const storyRoot = join(root, lang, 'stories');
    const template = await readFile(join(storyRoot, templateSlug, 'index.html'), 'utf8');
    const homePath = join(root, lang, 'index.html');
    const $home = load(await readFile(homePath, 'utf8'));
    if ($home('[data-editorial-front] .editorial-lead h2 a').length !== 1) throw Error('Editorial lead insertion point missing');
    for (const brief of briefs) {
      const output = join(storyRoot, brief.slug);
      const destination = join(output, 'index.html');
      const prior = await readFile(destination, 'utf8').catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      if (prior && load(prior)('[data-editorial-brief-slug]').attr('data-editorial-brief-slug') !== brief.slug) {
        throw Error(brief.slug + ': refusing to overwrite an existing story');
      }
      const $ = load(template.replaceAll(templateSlug, brief.slug));
      if ($('#main').length !== 1) throw Error('Editorial article template missing main region');
      fillStory($, brief, lang, base);
      $('[data-editorial-article]').attr('data-editorial-brief-slug', brief.slug);
      await mkdir(output, { recursive: true });
      await writeFile(destination, $.html());
    }
    await writeArchive(root, template, briefs, lang, base, now);
    const $template = load(template);
    const templateBody = $template('.editorial-article-body');
    if (templateBody.length && !templateBody.children('.editorial-illustration').length) {
      templateBody.prepend(briefImage($template, {slug:templateSlug}, lang, base));
      await writeFile(join(storyRoot, templateSlug, 'index.html'), $template.html());
    }
    const newest = briefs[0], copy = newest[lang], lead = $home('[data-editorial-front] .editorial-lead');
    lead.find('.editorial-kicker').text(copy.topic);
    lead.find('h2 a').attr('href', `${base}/${lang}/stories/${newest.slug}/`).text(copy.title);
    const dek = lead.find('.editorial-dek').text(copy.dek);
    lead.find('[data-article-image], .editorial-illustration').remove();
    const figure = briefImage($home, newest, lang, base);
    if (figure) dek.after(figure);
    lead.find('time').attr('datetime', newest.date).text(dateLabel(newest.date, lang));
    $home('[data-edition-reading-list], .editorial-previous, .editorial-archive-link').remove();
    insertEditionHero($home, $home('[data-editorial-front]'), briefs, reviews, lang, base, now);
    const recent = briefs.slice(1, 6);
    const compared = briefs.slice(6).filter(brief => reviews.has(brief.slug)).slice(0, 2);
    const older = [...recent, ...compared].map(brief => storyEntry(brief, lang));
    older.push(energyEntry(lang));
    const readingList = $home('<section class="edition-reading-list" data-edition-reading-list data-feed-top-only aria-labelledby="edition-reading-title"></section>');
    const readingHeader = $home('<header></header>').appendTo(readingList);
    $home('<h2 id="edition-reading-title"></h2>').text(lang === 'hi' ? 'और खबरें' : 'More to read').appendTo(readingHeader);
    const earlier = $home('<ul class="editorial-previous editorial-story-list"></ul>').appendTo(readingList);
    for (const item of older) {
      appendStoryRow($home, earlier, item, lang, base, now);
    }
    $home('<a class="editorial-archive-link"></a>').attr('href', `${base}/${lang}/articles/`)
      .text(lang === 'hi' ? 'सभी लेख' : 'All articles').appendTo(readingHeader);
    $home('[data-editorial-front]').after(readingList);
    insertCoveragePair($home, readingList, pair, lang, base);
    const updates=$home('[data-editorial-front] .editorial-updates');
    const compareUrl=`${base}/${lang}/latest/#publisher-perspectives`;
    if(updates.length && !updates.find('a[href$="#publisher-perspectives"]').length){
      updates.append($home('<a></a>').attr('href',compareUrl).text(lang==='hi'?'वाम, मध्य और दक्षिण की कवरेज की तुलना करें':'Compare left, centre and right coverage'));
    }
    await writeFile(homePath, $home.html());
  }
  return { published: briefs.length, lead: briefs[0].slug };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = resolve(process.argv[2] || '.');
  const base=process.env.PAGES_BASE_PATH ?? '/india-news-project';
  console.log(JSON.stringify(await publishEditorial(root, base)));
  await applyStoryCoverage(root,base);
  await applyPublicationBrand(root,base);
  await applyDailyCartoon(root,base);
  await applyAdSense(root);
}
