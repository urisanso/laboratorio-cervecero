import {useCallback,useEffect,useRef,useState} from 'react'
import {initial,isData,type Data} from './model'
export const privateOrigin='https://laboratorio-cervecero.urisansoni.workers.dev'
export const privateMode=window.location.origin===privateOrigin
type Remote={sha:string|null,data:Data|null}
type Status='loading'|'saved'|'pending'|'saving'|'offline'|'conflict'|'error'
class SyncError extends Error{constructor(public status:number,message:string){super(message)}}
async function call(method:'GET'|'PUT',body?:unknown){
 const r=await fetch('/api/data',{method,credentials:'same-origin',cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 const j=await r.json().catch(()=>({error:'Respuesta inesperada del servidor.'}))
 if(!r.ok)throw new SyncError(r.status,j.error||'No se pudo sincronizar.')
 return j
}
async function read():Promise<Remote>{const r=await call('GET');if(!(r.sha===null||typeof r.sha==='string')||!(r.data===null||isData(r.data))||(r.sha===null)!==(r.data===null))throw Error('La copia remota no es válida.');return r}
export function usePrivateSync(data:Data,setData:(d:Data)=>void,enabled:boolean){
 const [ready,setReady]=useState(false),[locked,setLocked]=useState(false),[status,setStatus]=useState<Status>('loading'),[message,setMessage]=useState(''),[sha,setSha]=useState<string|null>(null)
 const baseline=useRef(''),version=useRef<string|null>(null),latest=useRef(data),inFlight=useRef(false),blocked=useRef(false),initialized=useRef(false)
 latest.current=data
 const fail=useCallback((e:unknown)=>{
  blocked.current=true
  if(e instanceof SyncError&&e.status===401)setLocked(true)
  setStatus(e instanceof SyncError&&e.status===409?'conflict':navigator.onLine?'error':'offline')
  setMessage(e instanceof Error?e.message:'No se pudo conectar.')
 },[])
 const load=useCallback(async(force=false)=>{
  if(inFlight.current)return
  if(initialized.current&&!force&&JSON.stringify(latest.current)!==baseline.current)return
  inFlight.current=true;const before=JSON.stringify(latest.current)
  try{
   const r=await read()
   if(initialized.current&&JSON.stringify(latest.current)!==before){setStatus(blocked.current?'conflict':'pending');setMessage('Hubo cambios mientras se consultaba la copia; no se reemplazaron.');return}
   const next=r.data??initial;baseline.current=JSON.stringify(next);version.current=r.sha;setSha(r.sha);initialized.current=true;blocked.current=false;setLocked(false);setData(next);setReady(true);setStatus('saved');setMessage(r.sha?'Copia privada sincronizada.':'Repositorio privado listo. Se creará el JSON al guardar.')
  }catch(e){fail(e)}finally{inFlight.current=false}
 },[setData,fail])
 const push=useCallback(async()=>{
  if(!initialized.current||inFlight.current||!isData(latest.current))return
  if(!navigator.onLine){setStatus('offline');setMessage('Sin conexión. Los cambios siguen en esta sesión; no cierres la aplicación sin exportarlos.');return}
  inFlight.current=true;blocked.current=false;setStatus('saving');setMessage('')
  const snapshot=latest.current,encoded=JSON.stringify(snapshot)
  try{
   const r=await call('PUT',{sha:version.current,data:snapshot})
   if(typeof r.sha!=='string')throw Error('El servidor no confirmó el guardado.')
   version.current=r.sha;baseline.current=encoded;setSha(r.sha);setStatus(JSON.stringify(latest.current)===encoded?'saved':'pending');setMessage('Guardado en el repositorio privado.')
  }catch(e){fail(e)}finally{inFlight.current=false}
 },[fail])
 useEffect(()=>{if(enabled)void load()},[enabled,load])
 useEffect(()=>{
  if(!enabled||!ready||inFlight.current||blocked.current)return
  if(JSON.stringify(data)===baseline.current||!isData(data))return
  setStatus('pending')
  const timer=setTimeout(()=>void push(),1500)
  return()=>clearTimeout(timer)
 },[enabled,ready,data,status,push])
 useEffect(()=>{
  if(!enabled||!ready)return
  const refresh=()=>{if(!blocked.current&&!inFlight.current&&JSON.stringify(latest.current)===baseline.current&&navigator.onLine)void load()}
  const online=()=>{if(JSON.stringify(latest.current)!==baseline.current){if(status!=='conflict')void push()}else void load()}
  const offline=()=>{if(JSON.stringify(latest.current)!==baseline.current){setStatus('offline');setMessage('Sin conexión. Exportá antes de cerrar.')}}
  const warn=(e:BeforeUnloadEvent)=>{if(JSON.stringify(latest.current)!==baseline.current){e.preventDefault();e.returnValue=''}}
  const id=setInterval(refresh,30000);window.addEventListener('focus',refresh);window.addEventListener('online',online);window.addEventListener('offline',offline);window.addEventListener('beforeunload',warn)
  return()=>{clearInterval(id);window.removeEventListener('focus',refresh);window.removeEventListener('online',online);window.removeEventListener('offline',offline);window.removeEventListener('beforeunload',warn)}
 },[enabled,ready,load,push,status])
 const dirty=ready&&JSON.stringify(data)!==baseline.current
 return {ready,locked,status,message,sha,dirty,reload:()=>load(true),push}
}
export type SyncState=ReturnType<typeof usePrivateSync>
