const color = (value, fallback) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = parts => '#' + parts.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v,i) => v + (rgb(b)[i] - v) * t));
const luminance = h => rgb(h).map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((sum,v,i) => sum + v*[.2126,.7152,.0722][i],0);
export function contrast(a,b) {
 const x = luminance(a), y = luminance(b);
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const ink = bg => contrast(bg,'#000000') >= contrast(bg,'#ffffff') ? '#000000' : '#ffffff';
function readable(fg,bg,minimum=4.5) {
 if (contrast(fg,bg) >= minimum) return fg;
 const endpoint = ink(bg);
 for (let n=1;n<101;n++) {
  const adjusted = mix(fg,endpoint,n/100);
  if (contrast(adjusted,bg) >= minimum) return adjusted;
 }
 return endpoint;
}
const span = c => { const r=rgb(c);return Math.max(...r)-Math.min(...r); };
const companion = (primary, fallback) => {
 const [r,g,b]=rgb(primary);
 return span(primary)<27?fallback:hex([255-r,255-g,255-b]);
};
export function semanticThemes(base, logoColors=[], flip=false) {
 const colors = Array.isArray(logoColors) ? logoColors.map(c=>color(c,'')).filter(Boolean).slice(0,4) : [];
 let brand=colors[0] || base[0], accent=colors[1] || (colors.length?companion(brand,base[1]):base[1]);
 if (flip) [brand,accent]=[accent,brand];
 const support=colors[2]||brand, outline=colors[3]||accent;
 const lightBg=colors.length?mix('#ffffff',support,.07):base[2];
 const lightSurface=colors.length?mix('#ffffff',support,.025):base[3];
 const darkBg=mix('#121417',support,.08), darkSurface=mix('#20242a',support,.1);
 function theme(background,surface,dark) {
  const textSeed=dark ? mix('#ffffff',brand,.14) : mix(base[4],brand,.16);
  const text=readable(textSeed,background,7), primary=readable(brand,surface,3.2);
  const tintedAccent=readable(accent,surface,3.2);
  // In either mode, tint to a single readable role across both background and surface.
  function onBoth(seed,min) {
   const endpoint = dark ? '#ffffff' : '#000000';
   for(let n=0;n<=100;n++){
    const c=mix(seed,endpoint,n/100);
    if(contrast(c,background)>=min && contrast(c,surface)>=min)return c;
   }
   return endpoint;
  }
  return {primary,onPrimary:ink(primary),accent:tintedAccent,onAccent:ink(tintedAccent),background,surface,text:onBoth(text,7),muted:onBoth(textSeed,4.7),border:onBoth(outline,3.2),focus:onBoth(brand,4.7)};
 }
 return {light:theme(lightBg,lightSurface,false),dark:theme(darkBg,darkSurface,true)};
}
const system = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const georgia = 'Georgia, Cambria, serif';
const editorial = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
const monospace = '"Courier New", Courier, monospace';
export function typePair(style) {
 const map={
  Editorial:['Palatino',editorial,'System sans-serif',system],
  Organic:['Georgia',georgia,'System sans-serif',system],
  Immersive:['Georgia',georgia,'System sans-serif',system],
  'Swiss design':['System sans-serif',system,'System sans-serif',system],
  'Neo-brutalism':['System sans-serif',system,'Courier New',monospace],
  Skeuomorphism:['Palatino',editorial,'System sans-serif',system],
 };
 const [heading,headingStack,body,bodyStack]=map[style]||['System sans-serif',system,'System sans-serif',system];
 return {heading,headingStack,body,bodyStack};
}
