import {isData,type Data} from './db'
export const branch='datos-cerveceros'
export const filePath='datos/lotes.json'
const base='https://api.github.com/repos/urisanso/laboratorio-cervecero/contents/'+filePath
export const cloudUrl='https://github.com/urisanso/laboratorio-cervecero/blob/'+branch+'/'+filePath
export type Remote={sha:string,data:Data}
const headers=(token?:string)=>({'Accept':'application/vnd.github+json',...(token?{'Authorization':'Bearer '+token}:{})})
export function encodeUtf8(s:string){const bytes=new TextEncoder().encode(s);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary)}
export function decodeUtf8(s:string){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),x=>x.charCodeAt(0)))}
async function response(r:Response){if(!r.ok){if(r.status===401||r.status===403)throw Error('GitHub rechazó el acceso. Revisá el token, su vencimiento y permisos Contents.');if(r.status===409||r.status===422)throw Error('Conflicto de versión. Consultá la copia remota antes de reintentar.');throw Error('GitHub respondió HTTP '+r.status)}return r.json()}
export async function readRemote():Promise<Remote>{const r=await fetch(base+'?ref='+branch,{headers:headers(),cache:'no-store'});const j=await response(r);if(typeof j.sha!=='string'||typeof j.content!=='string')throw Error('No se pudo leer el JSON remoto.');const data=JSON.parse(decodeUtf8(j.content));if(!isData(data))throw Error('La copia remota no tiene formato compatible.');return {sha:j.sha,data}}
export async function writeRemote(data:Data,sha:string,token:string):Promise<string>{if(!isData(data))throw Error('Los datos locales no son válidos.');if(!token.trim().startsWith('github_pat_'))throw Error('Usá un token de acceso fine-grained, no un token clásico.');const content=encodeUtf8(JSON.stringify(data,null,2));if(content.length>950000)throw Error('La copia superó el límite de esta sincronización; exportá JSON y revisá el tamaño.');const r=await fetch(base,{method:'PUT',headers:{...headers(token.trim()),'Content-Type':'application/json'},body:JSON.stringify({message:'Actualizar bitácora cervecera',content,sha,branch}),cache:'no-store'});const j=await response(r);if(typeof j.content?.sha!=='string')throw Error('GitHub no confirmó el guardado.');return j.content.sha}
