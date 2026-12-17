import {renderSpectrumShell} from './latest-render.mjs';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {load} from 'cheerio';
import {renderStoryCoverage,reviewedStorySamples} from './story-coverage.mjs';

import {renderArticleAssessmentMethod} from './article-assessments.mjs';

// Official briefs are archived across editions. Refresh earlier pages as well as today's.
export async function applyStoryCoverage(root,base) {
  for(const lang of ['en','hi']){
    const method=join(root,lang,'method','index.html');
    const methodHtml=await readFile(method,'utf8');
    const methodPage=load(methodHtml);
    methodPage('#article-assessments').remove();
    methodPage('#coverage-gaps').first().after(renderArticleAssessmentMethod(lang));
    if(methodPage.html()!==methodHtml)await writeFile(method,methodPage.html());

    const latest=join(root,lang,'latest','index.html');
    const original=await readFile(latest,'utf8');
    if(!original.includes('data-latest-spectrum')){
      const $=load(original);
      const tray=$('[data-comparison-dock]').first();
      if(!tray.length)throw Error('Reporting comparison tray missing');
      tray.before(renderSpectrumShell(lang));
      await writeFile(latest,$.html());
    }
  }
  for(const lang of ['en','hi']){
    const path=join(root,lang,'index.html');
    const original=await readFile(path,'utf8'),$=load(original);
    const lead=$('[data-editorial-front] .editorial-lead');
    const headline=lead.children('h2').first();
    const href=headline.children('a').attr('href')??'';
    const slug=href.match(/\/stories\/([a-z0-9-]+)\/?$/)?.[1];
    if(!slug)continue;
    lead.find('[data-story-coverage]').remove();
    headline.after(renderStoryCoverage(slug,lang,base,undefined,undefined,{compact:true}));
    const updated=$.html();
    if(updated!==original)await writeFile(path,updated);
  }
  const reviewed=reviewedStorySamples();
  for(const lang of ['en','hi']){
    const path=join(root,lang,'comparisons','index.html');
    const original=await readFile(path,'utf8'),$=load(original);
    $('[data-reviewed-story-directory]').remove();
    const section=$('<section data-reviewed-story-directory class="comparison-library"></section>');
    section.append($('<h2></h2>').text(lang==='hi'?'और घटनाओं की रिपोर्टों की तुलना':'Compare reports on more events'));
    const list=$('<ul></ul>').appendTo(section);
    for(const sample of reviewed){
      const family=sample.id.startsWith('pib-')?'briefs':'stories';
      try{await readFile(join(root,lang,family,sample.id,'index.html'),'utf8');}
      catch(error){if(error.code==='ENOENT')continue;throw error;}
      const link=$('<a></a>').attr('href',`${base}/${lang}/${family}/${sample.id}/#story-coverage`).text(sample.title[lang]);
      list.append($('<li></li>').append(link));
    }
    if(list.children().length)$('[data-comparison-index]').after(section);
    const updated=$.html();
    if(updated!==original)await writeFile(path,updated);
  }
  for(const lang of ['en','hi'])for(const section of ['stories','briefs','compare']){
    const dir=join(root,lang,section);
    const entries=await readdir(dir,{withFileTypes:true}).catch(error=>{
      if(error.code==='ENOENT')return [];
      throw error;
    });
    for(const entry of entries.filter(entry=>entry.isDirectory())){
      const path=join(dir,entry.name,'index.html');
      const original=await readFile(path,'utf8');
      const $=load(original);
      const dedicated=$('[data-approved-comparison]');
      if(dedicated.length){
        dedicated.children('[data-review-unavailable]').remove();
        dedicated.find('a[href="#event-coverage-heading"]').attr('href','#story-coverage');
      }
      const headline=$('main h1').first();
      if(!headline.length)throw Error('Story heading missing: '+path);
      const html=renderStoryCoverage(section!=='compare'?entry.name:'',lang,base,undefined,undefined,{comparisonPage:dedicated.length>0});
      $('[data-story-coverage]').remove();
      headline.after(html);
      const next=$.html();
      if(next!==original)await writeFile(path,next);
    }
  }
}
