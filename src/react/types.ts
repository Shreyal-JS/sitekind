export type Page = 'Home'|'About'|'Products / Services'|'Contact'|'FAQ'|'Gallery'|'Blog';
export type Block = [string,string,string];
export interface ProjectData {name?:string; description?:string; industry:string; pages:Page[]; tone:string; goal:string; visitorRole?:string; offer?:string; audience?:string; location?:string; contact?:string; proof?:string; approach?:string; access?:string; style?:string; aiTarget?:string; aiTargetOther?:string; aiStack?:string; selectedFeatures?:string[]; hireMode?:string; complexity?:string; customNeed?:string; wireEdits?:Record<string,Block[]>; logoColors?:string[]; [key:string]:unknown}
export interface Project {data:ProjectData;kit:Record<string,string>;stage:number;active:string}
export interface Design {style:string;alternative:string;reason:string;palette:string[];buttonText:string;typography:string;layout:string;motion:string;density:string;notes:string}
export interface Estimate {mode:string;chosen:[string,number][];dependencies:string[];subtotal:number;upper:number;unpriced:boolean;custom:string}
export type View='Overview'|'Content'|'Design'|'Structure'|'Media'|'Scope'|'Handover'|'Studio'|'Research';

export interface ContentPlan {page:string;body:string;seo:{title:string;description:string;keywords:string};missing:{key:string;label:string}[];topics:string[];media:string;cta:string}
