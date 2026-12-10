import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { load } from 'cheerio';
import { cartoonRevision,loadDailyCartoons,renderCartoonPage } from '../daily-cartoon.mjs';

test('the public cartoon requires an approved caption, artwork hash and India edition date', async () => {
  const root=await mkdtemp(join(tmpdir(),'oneindian-cartoon-'));
  try {
    const records=join(root,'editorial','cartoons'), images=join(root,'images','cartoons');
    await mkdir(records,{recursive:true});
    await mkdir(images,{recursive:true});
    const image=join(images,'test-cartoon.webp'), source=join(records,'2026-12-10-test-cartoon.json');
    const local={title:'A panel',caption:'A question?',alt:'A drawing of a character.',context:'The underlying news.'};
    const record={
      date:'2026-12-10',slug:'test-cartoon',storySlug:'test-story',
      en:local,hi:{...local,caption:'एक सवाल?'},
      imageSha256:createHash('sha256').update('art').digest('hex'),
      sources:[{url:'https://example.org/story',en:{label:'Original report'},hi:{label:'मूल ख़बर'}}],
    };
    record.review={decision:'publish',type:'ai_editorial',humanReviewed:false,
      at:'2026-12-09T12:00:00Z',note:'Caption and source reviewed.',revision:cartoonRevision(record)};
    await writeFile(image,'art');
    await writeFile(source,JSON.stringify(record));
    assert.deepEqual(await loadDailyCartoons(root,root,new Date('2026-12-09T18:29:59Z')),[]);
    const editions=await loadDailyCartoons(root,root,new Date('2026-12-09T18:30:00Z'));
    const $=load(renderCartoonPage(editions,'hi','/india-news-project'));
    assert.equal($('figcaption').text(),'“एक सवाल?”');
    assert.equal($('figure img').attr('src'),'/india-news-project/images/cartoons/test-cartoon.webp');
    assert.equal($('details a').first().attr('href'),'https://example.org/story');
    await writeFile(source,JSON.stringify({...record,en:{...local,caption:'A changed caption'}}));
    await assert.rejects(loadDailyCartoons(root,root,new Date('2026-12-09T18:30:00Z')),/Invalid reviewed cartoon/);
    await writeFile(source,JSON.stringify(record));
    await writeFile(image,'different art');
    await assert.rejects(loadDailyCartoons(root,root,new Date('2026-12-09T18:30:00Z')),/artwork changed/);
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});
