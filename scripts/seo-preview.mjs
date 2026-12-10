import {publicPages} from './public-pages.mjs';
// Generates review artifacts only. Never edits dist, public or a deployment target.
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export function makeSeoPreview(input){const u=new URL(input);if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!u.hostname.includes('.')||u.hostname==='localhost')throw Error('Enter the final HTTPS origin only');const origin=u.origin;return {sitemap:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicPages.map(p=>'<url><loc>'+origin+p.path+'</loc></url>').join('')+'</urlset>\n',robots:'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n',canonical:origin+'/',canonicals:Object.fromEntries(publicPages.map(p=>[p.path,origin+p.path]))}}
// Hash routes are intentionally excluded; no private or user-generated URL is indexable.
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const result=makeSeoPreview(process.argv[2]);await mkdir('.sitekind-private/seo-preview',{recursive:true});
 await writeFile('.sitekind-private/seo-preview/sitemap.xml',result.sitemap);await writeFile('.sitekind-private/seo-preview/robots.txt',result.robots);await writeFile('.sitekind-private/seo-preview/canonical.txt',result.canonical+'\n');await writeFile('.sitekind-private/seo-preview/canonicals.json',JSON.stringify(result.canonicals,null,2));console.log('Review-only SEO files created outside public/dist. No deployment or indexing change.')
}
