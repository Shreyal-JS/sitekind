import test from 'node:test';
import assert from 'node:assert/strict';
import {contrast,designPlan,designMarkdown} from '../src/engines/design.js';
import {colorsFromPixels} from '../src/engines/logo-colors.js';
import {loadProject,saveProject} from '../src/core/storage.js';
const project={name:'Golden Comb Collective',industry:'Agriculture',goal:'Generate enquiries',tone:'Friendly and casual',pages:['Home'],logoColors:['#f3d04e','#572e0b','#ffae0e','#163854']};

test('derived light and dark colors satisfy role-pair contrast from bright, dark and malformed logo inputs',()=>{
 for(const logoColors of [[],['#fffecc'],['#000000','#ffffff'],['#f3d04e','#572e0b','#ffae0e','#163854'],['not color', '#777777']]){
  const plan=designPlan({...project,logoColors});
  for(const theme of Object.values(plan.themes)){
   for(const surface of [theme.background,theme.surface]){
    assert.ok(contrast(theme.text,surface)>=7);
    assert.ok(contrast(theme.muted,surface)>=4.5);
    assert.ok(contrast(theme.focus,surface)>=4.5);
    assert.ok(contrast(theme.border,surface)>=3);
   }
   assert.ok(contrast(theme.onPrimary,theme.primary)>=4.5);
   assert.ok(contrast(theme.onAccent,theme.accent)>=4.5);
  }
  assert.equal(plan.palette[0],plan.themes.light.primary);
  assert.equal(plan.buttonText,plan.themes.light.onPrimary);
  assert.notEqual(plan.themes.light.surface,plan.themes.dark.surface);
 }
 const plan=designPlan(project);
 assert.equal(plan.typePair.heading,'Georgia');
 assert.notEqual(plan.themes.light.background,designPlan({...project,logoColors:[]}).themes.light.background);
 assert.notEqual(plan.themes.light.primary,designPlan({...project,paletteVariant:true}).themes.light.primary);
 const brief=designMarkdown(project);
 assert.match(brief,/"dark":/);assert.match(brief,/"onPrimary":/);assert.match(brief,/Georgia/);
});

function bitmap(width,height,f) {
 return Uint8ClampedArray.from(Array.from({length:width*height},(_,i)=>f(i%width,Math.floor(i/width))).flat());
}
test('background flood fill drops an opaque paper edge but retains edge-disconnected mark colors',()=>{
 const w=12,h=12, paper=[235,211,180,255], blue=[24,65,136,255], copper=[175,76,35,255];
 const pixels=bitmap(w,h,(x,y)=>x>=2&&x<10&&y>=3&&y<9?(x<7?blue:copper):paper);
 assert.deepEqual(colorsFromPixels(pixels,w,h),['#184188','#af4c23']);
});
test('transparent white logo marks are preserved and storage round-trips detected colors',()=>{
 assert.deepEqual(colorsFromPixels(bitmap(8,8,(x,y)=>x>=2&&x<6&&y>=2&&y<6?[255,255,255,255]:[0,0,0,0]),8,8),['#ffffff']);
 const map=new Map(),store={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)};
 saveProject(store,{stage:3,active:'Home',kit:{Home:'Brand copy'},data:{...project,description:'Honey supplier'}});
 assert.deepEqual(loadProject(store).data.logoColors,project.logoColors);
});

test('generated palette harmonies differ and maintain readable project roles without a logo',()=>{
 const common={...project,paletteSeed:'#007f91',logoColors:[]};
 const near=designPlan({...common,paletteHarmony:'Nearby shades'});
 const three=designPlan({...common,paletteHarmony:'Three-color'});
 assert.notEqual(near.themes.light.accent,three.themes.light.accent);
 for(const theme of Object.values(three.themes)){
  assert.ok(contrast(theme.text,theme.background)>=7);
  assert.ok(contrast(theme.onPrimary,theme.primary)>=4.5);
  assert.ok(contrast(theme.onAccent,theme.accent)>=4.5);
 }
 assert.deepEqual(designPlan({...common,paletteSeed:'invalid'}).themes,designPlan({...common,paletteSeed:''}).themes);
});
