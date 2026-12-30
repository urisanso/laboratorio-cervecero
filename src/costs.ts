import {plan,type Recipe} from './math'
export type ToolCost={id:string,name:string,price:number,life:number}
export type MaterialCost={id:string,name:string,unit:string,quantity:number,pack:number,price:number}
export type CostRecord={tools:ToolCost[],materials:MaterialCost[],extras:number,volume:number,updated:string}
export const defaultTools:ToolCost[]=[{id:'kit',name:'Kit inicial Malt (solo parte reutilizable)',price:0,life:30},{id:'bag',name:'Bolsa BIAB (si se compra aparte)',price:0,life:30}]
export function defaultCost(r:Recipe):CostRecord{const p=plan(r);return {tools:defaultTools.map(t=>({...t})),materials:[
 {id:'malt',name:'Malta Pale Ale',unit:'kg',quantity:p.grain,pack:1,price:0},
 {id:'hops',name:'Cascade',unit:'g',quantity:p.bitter+p.aroma,pack:50,price:0},
 {id:'yeast',name:'US-05',unit:'g',quantity:p.yeast,pack:11.5,price:0},
 {id:'water',name:'Agua',unit:'L',quantity:p.water,pack:1,price:0},
 {id:'sugar',name:'Azúcar',unit:'g',quantity:p.sugar,pack:1000,price:0},
 {id:'caps',name:'Tapas corona',unit:'u',quantity:Math.ceil(r.litres/.5),pack:100,price:0},
 {id:'san',name:'Sanitizante',unit:'ml',quantity:0,pack:250,price:0}
 ],extras:0,volume:r.litres,updated:new Date().toISOString()}}
export const cost=(r:CostRecord)=>{const materials=r.materials.reduce((n,m)=>n+m.quantity/m.pack*m.price,0),amort=r.tools.reduce((n,t)=>n+t.price/t.life,0),total=materials+amort+r.extras;return {materials,amort,total,investment:r.tools.reduce((n,t)=>n+t.price,0),perL:total/r.volume,perHalf:total/r.volume*.5}}
const finite=(v:unknown,min=0):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min
export const validTools=(x:any):x is ToolCost[]=>Array.isArray(x)&&x.every(t=>typeof t?.id==='string'&&typeof t.name==='string'&&finite(t.price)&&finite(t.life,1)&&Number.isInteger(t.life))
export const validCost=(x:any):x is CostRecord=>!!x&&validTools(x.tools)&&Array.isArray(x.materials)&&x.materials.every((m:any)=>typeof m?.id==='string'&&typeof m.name==='string'&&typeof m.unit==='string'&&finite(m.quantity)&&finite(m.pack,.000001)&&finite(m.price))&&finite(x.extras)&&finite(x.volume,.000001)&&typeof x.updated==='string'
