import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { load } from 'cheerio';
import { applyAdSense } from '../apply-adsense.mjs';

test('AdSense can verify first, place one labelled ad per eligible page, and disable cleanly', async () => {
  const root = await mkdtemp(join(tmpdir(), 'editorial-adsense-'));
  const html = '<html><head></head><body><main id="main"><h1>Story</h1></main></body></html>';
  const at = path => join(root, path);
  const publisherId = 'ca-pub-1234567890123456';
  const otherSeller = 'other.example, 456, DIRECT\n';
  const configPath = at('automation/adsense.config.json');
  const config = value => writeFile(configPath, JSON.stringify(value));
  const page = async path => load(await readFile(at(path), 'utf8'));
  try {
    for (const path of ['index.html', 'en/index.html', 'hi/index.html', 'en/privacy/index.html', 'hi/privacy/index.html',
      'en/stories/example/index.html', 'hi/stories/example/index.html', 'en/cartoons/chintu/index.html']) {
      await mkdir(dirname(at(path)), { recursive: true });
      await writeFile(at(path), html);
    }
    await mkdir(at('automation'));
    await writeFile(at('ads.txt'), otherSeller);
    await applyAdSense(root);
    assert.equal(await readFile(at('en/index.html'), 'utf8'), html);
    await config({ publisherId });
    await applyAdSense(root);
    const verification = await page('en/index.html');
    assert.equal(verification('meta[name="google-adsense-account"]').attr('content'), publisherId);
    assert.equal(verification('.adsbygoogle, script[src*="googlesyndication"]').length, 0);
    assert.match(await readFile(at('ads.txt'), 'utf8'), /google\.com, pub-1234567890123456, DIRECT/);

    await config({ publisherId, topSlotId: '12345678', serveAds: true });
    await applyAdSense(root);
    await applyAdSense(root);
    const story = await page('hi/stories/example/index.html');
    assert.equal(story('#main > aside:first-child').attr('aria-label'), 'विज्ञापन');
    assert.equal(story('.adsbygoogle').length, 1);
    assert.equal(story('.adsbygoogle').attr('data-ad-slot'), '12345678');
    assert.equal(story('script[src*="googlesyndication"]').length, 1);
    assert.equal((await page('en/cartoons/chintu/index.html'))('[data-editorial-adsense]').length, 0);
    assert.equal((await page('en/privacy/index.html'))('a[href*="partner-sites"]').length, 1);

    await config({ publisherId, topSlotId: 'x"', serveAds: true });
    await assert.rejects(applyAdSense(root), /Invalid AdSense/);
    await rm(configPath);
    await applyAdSense(root);
    assert.equal((await page('hi/stories/example/index.html'))('[data-editorial-adsense]').length, 0);
    assert.equal(await readFile(at('ads.txt'), 'utf8'), otherSeller);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
