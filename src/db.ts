import {openDB} from 'idb'
import {defaults,type Recipe} from './math'
import {validCost,validTools,type CostRecord,type ToolCost} from './costs'
import {validEvaluation,type Evaluation} from './diagnosis'
export type Reading={id:string,date:string,sg:number,temp:number}
export type Lot={id:string,name:string,date:string,recipe:Recipe,done:number[],checks:string[],fields:Record<string,string>,readings:Reading[],notes:string,timers:Record<string,number>,status:'active'|'finished',cost?:CostRecord,evaluation?:Evaluation}
export type Data={version:1,recipe:Recipe,shopping:string[],prices:Record<string,number>,lots:Lot[],active:string,tools?:ToolCost[],costDraft?:CostRecord}
export const initial:Data={version:1,recipe:defaults,shopping:[],prices:{},lots:[],active:''}
const db=openDB('laboratorio-cervecero',1,{upgrade(db){db.createObjectStore('state')}})
export async function load():Promise<Data>{return (await (await db).get('state','main'))??initial}
export async function save(d:Data){await (await db).put('state',d,'main')}
export function makeLot(recipe:Recipe,name:string):Lot{return {id:crypto.randomUUID(),name,date:new Date().toISOString(),recipe:{...recipe},done:[],checks:[],fields:{},readings:[],notes:'',timers:{},status:'active'}}
export function validRecipe(r:any):r is Recipe{return !!r&&Object.keys(defaults).every(k=>typeof r[k]==='number'&&Number.isFinite(r[k]))&&r.litres>=1&&r.litres<=50&&r.eff>=30&&r.eff<=95&&r.aa>=1&&r.aa<=20&&r.evap>=0&&r.absorb>=0&&r.kettle>=0&&r.fermentLoss>=0&&r.grainTemp>=0&&r.grainTemp<=40&&r.mash>=62&&r.mash<=70&&r.og>=1.03&&r.og<=1.08&&r.atten>=60&&r.atten<=90&&r.co2>=1.8&&r.co2<=2.5}
const strings=(x:any)=>Array.isArray(x)&&x.every(v=>typeof v==='string')
const record=(x:any,fn:(v:any)=>boolean)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.values(x).every(fn)
export function isData(x:any):x is Data{return x?.version===1&&validRecipe(x.recipe)&&strings(x.shopping)&&record(x.prices,v=>typeof v==='number'&&Number.isFinite(v)&&v>=0)&&(!('tools' in x)||validTools(x.tools))&&(!('costDraft' in x)||validCost(x.costDraft))&&typeof x.active==='string'&&Array.isArray(x.lots)&&x.lots.every((l:any)=>typeof l.id==='string'&&typeof l.name==='string'&&typeof l.date==='string'&&validRecipe(l.recipe)&&Array.isArray(l.done)&&l.done.every((v:any)=>Number.isInteger(v)&&v>=0&&v<=15)&&strings(l.checks)&&record(l.fields,v=>typeof v==='string')&&record(l.timers,v=>typeof v==='number'&&Number.isFinite(v))&&(!('cost' in l)||validCost(l.cost))&&(!('evaluation' in l)||validEvaluation(l.evaluation))&&typeof l.notes==='string'&&['active','finished'].includes(l.status)&&Array.isArray(l.readings)&&l.readings.every((r:any)=>typeof r.id==='string'&&typeof r.date==='string'&&Number.isFinite(Date.parse(r.date))&&Number.isFinite(r.sg)&&r.sg>=.98&&r.sg<=1.15&&Number.isFinite(r.temp)))}
