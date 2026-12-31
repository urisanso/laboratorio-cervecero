import {guideDetails,guideRefs} from './guideDetails'
import {plan,type Recipe} from './math'

export function GuideExplanation({stage}:{stage:number}){
 const d=guideDetails[stage]
 return <section className="guide-explanation"><h3>Qué estás haciendo y por qué</h3>{d.why.map(t=><p key={t}>{t}</p>)}</section>
}
export function gravityGoal(stage:number,recipe:Recipe){
 const p=plan(recipe)
 if(stage===4)return {volume:p.pre,target:p.preSG,reason:'Es la concentración prevista antes del hervor. Con la evaporación planificada, el mosto debería alcanzar la OG objetivo sin perder más volumen del necesario.'}
 if(stage===5)return {volume:p.post,target:recipe.og,reason:'El agua evaporada concentra el extracto. Al terminar el hervor, esta densidad permite obtener el alcohol y el equilibrio previstos en la receta.'}
 if(stage===8)return {volume:p.ferment,target:recipe.og,reason:'El trasvase no debería alterar la concentración del mosto homogéneo: se pierde algo de volumen con los sedimentos, pero la OG debe ser equivalente a la poshervor. Esta es la referencia para estimar alcohol y fermentación.'}
 return null
}
export function GuideControls({stage,recipe,onGravity}:{stage:number,recipe:Recipe,onGravity:()=>void}){
 const d=guideDetails[stage],goal=gravityGoal(stage,recipe)
 return <div className="guide-controls">
 <section className="guide-check"><h3>Cómo saber si salió bien</h3><ul>{d.checks.map(t=><li key={t}>{t}</li>)}</ul>{goal&&<p><strong>Objetivo de tu receta: SG {goal.target.toFixed(3)} · {goal.volume.toFixed(2)} L en frío.</strong> {goal.reason}</p>}{[10,11].includes(stage)&&<p><strong>FG estimada: {plan(recipe).fg.toFixed(3)}.</strong> No es un valor obligatorio; debe ser estable y coherente con la fermentación. No uses la corrección del mosto para forzar esta densidad.</p>}</section>
 <section className="guide-fix"><h3>Si algo no da como esperabas</h3><ul>{d.fixes.map(t=><li key={t}>{t}</li>)}</ul>{goal&&<p><a href="#correccion-densidad" onClick={e=>{e.preventDefault();onGravity()}}>Ir a la calculadora de corrección de densidad →</a></p>}</section>
 <p className="guide-refs">Para profundizar: {d.refs.map((r,i)=><span key={r}>{i>0?' · ':''}<a href={guideRefs[r][1]} target="_blank" rel="noreferrer">{guideRefs[r][0]} ↗</a></span>)}</p>
 </div>
}
