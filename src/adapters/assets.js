// Provider metadata is not a license guarantee.
const safe=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const text=v=>typeof v==='string'?v.trim().slice(0,2000):'';
const codes=new Set(['pexels','cc0','pdm','by','by-sa','by-nc','by-nc-sa','by-nd','by-nc-nd']);
export function normalizeAsset(x,kind){if(!x||!['image','audio'].includes(kind)||x.mature===true)return null;const id=text(x.id),url=safe(x.url),sourceUrl=safe(x.foreign_landing_url),license=text(x.license).toLowerCase(),licenseUrl=safe(x.license_url);if(!id||!url||!sourceUrl||!codes.has(license)||!licenseUrl)return null;return {id:kind+':'+id,kind,title:text(x.title)||'Untitled asset',creator:text(x.creator),provider:text(x.source)||text(x.provider)||'Openverse',url,sourceUrl,thumbnail:safe(x.thumbnail),license,licenseVersion:text(x.license_version),licenseUrl,attribution:text(x.attribution),retrievedAt:new Date().toISOString()}}
export function assetQuery(d){return [d.offer,d.industry==='Other'?d.industryOther:d.industry].map(text).filter(Boolean).join(' ').slice(0,120)}
export function searchURL({kind,query,filter='commercial',page=1}){if(!['image','audio'].includes(kind))throw Error('Unsupported media type');const q=text(query).slice(0,120);if(!q)throw Error('Enter a search term');const url=new URL('https://api.openverse.org/v1/'+(kind==='image'?'images':'audio')+'/');url.search=new URLSearchParams({q,page_size:'12',page:String(Math.max(1,Math.min(20,Number(page)||1))),mature:'false',...(filter==='commercial'?{license:'cc0,pdm,by,by-sa'}:filter==='public'?{license:'cc0,pdm'}:{})}).toString();return url.href}
/** @param {{kind:string,query:string,filter?:string,page?:number}} options
 * @param {{fetcher?:typeof fetch,signal?:AbortSignal}} [request]
 */
export async function searchAssets(options,{fetcher=fetch,signal}={}){const response=await fetcher(searchURL(options),{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(response.status===429)throw Error('Search quota reached. Try again later or open the provider directly.');if(!response.ok)throw Error('Asset provider unavailable. Try again or use the source links.');const json=await response.json();if(!Array.isArray(json.results))throw Error('Unexpected provider response');const assets=json.results.map(x=>normalizeAsset(x,options.kind)).filter(x=>x&&(options.filter==='all'||(options.filter==='public'?['cc0','pdm']:['cc0','pdm','by','by-sa']).includes(x.license)));return {assets,hasMore:Number(json.page_count)>Number(options.page||1)&&Number(options.page||1)<20}}
export function sanitizeSavedAssets(items){if(!Array.isArray(items))return [];return items.slice(0,100).flatMap(a=>{if(!a||!['image','audio','video'].includes(a.kind)||!text(a.id)||!safe(a.url)||!safe(a.sourceUrl)||!safe(a.licenseUrl)||!codes.has(a.license))return [];return [{id:text(a.id),kind:a.kind,title:text(a.title),creator:text(a.creator),provider:text(a.provider),url:safe(a.url),sourceUrl:safe(a.sourceUrl),thumbnail:safe(a.thumbnail),license:a.license,licenseVersion:text(a.licenseVersion),licenseUrl:safe(a.licenseUrl),attribution:text(a.attribution),retrievedAt:text(a.retrievedAt),page:text(a.page),alt:text(a.alt),reviewed:a.reviewed===true}]})}
export function assetManifest(d){return {notice:'Verify original source, license, attribution, modifications and other rights before publication. Selection is not clearance.',assets:sanitizeSavedAssets(d.savedAssets)}}

const strip=v=>text(v).replace(/<[^>]*>/g,'').trim();
export function normalizeCommons(page,kind){
 const i=page?.imageinfo?.[0],m=i?.extmetadata||{},url=safe(i?.url),sourceUrl=safe(i?.descriptionurl),licenseUrl=safe(m.LicenseUrl?.value);
 const code=String(m.LicenseShortName?.value||'').toLowerCase().replace(/^cc\s+/,'').replace(/\s+\d.*$/,'').trim();
 const license=code==='public domain'?'pdm':code;
 if(!i||!url||!sourceUrl||!licenseUrl||!codes.has(license)||license==='pexels'||!String(i.mime||'').startsWith(kind+'/'))return null;
 return {id:'commons:'+page.pageid,kind,title:text(page.title).replace(/^File:/,''),creator:strip(m.Artist?.value),provider:'Wikimedia Commons',url,sourceUrl,thumbnail:safe(i.thumburl),license,licenseVersion:'',licenseUrl,attribution:strip(m.Attribution?.value),retrievedAt:new Date().toISOString()}
}
export async function searchOtherAssets(provider,kind,query,filter,page,signal){
 if(provider==='Wikimedia Commons'){
 const u=new URL('https://commons.wikimedia.org/w/api.php');u.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:query+' filetype:'+(kind==='image'?'bitmap':kind),gsrnamespace:'6',gsrlimit:'12',gsroffset:String((page-1)*12),prop:'imageinfo',iiprop:'url|mime|extmetadata',iiurlwidth:'400',format:'json',origin:'*'});
 const r=await fetch(u,{signal,credentials:'omit'});if(r.status===429)throw Error('Commons search limit reached. Try again later.');if(!r.ok)throw Error('Commons HTTP '+r.status);const j=await r.json();if(j.error)throw Error('Commons query failed');const assets=Object.values(j.query?.pages||{}).map(p=>normalizeCommons(p,kind)).filter(x=>x&&(filter==='all'||(filter==='public'?['cc0','pdm']:['cc0','pdm','by','by-sa']).includes(x.license)));return {assets,hasMore:!!j.continue&&page<20}
 }
 if(provider==='Pexels'){if(filter==='public')throw Error('Pexels uses its own license, not public domain. Change the license filter.');const u='/api/stock?'+new URLSearchParams({kind,query,page:String(page)});const r=await fetch(u,{signal});if(!r.ok){let j;try{j=await r.json()}catch{}throw Error(j?.error||'Pexels requires the configured local gateway.')}return r.json()}
 throw Error('Unsupported provider');
}
