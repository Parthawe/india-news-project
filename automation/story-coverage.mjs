import reviewedEvents from './reviewed-story-events.json' with {type:'json'};
import {comparisonSamples} from './comparison-samples.mjs';
import samples from './coverage-samples.json' with {type:'json'};
import {newsCoverageInfo} from './news-labels.mjs';

import {articleAssessmentFor,pendingArticleAssessments,renderArticleAssessment,renderArticleTakeaway,renderArticleTone} from './article-assessments.mjs';

const escape = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function reviewedStorySamples(now=Date.now()){
  return comparisonSamples(reviewedEvents,now).map(sample=>{
    const event=reviewedEvents.find(entry=>entry.id===sample.id);
    return {...sample,title:event.title,scope:event.scope,originNotes:event.originNotes};
  });
}

function storySample(slug, now, catalogue) {
  const sample=(catalogue??samples).find(entry=>entry.id===slug)??(catalogue?undefined:reviewedStorySamples(now).find(entry=>entry.id===slug));
  const first=sample?.comparison?.[0];
  return { sample, mix: first && newsCoverageInfo(first,now,undefined,[sample]) };
}

const copy = (lang, en, hi) => lang === 'hi' ? hi : en;

export function renderStoryCoverageSummary(slug, lang='en', base='', now=Date.now(), catalogue) {
  const {sample,mix}=storySample(slug,now,catalogue);
  const pending=`<span class="story-row-pending"><span aria-hidden="true"></span>${copy(lang,'Comparison pending','तुलना बाकी')}</span>`;
  if (mix?.scope!=='comparison') return pending;
  const href=`${escape(base)}/${lang==='hi'?'hi':'en'}/stories/${encodeURIComponent(slug)}/#story-coverage`;
  const label=copy(lang,`Compare ${mix.articles} reports`,`${mix.articles} रिपोर्टों की तुलना करें`);
  return `<span data-review-expires="${escape(sample.review.expiresAt)}"><a class="story-row-coverage-link" href="${href}" data-review-current>${label}</a><span data-review-unavailable hidden>${pending}</span></span>`;
}

function reportLink(report, label) {
  const url = report.url;
  if (!URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol)) return escape(label);
  return `<a href="${escape(url)}" target="_blank" rel="noreferrer">${escape(label)}</a>`;
}

export function renderStoryCoverage(slug, lang='en', base='', now=Date.now(), catalogue, {compact=false,comparisonPage=false}={}) {
  const t=(en,hi)=>copy(lang,en,hi);
  const title=t('What each report emphasizes','हर रिपोर्ट किस बात पर ज़ोर देती है');
  const unavailable=t('A reviewed comparison of these reports is currently unavailable.','इन रिपोर्टों की समीक्षित तुलना अभी उपलब्ध नहीं है।');
  const {sample,mix}=storySample(slug,now,catalogue);
  const pending=slug&&!compact?pendingArticleAssessments(lang):'';
  const heading=compact?'':`<h2>${title}</h2>`;
  if(mix?.scope!=='comparison'){
    const notice = `<p>${unavailable}</p>${pending}`;
    const fallback = comparisonPage ? `<div data-review-unavailable>${notice}</div>` : notice;
    return `<section id="story-coverage" data-story-coverage>${heading}${fallback}</section>`;
  }
  const label=t('Compare the reports','रिपोर्टों की तुलना करें');
  const expiry=escape(sample.review.expiresAt);
  const fallback=`<div data-review-unavailable hidden><p>${unavailable}</p>${pending}</div>`;
  if (compact) {
    const link=`${escape(base)}/${lang==='hi'?'hi':'en'}/stories/${encodeURIComponent(slug)}/#story-coverage`;
    return `<section id="story-coverage" data-story-coverage data-review-expires="${expiry}"><p data-review-current><a href="${link}">${label} (${mix.articles})</a></p>${fallback}</section>`;
  }

  const assessment=articleAssessmentFor(sample,now);
  const takeaway=assessment?renderArticleTakeaway(assessment,lang):'';
  const emphasis=sample.comparison.map(report=>{
    const note=report.framing?.[lang] || t('Emphasis review pending','रिपोर्ट के ज़ोर की समीक्षा बाकी है');
    const headline=reportLink(report,report.title||report.publisher);
    const evidence=assessment?.reports.has(report.url)
      ? `<details class="story-report-evidence"><summary>${t('Review and evidence','समीक्षा और सबूत')}</summary>${renderArticleAssessment(assessment,report.url,lang)}</details>`
      : assessment?renderArticleAssessment(assessment,report.url,lang):'';
    return `<li data-report-emphasis><p class="story-report-publisher">${escape(report.publisher)}</p>
      <h3 dir="auto">${headline}</h3><p class="story-report-framing">${escape(note)}</p>${evidence}</li>`;
  }).join('');
  const context=sample.scope?.[lang]?`<p class="story-comparison-scope">${escape(sample.scope[lang])}</p>`:'';
  const origin=sample.originNotes?.[lang]
    ? `<p class="story-comparison-origin"><strong>${t('How the reports are connected','रिपोर्टें कैसे जुड़ी हैं')}</strong> ${escape(sample.originNotes[lang])}</p>`:'';
  const measures=assessment?renderArticleTone(assessment,lang,base):pending&&`<div data-review-current>${pending}</div>`;
  const reviewLabel=sample.review.humanReviewed?t('Human editorial review','मानव संपादकीय समीक्षा'):t('AI editorial review','एआई संपादकीय समीक्षा');
  const reviewedAt=escape(sample.review.reviewedAt);
  return `<section id="story-coverage" data-story-coverage data-review-expires="${expiry}">${heading}
    <div data-review-current data-story-emphasis>${context}${takeaway}<ul class="story-emphasis-list">${emphasis}</ul>${origin}
    <p class="article-assessment-meta">${reviewLabel} · <time datetime="${reviewedAt}">${reviewedAt.slice(0,10)} UTC</time></p></div>
    ${measures}${fallback}</section>`;
}
