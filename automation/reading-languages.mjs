/** Reading choices, not claims of separately reviewed translated editions. */
export const readingLanguages=[
 ['en','English','English','native'],['hi','Hindi','हिन्दी','native'],['bn','Bengali','বাংলা','google'],['mr','Marathi','मराठी','google'],['te','Telugu','తెలుగు','google'],['ta','Tamil','தமிழ்','google'],['gu','Gujarati','ગુજરાતી','google'],['ur','Urdu','اردو','google'],['kn','Kannada','ಕನ್ನಡ','google'],['or','Odia','ଓଡ଼ିଆ','google'],['ml','Malayalam','മലയാളം','google'],
 ['pa','Punjabi','ਪੰਜਾਬੀ','google'],['as','Assamese','অসমীয়া','google'],['ne','Nepali','नेपाली','google'],['gom','Konkani','कोंकणी','google'],['sa','Sanskrit','संस्कृतम्','google'],['mai','Maithili','मैथिली','google'],['doi','Dogri','डोगरी','google'],['ks','Kashmiri','کٲشُر','unavailable'],['sd','Sindhi','سنڌي','google'],['mni-Mtei','Manipuri','ꯃꯤꯇꯩꯂꯣꯟ','google'],['brx','Bodo','बड़ो','unavailable'],['sat','Santali','Santali','google']
].map(([code,name,nativeName,provider])=>({code,name,nativeName,provider}));
export const preferenceKey='unfiltered-india-reading-language-v1';
export const publicRoot='https://parthawe.github.io/india-news-project';
export function readingLanguage(code){return readingLanguages.find(l=>l.code===code)||null;}
export function publicReadingPath(value){
 if(typeof value!=='string'||value.length>1000||!value.startsWith('/')||value.startsWith('//')||/[\\%\u0000-\u0020]/.test(value.split(/[?#]/)[0]))return null;
 const path=value.split(/[?#]/)[0].replace(/^\/india-news-project(?=\/)/,'').replace(/\/+$/,'');
 if(!/^\/(en|hi)(?:\/(?:magazine(?:\/[a-z0-9-]+(?:\/email)?)?|latest|comparisons|year-in-review|research|archive|method|privacy|terms|coverage-desk|illustrations|design-system|brand|coverage-gaps|blindspots|sources(?:\/[a-z0-9-]+)?|stories\/[a-z0-9-]+|compare\/[a-z0-9-]+|editions\/[a-z0-9-]+))?$/.test(path))return null;
 return path+'/';
}
export function readingDestination(code,value,base=''){
 const lang=readingLanguage(code);if(!lang||lang.provider==='unavailable')return null;const path=publicReadingPath(value)||'/en/';
 if(lang.provider==='native')return{href:(base==='/india-news-project'?base:'')+path.replace(/^\/(en|hi)(?=\/)/,'/'+code),external:false};
 const url=new URL('https://translate.google.com/translate');url.searchParams.set('sl','auto');url.searchParams.set('tl',code);url.searchParams.set('u',publicRoot+path);return{href:url.href,external:true};
}
export function parseReadingPreference(value){try{const p=JSON.parse(value);return p?.version===1&&readingLanguage(p.language)&&readingLanguage(p.language).provider!=='unavailable'?p.language:null;}catch{return null;}}
