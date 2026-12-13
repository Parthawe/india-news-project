import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {renderStoryCoverage,renderStoryCoverageSummary} from '../story-coverage.mjs';

test('unmatched stories and official briefs have no numeric coverage claims in either language',()=>{
  for(const lang of ['en','hi']){
    const $=load(renderStoryCoverage('unmatched',lang,'',0,[]));
    assert.equal($('[data-story-coverage]').length,1);
    assert.equal($('[data-report-emphasis], [data-news-coverage]').length,0);
    assert.doesNotMatch($.text(),/%/);
  }
});

test('only the selected approved event can contribute reports, and expired samples lose their emphasis notes',()=>{
  const reports=['one','two'].map(publisher=>({publisher,publisherGroup:publisher,url:'https://example.org/'+publisher,title:publisher,framing:{en:`Emphasis from ${publisher}`,hi:`${publisher} की रिपोर्ट का ज़ोर`}}));
  const sample={id:'matched',comparison:reports,urls:reports.map(r=>r.url),review:{type:'ai_editorial',humanReviewed:false,evidenceHash:'a'.repeat(64),reviewedAt:'2026-11-25',expiresAt:'2026-12-01'}};
  for(const [slug,now,count] of [['matched','2026-11-26',2],['other','2026-11-26',0],['matched','2026-12-02',0]]){
    const $=load(renderStoryCoverage(slug,'en','',Date.parse(now),[sample]));
    assert.equal($('[data-report-emphasis]').length,count);
    assert.equal($('[data-news-coverage], [data-perspective]').length,0);
    assert.equal($('[data-story-emphasis]').parents('details').length,0);
    if(count){
      assert.match($('[data-report-emphasis]').first().text(),/Emphasis from one/);
      assert.equal($('[data-story-coverage] > details[open]').length,0);
      assert.equal($('[data-story-coverage] > details [data-story-assessment-reports] > li').length,count);
      assert.equal($('[data-story-coverage] > [data-review-unavailable][hidden] > p:first-child').length,1);
    }
  }
  const compact=load(renderStoryCoverage('matched','hi','/news',Date.parse('2026-11-26'),[sample],{compact:true}));
  assert.equal(compact('[data-story-coverage] a').attr('href'),'/news/hi/stories/matched/#story-coverage');
  assert.equal(compact('[data-story-coverage] a').text(),'रिपोर्टों की तुलना करें (2)');
  const row=load(renderStoryCoverageSummary('matched','en','/news',Date.parse('2026-11-26'),[sample]));
  assert.equal(row('.story-row-coverage-link').attr('href'),'/news/en/stories/matched/#story-coverage');
  assert.equal(row('.story-row-coverage-link').text(),'Compare 2 reports');
  assert.equal(row('[data-review-unavailable][hidden]').length,1);
  assert.doesNotMatch(renderStoryCoverageSummary('matched','en','/news',Date.parse('2026-12-02'),[sample]),/publisher|%/);
});
