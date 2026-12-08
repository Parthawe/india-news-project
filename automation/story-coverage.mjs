import samples from './coverage-samples.json' with {type:'json'};
import {newsCoverageInfo,renderNewsCoverage,renderCoverageReports} from './news-labels.mjs';

export function renderStoryCoverage(slug, lang='en', base='', now=Date.now(), catalogue=samples) {
  const hi=lang==='hi';
  const title=hi?'इस घटना की वाम, मध्य और दक्षिण कवरेज':'Left, centre and right coverage of this event';
  const unavailable=hi?'इस घटना के लिए अभी कई प्रकाशकों की समीक्षित तुलना उपलब्ध नहीं है।':'A reviewed comparison of publishers covering this event is currently unavailable.';
  const sample=catalogue.find(entry=>entry.id===slug);
  const first=sample?.comparison?.[0];
  const mix=first && newsCoverageInfo(first,now,undefined,[sample]);
  if(mix?.scope!=='comparison')return `<section data-story-coverage><h2>${title}</h2><div class="story-spectrum-empty" aria-hidden="true"><span>${hi?'वाम':'Left'} —</span><span>${hi?'मध्य':'Centre'} —</span><span>${hi?'दक्षिण':'Right'} —</span></div><p>${unavailable}</p></section>`;
  return `<section data-story-coverage data-review-expires="${new Date(mix.expiresAt).toISOString()}"><h2>${title}</h2><div class="news-labels" data-review-current>${renderNewsCoverage(mix,'unassessed',lang)}${renderCoverageReports(mix,lang,3,base)}</div><p data-review-unavailable hidden>${unavailable}</p></section>`;
}
