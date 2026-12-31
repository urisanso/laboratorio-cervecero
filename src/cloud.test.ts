import {describe,it,expect,vi,afterEach} from 'vitest'
vi.mock('./db',()=>({isData:()=>true}))
import {checkToken,writeRemote} from './cloud'
import type {Data} from './db'
const token='github_pat_test_only_not_real'
const json=(body:unknown,status=200,headers?:HeadersInit)=>new Response(JSON.stringify(body),{status,headers})
afterEach(()=>vi.unstubAllGlobals())
describe('Diagnóstico GitHub',()=>{
 it('distingue credencial inválida',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({message:'Bad credentials'},401)))
  await expect(checkToken(token)).rejects.toThrow(/Autenticación · HTTP 401 · Bad credentials/)
 })
 it('comprueba cuenta y lectura sin escritura',async()=>{
  const fetchMock=vi.fn().mockResolvedValueOnce(json({login:'urisanso'})).mockResolvedValueOnce(json({sha:'abc'}))
  vi.stubGlobal('fetch',fetchMock)
  await expect(checkToken(token)).resolves.toContain('lectura autenticada exitosa')
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(fetchMock.mock.calls.every(x=>x[1].method===undefined)).toBe(true)
 })
 it('distingue error de escritura y oculta el token',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({message:'Resource not accessible by personal access token '+token},403)))
  const result=writeRemote({} as Data,'abc',token)
  await expect(result).rejects.toThrow(/Escritura · HTTP 403 · Resource not accessible/)
  await expect(result).rejects.not.toThrow(token)
 })
 it('distingue límite de solicitudes',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({message:'API rate limit exceeded'},403,{'x-ratelimit-remaining':'0'})))
  await expect(checkToken(token)).rejects.toThrow(/Límite de solicitudes/)
 })
 it('rechaza otra cuenta',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({login:'otra'})))
  await expect(checkToken(token)).rejects.toThrow(/otra cuenta/)
 })
})
