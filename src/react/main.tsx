import {lazy,StrictMode,Suspense,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './theme.css';
import './shell-palette.css';
import {initTheme} from './themePreference';

initTheme();

const StudioAdmin=lazy(()=>import('./views/StudioAdmin'));
const adminRoute=()=>window.location.hash==='#/admin';
function Entry(){
 const [admin,setAdmin]=useState(adminRoute);
 useEffect(()=>{const sync=()=>setAdmin(adminRoute());addEventListener('hashchange',sync);return()=>removeEventListener('hashchange',sync)},[]);
 return admin?<Suspense fallback={<main><p role="status">Loading private Studio…</p></main>}><StudioAdmin/></Suspense>:<App/>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Entry/></StrictMode>);
