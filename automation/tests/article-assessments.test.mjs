import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {articleAssessmentFor,renderArticleAssessment} from '../article-assessments.mjs';
import {eventDigest} from '../blindspot-core.mjs';
import {reviewedStorySamples,renderStoryCoverage} from '../story-coverage.mjs';
import records from '../article-assessments.json' with {type:'json'};

const now=Date.parse('2026-12-12');
const cop=reviewedStorySamples(now).find(sample=>sample.id==='cop31-outcome');
const recordForCop=()=>structuredClone(records.find(record=>record.id===cop.id));

test('two story pages render the tone bar and evidence beside report groups in both editions',()=>{
  for(const lang of ['en','hi']){
    for(const [id,assessed,unassessed] of [['india-gdp-july-september-2026',4,0],['cop31-outcome',5,1]]){
      const $=load(renderStoryCoverage(id,lang,'/news',now));
      assert.equal($('[data-story-emphasis] + [data-article-tone]').length,1);
      assert.equal($('[data-report-emphasis] h3 a').length,assessed+unassessed);
      assert.equal($('[data-story-coverage] [data-news-coverage], [data-story-coverage] [data-perspective]').length,0);
      assert.equal($('[data-article-tone] a[href$="/method/#article-assessments"]').length,1);
      const counts=metric=>$('[data-assessment-metric="'+metric+'"] [data-category]').map((_,item)=>Number($(item).attr('data-count'))).get();
      assert.deepEqual(counts('tone'),id==='cop31-outcome'?[0,1,1,3]:[2,2,0,0]);
      assert.deepEqual(counts('vagueness'),id==='cop31-outcome'?[4,1,0]:[3,1,0]);
      assert.deepEqual(counts('factual-support'),id==='cop31-outcome'?[9,0,1,0]:[7,2,0,0]);
      assert.equal($('[data-assessment-metric="vagueness"] .article-tone-track span').length,2);
      assert.equal($('[data-assessment-metric="factual-support"] .article-tone-track span').length,2);
      assert.ok($('[data-story-emphasis] [data-comparison-takeaway] a').length>=2);
      assert.equal($('[data-report-emphasis] details:not([open])').length,assessed);
      assert.equal($('[data-report-emphasis] h3 a').length,assessed+unassessed);
      assert.equal($('[data-report-emphasis] details [data-article-assessment]').length,assessed);
      assert.equal($('[data-report-emphasis] .article-assessments-pending').length,unassessed);
      assert.ok($('[data-claim-status="supported"] a[href^="https:"]').length>=assessed);
    }
  }
});
test('deduplication and mismatched or expired evidence do not publish scores',()=>{
  const record=recordForCop();
  assert.equal(articleAssessmentFor(cop,now,[record]).total,6);
  const stale={...cop,review:{...cop.review,evidenceHash:'a'.repeat(64)}};
  assert.equal(articleAssessmentFor(stale,now,[record]),null);
  assert.equal(articleAssessmentFor(cop,Date.parse(cop.review.expiresAt)+1,[record]),null);
  record.reports[0].tone='positive';
  assert.equal(articleAssessmentFor(cop,now,[record]),null);
  record.reports.push(record.reports[0]);
  record.review.evidenceHash=eventDigest(record);
  assert.equal(articleAssessmentFor(cop,now,[record]),null);

  const extra={...cop.comparison[0],url:'https://example.org/reprint'};
  const deduped=articleAssessmentFor({...cop,comparison:[...cop.comparison,extra]},now,[recordForCop()]);
  assert.equal(deduped.total,6);
  const $=load(renderStoryCoverage(cop.id,'en','',Date.parse(cop.review.expiresAt)+1));
  assert.equal($('[data-article-tone]').length,0);
  assert.equal($('[data-article-assessments-pending]').length,1);
});
test('unverified and contradicted claims retain different labels and unsupported links are rejected',()=>{
  const record=recordForCop();
  const report=record.reports[0];
  report.claims[0].status='unverified';
  report.claims[1].status='contradicted';
  record.review.evidenceHash=eventDigest(record);
  const $=load(renderArticleAssessment(articleAssessmentFor(cop,now,[record]),report.url,'en'));
  assert.match($('[data-claim-status=unverified]').text(),/Unverified/);
  assert.match($('[data-claim-status=contradicted]').text(),/Contradicted by evidence/);
  report.claims[1].evidence=['javascript:alert(1)'];
  record.review.evidenceHash=eventDigest(record);
  assert.equal(articleAssessmentFor(cop,now,[record]),null);
});
