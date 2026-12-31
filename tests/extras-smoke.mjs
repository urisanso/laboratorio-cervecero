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
await open('Sincronizar');await page.getByRole('heading',{name:'Sincronización privada'}).waitFor()
assert.equal(await page.getByRole('link',{name:'Ingresar con GitHub',exact:false}).count(),1)
assert.equal(await page.getByLabel('Token',{exact:false}).count(),0)
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await b.close();console.log('OK: imágenes, costos, diagnóstico y acceso privado en móvil')
