import { publicationName } from './publication.mjs';

export function renderEditionSidebar(lang, base='') {
  const hi=lang==='hi';
  const t=(en,hindi)=>hi?hindi:en;
  const edition=`${base}/${hi?'hi':'en'}/`;
  const link=(path,label)=>`<a href="${edition}${path}">${label}</a>`;
  return `<aside class="edition-sidebar" data-edition-sidebar>
  <a class="edition-sidebar-brand" href="${edition}">${publicationName}</a>
  <form action="${edition}latest/" method="get" role="search" aria-label="${t('Search reporting','रिपोर्टिंग खोजें')}">
    <label class="edition-sidebar-search-label" for="edition-sidebar-search">${t('Search reporting','रिपोर्टिंग खोजें')}</label>
    <input id="edition-sidebar-search" type="search" name="q" maxlength="160" placeholder="${t('Search reporting','रिपोर्टिंग खोजें')}">
    <button type="submit">${t('Search','खोजें')}</button>
  </form>
  <nav aria-label="${t('Edition shortcuts','संस्करण के मुख्य लिंक')}">
    <ul>
      <li>${link('',t('Stories','खबरें'))}</li>
      <li>${link('?view=for-you',t('Following','पसंदीदा विषय'))}</li>
      <li>${link('?view=regional',t('Regions','क्षेत्र'))}</li>
      <li>${link('coverage-gaps/',t('Uneven coverage','कवरेज में अंतर'))}</li>
      <li>${link('comparisons/',t('Across newsrooms','न्यूज़रूम के नज़रिए'))}</li>
      <li>${link('cartoons/',t('Cartoons','कार्टून'))}</li>
    </ul>
    <p>${t('Topics','विषय')}</p>
    <ul>
      <li>${link('latest/?q=economy',t('Economy','अर्थव्यवस्था'))}</li>
      <li>${link('latest/?q=climate',t('Climate','जलवायु'))}</li>
      <li>${link('latest/?q=education',t('Education','शिक्षा'))}</li>
    </ul>
    <ul class="edition-sidebar-utilities">
      <li>${link('magazine/',t('Magazine &amp; newsletter','पत्रिका और न्यूज़लेटर'))}</li>
      <li>${link('languages/',t('Edition language','संस्करण की भाषा'))}</li>
    </ul>
  </nav>
</aside>`;
}
