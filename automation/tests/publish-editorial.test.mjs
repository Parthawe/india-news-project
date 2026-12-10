import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { load } from 'cheerio';
import { editorialRevision, publishEditorial, validateEditorialBrief } from '../publish-editorial.mjs';

const now = new Date('2026-12-08T17:00:00Z');
function fixture() {
  const sources = [
    { id: 'primary', origin: 'public-record', name: 'Primary record', url: 'https://example.org/report' },
    { id: 'second', origin: 'independent-reporting', name: 'Independent reporting', url: 'https://example.net/story' },
  ];
  const en = {
    topic: 'Energy',
    title: 'A grounded headline with <example>',
    dek: 'A short introduction.',
    sections: [
      { heading: 'What happened', text: 'A plain description.', sources: ['primary'] },
      { heading: 'What changed', text: 'New information.', sources: ['second'] },
    ],
  };
  const hi = {
    topic: 'ऊर्जा',
    title: 'सबूतों पर आधारित शीर्षक',
    dek: 'एक छोटा परिचय।',
    sections: [
      { heading: 'क्या हुआ', text: 'एक साधारण वर्णन।', sources: ['primary'] },
      { heading: 'क्या बदला', text: 'नई जानकारी।', sources: ['second'] },
    ],
  };
  const item = { slug: 'a-grounded-story', date: '2026-12-08', sources, en, hi };
  return { ...item, review: { decision: 'publish', at: '2026-12-08T16:00:00.000Z', note: 'Both evidence origins and both editions were checked.', revision: editorialRevision(item) } };
}

test('approval binds both editions, attribution and the public slug', () => {
  const item = fixture();
  assert.equal(validateEditorialBrief(item, now), item);
  item.en.sections[0].text = 'Changed after review.';
  assert.throws(() => validateEditorialBrief(item, now), /editorial decision/);
  item.review.revision = editorialRevision(item);
  item.sources[1].origin = item.sources[0].origin;
  item.review.revision = editorialRevision(item);
  assert.throws(() => validateEditorialBrief(item, now), /independent evidence origins/);
  item.sources[1].origin = 'independent-reporting';
  item.sources[1].url = 'javascript:alert(1)';
  item.review.revision = editorialRevision(item);
  assert.throws(() => validateEditorialBrief(item, now), /invalid or duplicate evidence/);
});

test('publication gives both editions a lead and sourced pages while preserving daily news', async () => {
  const root = await mkdtemp(join(tmpdir(), 'uin-editorial-'));
  try {
    const brief = fixture();
    const folder = join(root, 'editorial', 'briefs');
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, `${brief.date}-${brief.slug}.json`), JSON.stringify(brief));
    for (const lang of ['en', 'hi']) {
      const template = join(root, lang, 'stories', 'india-canada-energy-dialogue');
      await mkdir(template, { recursive: true });
      await writeFile(join(template, 'index.html'), '<title>Seed</title><main id="main"></main>');
      await writeFile(join(root, lang, 'index.html'), '<section data-editorial-front><article class="editorial-lead"><p class="editorial-kicker"></p><h2><a>Seed</a></h2><p class="editorial-dek"></p><time></time></article><aside><div id="daily-news">Official links</div></aside></section>');
    }
    assert.deepEqual(await publishEditorial(root, '/india-news-project', now), { published: 1, lead: brief.slug });
    for (const lang of ['en', 'hi']) {
      const publicStory = join(root, lang, 'stories', brief.slug, 'index.html');
      const home = load(await readFile(join(root, lang, 'index.html'), 'utf8'));
      const body = await readFile(publicStory, 'utf8');
      const article = load(body);
      assert.equal(home('.editorial-lead h2 a').attr('href'), `/india-news-project/${lang}/stories/${brief.slug}/`);
      assert.equal(home('[data-edition-hero] + #today-stories').length, 1);
      assert.equal(home('[data-edition-hero] .edition-hero-card h3 a').attr('href'), `/india-news-project/${lang}/stories/${brief.slug}/`);
      assert.equal(home('#daily-news').text(), 'Official links');
      assert.equal(home('.editorial-archive-link').attr('href'), `/india-news-project/${lang}/articles/`);
      const archive = load(await readFile(join(root, lang, 'articles', 'index.html'), 'utf8'));
      assert.equal(archive('#main li').length, 2);
      assert.equal(archive('.editorial-story-row .editorial-row-topic time').length, 2);
      assert.equal(archive('.editorial-story-row h2 a').length, 2);
      assert.equal(article('h1').text(), brief[lang].title);
      assert.equal(article('script').length, 0);
      assert.equal(article('.editorial-citations a').length, 2);
      await publishEditorial(root, '/india-news-project', now);
      assert.equal(await readFile(publicStory, 'utf8'), body);
    }
    const existing = join(root, 'en', 'stories', brief.slug, 'index.html');
    await writeFile(existing, '<main>Historical story</main>');
    await assert.rejects(publishEditorial(root, '/india-news-project', now), /refusing to overwrite/);
    assert.equal(await readFile(existing, 'utf8'), '<main>Historical story</main>');
  } finally {
    await rm(root, { recursive: true });
  }
});
