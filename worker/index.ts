import {isData} from '../src/model'
type Env={GITHUB_CLIENT_ID:string,GITHUB_CLIENT_SECRET:string,GITHUB_DATA_TOKEN:string,SESSION_SECRET?:string,ASSETS:{fetch:(r:Request)=>Promise<Response>}}
const origin='https://laboratorio-cervecero.urisansoni.workers.dev'
const repo='https://api.github.com/repos/urisanso/laboratorio-cervecero-datos'
const callback=origin+'/auth/callback'
const ownerId=126684387
const te=new TextEncoder(),td=new TextDecoder()
const cookieName='__Host-brew_session',oauthCookie='__Host-brew_oauth'
const b64=(a:Uint8Array)=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const unb64=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const url64=(a:Uint8Array)=>b64(a).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
const fromUrl=(s:string)=>unb64(s.replace(/-/g,'+').replace(/_/g,'/'))
const random=()=>url64(crypto.getRandomValues(new Uint8Array(32)))
const unix=()=>Math.floor(Date.now()/1000)
function headers(extra?:HeadersInit){const h=new Headers(extra);h.set('Cache-Control','no-store');h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','no-referrer');h.set('X-Frame-Options','DENY');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");return h}
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:headers({'Content-Type':'application/json; charset=utf-8'})})}
function redirect(path:string,cookies:string[]=[]){const h=headers({Location:path});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h})}
function cookie(name:string,value:string,age:number){return name+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax'}
function getCookie(r:Request,name:string){return r.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)??''}
async function key(env:Env,kind:string){const master=await crypto.subtle.importKey('raw',te.encode(env.SESSION_SECRET||env.GITHUB_CLIENT_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const scoped=await crypto.subtle.sign('HMAC',master,te.encode('laboratorio-cervecero/cookie/v1/'+kind));return crypto.subtle.importKey('raw',scoped,{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
async function sign(env:Env,kind:string,payload:object){const p=url64(te.encode(JSON.stringify(payload)));return p+'.'+url64(new Uint8Array(await crypto.subtle.sign('HMAC',await key(env,kind),te.encode(p))))}
async function verify(env:Env,kind:string,value:string){
 try{if(value.length>2000)return null;const parts=value.split('.');if(parts.length!==2)return null;const [p,s]=parts;if(!await crypto.subtle.verify('HMAC',await key(env,kind),fromUrl(s),te.encode(p)))return null;const j=JSON.parse(td.decode(fromUrl(p)));return typeof j.exp==='number'&&j.exp>unix()?j:null}catch{return null}
}
function loginPage(message='',status=200){return new Response(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Laboratorio Cervecero privado</title><style>body{font-family:system-ui;background:#f5f1e8;color:#23362e;margin:0;min-height:100vh;display:grid;place-items:center}main{max-width:440px;margin:20px;padding:32px;border-radius:16px;background:#fffdf6;border:1px solid #c9c5b8}h1{font-family:Georgia;font-size:2rem}a{display:inline-block;padding:13px 20px;background:#23362e;color:white;border-radius:8px;text-decoration:none;margin:8px 0}p{line-height:1.6}small{color:#566359}</style><main><h1>Laboratorio Cervecero</h1><p>Tu bitácora privada. Ingresá con la cuenta de GitHub autorizada.</p>${message?'<p role="alert">'+message+'</p>':''}<a href="/auth/login">Ingresar con GitHub</a><p><small>Acceso exclusivo de urisanso. Tus datos no se publican.</small></p><p><a href="https://urisanso.github.io/laboratorio-cervecero/">Ir a la guía pública</a></p></main></html>`,{status,headers:headers({'Content-Type':'text/html; charset=utf-8'})})}
const ghHeaders=(token:string)=>({'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','User-Agent':'Laboratorio-Cervecero','X-GitHub-Api-Version':'2022-11-28'})
class ApiError extends Error{constructor(public status:number,message:string){super(message)}}
async function github(r:Response){if(r.ok)return r.json();throw new ApiError(r.status===409||r.status===422?409:502,'GitHub respondió HTTP '+r.status+'. Revisá acceso, token o versión remota.')}
async function getRepo(env:Env){
 const r=await github(await fetch(repo,{headers:ghHeaders(env.GITHUB_DATA_TOKEN),cache:'no-store'}))
 if(r.private!==true||r.full_name!=='urisanso/laboratorio-cervecero-datos'||typeof r.default_branch!=='string')throw new ApiError(503,'El repositorio de datos no es privado o no coincide. Sincronización bloqueada.')
 return r.default_branch as string
}
const contentUrl=repo+'/contents/datos/lotes.json'
async function remote(env:Env,branch:string){
 const r=await fetch(contentUrl+'?ref='+encodeURIComponent(branch),{headers:ghHeaders(env.GITHUB_DATA_TOKEN),cache:'no-store'})
 if(r.status===404){
  // Confirm Contents permission by reading the root before treating this as a new file.
  const root=await fetch(repo+'/contents?ref='+encodeURIComponent(branch),{headers:ghHeaders(env.GITHUB_DATA_TOKEN),cache:'no-store'})
  await github(root);return {sha:null,data:null}
 }
 const j=await github(r)
 if(typeof j.sha!=='string'||typeof j.content!=='string')throw new ApiError(502,'GitHub no devolvió una copia compatible.')
 const data=JSON.parse(td.decode(unb64(j.content.replace(/\s/g,''))))
 if(!isData(data))throw new ApiError(502,'La copia remota no es compatible. No se sobrescribirá.')
 return {sha:j.sha,data}
}
async function boundedJson(r:Request){
 if(!r.body)throw new ApiError(400,'Falta contenido.')
 const rd=r.body.getReader();let size=0;const chunks:Uint8Array[]=[]
 while(true){const {done,value}=await rd.read();if(done)break;size+=value.length;if(size>700000){await rd.cancel();throw new ApiError(413,'Copia demasiado grande. Exportá los datos antes de continuar.')}chunks.push(value)}
 const bytes=new Uint8Array(size);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.length}
 try{return JSON.parse(td.decode(bytes))}catch{throw new ApiError(400,'JSON inválido.')}
}
export default {async fetch(request:Request,env:Env):Promise<Response>{
 const url=new URL(request.url),path=url.pathname
 try{
  if(url.origin!==origin)return json({error:'Origen no autorizado.'},403)
  if(!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET)return json({error:'Falta configuración OAuth del Worker.'},503)
  if(path==='/auth/login'&&request.method==='GET'){
   const state=random(),verifier=random(),challenge=url64(new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(verifier))))
   const auth=new URL('https://github.com/login/oauth/authorize');auth.search=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,redirect_uri:callback,state,code_challenge:challenge,code_challenge_method:'S256',allow_signup:'false',login:'urisanso',scope:''}).toString()
   return redirect(auth.href,[cookie(oauthCookie,await sign(env,'oauth',{state,verifier,exp:unix()+600}),600)])
  }
  if(path==='/auth/callback'&&request.method==='GET'){
   const flow=await verify(env,'oauth',getCookie(request,oauthCookie)),code=url.searchParams.get('code')
   if(!flow||flow.state!==url.searchParams.get('state')||!code)return loginPage('La solicitud de acceso venció o no coincide. Volvé a ingresar.',400)
   const tr=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri:callback,code_verifier:flow.verifier})})
   if(!tr.ok)return loginPage('GitHub no pudo completar el inicio de sesión.',502)
   const token=await tr.json() as {access_token?:string}
   if(!token.access_token)return loginPage('GitHub no autorizó el inicio de sesión. Volvé a intentar.',403)
   const ur=await fetch('https://api.github.com/user',{headers:ghHeaders(token.access_token),cache:'no-store'})
   if(!ur.ok)return loginPage('No se pudo verificar tu identidad en GitHub.',502)
   const user=await ur.json() as {id:number,login:string}
   if(user.id!==ownerId||user.login.toLowerCase()!=='urisanso')return loginPage('Esta cuenta no está autorizada.',403)
   return redirect(origin+'/',[cookie(oauthCookie,'',0),cookie(cookieName,await sign(env,'session',{id:ownerId,exp:unix()+86400}),86400)])
  }
  const session=await verify(env,'session',getCookie(request,cookieName))
  if(path==='/auth/logout'&&request.method==='POST'){
   if(request.headers.get('origin')!==origin)return json({error:'Origen no autorizado.'},403)
   return redirect(origin+'/',[cookie(cookieName,'',0),cookie(oauthCookie,'',0)])
  }
  if(session?.id!==ownerId){if(path.startsWith('/api/'))return json({error:'Sesión vencida o no iniciada.'},401);return loginPage()}
  if(path==='/api/data'){
   if(!env.GITHUB_DATA_TOKEN)return json({error:'Falta el token privado del Worker.'},503)
   if(request.method!=='GET'&&request.method!=='PUT')return json({error:'Método no permitido.'},405)
   if(request.method==='PUT'&&(request.headers.get('origin')!==origin||!request.headers.get('content-type')?.startsWith('application/json')))return json({error:'Solicitud de escritura no autorizada.'},403)
   const branch=await getRepo(env),current=await remote(env,branch)
   if(request.method==='GET')return json(current)
   const input=await boundedJson(request)
   if(!input||!isData(input.data)||!(input.sha===null||typeof input.sha==='string'))return json({error:'Datos o versión inválidos.'},400)
   if(input.sha!==current.sha)return json({error:'Otra sesión guardó cambios. La copia local no se sobrescribió.',conflict:true},409)
   const content=b64(te.encode(JSON.stringify(input.data,null,2)))
   if(content.length>950000)return json({error:'Copia demasiado grande.'},413)
   if(current.sha&&JSON.stringify(current.data)===JSON.stringify(input.data))return json({sha:current.sha})
   const body={message:'Actualizar bitácora privada',content,branch,...(current.sha?{sha:current.sha}:{})}
   const written=await github(await fetch(contentUrl,{method:'PUT',headers:{...ghHeaders(env.GITHUB_DATA_TOKEN),'Content-Type':'application/json'},body:JSON.stringify(body)}))
   if(typeof written.content?.sha!=='string')throw new ApiError(502,'GitHub no confirmó el guardado.')
   return json({sha:written.content.sha})
  }
  if(path.startsWith('/api/')||path.startsWith('/auth/'))return json({error:'Ruta inexistente.'},404)
  if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'Método no permitido.'},405)
  const asset=await env.ASSETS.fetch(request)
  return new Response(asset.body,{status:asset.status,headers:headers(asset.headers)})
 }catch(e){return e instanceof ApiError?json({error:e.message},e.status):json({error:'No se pudo completar la operación. Revisá la configuración o intentá más tarde.'},502)}
}}
