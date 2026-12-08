import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { load } from 'cheerio';
import { publishOfficialBriefPages } from '../official-briefs.mjs';

const base = '/india-news-project';
const item = (id, fields = {}) => ({
  id: `pib-${id}`,
  title: 'मंत्रालय का <script> परीक्षण & विवरण',
  url: `https://pib.gov.in/PressReleasePage.aspx?lang=2&PRID=${id}&ignored=1`,
  publisher: 'Press Information Bureau',
  language: 'hi',
  publishedDate: '2026-12-07',
  publishedDateText: 'Posted On: 7 DEC 2026 9:29PM by PIB Delhi',
  collectedAt: '2026-12-08T04:00:00Z',
  sourceFeed: 'https://www.pib.gov.in/RssMain.aspx',
  ministry: '<img src=x> & issuing ministry',
  ...fields,
});

const edition = (items, date = '2026-12-08') => ({
  version: 1, date, collectedAt: `${date}T04:00:00Z`, target: 15,
  status: items.length === 15 ? 'complete' : items.length ? 'partial' : 'unavailable',
  items, feeds: [],
});

async function tempSite(t) {
  const root = await mkdtemp(join(tmpdir(), 'uin-official-briefs-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

const readBrief = (root, lang, id) => readFile(join(root, lang, 'briefs', id, 'index.html'), 'utf8');

test('briefs preserve the original headline and render only safe attributed metadata in both editions', async t => {
  const root = await tempSite(t);
  const release = item('2346741', { body: 'private body not for republication', report: 'private model draft' });
  await publishOfficialBriefPages(root, edition([release]), base);

  for (const [lang, other] of [['en', 'hi'], ['hi', 'en']]) {
    const html = await readBrief(root, lang, release.id);
    const $ = load(html);
    const alternate = `${base}/${other}/briefs/${release.id}/`;
    assert.equal($('html').attr('lang'), lang);
    assert.equal($('h1').attr('lang'), release.language);
    assert.equal($('h1').text(), release.title);
    assert.match($('.brief-kicker').text(), lang === 'en' ? /Official release brief/ : /सरकारी विज्ञप्ति/);
    assert.match($('.brief-attribution').text(), /PIB/);
    assert.deepEqual($('time').map((_, node) => $(node).attr('datetime')).get(), ['2026-12-07', '2026-12-08']);
    assert.equal($('dd[dir=auto]').text(), release.ministry);
    assert.equal($('.brief-source').attr('href'), 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2346741');
    assert.equal($('a[hreflang]').attr('href'), alternate);
    assert.equal($('link[rel=alternate]').attr('href'), alternate);
    assert.equal($('.brief-back').attr('href'), `${base}/${lang}/#daily-news`);
    assert.equal($('script, img').length, 0);
    assert.doesNotMatch(html, /private body|private model draft/);
  }
});

test('brief generation is idempotent and a later edition preserves prior release pages', async t => {
  const root = await tempSite(t);
  const first = item('2346741');
  const second = item('2346742', { ministry: '' });
  const initial = edition([first]);
  await publishOfficialBriefPages(root, initial, '');
  const original = await readBrief(root, 'en', first.id);
  await publishOfficialBriefPages(root, initial, '');
  assert.equal(await readBrief(root, 'en', first.id), original);

  await publishOfficialBriefPages(root, edition([second], '2026-12-09'), '');
  assert.equal(await readBrief(root, 'en', first.id), original);
  const newer = load(await readBrief(root, 'en', second.id));
  assert.equal(newer('a[hreflang=hi]').attr('href'), `/hi/briefs/${second.id}/`);
  assert.equal(newer('time').last().attr('datetime'), '2026-12-09');
  assert.equal(newer('dd[dir=auto]').length, 0);
});

test('invalid editions and unsafe site prefixes fail before writing a brief', async t => {
  const root = await tempSite(t);
  const release = item('2346741');
  await assert.rejects(publishOfficialBriefPages(root, edition([{ ...release, id: '../../escaped' }]), base), /Invalid official brief edition/);
  await assert.rejects(publishOfficialBriefPages(root, edition([{ ...release, url: 'https://outside.test/?PRID=2346741' }]), base), /Invalid official brief edition/);
  await assert.rejects(publishOfficialBriefPages(root, edition([release]), '//outside.test'), /Invalid official brief site prefix/);
  await assert.rejects(readBrief(root, 'en', release.id), { code: 'ENOENT' });
});
