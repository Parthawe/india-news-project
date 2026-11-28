export const SAVED_REPORTS_KEY='uin-saved-reports-v1';
export const SAVED_REPORTS_LIMIT=100;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function cleanSavedReport(input,now=Date.now()){
 if(!input||!/^report-[a-f0-9]{24}$/.test(input.id||'')||typeof input.title!=='string'||!input.title.trim()||input.title.length>600||typeof input.publisher!=='string'||!input.publisher.trim()||input.publisher.length>200||!/^[-a-z0-9]{1,80}$/.test(input.publisherGroup||'')||!/^[a-z]{2,3}(?:-[a-z]{2,3})?$/.test(input.language||'')||!Number.isFinite(Date.parse(input.publishedAt))||Date.parse(input.publishedAt)>now+60000)return null;
 try{const url=new URL(input.url);if(url.protocol!=='https:'||url.username||url.password||url.href.length>2048)return null;return{id:input.id,title:input.title.trim(),url:url.href,publisher:input.publisher.trim(),publisherGroup:input.publisherGroup,language:input.language,publishedAt:new Date(input.publishedAt).toISOString(),kind:input.kind==='official'?'official':'reporting',savedAt:Number.isFinite(Date.parse(input.savedAt))&&Date.parse(input.savedAt)<=now?new Date(input.savedAt).toISOString():new Date(now).toISOString()};}catch{return null;}
}
export function cleanSavedReports(input,now=Date.now()){
 const rows=input?.version===1&&Array.isArray(input.reports)?input.reports:[],seen=new Set(),out=[];
 for(const raw of rows){const a=cleanSavedReport(raw,now);if(!a||seen.has(a.id)||seen.has(a.url))continue;seen.add(a.id);seen.add(a.url);out.push(a);if(out.length===SAVED_REPORTS_LIMIT)break;}return out;
}
export function isSavedReport(reports,item){return reports.some(a=>a.id===item.id||a.url===item.url);}
export function toggleSavedReport(reports,input,now=Date.now()){
 const a=cleanSavedReport(input,now);if(!a)return{reports,reason:'invalid'};
 if(isSavedReport(reports,a))return{reports:reports.filter(x=>x.id!==a.id&&x.url!==a.url),reason:null};
 if(reports.length>=SAVED_REPORTS_LIMIT)return{reports,reason:'limit'};
 return{reports:[{...a,savedAt:new Date(now).toISOString()},...reports],reason:null};
}
export function saveReportButton(item,lang='en'){
 const a=cleanSavedReport(item);if(!a)return'';const label=lang==='hi'?'लेख सहेजें':'Save article';
 return `<button type="button" class="save-report" data-save-report="${esc(JSON.stringify(a))}" aria-pressed="false" disabled><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 3h10v14l-5-3-5 3z"/></svg><span>${label}</span></button>`;
}
