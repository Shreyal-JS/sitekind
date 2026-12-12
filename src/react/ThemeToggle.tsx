import {useSyncExternalStore} from 'react';
import {getTheme,setTheme,subscribeTheme} from './themePreference';

export default function ThemeToggle() {
 const dark=useSyncExternalStore(subscribeTheme,getTheme)==='dark';
 return <button type="button" className="quiet appearance-toggle" aria-label="Dark mode" aria-pressed={dark} onClick={()=>setTheme(dark?'light':'dark')}><span className="appearance-toggle-icon" aria-hidden="true">{dark?<svg viewBox="0 0 24 24" fill="none"><path d="M20 15a8 8 0 1 1-10.9-10.9A6 6 0 0 0 20 15Z"/></svg>:<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>}</span><span>{dark?'Dark':'Light'}</span></button>;
}
