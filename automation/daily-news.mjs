import {buildStoryIndex} from './story-index.mjs';
import {publishOfficialBriefPages} from './official-briefs.mjs';
import Parser from 'rss-parser';
import {load} from 'cheerio';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {indiaDate,canonicalRelease,publisherDate,validEdition,validItem,selectDaily,renderDaily,dailyTarget} from './daily-core.ts';

const args=process.argv.slice(2);
const root=resolve(args.find(arg=>arg!=='--render-current')||'.');
const folder=join(root,'news');
const base=process.env.PAGES_BASE_PATH??'/india-news-project';

async function json(file,fallback){try{return JSON.parse(await readFile(file,'utf8'));}catch{return fallback;}}
async function save(file,data){await writeFile(file,JSON.stringify(data,null,2)+'\n');}
async function renderEdition(edition){
 await publishOfficialBriefPages(root,edition,base);
 for(const lang of ['en','hi']){
  const fragment=renderDaily(edition,lang,base,true);
  await writeFile(join(folder,`fragment-${lang}.html`),fragment);
  const file=join(root,lang,'index.html');
  let html;
  try{html=await readFile(file,'utf8');}catch(error){if(error.code==='ENOENT')continue;throw error;}
  const pattern=/<section\b[^>]*\bid="daily-news"[^>]*>[\s\S]*?<span\b[^>]*\bid="daily-news-end"[^>]*><\/span><\/section>/;
  if(!pattern.test(html))throw Error('Daily news insertion point missing');
  await writeFile(file,html.replace(pattern,()=>fragment));
 }
}

if(args.includes('--render-current')){
 const edition=await json(join(folder,'latest.json'),null);
 if(!validEdition(edition))throw Error('The current daily edition is missing or invalid');
 await renderEdition(edition);
 console.log(JSON.stringify({date:edition.date,briefs:edition.items.length,mode:'render-current'}));
}else{
 await collectDaily();
}

async function get(url,limit=2500000){let current=new URL(url);for(let hop=0;hop<4;hop++){if(current.protocol!=='https:'||!['www.pib.gov.in','pib.gov.in'].includes(current.hostname))throw Error('Unapproved feed redirect');const r=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'IndiaNewsProject/1.0 (attributed official headline index)','Accept':'application/rss+xml,application/xml,text/html'}});if([301,302,303,307,308].includes(r.status)){current=new URL(r.headers.get('location'),current);continue;}if(!r.ok)throw Error('HTTP '+r.status);const reader=r.body.getReader(),decoder=new TextDecoder();let text='',bytes=0;while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>limit){await reader.cancel();throw Error('Response too large');}text+=decoder.decode(part.value,{stream:true});}return text+decoder.decode();}throw Error('Too many redirects');}
async function collectDaily(){
 const now=new Date();const day=indiaDate(now);await mkdir(folder,{recursive:true});
 const sources=await json(new URL('./feed-sources.json',import.meta.url),[]);const parser=new Parser();const candidates=[],feeds=[];
 for(const source of sources.filter(x=>x.enabled)){
  try{const xml=await get(source.url);if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported XML declaration');const feed=await parser.parseString(xml);let accepted=0;const failures=[];const pending=feed.items.slice(0,25);for(let i=0;i<pending.length;i+=4){await Promise.all(pending.slice(i,i+4).map(async item=>{let canonical;try{canonical=canonicalRelease(item.link||'');const html=await get(canonical.url);const $=load(html);const posted=$('.ReleaseDateSubHeaddateTime').text().replace(/\s+/g,' ').trim();const publishedDate=publisherDate(posted);if(!publishedDate){failures.push({id:canonical.key,url:canonical.url,status:'publication_date_unavailable'});return;}const title=load('<span>'+String(item.title||'')+'</span>').text().replace(/\s+/g,' ').trim();const language=(title.match(/\p{Script=Devanagari}/gu)?.length||0)>title.length*.3?'hi':'en';const record={id:canonical.key,title,url:canonical.url,publisher:source.publisher,language,publishedDate,publishedDateText:posted,collectedAt:now.toISOString(),sourceFeed:source.url,ministry:$('.MinistryNameSubhead').text().replace(/\s+/g,' ').trim().slice(0,250)};if(validItem(record)){candidates.push(record);accepted++;}else failures.push({id:canonical.key,url:canonical.url,status:'invalid_metadata'});}catch{if(canonical)failures.push({id:canonical.key,url:canonical.url,status:'retrieval_failed'});}}));}feeds.push({url:source.url,status:'ok',accepted,attempted:pending.length,excluded:pending.length-accepted,failures});}catch(error){feeds.push({url:source.url,status:error.message.split('\n')[0].slice(0,150),accepted:0});}
 }
 // Restore the publisher feed's order after bounded concurrent metadata checks.
 candidates.sort((a,b)=>b.publishedDate.localeCompare(a.publishedDate)||Number(b.id.slice(4))-Number(a.id.slice(4)));
 const existing=await json(join(folder,day+'.json'),{items:[]});const seen=new Set();for(const name of await readdir(folder)){if(/^20\d{2}-\d{2}-\d{2}\.json$/.test(name)&&name!==day+'.json'){const previous=await json(join(folder,name),{items:[]});for(const item of previous.items||[])if(validItem(item))seen.add(item.id);}}
 const items=selectDaily(candidates,existing.items||[],day,seen);const edition={version:1,date:day,collectedAt:now.toISOString(),target:dailyTarget,status:items.length===dailyTarget?'complete':items.length?'partial':'unavailable',items,feeds};
 if(!candidates.length){console.error(JSON.stringify({date:day,status:'unavailable',feeds}));process.exitCode=1;return;}
 await renderEdition(edition);
 const previousIndex=await json(join(folder,'coverage-index.json'),null);
 const index=buildStoryIndex(previousIndex,candidates,feeds,now);
 await save(join(folder,'coverage-index.json'),index);
 await save(join(folder,day+'.json'),edition);await save(join(folder,'latest.json'),edition);await save(join(folder,'health.json'),{date:day,checkedAt:now.toISOString(),status:edition.status,count:items.length,feeds});
 console.log(JSON.stringify({date:day,status:edition.status,count:items.length,feeds}));if(items.length<dailyTarget)console.log('::warning::Daily batch is below target; the next run checks for more eligible releases.');
}
