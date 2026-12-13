import records from './article-assessments.json' with {type:'json'};
import {eventDigest} from './blindspot-core.mjs';

const tones = {
  positive: {en:'Positive',hi:'सकारात्मक'},
  neutral: {en:'Neutral',hi:'तटस्थ'},
  mixed: {en:'Mixed',hi:'मिश्रित'},
  negative: {en:'Negative',hi:'नकारात्मक'},
};
const vagueness = {
  specific: {en:'Specific',hi:'ठोस विवरण'},
  partial: {en:'Somewhat vague',hi:'कुछ अस्पष्ट'},
  vague: {en:'Vague',hi:'अस्पष्ट'},
};
const claimStatus = {
  supported: {en:'Supported',hi:'पुष्ट'},
  partial: {en:'Partly supported',hi:'आंशिक रूप से पुष्ट'},
  unverified: {en:'Unverified',hi:'पुष्टि बाकी'},
  contradicted: {en:'Contradicted by evidence',hi:'सबूत से खंडित'},
};
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const bilingual = value => ['en','hi'].every(lang => typeof value?.[lang] === 'string' && value[lang].trim());
const isPublicLink = url => typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:';
const t = (lang,en,hi) => lang === 'hi' ? hi : en;

export function articleAssessmentFor(sample, now, catalogue = records) {
  const record = catalogue.find(entry => entry?.id === sample.id);
  const review = record?.review;
  if (!review || record.eventHash !== sample.review.evidenceHash ||
      !['ai_editorial','human_editorial'].includes(review.type) || review.humanReviewed !== (review.type === 'human_editorial') ||
      !(Date.parse(review.reviewedAt) >= Date.parse(sample.review.reviewedAt)) ||
      !(Date.parse(review.reviewedAt) <= now) || !(Date.parse(sample.review.expiresAt) > now) ||
      review.evidenceHash !== eventDigest(record)) return null;
  if (!bilingual(record.subject) || !bilingual(record.takeaway?.note) ||
      !Array.isArray(record.reports)) return null;

  const sourceReports = new Map(sample.comparison.map(report => [report.url, report]));
  const reports = new Map();
  const groups = new Set();
  const counts = Object.fromEntries(Object.keys(tones).map(key => [key, 0]));
  for (const report of record.reports) {
    const source = sourceReports.get(report?.url);
    if (!source || !isPublicLink(report.url) || reports.has(report.url) || groups.has(source.publisherGroup) ||
        !Object.hasOwn(tones, report.tone) || !bilingual(report.toneNote) ||
        !Object.hasOwn(vagueness, report.vagueness) || !bilingual(report.vaguenessNote) ||
        !Array.isArray(report.claims) || report.claims.length < 1 || report.claims.length > 3 ||
        report.claims.some(claim => !Object.hasOwn(claimStatus, claim?.status) || !bilingual(claim.note) ||
          !Array.isArray(claim.evidence) || claim.evidence.some(url => !isPublicLink(url) || sourceReports.has(url)) ||
          (claim.status !== 'unverified' && !claim.evidence.length))) return null;
    reports.set(report.url, report);
    groups.add(source.publisherGroup);
    counts[report.tone]++;
  }
  if (!Array.isArray(record.takeaway.urls) || new Set(record.takeaway.urls).size < 2 ||
      record.takeaway.urls.some(url => !reports.has(url))) return null;
  const total = new Set(sample.comparison.map(report => report.publisherGroup)).size;
  return { record, reports, sourceReports, counts, total };
}

export function pendingArticleAssessments(lang) {
  return `<p class="article-assessments-pending" data-article-assessments-pending>${t(lang,'Article assessments pending','लेखों का आकलन बाकी है')}</p>`;
}

function renderAssessmentBar(metric, title, categories, counts, lang, caption, heading) {
  const legend = Object.entries(categories).map(([key,label]) =>
    `<li data-category="${key}" data-count="${counts[key]}"><span class="article-tone-swatch ${key}" aria-hidden="true"></span>${label[lang]} ${counts[key]}</li>`).join('');
  const segments = Object.entries(counts).filter(([,count]) => count).map(([key,count]) =>
    `<span class="${key}" style="flex-grow:${count}"></span>`).join('');
  return `<div class="article-assessment-bar" data-assessment-metric="${metric}">
    <${heading}>${title}</${heading}>
    <div class="article-tone-track" aria-hidden="true">${segments}</div>
    <ul class="article-tone-legend">${legend}</ul>
    ${caption ? `<p class="article-assessment-meta">${caption}</p>` : ''}
  </div>`;
}

export function renderArticleTone(assessment, lang, base, {compact=false}={}) {
  const heading=compact?'h4':'h3';
  const {counts,record,reports,total} = assessment;
  const clarityCounts = Object.fromEntries(Object.keys(vagueness).map(key => [key, 0]));
  const evidenceCounts = Object.fromEntries(Object.keys(claimStatus).map(key => [key, 0]));
  let checkedClaims = 0;
  for (const report of reports.values()) {
    clarityCounts[report.vagueness]++;
    checkedClaims += report.claims.length;
    for (const claim of report.claims) evidenceCounts[claim.status]++;
  }
  const count = t(lang,`${reports.size} of ${total} publisher groups assessed · ${total-reports.size} unassessed`,
    `${total} प्रकाशक समूहों में से ${reports.size} का आकलन · ${total-reports.size} का आकलन बाकी`);
  const reviewLabel = record.review.humanReviewed
    ? t(lang,'Human editorial review','मानव संपादकीय समीक्षा')
    : t(lang,'AI editorial review','एआई संपादकीय समीक्षा');
  return `<section class="article-tone" data-article-tone data-review-current>
    ${renderAssessmentBar('tone', `${t(lang,'Tone toward','प्रस्तुति का रुख:')} ${escape(record.subject[lang])}`, tones, counts, lang,
      `${count} · ${reviewLabel} · <time datetime="${escape(record.review.reviewedAt)}">${escape(record.review.reviewedAt.slice(0,10))} UTC</time> · <a href="${escape(base)}/${lang}/method/#article-assessments">${t(lang,'How we assess articles','लेखों के आकलन की विधि')}</a>`, heading)}
    ${renderAssessmentBar('vagueness', t(lang,'Vagueness','अस्पष्टता'), vagueness, clarityCounts, lang,
      t(lang,`${reports.size} reports assessed`,`${reports.size} रिपोर्टों का आकलन`), heading)}
    ${renderAssessmentBar('factual-support', t(lang,'Factual support','दावों के सबूत'), claimStatus, evidenceCounts, lang,
      t(lang,`${checkedClaims} claim checks across ${reports.size} reports. The same claim can appear in several reports.`,
        `${reports.size} रिपोर्टों में दावों की ${checkedClaims} जाँचें। एक ही दावा कई रिपोर्टों में हो सकता है।`), heading)}
  </section>`;
}

export function renderArticleTakeaway(assessment, lang) {
  const {record,sourceReports}=assessment;
  const sources = record.takeaway.urls.map(url =>
    `<a href="${escape(url)}" target="_blank" rel="noreferrer">${escape(sourceReports.get(url).publisher)}</a>`).join(' · ');
  return `<aside class="article-tone-takeaway" data-comparison-takeaway>
    <h3>${t(lang,'What stands out','क्या अलग दिखता है')}</h3>
    <p>${escape(record.takeaway.note[lang])}</p>
    <p class="article-takeaway-sources">${sources}</p>
  </aside>`;
}

export function renderArticleAssessment(assessment, url, lang) {
  const review = assessment.reports.get(url);
  if (!review) return `<p class="article-assessments-pending">${t(lang,'Article unassessed','लेख का आकलन बाकी है')}</p>`;
  const supported = review.claims.filter(claim => claim.status === 'supported').length;
  const checks = review.claims.map(claim => {
    const links = claim.evidence.map((url,index) => `<a href="${escape(url)}" target="_blank" rel="noreferrer">${t(lang,'Evidence','सबूत')} ${index+1}</a>`).join(' · ');
    return `<li data-claim-status="${claim.status}"><strong>${claimStatus[claim.status][lang]}</strong> ${escape(claim.note[lang])}${links ? ` <span class="article-claim-evidence">${links}</span>` : ''}</li>`;
  }).join('');
  return `<div class="article-assessment" data-article-assessment>
    <dl><dt>${t(lang,'Tone','रुख')}</dt><dd><strong>${tones[review.tone][lang]}</strong> · ${escape(review.toneNote[lang])}</dd>
    <dt>${t(lang,'Vagueness','अस्पष्टता')}</dt><dd><strong>${vagueness[review.vagueness][lang]}</strong> · ${escape(review.vaguenessNote[lang])}</dd>
    <dt>${t(lang,'Factual support','दावों के सबूत')}</dt><dd>${t(lang,`${supported} of ${review.claims.length} checked claims fully supported`,`जाँचे गए ${review.claims.length} दावों में से ${supported} पूरी तरह पुष्ट`)}<ul class="article-claim-checks">${checks}</ul></dd></dl>
  </div>`;
}

export function renderArticleAssessmentMethod(lang) {
  return `<section class="section prose" id="article-assessments">
    <h2>${t(lang,'How we assess articles','लेखों के आकलन की विधि')}</h2>
    <p>${t(lang,'Tone describes how a report presents a named subject. We separate the reporter’s framing from praise or criticism in attributed remarks. The bar counts one assessed article per publisher group and lists groups awaiting assessment. Political categories describe publishers.','रुख बताता है कि रिपोर्ट किसी तय विषय को कैसे पेश करती है। हम रिपोर्ट की अपनी प्रस्तुति और किसी के नाम से दिए गए प्रशंसा या आलोचना वाले बयानों को अलग देखते हैं। पट्टी में हर प्रकाशक समूह का एक आकलित लेख गिना जाता है और बाकी समूह भी बताए जाते हैं। राजनीतिक श्रेणियाँ प्रकाशकों के लिए हैं।')}</p>
    <p>${t(lang,'Vagueness looks at whether the main claims identify the relevant people, actions, timing and quantities. Clearly stated uncertainty helps readers understand what is known.','अस्पष्टता के आकलन में देखते हैं कि मुख्य दावों में संबंधित लोग, काम, समय और संख्याएँ कितनी साफ़ हैं। अनिश्चितता को साफ़ बताने से पता चलता है कि अभी क्या मालूम है।')}</p>
    <p>${t(lang,'Factual support covers up to three central claims. We link to evidence and distinguish fully supported, partly supported, unverified and contradicted claims. Several reports may rely on the same release. The factual support bar counts every check of a claim in a report, including checks of the same claim in different reports.','दावों के सबूत के लिए हम अधिकतम तीन मुख्य दावे देखते हैं। सबूत के लिंक के साथ बताते हैं कि कौन-से दावे पुष्ट, आंशिक रूप से पुष्ट, अपुष्ट या सबूत से खंडित हैं। कई रिपोर्टें एक ही मूल विज्ञप्ति पर आधारित हो सकती हैं। पट्टी में हर रिपोर्ट के दावों की जाँच गिनी जाती है। अलग-अलग रिपोर्टों में एक ही दावा भी गिना जा सकता है।')}</p>
  </section>`;
}
