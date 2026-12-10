// No identifiers, prompts, project names, URL parameters or free-text telemetry.
export const METRICS_KEY='sitekind:metrics:v1';
export const metricNames=['workspace_opened','project_started','showcase_opened','project_exported'];
export function readMetrics(storage){try{const v=JSON.parse(storage.getItem(METRICS_KEY)||'null');return {enabled:v?.enabled===true,share:v?.enabled===true&&v?.share===true,counts:Object.fromEntries(metricNames.map(k=>[k,Number.isSafeInteger(v?.counts?.[k])&&v.counts[k]>=0?Math.min(v.counts[k],1000000):0]))}}catch{return {enabled:false,share:false,counts:Object.fromEntries(metricNames.map(k=>[k,0]))}}}
export function setMetricsConsent(storage,enabled){try{const v=readMetrics(storage);storage.setItem(METRICS_KEY,JSON.stringify({enabled:enabled===true,share:enabled===true&&v.share,counts:enabled?v.counts:Object.fromEntries(metricNames.map(k=>[k,0]))}));return true}catch{return false}}
export function countMetric(storage,name){if(!metricNames.includes(name))return false;try{const v=readMetrics(storage);if(!v.enabled)return false;v.counts[name]=Math.min(1000000,v.counts[name]+1);storage.setItem(METRICS_KEY,JSON.stringify(v));return true}catch{return false}}
export function clearSitekindData(storage){try{for(const k of ['sitekind','sitekind:project-library:v1',METRICS_KEY])storage.removeItem(k);return true}catch{return false}}

export function setSharedMetrics(storage,enabled){try{const v=readMetrics(storage);if(enabled&&!v.enabled)return false;storage.setItem(METRICS_KEY,JSON.stringify({...v,share:enabled===true}));return true}catch{return false}}
/** @param {Storage} storage @param {string} name @param {typeof fetch} [fetcher] */
export async function recordUsage(storage,name,fetcher=fetch){if(!countMetric(storage,name)||!readMetrics(storage).share)return false;try{const r=await fetcher('/api/studio/metrics',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:name,consent:true})});return r.ok}catch{return false}}
