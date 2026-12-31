import {useState} from 'react'
import type {Data,Lot} from './db'
import {defaultCost,defaultTools,cost,validCost,type CostRecord,type ToolCost} from './costs'
import {emptyEvaluation,faults,type Evaluation} from './diagnosis'
import {plan} from './math'
import {cloudUrl,readRemote,writeRemote,checkToken,type Remote} from './cloud'
const money=(n:number)=>Number.isFinite(n)?n.toLocaleString('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:2}):'—'
const num=(v:number,d=2)=>Number.isFinite(v)?v.toLocaleString('es-AR',{maximumFractionDigits:d}):'—'
const positive=(v:string,min=0)=>Math.max(min,Number(v)||0)
function Section({title,children,sub}:{title:string,children:React.ReactNode,sub?:string}){return <section className="panel"><div className="panelhead"><h2>{title}</h2>{sub&&<p>{sub}</p>}</div>{children}</section>}
function NumberBox({label,value,onChange,min=0,step=.01}:{label:string,value:number,onChange:(n:number)=>void,min?:number,step?:number}){return <label className="field">{label}<input type="number" min={min} step={step} value={value} onChange={e=>onChange(positive(e.target.value,min))}/></label>}
export function CostView({data,change,active}:{data:Data,change:(fn:(d:Data)=>Data)=>void,active?:Lot}){
 const [mode,setMode]=useState<'draft'|'lot'>(active?'lot':'draft')
 const isLot=mode==='lot'&&!!active
 const recipe=isLot?active!.recipe:data.recipe
 const tools=data.tools??defaultTools
 const init=()=>({...defaultCost(recipe),tools:tools.map(t=>({...t}))})
 const record=(isLot?active?.cost:data.costDraft)??init()
 const update=(fn:(r:CostRecord)=>CostRecord)=>change(d=>{
 const selected=d.lots.find(l=>l.id===active?.id)
 const from=(isLot?selected?.cost:d.costDraft)??{...defaultCost(isLot?selected!.recipe:d.recipe),tools:(d.tools??defaultTools).map(t=>({...t}))}
 const v={...fn(from),updated:new Date().toISOString()}
 return isLot?{...d,lots:d.lots.map(l=>l.id===active?.id?{...l,cost:v}:l)}:{...d,costDraft:v}
 })
 const updateTools=(fn:(t:ToolCost[])=>ToolCost[])=>change(d=>({...d,tools:fn(d.tools??defaultTools)}))
 const p=cost(record)
 const actual=Number(active?.fields['Volumen envasado (L)']?.replace(',','.'))
 return <><h1>Costos y amortización</h1><p className="lead">Calculá cuánto cuesta producir un lote y cada litro, incluyendo el desgaste de herramientas.</p>
 <Section title="Inversión en herramientas" sub="Cada herramienta tiene su vida útil en lotes. No cargues el kit entero y sus herramientas de nuevo. Separá los consumibles incluidos del costo amortizable.">
 {tools.map(t=><div className="costrow" key={t.id}><label className="field">Herramienta<input value={t.name} onChange={e=>updateTools(x=>x.map(y=>y.id===t.id?{...y,name:e.target.value}:y))}/></label><NumberBox label="Costo de compra ARS" value={t.price} onChange={v=>updateTools(x=>x.map(y=>y.id===t.id?{...y,price:v}:y))}/><NumberBox label="Vida útil (lotes)" min={1} step={1} value={t.life} onChange={v=>updateTools(x=>x.map(y=>y.id===t.id?{...y,life:Math.max(1,Math.round(v))}:y))}/><div className="costresult"><span>Por lote</span><strong>{money(t.price/t.life)}</strong><button className="textbtn danger" onClick={()=>updateTools(x=>x.filter(y=>y.id!==t.id))}>Quitar</button></div></div>)}
 <button className="outline" onClick={()=>updateTools(x=>[...x,{id:crypto.randomUUID(),name:'Herramienta nueva',price:0,life:30}])}>+ Agregar herramienta</button>
 <div className="values"><div><span>Inversión reutilizable</span><strong>{money(tools.reduce((a,t)=>a+t.price,0))}</strong></div><div><span>Amortización estimada para próximos lotes</span><strong>{money(tools.reduce((a,t)=>a+t.price/t.life,0))}</strong></div></div>
 <div className="formula plainformula">Amortización por lote = Σ (costo de herramienta ÷ vida útil en lotes)</div><p className="muted">Es una asignación de costo lineal, no un gasto nuevo de efectivo. No presupone que la herramienta realmente dure esa cantidad. Un kit puede cargarse como conjunto o separado en herramientas, nunca ambos.</p></Section>
 <Section title="Costo del lote" sub="Moneda ARS. Las cantidades empiezan con la receta, luego podés ingresar consumos reales. Los precios quedan en cero hasta que cargues los de tu compra.">
 <div className="toolbar"><button className={mode==='draft'?'':'outline'} onClick={()=>setMode('draft')}>Presupuesto</button><button disabled={!active} className={isLot?'':'outline'} onClick={()=>setMode('lot')}>Lote: {active?.name??'sin seleccionar'}</button><button className="outline" onClick={()=>{if(confirm('¿Reiniciar cantidades y precios de este presupuesto o lote?'))update(()=>init())}}>Recalcular desde receta</button><button className="outline" onClick={()=>update(r=>({...r,tools:tools.map(t=>({...t}))}))}>Aplicar amortización actual</button></div>
 {record.materials.map(m=><div className="materialrow" key={m.id}><label className="field">Insumo<input value={m.name} onChange={e=>update(r=>({...r,materials:r.materials.map(x=>x.id===m.id?{...x,name:e.target.value}:x)}))}/></label><NumberBox label={'Usado ('+m.unit+')'} value={m.quantity} onChange={v=>update(r=>({...r,materials:r.materials.map(x=>x.id===m.id?{...x,quantity:v}:x)}))}/><NumberBox label={'Presentación ('+m.unit+')'} value={m.pack} min={.001} onChange={v=>update(r=>({...r,materials:r.materials.map(x=>x.id===m.id?{...x,pack:v}:x)}))}/><NumberBox label="Precio presentación ARS" value={m.price} onChange={v=>update(r=>({...r,materials:r.materials.map(x=>x.id===m.id?{...x,price:v}:x)}))}/><div className="costresult"><span>Costo usado</span><strong>{money(m.quantity/m.pack*m.price)}</strong><button className="textbtn danger" onClick={()=>update(r=>({...r,materials:r.materials.filter(x=>x.id!==m.id)}))}>Quitar</button></div></div>)}
 <button className="outline" onClick={()=>update(r=>({...r,materials:[...r.materials,{id:crypto.randomUUID(),name:'Insumo adicional',unit:'u',quantity:1,pack:1,price:0}]}))}>+ Agregar insumo</button>
 <div className="fields"><NumberBox label="Otros costos: gas, electricidad, hielo, etc. (ARS)" value={record.extras} onChange={v=>update(r=>({...r,extras:v}))}/><NumberBox label="Volumen final real (L)" min={.01} value={record.volume} onChange={v=>update(r=>({...r,volume:v}))}/></div>
 {isLot&&Number.isFinite(actual)&&actual>0&&<button className="outline" onClick={()=>update(r=>({...r,volume:actual}))}>Usar volumen envasado registrado ({num(actual)} L)</button>}
 <div className="values"><div><span>Insumos consumidos</span><strong>{money(p.materials)}</strong></div><div><span>Amortización aplicada</span><strong>{money(p.amort)}</strong></div><div><span>Otros costos</span><strong>{money(record.extras)}</strong></div><div><span>Costo completo del lote</span><strong>{money(p.total)}</strong></div></div>
 <div className="metrics"><div className="metric"><span>Por litro</span><strong>{money(p.perL)}</strong></div><div className="metric"><span>Por botella de 500 ml</span><strong>{money(p.perHalf)}</strong></div></div>
 <p className="muted">Costo de insumo = cantidad utilizada ÷ cantidad de presentación × precio. Si descartás el sobrante de un sobre, cargá la cantidad efectivamente consumida o perdida. Los lotes guardan su propia amortización y precios; no se modifican al cambiar la inversión general.</p>
 {record.materials.some(m=>m.quantity>0&&m.price===0)&&<div className="warn">Hay insumos sin precio cargado. El total es parcial.</div>}
 {!validCost(record)&&<div className="warn">Revisá cantidades y precios.</div>}
 </Section></>
}
const scores:[keyof Pick<Evaluation,'aroma'|'flavor'|'appearance'|'foam'|'carbonation'>,string][]=[['aroma','Aroma'],['flavor','Sabor'],['appearance','Aspecto y color'],['foam','Espuma'],['carbonation','Carbonatación']]
export function DiagnosisView({active,update}:{active?:Lot,update:(fn:(l:Lot)=>Lot)=>void}){
 const [draft,setDraft]=useState<Evaluation>(emptyEvaluation)
 const ev=active?.evaluation??(active?emptyEvaluation:draft)
 const change=(fn:(e:Evaluation)=>Evaluation)=>active?update(l=>({...l,evaluation:fn(l.evaluation??emptyEvaluation)})):setDraft(fn)
 const p=active?plan(active.recipe):null,ogActual=Number(active?.fields.OG?.replace(',','.')),fgActual=Number(active?.fields.FG?.replace(',','.'))
 const temp=active?.readings.map(r=>r.temp)??[]
 const entries=p&&active?[{label:'Densidad inicial',actual:ogActual,target:active.recipe.og,tolerance:.003,format:(n:number)=>n.toFixed(3)},{label:'Densidad final',actual:fgActual,target:p.fg,tolerance:.003,format:(n:number)=>n.toFixed(3)}]:[]
 return <><h1>Diagnóstico y evaluación</h1><p className="lead">Reconocé síntomas, buscá posibles causas y registrá qué mejorar o repetir en cada elaboración.</p><Section title={active?active.name:'Evaluación de ejemplo'} sub={active?'Guardado automático en el lote seleccionado.':'Seleccioná un lote en Mis lotes para guardar estas respuestas.'}>
 <div className="fields">{scores.map(([k,label])=><label key={k} className="field">{label}<select value={ev[k]} onChange={e=>change(v=>({...v,[k]:Number(e.target.value)}))}><option value={0}>Sin evaluar</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}/5 · {['','Deficiente','Por mejorar','Aceptable','Bueno','Excelente'][n]}</option>)}</select></label>)}</div>
 <label className="field">Aciertos — qué repetir<textarea value={ev.successes} onChange={e=>change(v=>({...v,successes:e.target.value}))}/></label><label className="field">Mejoras para el próximo lote<textarea value={ev.improvements} onChange={e=>change(v=>({...v,improvements:e.target.value}))}/></label>
 {active&&<div className="values">{entries.map(e=><div key={e.label}><span>{e.label} · objetivo {e.format(e.target)}</span><strong>{Number.isFinite(e.actual)&&e.actual>0?e.format(e.actual)+(Math.abs(e.actual-e.target)<=e.tolerance?' · dentro de ±0,003':' · revisar diferencia'):'Sin medir'}</strong></div>)}<div><span>Temperatura observada (objetivo 18–20 °C)</span><strong>{temp.length?num(Math.min(...temp),1)+'–'+num(Math.max(...temp),1)+' °C':'Sin registrar'}</strong></div></div>}
 </Section><Section title="Identificar defectos" sub="Marcá los síntomas observados. Son hipótesis de proceso; no identifican microorganismos ni garantizan que una cerveza sea segura.">
 <div className="faultgrid">{faults.map(f=><label className="faultchoice" key={f.id}><input type="checkbox" checked={ev.symptoms.includes(f.id)} onChange={e=>change(v=>({...v,symptoms:e.target.checked?[...v.symptoms,f.id]:v.symptoms.filter(x=>x!==f.id)}))}/><span>{f.name}</span></label>)}</div>
 {faults.filter(f=>ev.symptoms.includes(f.id)).map(f=><article key={f.id} className={'faultcard '+(f.id==='gush'?'warn':'')}><h3>{f.compound}</h3><p><b>Posibles causas:</b> {f.why}</p><p><b>Qué verificar:</b> {f.check}</p><p><b>Qué mejorar:</b> {f.next}</p></article>)}
 {!ev.symptoms.length&&<p className="muted">No seleccionaste síntomas. Si la cerveza cumple objetivos y las mediciones son coherentes, anotá los aciertos para reproducirlos.</p>}
 <p className="muted">Fuentes: <a href="https://www.bjcp.org/exam-certification/program/studying/beer-exam-study-guide/troubleshooting/" target="_blank" rel="noreferrer">BJCP, Beer Characteristics</a> · <a href="https://homebrewersassociation.org/how-to-brew/the-beer-off-flavor-series-diacetyl/" target="_blank" rel="noreferrer">AHA, serie de defectos</a>.</p></Section></>
}
export function CloudView({data,change}:{data:Data,change:(fn:(d:Data)=>Data)=>void}){
 const [token,setToken]=useState(''),[remote,setRemote]=useState<Remote|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[err,setErr]=useState(false)
 const execute=async(fn:()=>Promise<void>)=>{setBusy(true);setMessage('');setErr(false);try{await fn()}catch(e){setErr(true);setMessage(e instanceof Error?e.message:'No se pudo conectar a GitHub.')}finally{setBusy(false)}}
 return <><h1>Sincronización con GitHub</h1><p className="lead">Tus registros siguen guardándose automáticamente en este dispositivo. Podés enviar o recuperar una copia JSON completa en el mismo repositorio.</p><Section title="Copia pública de datos" sub="Rama datos-cerveceros · datos/lotes.json · independiente de la publicación de la aplicación.">
 <div className="warn"><b>Atención:</b> cualquier persona puede leer este JSON y sus versiones anteriores. No escribas información personal, contraseñas ni secretos en los lotes. Solo se enviará cuando pulses Guardar en GitHub.</div>
 <a href={cloudUrl} target="_blank" rel="noreferrer">Ver archivo JSON en GitHub ↗</a>
 <div className="values"><div><span>Lotes de este dispositivo</span><strong>{data.lots.length}</strong></div><div><span>Lotes en GitHub</span><strong>{remote?remote.data.lots.length:'Sin consultar'}</strong></div><div><span>Versión remota consultada</span><strong>{remote?remote.sha.slice(0,12):'—'}</strong></div></div>
 <div className="actions"><button disabled={busy} onClick={()=>execute(async()=>{const r=await readRemote();setRemote(r);setMessage('Copia remota consultada. No se modificaron tus registros locales.')})}>Consultar copia remota</button><button className="outline" disabled={busy||!remote} onClick={()=>{if(remote&&confirm('¿Reemplazar todos los registros locales por la copia de GitHub? Exportá antes los datos que quieras conservar.')){change(()=>remote.data);setMessage('Copia remota cargada y guardada localmente.')}}}>Cargar copia remota</button></div>
 <h3>Guardar desde este dispositivo</h3><p className="muted">Diagnóstico de conexión v2: comprobá el token sin escribir datos y consultá el código HTTP si GitHub rechaza una operación.</p><p>Generá una credencial fine-grained de GitHub, con acceso únicamente a laboratorio-cervecero y permiso Contents: Read and write. Elegí una expiración corta. No agregues permisos de Workflows. Se necesita una credencial en cada sesión de escritura.</p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Crear token fine-grained en GitHub ↗</a>
 <label className="field">Token (solo memoria temporal; no se exporta ni queda guardado)<input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={token} onChange={e=>setToken(e.target.value)} placeholder="github_pat_…"/></label>
 <div className="actions"><button className="outline" disabled={busy||!token.trim()} onClick={()=>execute(async()=>{setMessage(await checkToken(token))})}>Comprobar token</button><button disabled={busy||!remote||!token.trim()} onClick={()=>{if(!remote||!confirm('¿Publicar una copia completa de tus registros locales, reemplazando la versión consultada de GitHub? Los datos serán públicos.'))return;void execute(async()=>{const sha=await writeRemote(data,remote.sha,token);setRemote({sha,data});setToken('');setMessage('Copia guardada en GitHub. El token fue eliminado de esta sesión.')})}}>Guardar en GitHub</button><button className="outline" onClick={()=>setToken('')}>Borrar token</button></div>
 {message&&<div role="status" className={err?'warn':'notice'}>{message}</div>}
 <p className="muted">La escritura usa el SHA de la copia consultada: si otro dispositivo la modificó desde entonces, GitHub rechazará el cambio. No hay mezcla automática; consultá y exportá antes de reemplazar. El token de acceso tiene autoridad sobre los contenidos de este repositorio, no solo este archivo: no lo compartas. GitHub conserva su historial público.</p>
 </Section></>
}
