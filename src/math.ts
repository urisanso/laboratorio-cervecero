export const round=(v:number,d=2)=>Number(v.toFixed(d))
export const og=(kg:number,p:number,e:number,v:number)=>1+kg*p*e/100/v/1000
export const abv=(a:number,b:number)=>(a-b)*131.25
export const attenuation=(a:number,b:number)=>(a-b)/(a-1)*100
export const strike=(m:number,g:number,w:number,k:number)=>m+0.41*k/w*(m-g)
export const efficiency=(sg:number,v:number,k:number,p:number)=>(sg-1)*1000*v/(k*p)*100
export const utilization=(sg:number,t:number)=>1.65*Math.pow(0.000125,sg-1)*(1-Math.exp(-0.04*t))/4.15
export const ibu=(g:number,aa:number,sg:number,t:number,v:number)=>g*aa/100*utilization(sg,t)*1000/v
export const residual=(c:number)=>{const f=c*1.8+32;return 3.0378-0.050062*f+0.00026555*f*f}
export const sugar=(v:number,c:number,t:number)=>3.82*v*Math.max(0,c-residual(t))
const hydroFactor=(c:number)=>{const f=c*1.8+32;return 1.00130346-0.000134722124*f+0.00000204052596*f*f-0.00000000232820948*f*f*f}
export const corrected=(sg:number,t:number,cal:number)=>sg*hydroFactor(t)/hydroFactor(cal)
export type Recipe={litres:number,eff:number,aa:number,evap:number,absorb:number,kettle:number,fermentLoss:number,grainTemp:number,mash:number,og:number,atten:number,co2:number}
export const defaults:Recipe={litres:5,eff:72,aa:6,evap:1.5,absorb:0.77,kettle:.3,fermentLoss:.7,grainTemp:22,mash:66,og:1.047,atten:79,co2:2.4}
export function plan(r:Recipe){
 const ferment=r.litres+r.fermentLoss, post=ferment+r.kettle, pre=post+r.evap
 const grain=(r.og-1)*1000*post/(300*r.eff/100), water=pre+grain*r.absorb
 const preSG=1+(r.og-1)*post/pre, avgSG=(preSG+r.og)/2
 const bitter=7*post/6*6/r.aa, aroma=3*post/6*6/r.aa
 const fg=1+(r.og-1)*(1-r.atten/100)
 return {ferment,post,pre,grain,water,preSG,avgSG,bitter,aroma,fg,abv:abv(r.og,fg),ibu:ibu(bitter,r.aa,avgSG,60,post)+ibu(aroma,r.aa,avgSG,10,post),strike:strike(r.mash,r.grainTemp,water,grain),yeast:ferment*.7,sugar:sugar(r.litres,r.co2,20)}
}
