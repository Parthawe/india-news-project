import reviewedEvents from './reviewed-story-events.json' with {type:'json'};
import {comparisonSamples} from './comparison-samples.mjs';
import samples from './coverage-samples.json' with {type:'json'};
import {newsCoverageInfo,renderNewsCoverage,renderCoverageReports} from './news-labels.mjs';

import {articleAssessmentFor,pendingArticleAssessments,renderArticleAssessment,renderArticleTone} from './article-assessments.mjs';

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

export function renderStoryCoverageSummary(slug, lang='en', base='', now=Date.now(), catalogue) {
  const hi=lang==='hi';
  const {mix}=storySample(slug,now,catalogue);
  const pending=`<span class="story-row-pending"><span aria-hidden="true"></span>${hi?'तुलना बाकी':'Comparison pending'}</span>`;
  if (mix?.scope!=='comparison') return pending;
  const href=`${escape(base)}/${hi?'hi':'en'}/stories/${encodeURIComponent(slug)}/#story-coverage`;
  return `<span data-review-expires="${new Date(mix.expiresAt).toISOString()}"><a class="story-row-coverage-link news-labels" href="${href}" data-review-current>${renderNewsCoverage(mix,'unassessed',lang,{compact:true})}</a><span data-review-unavailable hidden>${pending}</span></span>`;
}

export function renderStoryCoverage(slug, lang='en', base='', now=Date.now(), catalogue, {barOnly=false,compact=false}={}) {
  const hi=lang==='hi';
  const title=hi?'इस घटना की वाम, मध्य और दक्षिण कवरेज':'Left, centre and right coverage of this event';
  const unavailable=hi?'इस घटना के लिए अभी कई प्रकाशकों की समीक्षित तुलना उपलब्ध नहीं है।':'A reviewed comparison of publishers covering this event is currently unavailable.';
  const {sample,mix}=storySample(slug,now,catalogue);
  const emptyBar=`<div class="story-spectrum-empty"><span>${hi?'वाम':'Left'} —</span><span>${hi?'मध्य':'Centre'} —</span><span>${hi?'दक्षिण':'Right'} —</span></div>`;
  const pending=slug&&!compact?pendingArticleAssessments(lang):'';
  const heading=compact?'':`<h2>${title}</h2>`;
  if(mix?.scope!=='comparison'){
    return `<section id="story-coverage" data-story-coverage>${heading}${emptyBar}<p>${unavailable}</p>${pending}</section>`;
  }
  const context=sample.scope?`<p>${escape(sample.scope[lang])}</p><p>${escape(sample.originNotes[lang])}</p><p>${hi?'एआई संपादकीय समीक्षा':'AI editorial review'} · <time datetime="${escape(sample.review.reviewedAt)}">${escape(sample.review.reviewedAt.slice(0,10))} UTC</time></p>`:'';
  const assessment=compact?null:articleAssessmentFor(sample,now);
  const tone=assessment?renderArticleTone(assessment,lang,base):pending&&`<div data-review-current>${pending}</div>`;
  const reportOptions={now,renderReport:assessment?report=>renderArticleAssessment(assessment,report.url,lang):undefined};
  const chart=renderNewsCoverage(mix,'unassessed',lang);
  const label=hi?'रिपोर्टों की तुलना करें':'Compare the reports';
  const details=compact
    ? `<p data-review-current><a href="${escape(base)}/${hi?'hi':'en'}/stories/${encodeURIComponent(slug)}/#story-coverage">${label} (${mix.articles})</a></p>`
    : barOnly&&!assessment?'':`<details data-review-current><summary>${label} (${mix.articles})</summary><div class="news-labels">${context}${renderCoverageReports(mix,lang,3,base,reportOptions)}</div></details>`;
  const fallback=`<div data-review-unavailable hidden>${emptyBar}<p>${unavailable}</p>${pending}</div>`;
  return `<section id="story-coverage" data-story-coverage data-review-expires="${new Date(mix.expiresAt).toISOString()}">${heading}<div class="news-labels story-coverage-chart" data-review-current>${chart}</div>${tone}${fallback}${details}</section>`;
}
