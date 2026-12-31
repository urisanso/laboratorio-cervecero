import {describe,it,expect,vi,afterEach} from 'vitest'
import worker from './index'
import {initial} from '../src/model'
const host='https://laboratorio-cervecero.urisansoni.workers.dev'
const env={GITHUB_CLIENT_ID:'test-id',GITHUB_CLIENT_SECRET:'not-a-real-secret',GITHUB_DATA_TOKEN:'test-data-token',ASSETS:{fetch:async()=>new Response('app')}}
const request=(path:string,init?:RequestInit)=>new Request(host+path,init)
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status})
const cookie=(res:Response,name:string)=>res.headers.getSetCookie().find(c=>c.startsWith(name+'='))!.split(';')[0]
async function login(id=126684387){
 const r=await worker.fetch(request('/auth/login'),env),auth=new URL(r.headers.get('location')!)
 expect(auth.searchParams.get('code_challenge_method')).toBe('S256')
 const flow=cookie(r,'__Host-brew_oauth')
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(json({access_token:'oauth-test'})).mockResolvedValueOnce(json({id,login:'urisanso'})))
 return worker.fetch(request('/auth/callback?state='+auth.searchParams.get('state')+'&code=test',{headers:{cookie:flow}}),env)
}
afterEach(()=>vi.unstubAllGlobals())
describe('Worker privado',()=>{
 it('bloquea API anónima y no consulta GitHub',async()=>{
  const fn=vi.fn();vi.stubGlobal('fetch',fn)
  expect((await worker.fetch(request('/api/data'),env)).status).toBe(401)
  expect(fn).not.toHaveBeenCalled()
 })
 it('rechaza callback sin estado y otra cuenta',async()=>{
  expect((await worker.fetch(request('/auth/callback?state=no&code=test'),env)).status).toBe(400)
  expect((await login(123)).status).toBe(403)
 })
 it('autentica al dueño y emite cookie segura',async()=>{
  const r=await login()
  expect(r.status).toBe(303)
  const cookieHeader=r.headers.getSetCookie().find(c=>c.startsWith('__Host-brew_session='))!
  expect(cookieHeader).toContain('HttpOnly');expect(cookieHeader).toContain('Secure')
  const c=cookie(r,'__Host-brew_session')
  expect(await (await worker.fetch(request('/',{headers:{cookie:c}}),env)).text()).toBe('app')
  expect((await worker.fetch(request('/api/data',{headers:{cookie:c+'x'}}),env)).status).toBe(401)
 })
 it('bloquea escritura de otro origen o repo público',async()=>{
  const c=cookie(await login(),'__Host-brew_session')
  const f=vi.fn();vi.stubGlobal('fetch',f)
  expect((await worker.fetch(request('/api/data',{method:'PUT',headers:{cookie:c,origin:'https://example.org','content-type':'application/json'},body:'{}'}),env)).status).toBe(403)
  expect(f).not.toHaveBeenCalled()
  f.mockResolvedValueOnce(json({private:false,full_name:'urisanso/laboratorio-cervecero-datos',default_branch:'main'}))
  expect((await worker.fetch(request('/api/data',{headers:{cookie:c}}),env)).status).toBe(503)
 })
 it('crea el JSON solo en el repo privado y detecta conflicto posterior',async()=>{
  const c=cookie(await login(),'__Host-brew_session')
  const metadata={private:true,full_name:'urisanso/laboratorio-cervecero-datos',default_branch:'main'}
  const f=vi.fn().mockResolvedValueOnce(json(metadata)).mockResolvedValueOnce(json({},404)).mockResolvedValueOnce(json([])).mockResolvedValueOnce(json({content:{sha:'new'}}))
  vi.stubGlobal('fetch',f)
  const put=(sha:string|null)=>worker.fetch(request('/api/data',{method:'PUT',headers:{cookie:c,origin:host,'content-type':'application/json'},body:JSON.stringify({sha,data:initial})}),env)
  expect(await (await put(null)).json()).toEqual({sha:'new'})
  expect(f.mock.calls[3][0]).toBe('https://api.github.com/repos/urisanso/laboratorio-cervecero-datos/contents/datos/lotes.json')
  const body=JSON.parse(f.mock.calls[3][1].body)
  expect(body.branch).toBe('main');expect(JSON.parse(atob(body.content))).toEqual(initial)
  f.mockResolvedValueOnce(json(metadata)).mockResolvedValueOnce(json({sha:'new',content:btoa(JSON.stringify(initial))}))
  expect((await put(null)).status).toBe(409)
  expect(f.mock.calls.length).toBe(6)
 })
 it('logout borra la cookie y no permite otro origen',async()=>{
  const c=cookie(await login(),'__Host-brew_session')
  expect((await worker.fetch(request('/auth/logout',{method:'POST',headers:{cookie:c,origin:'https://otro.com'}}),env)).status).toBe(403)
  const r=await worker.fetch(request('/auth/logout',{method:'POST',headers:{cookie:c,origin:host}}),env)
  expect(r.headers.getSetCookie().find(x=>x.startsWith('__Host-brew_session='))).toContain('Max-Age=0')
 })
})
