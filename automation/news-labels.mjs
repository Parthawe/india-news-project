import{productCopy}from'./product-language.mjs';
import profiles from './profile-links.json' with{type:'json'};
import samples from './coverage-samples.json' with{type:'json'};
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=value=>String(value??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-IN');
const current=(a,publisher,now)=>a&&a.publishers?.some(p=>key(p)===key(publisher))&&Number.isFinite(Date.parse(a.reviewedAt))&&Number.isFinite(Date.parse(a.expiresAt))&&Date.parse(a.reviewedAt)<=now&&Date.parse(a.expiresAt)>=now&&now-Date.parse(a.reviewedAt)<=180*86400000;
export function newsLabelInfo(item,now=Date.now(),catalogue=profiles){
 const profile=catalogue.find(p=>(!item.publisherGroup||p.group===item.publisherGroup)&&p.publishers?.some(p=>key(p)===key(item.publisher)));
 const official=item.kind==='official'||profile?.group==='pib';const a=profile?.assessment,review=profile?.review;
 const reviewed=!official&&current(review,item.publisher,now)&&['ai_editorial','human_editorial'].includes(review.type)&&review.humanReviewed===(review.type==='human_editorial');
 const assessed=reviewed&&current(a,item.publisher,now)&&review.outcome===a.leaning&&['left','centre','right'].includes(a.leaning);
 const leaning=official?'official':assessed?a.leaning:reviewed&&review.outcome==='issue-dependent'?'issue-dependent':'unassessed';
 return{leaning,official,reviewed:!!reviewed,review:reviewed?review:null,assessment:assessed?a:null,profilePath:profile&&/^\/sources\/[a-z0-9-]+$/.test(profile.path)?profile.path:null,publishers:1,material:['text','retrieved-text','partial','video-metadata'].includes(item.material)?item.material:'headline',framing:item.framing==='draft'?'draft':'unreviewed'};
}
// Only exact, editor-approved event memberships may become a multi-publisher sample.
export function newsCoverageInfo(item,now=Date.now(),catalogue=profiles,eventCatalogue=samples){
 const event=item.kind==='official'?null:eventCatalogue.find(e=>e.review&&['ai_editorial','human_editorial'].includes(e.review.type)&&e.review.humanReviewed===(e.review.type==='human_editorial')&&Number.isFinite(Date.parse(e.review.reviewedAt))&&Date.parse(e.review.reviewedAt)<=now&&now-Date.parse(e.review.reviewedAt)<=30*86400000&&Date.parse(e.review.expiresAt)>=now&&/^[a-f0-9]{64}$/.test(e.review.evidenceHash)&&Array.isArray(e.urls)&&e.urls.includes(item.url)&&!e.excludedUrls?.includes(item.url)&&Array.isArray(e.comparison)&&e.comparison.length>1&&e.comparison.every(a=>e.urls.includes(a.url)&&!e.excludedUrls?.includes(a.url)&&a.publisher&&a.publisherGroup));
 const articles=event?event.comparison:[item],groups=new Map(),expiry=event?[event.review.expiresAt]:[];
 for(const a of articles){const d=newsLabelInfo(a,now,catalogue),group=a.publisherGroup||a.publisher;const values=groups.get(group)||new Set();values.add(d.leaning);groups.set(group,values);if(d.review)expiry.push(d.review.expiresAt);}
 const counts={left:0,centre:0,right:0,outside:0},reportGroups={left:[],centre:[],right:[],outside:[]};
 for(const values of groups.values()){const value=values.size===1?[...values][0]:null;counts[['left','centre','right'].includes(value)?value:'outside']++;}
 for(const a of articles){const values=groups.get(a.publisherGroup||a.publisher),value=values.size===1?[...values][0]:null;reportGroups[['left','centre','right'].includes(value)?value:'outside'].push({...a,leaning:newsLabelInfo(a,now,catalogue).leaning});}
 return{counts,reportGroups,total:groups.size,scope:event?'comparison':'single',eventId:event?.id||null,articles:articles.length,expiresAt:expiry.sort((a,b)=>Date.parse(a)-Date.parse(b))[0]||null};
}
export function renderNewsCoverage(data,leaning,lang='en',{compact=false}={}){
 const t=(en,hi)=>productCopy(en,hi,lang),names={left:t('Left','वाम'),centre:t('Centre','मध्य'),right:t('Right','दक्षिण'),outside:t('Outside L/C/R','वाम/मध्य/दक्षिण से बाहर')};
 const format=n=>new Intl.NumberFormat(lang==='hi'?'hi-IN':'en-IN',{maximumFractionDigits:1}).format(n),keys=Object.keys(names),max=Math.max(...keys.slice(0,3).map(k=>data.counts[k])),leaders=keys.slice(0,3).filter(k=>data.counts[k]===max);
 const single={left:t('Provisional Left','अस्थायी वाम'),centre:t('Provisional Centre','अस्थायी मध्य'),right:t('Provisional Right','अस्थायी दक्षिण'),unassessed:t('Assessment pending','आकलन बाकी'),'issue-dependent':t('Issue-dependent','विषय-निर्भर'),official:t('Official source','आधिकारिक स्रोत'),'reviewed-specialist':t('Reviewed · No broad political rating','समीक्षा पूरी · व्यापक राजनीतिक रेटिंग नहीं')};
 const caption=data.scope==='single'?`${['left','centre','right'].includes(leaning)?t('Source leaning: ','स्रोत का झुकाव: '):t('Source assessment: ','स्रोत आकलन: ')}${single[leaning]||single.unassessed} · ${t('1 captured publisher','1 संकलित प्रकाशक')}`:max&&leaders.length===1?`${format(100*max/data.total)}% ${names[leaders[0]]} · ${data.total} ${t('publishers','प्रकाशक')}`:`${t('Mixed / unassessed','मिश्रित / अनाकलित')} · ${data.total} ${t('publishers','प्रकाशक')}`;
 if(data.scope==='single')return `<span class="news-coverage news-source-category" data-news-coverage data-coverage-scope="single" data-category="${escape(leaning)}"><span class="news-source-dot ${escape(leaning)}" aria-hidden="true"></span><span class="news-coverage-copy"><strong>${escape(caption)}</strong></span></span>`;
 if(compact){
  const total=`${format(data.total)} ${t('publishers','प्रकाशक')}`;
  const summary=!max?`${total} · ${t('Ratings unavailable','रेटिंग उपलब्ध नहीं')}`:
    leaders.length===1?`${format(100*max/data.total)}% ${names[leaders[0]]} · ${total}`:
    `${total} · ${t('Mixed coverage','मिली-जुली कवरेज')}`;
  return `<span class="news-coverage" data-news-coverage data-coverage-scope="comparison" data-coverage-event="${escape(data.eventId)}">${coverageTrack(data,keys,names)}<span class="news-coverage-copy">${escape(summary)}</span></span>`;
 }
 return `<span class="news-coverage" data-news-coverage data-coverage-scope="${data.scope}"${data.eventId?` data-coverage-event="${escape(data.eventId)}"`:''}>${coverageTrack(data,keys,names)}<span class="news-coverage-copy"><strong>${escape(caption)}</strong>${data.scope==='comparison'?`<span class="news-coverage-percentages">${keys.slice(0,3).map(k=>`${names[k]} ${format(100*data.counts[k]/data.total)}%`).join(' · ')}${data.counts.outside?` · ${names.outside} ${format(100*data.counts.outside/data.total)}%`:''}</span><span>${data.counts.left+data.counts.centre+data.counts.right?t('Comparison sample · Provisional source assessments','तुलना का नमूना · अस्थायी स्रोत आकलन'):t('Comparison sample · No current ratings','तुलना का नमूना · वर्तमान आकलन नहीं')}</span>`:''}</span></span>`;
}

function coverageTrack(data,keys,names){
 return `<span class="news-coverage-track" role="img" aria-label="${escape(keys.map(k=>`${names[k]} ${data.counts[k]}/${data.total}`).join('; '))}">${keys.filter(k=>data.counts[k]).map(k=>`<span class="${k}" style="flex-basis:${100*data.counts[k]/data.total}%"></span>`).join('')}</span>`;
}

// Report links and source-group shares use the same exact-event membership.
export function renderCoverageReports(data,lang='en',headingLevel=4,base='',{now=Date.now(),renderReport}={}){
 if(data.scope!=='comparison')return '';
 const level=[3,4].includes(headingLevel)?headingLevel:4,hi=lang==='hi',t=(en,hindi)=>productCopy(en,hindi,lang),names={left:t('Left','वाम'),centre:t('Centre','मध्य'),right:t('Right','दक्षिण'),outside:t('Outside L/C/R','वाम/मध्य/दक्षिण से बाहर')};
 const root=/^\/[a-z0-9-]+$/.test(base)?base:'',language=hi?'hi':'en';
 const sourceBadge=a=>{const d=newsLabelInfo(a,now),labels={left:t('Left','वाम'),centre:t('Centre','मध्य'),right:t('Right','दक्षिण'),unassessed:d.reviewed?t('Reviewed · No broad political rating','समीक्षा पूरी · व्यापक राजनीतिक रेटिंग नहीं'):t('Assessment pending','आकलन बाकी'),'issue-dependent':t('Issue-dependent','विषय-निर्भर'),official:t('Official source','आधिकारिक स्रोत')};return `<p class="news-report-category">${t('Publisher category','प्रकाशक की श्रेणी')}: <strong>${d.assessment?t('Provisional ','अस्थायी '):''}${escape(labels[d.leaning]||labels.unassessed)}</strong></p>`;};
 const sourceLink=a=>{const profile=newsLabelInfo(a,now).profilePath;return profile?`<a class="news-perspective-source" data-comparison-source-evidence href="${root}/${language}${profile}#political-assessment">${escape(t('Why this source is labelled','इस स्रोत का लेबल क्यों है'))} · ${escape(a.publisher)}</a>`:'';};
 const percent=n=>new Intl.NumberFormat(hi?'hi-IN':'en-IN',{maximumFractionDigits:1}).format(data.total?100*n/data.total:0)+'%';
 return `<section class="news-perspectives" data-news-perspectives><h${level}>${t('Reporting by perspective','नज़रिए के अनुसार रिपोर्टिंग')}</h${level}><p>${t('Share of publisher groups in this reviewed story sample. Each group counts once; repeated reports do not increase its share.','इस समीक्षित घटना के नमूने में प्रकाशक समूहों का हिस्सा। हर समूह एक बार गिना जाता है; कई रिपोर्ट से उसका हिस्सा नहीं बढ़ता।')}</p>${Object.entries(names).filter(([k])=>k!=='outside'||data.counts.outside).map(([k,name])=>`<section class="news-perspective" data-perspective="${k}"><h${level+1}>${name} <span>${percent(data.counts[k])} · ${data.counts[k]}/${data.total} ${t('publisher groups','प्रकाशक समूह')}</span></h${level+1}>${data.reportGroups?.[k]?.length?`<ul>${data.reportGroups[k].map(a=>`<li><a href="${escape(a.url)}" target="_blank" rel="noreferrer"><strong>${escape(a.publisher)}</strong><span dir="auto">${escape(a.title||t('Open original report','मूल रिपोर्ट खोलें'))}</span></a>${sourceBadge(a)}${a.framing?.[lang]?`<p data-report-framing>${escape(a.framing[lang])}</p>`:''}${sourceLink(a)}${renderReport?.(a)??''}</li>`).join('')}</ul>`:`<p>${t('No report from this cohort in the reviewed sample. This does not mean it was not covered elsewhere.','इस समीक्षित नमूने में इस समूह की रिपोर्ट नहीं है। इसका अर्थ यह नहीं कि कहीं और कवरेज नहीं हुई।')}</p>`}</section>`).join('')}</section>`;
}

// An ordinal category range, never a numerical bias score or coverage percentage.
export function renderLeaningRange(leaning,lang='en'){
 const names=lang==='hi'?['वाम','मध्य','दक्षिण']:['Left','Centre','Right'];
 const keys=['left','centre','right'];
 return `<span class="news-labels-axis${keys.includes(leaning)?' has-range':''}" data-leaning-range="${keys.includes(leaning)?leaning:'none'}" aria-hidden="true">${keys.map((k,i)=>`<span class="${k}${leaning===k?' is-active':''}"><span>${names[i]}</span></span>`).join('')}</span>`;
}
export function renderNewsLabels(item,lang='en',base='',now=Date.now(),sampleCatalogue=samples){
 const d=newsLabelInfo(item,now),coverage=newsCoverageInfo(item,now,profiles,item.publisherOnly?[]:sampleCatalogue),t=(en,hi)=>productCopy(en,hi,lang),root=/^\/[a-z0-9-]+$/.test(base)?base:'',language=lang==='hi'?'hi':'en';
 const names={left:t('Left','वाम'),centre:t('Centre','मध्य'),right:t('Right','दक्षिण'),'issue-dependent':t('Issue-dependent','विषय-निर्भर'),unassessed:t('Assessment pending','आकलन बाकी'),official:t('Official source','आधिकारिक स्रोत')};
 if(d.reviewed&&d.leaning==='unassessed')names.unassessed=t('Reviewed · No broad political rating','समीक्षा पूरी · व्यापक राजनीतिक रेटिंग नहीं');
 const position=d.assessment?t('Provisional ','अस्थायी ')+names[d.leaning]:names[d.leaning];
 const materials={headline:t('Headline only','केवल शीर्षक'),text:t('Text examined','पाठ जाँचा'),'retrieved-text':t('Text retrieved','पाठ प्राप्त'),partial:t('Partial material','आंशिक सामग्री'),'video-metadata':t('Video metadata','वीडियो मेटाडेटा')};
 const review=d.review;const status=d.official?t('Official communication stays outside political cohorts.','आधिकारिक संचार राजनीतिक समूहों से बाहर है।'):review?`${t(review.humanReviewed?'Human editorial review':'AI editorial review; not human-reviewed',review.humanReviewed?'मानव संपादकीय समीक्षा':'एआई संपादकीय समीक्षा; मानव समीक्षा नहीं')} · v${review.version} · ${escape(review.reviewedAt.slice(0,10))}`:t('No current, edition-matched political assessment is available.','इस संस्करण के लिए वर्तमान राजनीतिक आकलन उपलब्ध नहीं है।');
 return `<div class="news-labels" data-news-labels data-source-leaning="${d.leaning}" data-publisher="${escape(item.publisher)}" data-label-publisher-only="${item.publisherOnly?'true':'false'}" data-label-url="${escape(item.url||'')}" data-label-kind="${d.official?'official':'reporting'}" data-label-material="${d.material}" data-label-framing="${d.framing}"${coverage.expiresAt?` data-assessment-expires="${escape(coverage.expiresAt)}"`:''}><details class="news-labels-detail"><summary>${renderNewsCoverage(coverage,d.reviewed&&d.leaning==='unassessed'?'reviewed-specialist':d.leaning,lang)}<svg class="news-labels-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></summary><div class="news-labels-evidence"><div class="news-labels-meta"><span>${materials[d.material]}</span><span>${t('1 captured publisher','1 संकलित प्रकाशक')}</span><span>${d.framing==='draft'?t('Framing: draft','प्रस्तुति: मसौदा'):t('Framing: unreviewed','प्रस्तुति: समीक्षा बाकी')}</span></div><p class="news-labels-caption">${t('Publisher leaning','प्रकाशक का झुकाव')} <strong>${position}</strong></p>${renderLeaningRange(d.leaning,lang)}${coverage.scope==='comparison'?`<p class="news-coverage-legend">${Object.keys(coverage.counts).map(k=>`${({left:t('Left','वाम'),centre:t('Centre','मध्य'),right:t('Right','दक्षिण'),outside:t('Outside L/C/R','वाम/मध्य/दक्षिण से बाहर')})[k]} ${coverage.counts[k]}/${coverage.total}`).join(' · ')}</p><p>${t('One count per publisher group in the approved comparison. This sample is not all coverage and does not establish a coverage gap.','स्वीकृत तुलना में हर प्रकाशक समूह एक बार गिना जाता है। यह नमूना पूरी कवरेज नहीं है और कवरेज में कमी साबित नहीं करता।')} <a href="${root}/${language}/coverage-gaps#${escape(coverage.eventId)}">${t('Inspect comparison sample','तुलना का नमूना देखें')}</a></p>`:''}<p>${status}</p><p>${t('The highlighted band shows the assessed category. No finer numerical position is assigned.','रंगीन पट्टी आकलित श्रेणी दिखाती है। इससे अधिक बारीक संख्यात्मक स्थान तय नहीं किया गया है।')}</p><p>${t('This labels the publisher, not this article’s framing or accuracy. One captured publisher is not the total coverage of this event.','यह प्रकाशक का लेबल है, इस लेख की प्रस्तुति या सटीकता का नहीं। एक संकलित प्रकाशक इस घटना की कुल कवरेज नहीं है।')}</p>${review&&!d.assessment&&!d.official?`<p>${t('The sample review is complete, without an eligible Left/Centre/Right rating.','नमूने की समीक्षा पूरी है; वाम/मध्य/दक्षिण की योग्य रेटिंग नहीं है।')}</p>`:''}${renderCoverageReports(coverage,lang,4,root)}${d.profilePath?`<a href="${root}/${language}${d.profilePath}#political-assessment">${t('Assessment evidence & ownership','आकलन के सबूत और स्वामित्व')}</a>`:`<a href="${root}/${language}/sources">${t('Source assessment register','स्रोत आकलन सूची')}</a>`}<a href="${root}/${language}/method">${t('How labels work','लेबल की विधि')}</a></div></details></div>`;
}

// Static snapshots cannot keep an expired rating visible until the next collection.
export function expireNewsLabels(root,lang='en',base='',now=Date.now()){
 let changed=0;
 for(const node of root.querySelectorAll('[data-news-labels][data-assessment-expires]')){
  if(Date.parse(node.dataset.assessmentExpires)>=now)continue;
  const item={publisherOnly:node.dataset.labelPublisherOnly==='true',publisher:node.dataset.publisher,url:node.dataset.labelUrl,kind:node.dataset.labelKind,material:node.dataset.labelMaterial,framing:node.dataset.labelFraming};
  const row=node.closest('[data-latest-record]');const newsroom=node.closest('[data-newsroom-link]');if(newsroom&&!newsLabelInfo(item,now).reviewed)newsroom.hidden=true;if(row){const info=newsLabelInfo(item,now);row.dataset.sourceLeaning=info.leaning;row.dataset.sourceReviewed=String(info.reviewed);}
  node.outerHTML=renderNewsLabels(item,lang,base,now);changed++;
 }
 if(changed)for(const latest of root.querySelectorAll('[data-latest-root]'))latest.dispatchEvent(new Event('input',{bubbles:true}));
 return changed;
}
