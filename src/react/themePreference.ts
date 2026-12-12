export type SiteTheme = 'light' | 'dark';
const KEY = 'sitekind-color-mode';
const event = 'sitekind:theme';
let choice: SiteTheme | null = null;
let animationTimer: number | undefined;
function systemTheme(): SiteTheme {
 return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function applyTheme(mode: SiteTheme, fade=false) {
 const html = document.documentElement;
 if (fade && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  html.dataset.themeAnimating = 'true';
  window.clearTimeout(animationTimer);
  animationTimer = window.setTimeout(() => delete html.dataset.themeAnimating, 250);
 }
 html.dataset.siteTheme = mode;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',mode==='dark'?'#17182a':'#f5f4fc');
 window.dispatchEvent(new Event(event));
}
export function initTheme() {
 try {
  const saved = window.localStorage.getItem(KEY);
  choice = saved === 'dark' || saved === 'light' ? saved : null;
 } catch { /* storage can be blocked */ }
 applyTheme(choice ?? systemTheme());
 window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',(e)=>{
  if (choice===null) applyTheme(e.matches?'dark':'light');
 });
 window.addEventListener('storage',e=>{
  if(e.key!==KEY && e.key!==null)return;
  choice=e.newValue==='dark'||e.newValue==='light'?e.newValue:null;
  applyTheme(choice??systemTheme());
 });
}
export function getTheme(): SiteTheme {
 return document.documentElement.dataset.siteTheme === 'dark' ? 'dark' : 'light';
}
export function subscribeTheme(listener: ()=>void) {
 window.addEventListener(event,listener);
 return ()=>window.removeEventListener(event,listener);
}
export function setTheme(mode: SiteTheme) {
 choice = mode;
 try {window.localStorage.setItem(KEY, mode);} catch { /* session preference still works */ }
 applyTheme(mode,true);
}
