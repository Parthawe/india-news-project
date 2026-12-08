import {renderSpectrumShell} from './latest-render.mjs';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {load} from 'cheerio';
import {renderStoryCoverage} from './story-coverage.mjs';

// Official briefs are archived across editions. Refresh earlier pages as well as today's.
export async function applyStoryCoverage(root,base) {
  for(const lang of ['en','hi']){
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
      if($('[data-approved-comparison]').length)continue; // Dedicated event template owns its review lifecycle.
      const headline=$('main h1').first();
      if(!headline.length)throw Error('Story heading missing: '+path);
      const anchor=headline.closest('header').length?headline.closest('header'):headline;
      const html=renderStoryCoverage(section==='stories'?entry.name:'',lang,base);
      if($('[data-story-coverage]').length)$('[data-story-coverage]').first().replaceWith(html);
      else anchor.after(html);
      const next=$.html();
      if(next!==original)await writeFile(path,next);
    }
  }
}
