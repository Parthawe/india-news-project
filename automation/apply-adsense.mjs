import { readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';

const publisherPattern = /^ca-pub-\d{16}$/;
const slotPattern = /^\d{1,20}$/;
const sellerMarker = '# Unfiltered India News managed AdSense seller';
const adsenseScript = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

async function readOptional(path) {
  return readFile(path, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
}

async function updateSellerFile(root, publisherId) {
  const path = join(root, 'ads.txt');
  const original = await readOptional(path);
  const existing = original.replace(/^# (?:oneIndian\.news|Unfiltered India News) managed AdSense seller\r?\ngoogle\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0(?:\r?\n|$)/m, '');
  const seller = publisherId
    ? `google.com, ${publisherId.slice(3)}, DIRECT, f08c47fec0942fa0`
    : '';
  const updated = seller && !existing.split(/\r?\n/).includes(seller)
    ? `${existing && !existing.endsWith('\n') ? existing + '\n' : existing}${sellerMarker}\n${seller}\n`
    : existing;
  if (updated === original) return;
  if (updated) await writeFile(path, updated);
  else await unlink(path);
}

export async function applyAdSense(root) {
  const configFile = await readOptional(join(root, 'automation', 'adsense.config.json'));
  const { publisherId, topSlotId, serveAds = false } = configFile ? JSON.parse(configFile) : {};
  if ((publisherId !== undefined && (typeof publisherId !== 'string' || !publisherPattern.test(publisherId))) ||
      typeof serveAds !== 'boolean' || (serveAds && (!publisherId || typeof topSlotId !== 'string' || !slotPattern.test(topSlotId)))) {
    throw Error('Invalid AdSense publisher or top display ad configuration');
  }

  await updateSellerFile(root, publisherId);
  const targets = [{ path: join(root, 'index.html') }];
  for (const lang of ['en', 'hi']) {
    const edition = join(root, lang);
    targets.push({ path: join(edition, 'index.html'), lang, placement: 'home' });
    targets.push({ path: join(edition, 'privacy', 'index.html'), lang, placement: 'privacy' });
    const storyRoot = join(edition, 'stories');
    const stories = await readdir(storyRoot, { withFileTypes: true });
    for (const story of stories.filter(story => story.isDirectory())) {
      targets.push({ path: join(storyRoot, story.name, 'index.html'), lang, placement: 'story' });
    }
  }

  for (const { path, lang, placement } of targets) {
    const original = await readOptional(path);
    if (!original || (!publisherId && !original.includes('data-editorial-adsense'))) continue;
    const $ = load(original);
    $('[data-editorial-adsense]').remove();
    if (publisherId) {
      $('head').append($('<meta name="google-adsense-account" data-editorial-adsense>').attr('content', publisherId));
    }
    if (serveAds && (placement === 'home' || placement === 'story')) {
      const label = lang === 'hi' ? 'विज्ञापन' : 'Advertisement';
      $('head').append($('<script async crossorigin="anonymous" data-editorial-adsense></script>')
        .attr('src', `${adsenseScript}?client=${publisherId}`));
      $('#main').prepend(`<aside class="editorial-ad" aria-label="${label}" data-editorial-adsense>
  <p class="editorial-ad-label">${label}</p>
  <ins class="adsbygoogle" style="display:block" data-ad-client="${publisherId}" data-ad-slot="${topSlotId}" data-ad-format="horizontal"></ins>
  <script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script>
</aside>`);
    }
    if (serveAds && placement === 'privacy') {
      $('#main').append(`<section data-editorial-adsense>
  <h2>${lang === 'hi' ? 'विज्ञापन और निजता' : 'Advertising privacy'}</h2>
  <p>${lang === 'hi'
    ? 'इस साइट पर Google AdSense के विज्ञापन दिखते हैं। विज्ञापन देने और उनका प्रदर्शन मापने के लिए Google कुकी और अन्य पहचानकर्ताओं का उपयोग कर सकता है।'
    : 'This site uses Google AdSense. Google may use cookies and other identifiers to serve and measure ads.'}
  <a href="https://policies.google.com/technologies/partner-sites">${lang === 'hi' ? 'जानें कि Google यह डेटा कैसे इस्तेमाल करता है' : 'How Google uses this data'}</a>.</p>
</section>`);
    }
    const updated = $.html();
    if (updated !== original) await writeFile(path, updated);
  }
}
