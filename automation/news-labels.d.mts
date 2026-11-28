export interface NewsLabelInput {publisher:string;url?:string;publisherGroup?:string;kind?:string;material?:'headline'|'text'|'retrieved-text'|'partial'|'video-metadata';framing?:'unreviewed'|'draft'}
export function newsLabelInfo(item:NewsLabelInput,now?:number,catalogue?:any[]):{leaning:string;official:boolean;reviewed:boolean;review:any;assessment:any;profilePath:string|null;publishers:1;material:string;framing:string};
export function renderNewsLabels(item:NewsLabelInput,lang?:string,base?:string,now?:number,sampleCatalogue?:any[]):string;

export function expireNewsLabels(root:ParentNode,lang?:string,base?:string,now?:number):number;

export function renderLeaningRange(leaning:string,lang?:string):string;

export interface NewsCoverage {counts:Record<string,number>;reportGroups?:Record<string,(NewsLabelInput & {title?:string;framing?:Record<string,string>})[]>;total:number;scope:string;eventId:string|null;articles:number;expiresAt:string|null}
export function newsCoverageInfo(item:NewsLabelInput,now?:number,catalogue?:any[],eventCatalogue?:any[]):NewsCoverage;
export function renderNewsCoverage(data:NewsCoverage,leaning:string,lang?:string):string;
