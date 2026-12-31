// Approximate conservation of extract in gravity-points × litres, before fermentation.
export function adjustGravity(volume:number,measured:number,target:number){
 if(![volume,measured,target].every(Number.isFinite)||volume<=0||volume>200||measured<=1||measured>1.15||target<=1||target>1.15)return null
 const extract=volume*(measured-1)*1000
 const targetVolume=extract/((target-1)*1000)
 return {extract,targetVolume,delta:targetVolume-volume}
}

// Points·litres per kilogram, from points per US gallon per pound (PPG).
export const ppgToMetric=(ppg:number)=>ppg*3.785411784/.45359237
export const SUCROSE_PPG=46
export const DEFAULT_DME_PPG=45
// Approximation for adding fermentables to retain the same wort volume.
// Dissolution changes volume slightly; remeasure SG and volume before pitching.
export function supplementGravity(volume:number,measured:number,target:number,ppg:number){
 const correction=adjustGravity(volume,measured,target)
 if(!correction||!Number.isFinite(ppg)||ppg<=0||ppg>46)return null
 const deficit=Math.max(0,volume*(target-measured)*1000)
 return {deficit,grams:deficit/ppgToMetric(ppg)*1000,share:deficit/(volume*(target-1)*1000)*100}
}
