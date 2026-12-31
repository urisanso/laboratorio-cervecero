// Approximate conservation of extract in gravity-points × litres, before fermentation.
export function adjustGravity(volume:number,measured:number,target:number){
 if(![volume,measured,target].every(Number.isFinite)||volume<=0||volume>200||measured<=1||measured>1.15||target<=1||target>1.15)return null
 const extract=volume*(measured-1)*1000
 const targetVolume=extract/((target-1)*1000)
 return {extract,targetVolume,delta:targetVolume-volume}
}
