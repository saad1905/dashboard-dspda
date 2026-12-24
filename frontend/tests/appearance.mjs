import {test} from 'node:test'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

test('Logo, palettes et chargements',async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:930},locale:'fr-FR'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(9000)
  const screen=name=>p.screenshot({path:'../.build/'+name+'.png'})
  let release
  const wait=new Promise(resolve=>release=resolve)
  await p.route('**/api/portfolio',async route=>{await wait;await route.continue()},{times:1})
  await p.goto('http://127.0.0.1:4387/',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('.load-view')
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await p.locator('.ministry').evaluate(img=>img.naturalWidth),4406)
  await screen('loading')
  release()
  await p.waitForSelector('.kpi',{timeout:35000})
  assert.equal(await p.locator('.load-track').count(),0)
  const toggle=p.getByRole('button',{name:'Palette de couleurs'})
  await toggle.click()
  const choices=p.locator('.palette-card label')
  assert.equal(await choices.count(),5)
  const navColors=new Set(),charts=new Set()
  for(const i of [0,3,2,4,1]){
   await choices.nth(i).click()
   navColors.add(await p.locator('aside').evaluate(el=>getComputedStyle(el).backgroundColor))
   charts.add(await p.locator('.donut circle').first().evaluate(el=>getComputedStyle(el).stroke))
  }
  assert.equal(navColors.size,5)
  assert.equal(charts.size,5)
  await screen('cedre')
  await p.keyboard.press('Escape')
  assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  await p.reload()
  await p.waitForSelector('.kpi')
  assert.equal(await p.locator('html').getAttribute('data-palette'),'cedre')
  let resume
  const releaseRefresh=new Promise(resolve=>resume=resolve)
  await p.route('**/api/portfolio?refresh=1',async route=>{await releaseRefresh;await route.fulfill({status:502,json:{message:'Test hors connexion'}})},{times:1})
  await p.locator('.refresh').click()
  await p.waitForSelector('.load-track')
  assert(await p.locator('.kpi').first().isVisible())
  assert(await p.locator('.refresh').isDisabled())
  resume()
  await p.waitForSelector('.error')
  assert.equal(await p.locator('.load-track').count(),0)
  await p.locator('.error button').click()
  await p.waitForSelector('.content[aria-busy="false"]',{timeout:35000})
  assert.equal(await p.locator('.error').count(),0)
  await p.locator('.rowtitle').first().click()
  await p.emulateMedia({media:'print'})
  assert(await p.locator('.print-logo img').isVisible())
  await p.emulateMedia({media:'screen',reducedMotion:'reduce'})
  await p.keyboard.press('Escape')
  for(const width of [1366,1251,1024,768,601,390,320]){
   await p.setViewportSize({width,height:890})
   await toggle.click()
   const box=await p.locator('.palette-card').boundingBox()
   assert(box.x>=0 && box.x+box.width<=width)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
   if(width===390)await screen('mobile-picker')
   await p.mouse.click(5,700)
   assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
