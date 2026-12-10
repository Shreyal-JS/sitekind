export type Page = string;
export type Block = [string,string,string];
export interface ProjectData {name?:string; description?:string; industry:string; pages:Page[]; tone:string; goal:string; visitorRole?:string; offer?:string; audience?:string; location?:string; contact?:string; proof?:string; approach?:string; access?:string; style?:string; aiTarget?:string; aiTargetOther?:string; aiStack?:string; selectedFeatures?:string[]; hireMode?:string; complexity?:string; customNeed?:string; wireEdits?:Record<string,Block[]>; logoColors?:string[]; savedAssets?:SavedAsset[];generatedAssets?:GeneratedAsset[]; pageStructure?:Record<string,PageNode>; [key:string]:unknown}
export interface Project {data:ProjectData;kit:Record<string,string>;stage:number;active:string}
export interface Design {style:string;alternative:string;reason:string;palette:string[];buttonText:string;typography:string;layout:string;motion:string;density:string;notes:string}
export interface Estimate {mode:string;chosen:[string,number][];dependencies:string[];subtotal:number;upper:number;unpriced:boolean;custom:string}
export type View='Overview'|'Content'|'Design'|'Structure'|'Media'|'Scope'|'Handover'|'Studio'|'Research';

export interface ContentPlan {page:string;body:string;seo:{title:string;description:string;keywords:string};missing:{key:string;label:string}[];topics:string[];media:string;cta:string}

export interface FeatureRecommendation {name:string;priority:string;reason:string;evidence:string;source:string;question:string;cost:number;selected:boolean}
export interface FeaturePlan {recommendations:FeatureRecommendation[];feasibility:{architecture:string;warnings:string[];recurring:{category:string;basis:string}[];assumptions:string[];selected:string[];unknown:string[];budget:number|null;scope:Estimate};customRequirement:string}

export interface Asset {id:string;kind:'image'|'audio'|'video';title:string;creator:string;provider:string;creatorUrl?:string;url:string;sourceUrl:string;thumbnail:string;license:string;licenseVersion:string;licenseUrl:string;attribution:string;retrievedAt:string;tracking?:string}
export interface SavedAsset extends Asset {page:string;section?:string;alt:string;reviewed:boolean}

export interface PageNode {parent:string;slug:string;nav:'Primary'|'Footer'|'Hidden';purpose:string}
export interface SitemapReport {pages:(PageNode & {name:string;path:string})[];warnings:string[];primary:string[];footer:string[]}

export interface GeneratedAsset {id:string;title:string;mime:string;page:string;section:string;createdAt:string}
