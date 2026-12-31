import {useState} from 'react'
import katex from 'katex'
import {guideDetails,guideRefs} from './guideDetails'
import {plan,type Recipe} from './math'
import {adjustGravity} from './gravity'
const f=(n:number,d=2)=>n.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d})
export function GuideExplanation({stage}:{stage:number}){
 const d=guideDetails[stage]
 return <section className="guide-explanation"><h3>Qué estás haciendo y por qué</h3>{d.why.map(t=><p key={t}>{t}</p>)}</section>
}
export function GuideControls({stage,recipe}:{stage:number,recipe:Recipe}){
 const d=guideDetails[stage]
 return <div className="guide-controls">
 <section className="guide-check"><h3>Cómo saber si salió bien</h3><ul>{d.checks.map(t=><li key={t}>{t}</li>)}</ul></section>
 <section className="guide-fix"><h3>Si algo no da como esperabas</h3><ul>{d.fixes.map(t=><li key={t}>{t}</li>)}</ul></section>
 {[4,5,8].includes(stage)&&<GravityHelper key={stage} stage={stage} recipe={recipe}/>}
 <p className="guide-refs">Para profundizar: {d.refs.map((r,i)=><span key={r}>{i>0?' · ':''}<a href={guideRefs[r][1]} target="_blank" rel="noreferrer">{guideRefs[r][0]} ↗</a></span>)}</p>
 </div>
}
function GravityHelper({stage,recipe}:{stage:number,recipe:Recipe}){
 const p=plan(recipe),defaultTarget=stage===4?p.preSG:recipe.og,defaultVolume=stage===4?p.pre:stage===5?p.post:p.ferment
 const [v,setV]=useState(String(+defaultVolume.toFixed(2))),[actual,setActual]=useState(defaultTarget.toFixed(3)),[target,setTarget]=useState(defaultTarget.toFixed(3))
 const result=adjustGravity(v.trim()?Number(v):NaN,actual.trim()?Number(actual):NaN,target.trim()?Number(target):NaN)
 const math=katex.renderToString('V_{objetivo}\\approx V_{medido}\\frac{SG_{medida}-1}{SG_{objetivo}-1}',{displayMode:true,throwOnError:false})
 return <section className="gravity-helper"><h3>Corregir densidad del mosto</h3><p>Introducí el volumen real y ambas densidades. Usá lecturas corregidas a la temperatura de calibración y volúmenes equivalentes en frío. Los valores iniciales son los objetivos de la receta, no mediciones.</p>
 <div className="fields">{[[ 'Volumen medido (L)',v,setV,'0.01','0.01','200'],['Densidad medida (SG)',actual,setActual,'0.001','1.001','1.150'],['Densidad objetivo (SG)',target,setTarget,'0.001','1.001','1.150']].map(([label,value,setter,step,min,max])=><label className="field" key={String(label)}>{String(label)}<input type="number" inputMode="decimal" value={String(value)} step={String(step)} min={String(min)} max={String(max)} onChange={e=>(setter as (s:string)=>void)(e.target.value)}/></label>)}</div>
 <div className="formula" dangerouslySetInnerHTML={{__html:math}}/>
 {result?<div className="gravity-answer" aria-live="polite"><strong>{Math.abs(result.delta)<.005?'Sin ajuste de volumen':result.delta>0?'Agregar aproximadamente '+f(result.delta)+' L de agua':'Evaporar aproximadamente '+f(-result.delta)+' L de agua'}</strong><p>Volumen resultante: <b>{f(result.targetVolume)} L</b> · Extracto estimado: {f(result.extract,1)} puntos·L.</p>{result.delta<-.005&&<p>{stage===4?'Concentrá antes de comenzar el reloj de lupulado.': 'Concentrar implica volver a hervir y enfriar antes de inocular, con cambios en amargor y volumen. Considerá aceptar la OG real.'}</p>}{result.delta>.005&&<p>{stage===4?'Añadí agua potable adecuada antes del hervor.':'Antes de inocular, usá agua potable previamente hervida y enfriada sanitariamente.'} Verificá la capacidad del equipo.</p>}</div>:<p className="warn" role="status">Completá un volumen positivo y densidades entre 1.001 y 1.150.</p>}
 <p className="muted">Aproximación por conservación de puntos de extracto. Para recuperar densidad y volumen cuando falta extracto, necesitás una fuente adicional de extracto calculada. No aplica después de inocular. Repetí la medición tras ajustar; no se modifican automáticamente tus registros ni receta.</p></section>
}
