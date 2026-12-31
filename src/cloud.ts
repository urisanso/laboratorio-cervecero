import {isData,type Data} from './db'
export const branch='datos-cerveceros'
export const filePath='datos/lotes.json'
const api='https://api.github.com'
const base=api+'/repos/urisanso/laboratorio-cervecero/contents/'+filePath
export const cloudUrl='https://github.com/urisanso/laboratorio-cervecero/blob/'+branch+'/'+filePath
export type Remote={sha:string,data:Data}
const headers=(token?:string)=>({'Accept':'application/vnd.github+json',...(token?{'Authorization':'Bearer '+token}:{})})
export function encodeUtf8(s:string){const bytes=new TextEncoder().encode(s);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary)}
export function decodeUtf8(s:string){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),x=>x.charCodeAt(0)))}
function checkedToken(token:string){const t=token.trim();if(!/^github_pat_[A-Za-z0-9_]+$/.test(t))throw Error('Usá un token fine-grained completo, sin espacios internos ni comillas.');return t}
async function response(r:Response,operation:string,token?:string){
 if(r.ok)return r.json()
 let detail=''
 try{const j=await r.json();if(typeof j.message==='string')detail=j.message}catch{}
 // Never surface credentials, even if an API error echoes them.
 if(token)detail=detail.split(token).join('[oculto]')
 detail=detail.replace(/github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9_]+/g,'[oculto]').slice(0,350)
 let hint='Revisá la respuesta de GitHub.'
 if(r.status===401)hint='Credencial inválida, vencida o revocada. Verificá que hayas pegado el token completo.'
 if(r.status===403)hint=r.headers.get('x-ratelimit-remaining')==='0'||r.headers.has('retry-after')||/rate limit/i.test(detail)?'Límite de solicitudes. Esperá antes de volver a intentar.':'Acceso denegado: revisá el permiso Contents: Read and write, el repositorio seleccionado y las restricciones de GitHub.'
 if(r.status===404)hint='Archivo, rama o recurso inaccesible; revisá el acceso al repositorio.'
 if(r.status===409)hint='Conflicto de versión. Consultá la copia remota antes de reintentar.'
 if(r.status===422)hint='GitHub rechazó la validación de los datos de escritura. Consultá la copia remota antes de reintentar.'
 if(r.status===429)hint='Límite de solicitudes. Esperá antes de reintentar.'
 throw Error(operation+' · HTTP '+r.status+(detail?' · '+detail:'')+'. '+hint)
}
export async function checkToken(token:string):Promise<string>{
 const t=checkedToken(token)
 const user=await response(await fetch(api+'/user',{headers:headers(t),cache:'no-store'}),'Autenticación',t)
 if(typeof user.login!=='string'||user.login.toLowerCase()!=='urisanso')throw Error('El token pertenece a otra cuenta. Se requiere la cuenta urisanso.')
 await response(await fetch(base+'?ref='+branch,{headers:headers(t),cache:'no-store'}),'Lectura autenticada',t)
 return 'Token válido para urisanso y lectura autenticada exitosa. No se modificó ningún dato. Falta comprobar el permiso de escritura mediante Guardar en GitHub.'
}
export async function readRemote():Promise<Remote>{const r=await fetch(base+'?ref='+branch,{headers:headers(),cache:'no-store'});const j=await response(r,'Lectura pública');if(typeof j.sha!=='string'||typeof j.content!=='string')throw Error('No se pudo leer el JSON remoto.');const data=JSON.parse(decodeUtf8(j.content));if(!isData(data))throw Error('La copia remota no tiene formato compatible.');return {sha:j.sha,data}}
export async function writeRemote(data:Data,sha:string,token:string):Promise<string>{if(!isData(data))throw Error('Los datos locales no son válidos.');const t=checkedToken(token);const content=encodeUtf8(JSON.stringify(data,null,2));if(content.length>950000)throw Error('La copia superó el límite de esta sincronización; exportá JSON y revisá el tamaño.');const r=await fetch(base,{method:'PUT',headers:{...headers(t),'Content-Type':'application/json'},body:JSON.stringify({message:'Actualizar bitácora cervecera',content,sha,branch}),cache:'no-store'});const j=await response(r,'Escritura',t);if(typeof j.content?.sha!=='string')throw Error('GitHub no confirmó el guardado.');return j.content.sha}
