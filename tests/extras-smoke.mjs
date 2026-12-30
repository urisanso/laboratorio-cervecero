import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']})
const ctx=await b.newContext({viewport:{width:390,height:844}})
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message))
const open=async name=>{await page.getByRole('button',{name:'Abrir menú'}).click();await page.getByRole('button',{name,exact:true}).click()}
await page.goto('http://127.0.0.1:4173/');await page.getByRole('heading',{name:'Del grano a la cerveza.'}).waitFor()
await open('Guía de elaboración');assert.equal(await page.getByRole('img',{name:'Ilustración de Limpieza y sanitización'}).count(),1);await page.getByRole('button',{name:'03 Maceración'}).click();assert.equal(await page.getByRole('img',{name:'Ilustración de Maceración'}).count(),1);await page.screenshot({path:'/tmp/brew-guide-mobile.png'})
await open('Costos');await page.getByLabel('Costo de compra ARS').first().fill('60000');await page.getByLabel('Vida útil (lotes)').first().fill('30');await page.getByRole('button',{name:'Aplicar amortización actual'}).click();assert((await page.locator('body').innerText()).includes('2.000'));await page.screenshot({path:'/tmp/brew-cost-mobile.png'})
await open('Diagnóstico');await page.getByLabel('Manteca o caramelo de manteca').check();await page.getByRole('heading',{name:'Diacetilo'}).waitFor()
await open('Sincronizar');await page.getByRole('heading',{name:'Sincronización con GitHub'}).waitFor()
const initial={version:1,recipe:{litres:5,eff:72,aa:6,evap:1.5,absorb:.77,kettle:.3,fermentLoss:.7,grainTemp:22,mash:66,og:1.047,atten:79,co2:2.4},shopping:[],prices:{},lots:[],active:''}
let posted=false;await page.route('https://api.github.com/repos/urisanso/laboratorio-cervecero/contents/datos/lotes.json**',async route=>{if(route.request().method()==='PUT'){const body=route.request().postDataJSON();assert.equal(body.branch,'datos-cerveceros');assert.equal(body.sha,'mocksha');assert(!JSON.stringify(body).includes('github_pat_'));posted=true;await route.fulfill({json:{content:{sha:'updatedsha'}}})}else await route.fulfill({json:{sha:'mocksha',content:Buffer.from(JSON.stringify(initial)).toString('base64')}})})
await page.getByRole('button',{name:'Consultar copia remota'}).click();await page.getByText('Copia remota consultada.',{exact:false}).waitFor()
await page.getByLabel('Token (solo memoria temporal; no se exporta ni queda guardado)').fill('github_pat_test_value');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Guardar en GitHub'}).click();await page.getByText('Copia guardada en GitHub.',{exact:false}).waitFor();assert(posted);assert.equal(await page.getByLabel('Token (solo memoria temporal; no se exporta ni queda guardado)').inputValue(),'')
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await b.close();console.log('OK: imágenes, costos, diagnóstico, sincronización simulada y borrado del token en móvil')
