import assert from'node:assert/strict';import{chromium}from'playwright';
const base=process.env.QA_BASE_URL;if(!base)throw Error('QA_BASE_URL is required');const target=new URL(base.endsWith('/')?base:base+'/');let serving=false;for(let attempt=0;attempt<40;attempt++){try{const r=await fetch(new URL('en/',target),{signal:AbortSignal.timeout(1000)});const ok=r.ok;await r.body?.cancel();if(ok){serving=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,250));}if(!serving)throw Error('Reader preview unavailable');const browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();const errors=[];
page.on('pageerror',error=>errors.push(error.message));
// Browser smoke never starts model inference, reads external publishers or sends mail.
const routeLocalOnly = context => context.route('**/*', route => {
 const requestUrl = new URL(route.request().url());
 return requestUrl.origin === target.origin ? route.continue() : route.abort();
});
await routeLocalOnly(context);
const url=path=>new URL(path,target).href;
const comparisonFixture = {
 id: 'thiruparankundram-compliance',
 expiresAt: '2026-12-03T23:26:54.726Z',
 freshAt: new Date('2026-12-03T23:26:53.726Z'),
 expiredAt: new Date('2026-12-03T23:26:55.726Z'),
};
async function withFixturePage(time, run) {
 const fixtureContext = await browser.newContext({viewport: {width: 1440, height: 1000}});
 try {
  await routeLocalOnly(fixtureContext);
  const fixturePage = await fixtureContext.newPage();
  fixturePage.on('pageerror', error => errors.push(error.message));
  await fixturePage.clock.setFixedTime(time);
  await run(fixturePage);
 } finally {
  await fixtureContext.close();
 }
}
async function openComparison(page) {
 await page.goto(url('en/comparisons/'));
 assert.equal(await page.locator('[data-comparison-entry]').count(), 1);
 assert.equal(await page.locator('[data-comparison-draft]').count(), 1);
 await page.locator('[data-comparison-entry] h3 a').click();
 assert.ok(new URL(page.url()).pathname.includes('/' + comparisonFixture.id + '/'));
 const comparison = page.locator('[data-approved-comparison]');
 await comparison.waitFor();
 assert.equal(await comparison.getAttribute('data-review-expires'), comparisonFixture.expiresAt);
 return comparison;
}
try{
 await page.goto(url('en/privacy/'));if(await page.locator('html[data-reader-static]').count()){await page.locator('[data-analytics-toggle]').click();assert.match(await page.locator('[data-analytics-status]').innerText(),/Analytics is off/);assert.equal(await page.evaluate(()=>localStorage.getItem('uin-analytics-opt-out-v1')),'off');await page.locator('[data-analytics-toggle]').click();assert.equal(await page.evaluate(()=>localStorage.getItem('uin-analytics-opt-out-v1')),null);}
 await page.goto(url('en/'));await page.locator('[data-feed-ready=true]').waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('india-news-reading-v1')),null);
 await page.locator('.pilot-tools [data-theme-select]').selectOption('dark');await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await page.locator('.pilot-tools [data-theme-select]').selectOption('light');await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 if(await page.locator('html[data-reader-static]').count()){const snapshot=await(await page.request.get(new URL('news/latest-reporting.json',target).href)).json();assert.equal(await page.locator('.newsroom-checked time').getAttribute('datetime'),snapshot.checkedAt,'homepage must use the exported reporting snapshot');}
 if(await page.locator('[data-desk-comparison] [data-coverage-scope=comparison]').count())assert.match(await page.locator('[data-desk-comparison] .news-coverage-copy').innerText(),/Provisional source assessments/);assert.equal(await page.locator('[data-desk-magazine] img[loading=lazy]').count(),1);
 const leadBox=await page.locator('[data-desk-comparison] h3').boundingBox();assert.ok(leadBox.y+leadBox.height<1000,'reviewed account headline must fit the initial desktop viewport');
 const newsroom=page.locator('[data-newsroom-link]');assert.equal(await newsroom.count(),6);assert.equal(await newsroom.locator('[data-label-material="headline"]').count(),6);assert.equal(await page.locator('.feed-official').getAttribute('open'),null);
 const sourceLinks=page.locator('.newsroom-source');assert.equal(await sourceLinks.count(),6);assert.equal(await page.locator('.newsroom-byline [data-examined-material]').count(),6);await sourceLinks.first().click();await page.waitForURL(/\/sources\//);assert.equal(await page.locator('#political-assessment').count(),1);await page.goBack();await page.locator('[data-feed-ready=true]').waitFor();
 const articleSave=page.locator('.newsroom-story [data-save-report]').first();await articleSave.waitFor();await page.waitForFunction(()=>document.querySelector('.newsroom-story [data-save-report]')?.disabled===false);await articleSave.click();assert.equal(await page.evaluate(()=>localStorage.getItem('india-news-reading-v1')),null);await page.locator('[data-feed-view=saved]').click();assert.equal(await page.locator('[data-saved-report-list] article').count(),1);await page.reload();await page.locator('[data-saved-report-list] article').waitFor();assert.equal(await page.locator('[data-saved-count]').innerText(),'1');await page.locator('[data-saved-report-list] [data-save-report]').click();assert.equal(await page.locator('[data-saved-report-list] article').count(),0);await page.locator('[data-feed-view=top]').click();
 await page.locator('[data-feed-view=for-you]').click();await page.locator('[data-current-publishers] input').first().waitFor();await page.locator('[data-current-preferences] [name=pending]').check();const chosenGroup=await page.locator('[data-current-publishers] input').first().getAttribute('value');await page.locator('[data-current-publishers] input').first().check();await page.locator('[data-current-preferences] button[type=submit]').click();assert.ok(await page.locator('[data-current-report-list] article').count()>0);assert.ok((await page.locator('[data-current-report-list] article').evaluateAll(rows=>rows.map(r=>r.getAttribute('data-current-group')))).every(g=>g===chosenGroup));await page.reload();await page.locator('[data-current-report-list] article').first().waitFor();assert.equal(await page.locator('[data-current-preferences] [name=pending]').isChecked(),true);await page.locator('[data-feed-view=top]').click();
 await withFixturePage(comparisonFixture.freshAt, async page => {
  await openComparison(page);
  await page.locator('.comparison-account-picker > summary').waitFor();
  assert.equal(await page.locator('[data-event-reports] li').count(),7);
  assert.equal(await page.locator('.comparison-timeline li').count(),8);
  await page.locator('.comparison-account-picker>summary').click();
  await page.locator('[data-account-option]').nth(0).check();
  await page.locator('[data-account-option]').nth(3).check();
  await page.locator('[data-accounts-compare]').click();
  assert.equal(await page.locator('[data-event-reports] li:visible').count(),2);
  assert.match(page.url(),/reports=/);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('[data-approved-comparison]')?.dataset.accountMode==='selected');
  assert.equal(await page.locator('[data-event-reports] li:visible').count(),2);
  await page.locator('.comparison-account-picker>summary').click();
  await page.locator('[data-accounts-reset]').click();
  assert.equal(await page.locator('[data-event-reports] li').count(),7);
  await page.locator('[data-account-option]').nth(0).check();
  await page.locator('[data-account-option]').nth(1).check();
  await page.locator('[data-accounts-compare]').click();
  assert.deepEqual(await page.locator('[data-account-tab]').allTextContents(),['Organiser · 1','Organiser · 2']);
  assert.notEqual(await page.locator('[data-account-tab]').nth(0).getAttribute('aria-label'),await page.locator('[data-account-tab]').nth(1).getAttribute('aria-label'));
  assert.equal(await page.locator('[data-event-reports] .news-report-category:visible').count(),2);
  await page.locator('[data-accounts-reset]').click();
  await page.locator('[data-event-cohort=centre]').click();
  assert.match(await page.locator('[data-event-filter-status]').innerText(),/No report from this cohort/);
  await page.locator('[data-event-cohort=right]').click();
  assert.match(await page.locator('[data-event-filter-status]').innerText(),/5 reports/);
  await page.locator('[data-event-cohort=all]').click();
  assert.equal(await page.locator('[data-comparison-source-evidence]').count(),7);
  await page.locator('[data-event-cohort=right]').click();
  assert.match(page.url(),/#perspective-right$/);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('[data-event-cohort=right]')?.getAttribute('aria-pressed')==='true');
  assert.match(await page.locator('[data-event-filter-status]').innerText(),/5 reports/);
  await page.locator('[data-comparison-headlines]').click();
  assert.equal(await page.locator('[data-event-reports] [data-report-framing]:visible').count(),0);
  assert.match(page.url(),/view=headlines/);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('[data-comparison-headlines]')?.getAttribute('aria-pressed')==='true');
  await page.locator('[data-comparison-headlines]').click();
  assert.ok(await page.locator('[data-event-reports] [data-report-framing]:visible').count()>0);
 });
 await withFixturePage(comparisonFixture.expiredAt, async page => {
  const comparison = await openComparison(page);
  await comparison.locator('[data-review-unavailable]').waitFor({state: 'visible'});
  await comparison.locator('.comparison-account-picker').waitFor({state: 'hidden'});
  assert.equal(await comparison.locator('.comparison-account-picker').count(), 1);
 });
 console.log('Reviewed comparison fixture passed before and after expiry.');
 await page.goto(url('en/'));await page.locator('[data-feed-ready=true]').waitFor();
 const daily=await page.locator('#daily-news li').count();assert.ok(daily<=5,'daily cap exceeded');
 await page.goto(url('en/stories/ganga-cleaning/'));await page.locator('[data-comparison-ready=true]').waitFor();assert.ok(await page.locator('.editorial-illustration').count()>0);assert.equal((await page.locator('.illustration-seal').first().getAttribute('href')).replace('/#','#'),new URL('en/method',target).pathname+'#illustrations');assert.ok(await page.locator('[data-compare-source]').count()>=2);
 assert.equal(await page.locator('[data-comparison-unassessed]').isVisible(),true);assert.equal(await page.locator('[data-compare-leaning="left"],[data-compare-leaning="centre"],[data-compare-leaning="right"]').count(),0);
 await page.locator('[data-compare-language]').selectOption('hi');assert.ok(await page.locator('[data-compare-source]:visible').count()>0);
 await page.goto(url('en/stories/cop31-outcome/'));assert.equal(await page.locator('[data-current-source]').count(),3);assert.match(await page.locator('.current-review-status').innerText(),/Editorial review pending/);await page.locator('[data-current-source]>details').first().locator('summary').click();assert.match(await page.locator('[data-current-source] code').first().innerText(),/^[a-f0-9]{64}$/);assert.equal(await page.locator('.current-actions a[target=_blank]').count(),3);await page.locator('.current-context a').first().click();await page.waitForFunction(()=>document.querySelector('#inp-question')?.value?.includes('COP31'));
 await page.setViewportSize({width:320,height:850});await page.goto(url('hi/stories/cop31-outcome/'));assert.equal(await page.locator('[data-current-source]').count(),3);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'current comparison Hindi mobile overflows');await page.setViewportSize({width:1440,height:1000});
 for(const lang of ['en','hi']){
  await page.setViewportSize({width:lang==='hi'?320:1440,height:900});await page.goto(url(lang+'/sources/'));assert.equal(await page.locator('.source-directory-list > li').count(),16);await page.locator('a[href*="/sources/down-to-earth"]').first().click();await page.locator('[data-publisher-profile="down-to-earth"]').waitFor();assert.ok((await page.locator('a[href="https://www.downtoearth.org.in/terms-and-conditions"]').count())>=1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'source profile overflows');await page.locator('#political-assessment summary').click();assert.match(await page.locator('#political-assessment details').innerText(),/12/);
  await page.goto(url(lang+'/coverage-gaps/'));assert.match(await page.locator('h1').innerText(),lang==='hi'?/कवरेज में अंतर/:/Uneven coverage/);assert.equal(await page.locator('[data-gap-card=qualified]').count(),0);assert.ok(await page.locator('[data-gap-card=pending]').count()>0);await page.locator('[data-blindspot-report]').waitFor();assert.equal(await page.locator('.blindspot-sample > li').count(),13);assert.equal(await page.locator('.blindspot-finding').count(),0);await page.locator('.gap-eligibility>summary').first().click();assert.equal(await page.locator('.blindspot-counts dd').nth(1).innerText(),'—');assert.equal(await page.locator('.captured-mix-labels li').count(),8);await page.locator('.blindspot-comparison summary').first().click();assert.equal(await page.locator('.blindspot-comparison ol>li').count(),7);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'blindspot desk overflows');
 }
 await page.goto(url('hi/sources/india-development-review/'));assert.match(await page.locator('.profile-decision').innerText(),/विषय/);assert.equal(await page.locator('.profile-articles>li').count(),12);await page.goto(url('en/sources/mongabay-india/'));assert.match(await page.locator('.profile-decision').innerText(),/review complete/);assert.equal(await page.locator('.profile-articles>li').count(),12);await page.goto(url('hi/sources/scroll/'));await page.locator('[data-assessment-review]').waitFor();assert.equal(await page.locator('.profile-articles>li').count(),12);await page.locator('.profile-articles summary').first().click();assert.ok(await page.locator('.profile-articles a[target=_blank]').first().isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'reviewed Hindi profile overflows');await page.setViewportSize({width:1440,height:1000});await page.goto(url('en/sources/swarajya/'));assert.match(await page.locator('.profile-declaration').innerText(),/not an Unfiltered India News rating/);assert.equal(await page.locator('.profile-context a[href*="/latest"]').count(),0);await page.goto(url('en/sources/behanbox/'));assert.match(await page.locator('.profile-layout').innerText(),/not been established/);
 await page.goto(url('en/my-reading/'));await page.locator('[data-reading-ready=true]').waitFor();await page.locator('[data-reading-enable]').click();await page.locator('[data-reading-empty] a').click();await page.locator('[data-comparison-ready=true]').waitFor();
 await page.goto(url('en/my-reading/'));await page.locator('[data-reading-ready=true]').waitFor();assert.equal(await page.locator('[data-reading-stories]').innerText(),'1');await page.locator('[data-reading-disable]').click();await page.locator('[data-reading-confirm-delete]').click();assert.equal(await page.locator('[data-reading-enable]').isVisible(),true);
 await page.goto(url('en/coverage-desk/'));await page.locator('[data-coverage-ready=true]').waitFor();await page.locator('[name=query]').fill('no-match-'+Date.now());await page.locator('[data-coverage-filters] button[type=submit]').click();assert.equal(await page.locator('.coverage-record').count(),0);await page.locator('[data-coverage-filters] button[type=reset]').click();
 const records=await page.locator('.coverage-record').count();if(records){await page.locator('.coverage-actions a').nth(1).click();await page.waitForFunction(()=>document.querySelector('form[data-hosted-review] [name=url]')?.value?.startsWith('https://'));}
 for(const path of ['hi/my-reading/','hi/stories/ganga-cleaning/','hi/coverage-desk/']){await page.setViewportSize({width:320,height:760});await page.goto(url(path));await page.locator('h1').waitFor();const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);assert.ok(fit,path+' overflows at 320px');}
 await page.goto(url('en/illustrations/'));assert.equal(await page.locator('.illustration-gallery [data-illustration]').count(),60);await page.locator('.illustration-seal').first().click();await page.locator('#illustrations').waitFor();
 await page.goto(url('en/design-system/'));await page.locator('[data-design-playground]').waitFor();await page.locator('[data-design-playground] button[type=submit]').click();assert.equal(await page.locator('#ds-note').getAttribute('aria-invalid'),'true');await page.locator('#ds-note').fill('Check the original source');await page.locator('[data-design-playground] button[type=submit]').click();assert.match(await page.locator('[data-system-status]').innerText(),/Preview complete/);await page.locator('[data-system-reset]').click();assert.equal(await page.locator('#ds-note').inputValue(),'');
 await page.goto(url('en/latest/'));await page.locator('[data-latest-ready=true]').waitFor();assert.equal(await page.locator('[data-latest-review]').inputValue(),'reviewed');for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-source-reviewed'),'true');await page.locator('[data-latest-review]').selectOption('all');assert.equal(new URL(page.url()).searchParams.get('assessment'),'all');assert.equal(await page.locator('[data-select-compare]:visible').count(),Math.min(20,await page.locator('[data-latest-record]').count()));assert.equal(await page.locator('[data-comparison-dock]').isVisible(),false);await page.locator('[data-select-compare]:visible').nth(0).click();await page.locator('[data-select-compare]:visible').nth(1).click();await page.locator('[data-open-comparison]:visible').first().click();assert.equal(await page.locator('[data-compare-card]').count(),2);assert.equal(await page.locator('[data-compare-card] [data-label-material="headline"]').count(),2);await page.locator('[data-report-comparison] [data-clear-comparison]').click();assert.equal(new URL(page.url()).searchParams.has('compare'),false);await page.locator('[data-report-comparison]').evaluate(el=>el.open=false);assert.equal(await page.locator('[data-latest-record]').count(),await page.locator('[data-latest-record] [data-news-labels]').count());await page.locator('.latest-additional-filters summary').click();for(const leaning of['left','centre','right','unassessed','official']){await page.locator('[data-latest-leaning]').selectOption(leaning);for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-source-leaning'),leaning);assert.equal(new URL(page.url()).searchParams.get('sourceLeaning'),leaning);}await page.locator('[data-latest-reset]').click();await page.locator('.latest-additional-filters').evaluate(n=>n.open=false);await page.route('**/api/news/status',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({checkedAt:new Date().toISOString(),indiaDay:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),targetLinks:100,daily:[{india_day:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),links:120,feeds:3}],languages:[{language:'en',links:120}],jobs:[{status:'draft_ready',count:1},{status:'queued',count:119}],limits:{dailyModelAttempts:4,neuronBudget:8000,budgetScope:'dedicated_account',materialRetentionDays:30,metadataCapacity:50000},lastError:null})}));await page.locator('[data-news-queue] summary').click();await page.waitForFunction(()=>document.querySelector('[data-news-queue]')?.getAttribute('data-loaded')==='true');assert.match(await page.locator('[data-news-current-day]').innerText(),/120 \/ 100/);assert.equal(await page.locator('.news-pipeline-report dl>div').filter({hasText:'Drafts awaiting editorial review'}).locator('dd').innerText(),'1');await page.locator('[data-latest-search]').fill('no-match-'+Date.now());assert.equal(await page.locator('[data-latest-empty]').isVisible(),true);await page.locator('[data-latest-search]').fill('');await page.locator('[data-latest-language]').selectOption('hi');for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-language'),'hi');
 await page.locator('[data-latest-reset]').click();assert.match(await page.locator('[data-latest-scope]').innerText(),/official releases/);await page.locator('[data-latest-reporting]').click();for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-kind'),'reporting');await page.locator('[data-latest-reset]').click();const total=await page.locator('[data-latest-record]').count();assert.equal(await page.locator('[data-latest-record]:visible').count(),Math.min(20,total));if(total>20){await page.locator('[data-latest-more]').click();assert.equal(await page.locator('[data-latest-record]:visible').count(),Math.min(40,total));}
 await page.locator('.latest-additional-filters summary').click();const daySelect=page.locator('[data-latest-date]'),day=await daySelect.locator('option').nth(1).getAttribute('value');if(day){await daySelect.selectOption(day);for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-day'),day);assert.equal(new URL(page.url()).searchParams.get('date'),day);assert.equal(new URL(await page.locator('.lang-switch').getAttribute('href'),page.url()).searchParams.get('date'),day);}
 await page.locator('[data-latest-reset]').click();
 await page.locator('[data-latest-search]').fill('no-match-uin-recovery');await page.locator('[data-latest-empty]').waitFor();assert.equal(await page.locator('[data-latest-remove-filter="q"]').count(),1);await page.locator('[data-latest-remove-filter="q"]').click();assert.equal(await page.locator('[data-latest-search]').inputValue(),'');assert.equal(await page.locator('[data-latest-search]').evaluate(e=>e===document.activeElement),true);await page.locator('[data-latest-search]').fill('no-match-uin-recovery');await page.locator('[data-latest-search-all]').click();assert.equal(await page.locator('[data-latest-review]').inputValue(),'all');assert.equal(await page.locator('[data-latest-search]').inputValue(),'');assert.equal(await page.locator('[data-latest-record]:visible').count()>0,true);await page.locator('[data-latest-reset]').click();
 await page.locator('[data-latest-review]').selectOption('all');const publisher=await page.locator('[data-latest-publisher] option').nth(1).getAttribute('value');await page.locator('[data-latest-publisher]').selectOption(publisher);for(const row of await page.locator('[data-latest-record]:visible').all())assert.equal(await row.getAttribute('data-publisher-group'),publisher);
 await page.locator('[data-latest-sort]').selectOption('oldest');const chronological=await page.locator('[data-latest-record]:visible').evaluateAll(rows=>rows.map(row=>Date.parse(row.getAttribute('data-published-at'))));assert.deepEqual(chronological,[...chronological].sort((a,b)=>a-b));
 const phrase=(await page.locator('[data-latest-record]:visible h2').first().innerText()).slice(0,18);await page.locator('[data-latest-search]').fill(phrase);await page.waitForFunction(q=>new URL(location.href).searchParams.get('q')===q,phrase.trim());assert.equal(new URL(page.url()).searchParams.get('q'),phrase.trim());
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('Clipboard denied fixture'))}}));await page.locator('[data-latest-share]').click();await page.locator('[data-latest-share-value]').waitFor({state:'visible'});const shared=await page.locator('[data-latest-share-value]').inputValue();assert.equal(new URL(shared).searchParams.get('publisher'),publisher);assert.equal(new URL(shared).searchParams.get('sort'),'oldest');
 await page.goto(shared);await page.locator('[data-latest-ready=true]').waitFor();assert.equal(await page.locator('[data-latest-search]').inputValue(),phrase.trim());assert.equal(await page.locator('[data-latest-publisher]').inputValue(),publisher);assert.equal(await page.locator('[data-latest-sort]').inputValue(),'oldest');assert.equal(new URL(await page.locator('.lang-switch').getAttribute('href'),page.url()).searchParams.get('publisher'),publisher);
 await page.locator('[data-latest-reset]').click();await page.locator('[data-latest-record]:visible').first().locator('.latest-provenance').evaluate(el=>el.open=true);const askLink=await page.locator('[data-latest-record]:visible .latest-actions a').nth(1).getAttribute('href');assert.match(new URL(askLink,page.url()).searchParams.get('sourceId'),/^report-[a-f0-9]{24}$/);await page.locator('[data-latest-record]:visible .latest-actions a').nth(1).click();await page.waitForFunction(()=>document.querySelector('#inp-question')?.value===new URL(location.href).searchParams.get('q'));assert.equal(await page.locator('#inp-question').inputValue(),new URL(page.url()).searchParams.get('q'));assert.equal(await page.locator('.chat-message--assistant').count(),0);await page.locator('[data-chat-selected] h2').waitFor();assert.ok((await page.locator('[data-chat-selected] h2').innerText()).length>10);
 for(const path of ['hi/design-system/','hi/latest/']){await page.setViewportSize({width:320,height:760});await page.goto(url(path));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflows');}
 await page.goto(url('en/chat/'));await page.locator('[data-chat-ready=true]').waitFor();await page.route('**/api/chat',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({mode:'source_search',reason:'Test fixture: source search results',checkedAt:'2026-11-18T12:00:00Z',sources:[{id:'fixture',title:'Labelled QA source fixture',url:'https://www.pib.gov.in/',publisher:'QA fixture',publishedAt:'2026-11-18',kind:'headline',examinedText:'QA fixture'}],statements:[],limitations:'Fixture only; no model called.',politicalLeaning:'unassessed',model:null})}));await page.locator('[data-chat-starter]').first().click();assert.ok((await page.locator('#inp-question').inputValue()).length>3);await page.locator('[name=searchOnly]').check();await page.locator('[data-chat-send]').click();await page.locator('.chat-message--assistant').waitFor();assert.match(await page.locator('.chat-message--assistant').innerText(),/Test fixture/);assert.match(await page.locator('.chat-material-summary').innerText(),/1 headline/);assert.equal(await page.locator('.chat-search-results li').count(),1);assert.match(await page.locator('.chat-search-results').innerText(),/Labelled QA source fixture/);assert.ok((await page.locator('.chat-search-review').getAttribute('href')).includes('article-review/?url='));await page.locator('[data-chat-followup]').first().click();assert.match(await page.locator('#inp-question').inputValue(),/Compare the framing/);assert.equal(await page.locator('.chat-message--assistant').count(),1);await page.locator('.chat-reading-limits summary').click();assert.match(await page.locator('.chat-reading-limits').innerText(),/Headlines alone/);await page.locator('[data-chat-clear]').click();assert.equal(await page.locator('.chat-message').count(),0);assert.equal(await page.locator('[data-chat-welcome]').isVisible(),true);
 const recoveredQuestion='Explain this collected reporting';let recoveryCalls=0;await page.route('**/api/chat',route=>{recoveryCalls++;const request=route.request().postDataJSON();assert.equal(request.question,recoveredQuestion);if(recoveryCalls===1)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Labelled QA service failure'})});assert.equal(request.mode,'search');return route.fulfill({contentType:'application/json',body:JSON.stringify({mode:'source_search',sources:[],statements:[],limitations:'Fixture: no matches.',politicalLeaning:'unassessed',checkedAt:null,model:null})});});await page.locator('[name=searchOnly]').uncheck();await page.locator('#inp-question').fill(recoveredQuestion);await page.locator('[data-chat-send]').click();await page.locator('[data-chat-recovery]').waitFor();assert.equal(await page.locator('#inp-question').inputValue(),recoveredQuestion);await page.locator('[data-chat-recovery]').click();await page.locator('.chat-search-results').waitFor();assert.equal(recoveryCalls,2);assert.equal(await page.locator('[name=searchOnly]').isChecked(),true);await page.locator('[data-chat-clear]').click();
 await withFixturePage(comparisonFixture.freshAt, async page => {
  await page.goto(url('en/chat/'));
  await page.locator('[data-chat-ready=true]').waitFor();
  const response = await page.request.get(url('chat/comparisons.json'));
  assert.ok(response.ok());
  const catalogue = await response.json();
  const fixtureTime = comparisonFixture.freshAt.getTime();
  const reviewed = catalogue.comparisons.find(entry =>
   entry.id === comparisonFixture.id &&
   entry.language === 'en' &&
   entry.review.expiresAt === comparisonFixture.expiresAt &&
   Date.parse(entry.review.reviewedAt) <= fixtureTime &&
   fixtureTime < Date.parse(entry.review.expiresAt));
  assert.ok(reviewed, 'Expected an eligible English reviewed-answer fixture');
  await page.route('**/api/chat',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({mode:'answer',delivery:'reviewed_comparison',comparison:{...reviewed,focus:'assessments'},sources:[{id:'comparison-'+reviewed.id,title:reviewed.title,url:reviewed.url,publisher:'UIN',publishedAt:reviewed.review.reviewedAt,kind:'reviewed_comparison',examinedText:reviewed.summary}],statements:[{text:reviewed.summary.slice(0,900),evidence:[{id:'comparison-'+reviewed.id,quote:reviewed.summary.slice(0,240)}]}],limitations:'Labelled QA transport fixture using the published reviewed sample.',politicalLeaning:'unassessed',checkedAt:reviewed.review.reviewedAt,model:null})}));
  await page.locator('[name=searchOnly]').uncheck();
  await page.locator('#inp-question').fill('Show a reviewed comparison across newsrooms.');
  await page.locator('[data-chat-send]').click();
  await page.locator('[data-chat-comparison]').waitFor();
  assert.equal(await page.locator('.chat-comparison-account').count(),new Set(reviewed.reports.map(r=>r.publisherGroup)).size);
  assert.match(await page.locator('.chat-comparison-legend').innerText(),/Centre 0%/);
  await page.locator('.chat-source-evidence>summary').first().click();
  assert.ok(await page.locator('.chat-source-evidence[open] a').count()>1);
  await page.locator('[data-chat-followup]').first().click();
  assert.match(await page.locator('#inp-question').inputValue(),/Thiruparankundram/);
  await page.locator('[data-chat-send]').click();
  await page.waitForFunction(()=>document.querySelectorAll('[data-chat-comparison]').length===2);
  assert.equal(await page.locator('.chat-previous-answer:not([open])').count(),1);
  assert.equal(await page.locator('.chat-comparison-account:visible').count(),4);
  assert.equal(await page.locator('.chat-thread').evaluate(e=>getComputedStyle(e).overflowY),'visible');
  await page.locator('.chat-previous-answer>summary').click();
  assert.equal(await page.locator('.chat-previous-answer[open]').count(),1);
  await page.locator('[data-chat-clear]').click();
 });
 console.log('Ask UIN reviewed-answer fixture passed.');



 for(const path of ['hi/chat/','hi/brand/']){await page.setViewportSize({width:320,height:760});await page.goto(url(path));await page.locator('h1').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflows');}

 for(const lang of ['en','hi'])for(const width of [320,390]){
  await page.setViewportSize({width,height:844});await page.goto(url(lang+'/chat/'));await page.locator('[data-chat-ready=true]').waitFor();
  const send=page.locator('[data-chat-send]'),nav=page.locator('.mobile-bottom-primary'),sendBox=await send.boundingBox(),navBox=await nav.boundingBox();assert.ok(sendBox.y+sendBox.height<=navBox.y,'chat send is covered by bottom navigation');assert.ok(await send.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit)}),'chat send is not reachable on '+lang+' '+width);
  assert.equal(await page.locator('[data-chat-guide]').getAttribute('open'),null);await page.locator('[data-chat-guide]>summary').click();assert.ok(await page.locator('.chat-context').isVisible());await page.locator('#chat-privacy>summary').click();assert.ok(await page.locator('#chat-privacy a').isVisible());
  await page.goto(url(lang+'/'));await page.locator('[data-feed-ready=true]').waitFor();const title=await page.locator('[data-desk-comparison] h3').boundingBox();assert.ok(title.y<650,'reviewed account headline pushed too far down on mobile');assert.ok(await page.locator('.mobile-edition-switch').isVisible());assert.equal(await page.locator('.feed-search').isVisible(),false);await page.locator('[data-feed-view="for-you"]').click();assert.ok((await page.locator('[data-feed-heading]').boundingBox()).width>100,'For you heading is clipped');
 }
 for(const width of[320,768,1024]){
  await page.setViewportSize({width,height:850});await page.goto(url('en/'));const menu=page.locator('.menu-button');assert.equal(await menu.isVisible(),true,'menu unavailable at '+width);
  for(const selector of['.menu-button','.header-search','.lang-switch','.site-header .nav a'])for(const item of await page.locator(selector).all()){const box=await item.boundingBox();if(box)assert.ok(box.height>=44,selector+' has a small tap target at '+width);}
  await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#publication-menu').getAttribute('role'),'dialog');assert.equal(await page.locator('main').evaluate(el=>el.inert),true);await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await menu.click();await page.locator('[data-menu-close]').click();assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
  const image=page.locator('img[srcset]').first();assert.ok((await image.getAttribute('srcset')).includes('480w'));
 }
 await page.setViewportSize({width:768,height:1024});await page.goto(url('en/'));await page.locator('.menu-button').click();await page.setViewportSize({width:1280,height:850});await page.waitForFunction(()=>document.querySelector('.menu-button')?.getAttribute('aria-expanded')==='false');assert.equal(await page.locator('.menu-button').getAttribute('aria-expanded'),'false');
 for(const lang of['en','hi']){
  await page.setViewportSize({width:lang==='hi'?320:1440,height:900});await page.goto(url(lang+'/magazine/'));await page.locator('[data-magazine-library]').waitFor();assert.equal(await page.locator('.magazine-cover img').count(),1);assert.equal(await page.locator('.magazine-toc li').count(),4);assert.equal(await page.locator('[data-monthly-subscription] button').isDisabled(),true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'magazine library overflows');
  await page.locator('a.magazine-read').click();await page.locator('[data-magazine-issue]').waitFor();assert.equal(await page.locator('.magazine-chapter').count(),4);assert.ok(await page.locator('.magazine-review').isVisible());await page.locator('a.magazine-read[href="#letter"]').click();assert.ok(await page.locator('#letter').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'magazine reader overflows');
 }
 const noScript=await browser.newContext({javaScriptEnabled:false});try{const reader=await noScript.newPage();await reader.goto(url('en/stories/thiruparankundram-compliance/'));assert.equal(await reader.locator('[data-event-reports] li').count(),7);assert.equal(await reader.locator('[data-event-cohort=right]').isDisabled(),true);assert.equal(await reader.locator('[data-comparison-share]').isDisabled(),true);assert.equal(await reader.locator('[data-comparison-headlines]').isDisabled(),true);assert.equal(await reader.locator('[data-report-framing]').count(),7);if(await reader.locator('html[data-reader-static]').count())assert.equal(await reader.locator('[data-report-framing]:visible').count(),7);}finally{await noScript.close();}
 const queueURL='https://inp-news-pipeline.pawar-d-parth.workers.dev/api/news/status';let queueReads=0;const queueChecked=new Date(),queueDay=queueChecked.toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});await page.route(queueURL,route=>{queueReads++;return route.fulfill({json:{checkedAt:queueChecked.toISOString(),indiaDay:queueDay,targetLinks:100,daily:[{india_day:queueDay,links:120,feeds:4}],languages:[{language:'hi',links:56}],jobs:[{status:'queued',count:20},{status:'draft_ready',count:2},{status:'blocked',count:1}],limits:{dailyModelAttempts:4,neuronBudget:8000,budgetScope:'dedicated_account',materialRetentionDays:30,metadataCapacity:50000},lastError:null}})});await page.goto(url('en/latest/#news-pipeline'));await page.locator('[data-news-status-report]').waitFor();assert.equal(await page.locator('[data-news-queue]').getAttribute('open'),'');assert.match(await page.locator('[data-news-current-day]').innerText(),/120 \/ 100/);assert.match(await page.locator('[data-news-status-report]').innerText(),/Blocked/);await page.locator('[data-news-status-refresh]').click();await page.waitForFunction(()=>document.querySelector('[data-news-report]')?.getAttribute('aria-busy')==='false');assert.equal(queueReads,2);await page.locator('[data-news-queue]').evaluate(el=>el.open=false);await page.locator('a[href="#news-pipeline"]').click();assert.equal(await page.locator('[data-news-queue]').evaluate(el=>el.open),true);assert.equal(queueReads,2);
 assert.deepEqual(errors,[],'browser runtime errors');console.log('Browser smoke passed: consent, comparison, coverage, reviewer prefill, Hindi mobile, magazine preview. No model calls.');
}catch(error){console.error('Browser runtime errors:',errors);throw error;}finally{await context.close();await browser.close();}
