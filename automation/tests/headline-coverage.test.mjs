import test from'node:test';import assert from'node:assert/strict';import{load}from'cheerio';
import{newsCoverageInfo,renderCoverageReports,renderNewsCoverage,renderNewsLabels,expireNewsLabels}from'../news-labels.mjs';import events from'../blindspot-events.json'with{type:'json'};import{comparisonSamples}from'../comparison-samples.mjs';import{eventDigest}from'../blindspot-core.mjs';import samples from'../coverage-samples.json'with{type:'json'};
const now=Date.parse('2026-11-27T06:00:00Z');
const item=(group,publisher=group)=>({url:'https://example.org/'+group,publisherGroup:group,publisher,kind:'reporting'});
const rows=[item('a'),item('b'),item('b'),item('c')];
const catalogue=['a','b','c'].map((group,i)=>({group,publishers:[group],assessment:{leaning:i?'right':'left',publishers:[group],reviewedAt:'2026-11-26T00:00:00Z',expiresAt:'2026-12-01T00:00:00Z'},review:{outcome:i?'right':'left',publishers:[group],reviewedAt:'2026-11-26T00:00:00Z',expiresAt:'2026-12-01T00:00:00Z',type:'ai_editorial',humanReviewed:false,version:1}}));
const event={id:'test-event',editorialStatus:'approved',sameEventApproved:true,wireReview:'completed',urls:rows.map(a=>a.url),comparison:rows};
event.review={reviewer:'QA fixture',type:'ai_editorial',humanReviewed:false,reviewedAt:'2026-11-26T00:00:00Z',expiresAt:'2026-12-01T00:00:00Z',evidenceHash:eventDigest(event)};
const approved=e=>comparisonSamples([e],now);
test('compact bars count approved exact-event publisher groups once and vary by sample',()=>{const d=newsCoverageInfo(rows[0],now,catalogue,approved(event));assert.deepEqual(d.counts,{left:1,centre:0,right:2,outside:0});assert.equal(d.total,3);assert.equal(d.articles,4);const $=load(renderNewsCoverage(d,'left'));assert.match($('.news-coverage-copy').text(),/66.7% Right.*3 publishers/);assert.equal($('.news-coverage-track .right').attr('style'),'flex-basis:66.66666666666667%');assert.equal($('.centre').length,0);assert.match($('.news-coverage-track').attr('aria-label'),/Centre 0\/3/);});
test('candidate wording, draft events, unfinished wire review and excluded URLs cannot supply coverage shares',()=>{for(const e of [{...event,editorialStatus:'draft'},{...event,sameEventApproved:false},{...event,wireReview:'pending'},{...event,excludedUrls:[rows[0].url]},{...event,urls:[]}]){const d=newsCoverageInfo(rows[0],now,catalogue,approved(e));assert.equal(d.scope,'single');assert.equal(d.total,1);}assert.equal(newsCoverageInfo({...rows[0],url:'https://example.org/unmatched'},now,catalogue,approved(event)).scope,'single');assert.equal(newsCoverageInfo({...rows[0],kind:'official'},now,catalogue,approved(event)).scope,'single');});
test('unknown and mixed editions remain outside L/C/R and expire without defaulting to Centre',()=>{const mixed={...event,review:{...event.review},urls:[...event.urls,'https://example.org/a-hi'],comparison:[...rows,{...item('a','Unknown Hindi'),url:'https://example.org/a-hi'}]};mixed.review.evidenceHash=eventDigest(mixed);const d=newsCoverageInfo(rows[0],now,catalogue,approved(mixed));assert.deepEqual(d.counts,{left:0,centre:0,right:2,outside:1});const expired=newsCoverageInfo(rows[0],Date.parse('2027-01-01'),catalogue,approved(event));assert.equal(expired.scope,'single');assert.equal(expired.counts.outside,1);assert.equal(expired.counts.centre,0);});
test('single-report bars never claim a percentage of total event coverage',()=>{for(const leaning of ['left','centre','right','unassessed','official','issue-dependent']){const d={counts:{left:0,centre:0,right:0,outside:0},total:1,scope:'single'};d.counts[['left','centre','right'].includes(leaning)?leaning:'outside']=1;const $=load(renderNewsCoverage(d,leaning));assert.doesNotMatch($('.news-coverage-copy').text(),/%|coverage/);assert.match($('.news-coverage-copy').text(),/1 captured publisher/);assert.equal($('.news-coverage-track>span').length,1);}});
test('real approved sample shows exact publisher denominator, evidence link and falls back at comparison review expiry',()=>{const e=events.find(e=>e.editorialStatus==='approved'&&e.sameEventApproved&&e.wireReview==='completed'),a=e.comparison[0],$=load(renderNewsLabels(a,'en','/india-news-project',now,comparisonSamples(events,now)));assert.equal($('[data-coverage-event]').attr('data-coverage-event'),e.id);assert.equal(newsCoverageInfo(a,now,undefined,comparisonSamples(events,now)).total,new Set(e.comparison.map(a=>a.publisherGroup)).size);assert.match($('.news-labels-evidence').text(),/not all coverage.*does not establish a coverage gap/);assert.equal($('.news-labels-evidence a[href*="coverage-gaps#"]').length,1);let html='';const node={dataset:{publisher:a.publisher,labelUrl:a.url,labelKind:'reporting',assessmentExpires:'2026-12-01'},closest:()=>null,set outerHTML(v){html=v;}};expireNewsLabels({querySelectorAll:s=>s==='[data-latest-root]'?[]:[node]},'en','',Date.parse('2027-01-01'));const expired=load(html);assert.equal(expired('[data-coverage-event]').length,0);assert.equal(expired('[data-coverage-scope]').attr('data-coverage-scope'),'single');assert.equal(expired('.news-coverage-track .centre').length,0);assert.equal(expired('.news-coverage-track .outside').length,1);});

test('comparison projection requires a valid, current evidence-bound review',()=>{
 assert.equal(comparisonSamples([event],now).length,1);
 for(const e of [{...event,title:'changed evidence'},{...event,review:{...event.review,expiresAt:'2026-11-25'}},{...event,review:{...event.review,reviewedAt:'2026-12-01'}},{...event,review:{...event.review,humanReviewed:true}},{...event,review:undefined}])assert.equal(comparisonSamples([e],now).length,0);
 for(const sample of samples)assert.deepEqual(sample,comparisonSamples(events,Date.parse(sample.review.reviewedAt)+1000).find(e=>e.id===sample.id));
 const d=newsCoverageInfo(rows[0],now,catalogue,approved(event));assert.equal(d.expiresAt,'2026-12-01T00:00:00Z');
 assert.equal(newsCoverageInfo(rows[0],Date.parse('2026-12-02'),catalogue,approved(event)).scope,'single');
});

test('comparison exposes every cohort percentage and the original reports behind each cohort',()=>{
 const comparison=rows.map((a,i)=>({...a,title:`Fixture headline ${i}`,framing:{en:`Fixture emphasis ${i}`,hi:`परीक्षण ${i}`}}));
 const e={...event,comparison};e.review={...event.review,evidenceHash:eventDigest(e)};
 const d=newsCoverageInfo(rows[0],now,catalogue,approved(e));
 assert.equal(d.reportGroups.right.length,3);assert.equal(d.counts.right,2);
 const $=load(renderCoverageReports(d));assert.equal($('[data-perspective=left] a').length,1);assert.equal($('[data-perspective=right] a').length,3);assert.match($('[data-perspective=centre]').text(),/Centre.*0%.*No report/);assert.match($.text(),/Fixture headline 0.*Fixture emphasis 0/);assert.match(load(renderNewsCoverage(d,'left')).text(),/Left 33.3% · Centre 0% · Right 66.7%/);
 const sample=approved(e)[0];assert.equal(sample.comparison[0].title,'Fixture headline 0');
});

test('grouped reporting escapes titles and never invents missing comparisons',()=>{const d=newsCoverageInfo(rows[0],now,catalogue,[]);assert.equal(renderCoverageReports(d),'');const e={...event,comparison:rows.map(a=>({...a,title:'<script>alert(1)</script>'}))};e.review={...event.review,evidenceHash:eventDigest(e)};const $=load(renderCoverageReports(newsCoverageInfo(rows[0],now,catalogue,approved(e)),'hi'));assert.equal($('script').length,0);assert.match($.text(),/<script>/);assert.match($.text(),/मध्य/);});

test('review completion is distinct from a broad political category in reader labels',()=>{
 const html=renderNewsLabels({publisher:'Mongabay India'},'en','',now);
 assert.match(load(html)('.news-coverage-copy').text(),/Reviewed · No broad political rating/);
 assert.equal(load(html)('.is-active.centre').length,0);
});
