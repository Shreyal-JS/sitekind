import {pages} from './catalog.js';
export const KEY='sitekind';
export function defaults(){return {data:{industry:'Agriculture',pages:pages.slice(0,5),tone:'Warm and professional',goal:'Generate enquiries'},kit:{},stage:0,active:'Home'}}
export function loadProject(storage){const d=defaults();try{const x=JSON.parse(storage.getItem(KEY)||'null');if(!x||typeof x.data!=='object'||x.data===null)return d;return {data:{...d.data,...x.data,pages:Array.isArray(x.data.pages)?x.data.pages.filter(p=>pages.includes(p)):d.data.pages},kit:x.kit&&typeof x.kit==='object'&&!Array.isArray(x.kit)?x.kit:{},stage:Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=3?x.stage:0,active:typeof x.active==='string'?x.active:'Home'}}catch{return d}}
export function saveProject(storage,project){try{storage.setItem(KEY,JSON.stringify({...project,schemaVersion:1}));return true}catch{return false}}
