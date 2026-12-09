import reviewedEvents from './reviewed-story-events.json' with {type:'json'};
import {comparisonSamples} from './comparison-samples.mjs';
import samples from './coverage-samples.json' with {type:'json'};
import {newsCoverageInfo,renderNewsCoverage,renderCoverageReports} from './news-labels.mjs';

const escape = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function reviewedStorySamples(now=Date.now()){
  return comparisonSamples(reviewedEvents,now).map(sample=>{
    const event=reviewedEvents.find(entry=>entry.id===sample.id);
    return {...sample,title:event.title,scope:event.scope,originNotes:event.originNotes};
  });
}

export function renderStoryCoverage(slug, lang='en', base='', now=Date.now(), catalogue) {
  const hi=lang==='hi';
  const title=hi?'इस घटना की वाम, मध्य और दक्षिण कवरेज':'Left, centre and right coverage of this event';
  const unavailable=hi?'इस घटना के लिए अभी कई प्रकाशकों की समीक्षित तुलना उपलब्ध नहीं है।':'A reviewed comparison of publishers covering this event is currently unavailable.';
  const sample=(catalogue??samples).find(entry=>entry.id===slug)??(catalogue?undefined:reviewedStorySamples(now).find(entry=>entry.id===slug));
  const first=sample?.comparison?.[0];
  const mix=first && newsCoverageInfo(first,now,undefined,[sample]);
  if(mix?.scope!=='comparison')return `<section data-story-coverage><h2>${title}</h2><div class="story-spectrum-empty" aria-hidden="true"><span>${hi?'वाम':'Left'} —</span><span>${hi?'मध्य':'Centre'} —</span><span>${hi?'दक्षिण':'Right'} —</span></div><p>${unavailable}</p></section>`;
  const context=sample.scope?`<p>${escape(sample.scope[lang])}</p><p>${escape(sample.originNotes[lang])}</p><p>${hi?'एआई संपादकीय समीक्षा':'AI editorial review'} · <time datetime="${escape(sample.review.reviewedAt)}">${escape(sample.review.reviewedAt.slice(0,10))} UTC</time></p>`:'';
  const rated=mix.total-mix.counts.outside;
  const chart=rated?renderNewsCoverage(mix,'unassessed',lang):`<p data-coverage-event="${escape(sample.id)}">${hi?'इस नमूने में किसी प्रकाशक समूह की मौजूदा वाम, मध्य या दक्षिण रेटिंग नहीं है।':'None of the publisher groups in this sample has a current left, centre or right rating.'}</p>`;
  return `<section data-story-coverage data-review-expires="${new Date(mix.expiresAt).toISOString()}"><h2>${title}</h2><div class="news-labels" data-review-current>${context}${chart}${renderCoverageReports(mix,lang,3,base)}</div><p data-review-unavailable hidden>${unavailable}</p></section>`;
}
