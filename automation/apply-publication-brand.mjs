import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { load } from 'cheerio';
import { publicationName } from './publication.mjs';
import { renderEditionSidebar } from './edition-sidebar.mjs';
import { renderPublicationFooter } from './publication-footer.mjs';

const previousName = 'Unfiltered India News';
const inlineCopy = value => value
  .replaceAll("Undated publisher statement, observed on the check date. It is not an Unfiltered India News rating or an eligible coverage-gap classification.", "The publisher supplied this undated declaration. Coverage gap calculations use our published ratings.")
  .replaceAll('an Unfiltered India News rating', 'a oneIndian.news rating')
  .replaceAll(previousName, publicationName)
  .replaceAll('Ask UIN', `Ask ${publicationName}`)
  .replaceAll('UIN से पूछें', `${publicationName} से पूछें`)
  .replaceAll('More from UIN', `More from ${publicationName}`)
  .replaceAll('UIN के अन्य अनुभाग', `${publicationName} के अन्य अनुभाग`);
const assetNames = {
  'uin-icon.svg': 'oneindian-icon.svg',
  'uin-wordmark.svg': 'oneindian-wordmark.svg',
  'uin-social.png': 'oneindian-social.png',
};

async function brandPage(path, styleVersion, base, lang) {
  const input = await readFile(path, 'utf8');
  const $ = load(input);
  if (lang) {
    $('[data-edition-sidebar], .edition-sidebar-host').remove();
    $('.wrap .site-header').first().after(renderEditionSidebar(lang,base));
    $('.wrap .publication-footer-host, .wrap .footer').first().replaceWith(renderPublicationFooter(lang,base));
  }
  if (styleVersion) {
    $('link[rel="stylesheet"]').each((_, link) => {
      const href = $(link).attr('href');
      if (href && /\/pages\.css(?:\?.*)?$/.test(href)) {
        $(link).attr('href', href.split('?')[0] + '?v=' + styleVersion);
      }
    });
  }
  $('.uin-wordmark').each((_, anchor) => {
    $(anchor).removeClass('uin-wordmark').addClass('oneindian-wordmark')
      .html('oneIndian<span>.news</span>');
  });
  $('[aria-label], [alt], [title], meta[content], link[href], .brand-assets a[href], .brand-assets img[src], .brand-section a[download]').each((_, node) => {
    for (const name of ['aria-label', 'alt', 'title', 'content', 'href', 'src']) {
      const value = $(node).attr(name);
      if (!value) continue;
      const updated = inlineCopy(value).replace(/\/brand\/(uin-(?:icon\.svg|wordmark\.svg|social\.png))$/g, (_, file) => '/brand/'+assetNames[file]);
      if (updated !== value) $(node).attr(name, updated);
    }
  });
  $('.mobile-bottom-nav a[data-mobile-item="chat"] span').text($('html').attr('lang') === 'hi' ? 'पूछें' : 'Ask');
  const visit = node => {
    if (node.type === 'text') node.data = inlineCopy(node.data);
    else if (!['script','style','blockquote'].includes(node.name)) for (const child of node.children ?? []) visit(child);
  };
  visit($.root()[0]);
  if (path.includes('/brand/')) {
    const prefix = $('link[rel=icon]').attr('href')?.split('/brand/')[0] ?? '';
    const hi = $('html').attr('lang') === 'hi';
    const label = hi ? 'पूरा शब्द-चिह्न डाउनलोड करें' : 'Download the wordmark';
    $('.brand-assets').empty().append($('<a download></a>').attr('href',`${prefix}/brand/oneindian-wordmark.svg`).text(label));
    $('.brand-assets').parent().find('p').first().text(hi ? 'oneIndian.news के शब्द-चिह्न में सेरिफ़ अक्षर और लाल प्रत्यय है।' : 'The oneIndian.news wordmark pairs a serif name with an oxide-red suffix.');
    $('.brand-assets').siblings('a[download]').remove();
  }
  const updated = $.html();
  if (updated !== input) await writeFile(path, updated);
}

export async function applyPublicationBrand(root, base='') {
  const style = await readFile(join(root, 'pages.css')).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const styleVersion = style && createHash('sha256').update(style).digest('hex').slice(0, 12);
  const walk = async (directory, lang) => {
    const entries = await readdir(directory, {withFileTypes:true});
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await walk(path, lang);
      else if (entry.name === 'index.html') await brandPage(path, styleVersion, base, lang);
    }
  };
  await brandPage(join(root,'index.html'), styleVersion);
  await Promise.all(['en','hi'].map(lang => walk(join(root,lang),lang)));
}
