import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {build} from 'vite'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'

const site='https://portfolio.test'
const id='test_portefeuille_fictif'
const publicId='12345-test.apps.googleusercontent.com'
const google='https://accounts.google.com/gsi/client'
const tabs=[
 'id_projet intitule nature axe_strategique description responsable contributeurs priorite statut avancement date_debut date_fin_prevue date_fin_reelle source_financement prestataire budget_estime budget_consomme charge_jh beneficiaires realisations prochaines_etapes niveau_alerte contraintes commentaires date_maj ligne_source verification_import',
 'id_action id_projet action responsable date_echeance statut priorite date_realisation commentaire',
 'id_risque id_projet description niveau probabilite impact mesure_corrective responsable date_detection date_resolution statut',
 'id_suivi id_projet date_suivi avancement statut niveau_alerte realisation commentaire'
]
const values=tabs.map(t=>({values:[t.split(' ')]}))
values[0].values.push(['DEMO-001','Dossier de test','Projet','','','','','','En cadrage',0])
values[1].values.push(['ACT-1','DEMO-001','Action valide'],[],['ACT-2','DEMO-002','À relier'])
values[2].values.push(['RSQ-1','DEMO-002','Risque à relier'])
values[3].values.push(['SUI-1',''])
const mime={js:'text/javascript',html:'text/html',css:'text/css',woff2:'font/woff2',jpg:'image/jpeg',svg:'image/svg+xml'}

test('Version Render isolée, sans compte ni feuille réels',async t=>{
 const bundle=await build({mode:'render',configFile:false,envFile:false,logLevel:'error',
  define:{'import.meta.env.VITE_GOOGLE_CLIENT_ID':JSON.stringify(publicId),'import.meta.env.VITE_GOOGLE_SHEET_ID':JSON.stringify(id)},
  build:{write:false}})
 const outputs=Array.isArray(bundle)?bundle[0].output:bundle.output
 const policy=(await readFile('../render.yaml','utf8')).match(/value: "(default-src .*)"/)[1]
 const logo=await readFile('public/assets/ministere.jpg')
 const browser=await chromium.launch({headless:true,channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1200,height:790}})
 page.setDefaultTimeout(7000)
 let status=200,reads=0
 const unexpected=[]
 page.on('pageerror',error=>unexpected.push(error.message))
 await page.route('**/*',async route=>{
  const req=route.request()
  const url=new URL(req.url())
  if(url.origin===site){
   if(url.pathname==='/assets/ministere.jpg')return route.fulfill({body:logo,contentType:mime.jpg})
   if(url.pathname==='/icon.svg')return route.fulfill({body:await readFile('public/icon.svg'),contentType:mime.svg})
   const filename=url.pathname==='/'?'index.html':url.pathname.slice(1)
   const file=outputs.find(f=>f.fileName===filename)
   if(file)return route.fulfill({body:file.type==='chunk'?file.code:typeof file.source==='string'?file.source:Buffer.from(file.source),
    contentType:mime[filename.split('.').pop()],headers:{'Content-Security-Policy':policy}})
  }
  if(url.href===google)return route.fulfill({contentType:mime.js,body:
   'window.google={accounts:{oauth2:{initTokenClient:opts=>({requestAccessToken(){opts.callback({access_token:"simulation",expires_in:window.duration||3600})}})}}}'})
  if(url.origin==='https://sheets.googleapis.com'&&url.pathname==='/v4/spreadsheets/'+id+'/values:batchGet'){
   const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'GET','Access-Control-Allow-Headers':'authorization'}
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
   if(req.method()!=='GET'||req.headers().authorization!=='Bearer simulation'||url.searchParams.getAll('ranges').length!==4)unexpected.push('Requête non conforme')
   reads++
   return route.fulfill({status,headers,json:status===200?{valueRanges:values}:{error:{}}})
  }
  unexpected.push(url.origin+url.pathname)
  return route.abort()
 })
 const open=()=>page.goto(site)
 const login=()=>page.getByRole('button',{name:'Continuer avec Google'}).click()
 const logout=()=>page.getByRole('button',{name:'Se déconnecter'}).click()
 const screenshot=async name=>{
  if(existsSync('../.build'))await page.screenshot({path:'../.build/'+name+'.png'})
 }
 await t.test('La page de connexion ne lit aucune donnée',async()=>{
  await open()
  await page.locator('.gate button:enabled').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await screenshot('login')
  await page.setViewportSize({width:365,height:800})
  await screenshot('login-mobile')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1200,height:790})
  assert.equal(reads,0)
  assert.equal(await page.locator('.app').count(),0)
 })
 await t.test('Refus de partage puis lecture autorisée',async()=>{
  status=403
  await login()
  await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.app').count(),0)
  status=200
  await login()
  await page.getByText('Dossier de test').waitFor()
  assert.equal(await page.locator('footer a').getAttribute('href'),'https://docs.google.com/spreadsheets/d/'+id+'/edit')
  assert.equal(reads,2)
  assert(!await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.cookie]).includes('simulation')))
 })
 await t.test('Liens manquants à la connexion puis correction dans la feuille',async()=>{
  const notice=page.locator('.unlinked')
  await notice.locator('summary').click()
  assert.match(await notice.innerText(),/3 lignes/)
  assert.match(await notice.innerText(),/ACTIONS!B4 · ACT-2 · Projet introuvable DEMO-002/)
  assert.match(await notice.innerText(),/RISQUES!B2 · RSQ-1/)
  assert.match(await notice.innerText(),/HISTORIQUE!B2 · SUI-1 · Identifiant de projet vide/)
  await page.getByRole('button',{name:'Actions et échéances'}).click()
  await page.getByText('Action valide',{exact:true}).waitFor()
  assert.equal(await page.getByText('À relier',{exact:true}).count(),0)
  values[1].values[3][1]='DEMO-001'
  values[2].values[1][1]='DEMO-001'
  values[3].values[1][1]='DEMO-001'
  await page.locator('.refresh').click()
  await notice.waitFor({state:'detached'})
  await page.getByText('À relier',{exact:true}).waitFor()
  await page.getByRole('button',{name:'Vue d’ensemble'}).click()
  await page.getByText('Dossier de test').waitFor()
 })
 await t.test('Perte de permission pendant l’actualisation',async()=>{
  status=404
  await page.locator('.refresh').click()
  await page.getByRole('alert').waitFor()
  assert.equal(await page.getByText('Dossier de test').count(),0)
 })
 await t.test('Déconnexion et expiration',async()=>{
  status=200
  await login()
  await page.locator('.rowtitle').waitFor()
  await logout()
  assert.equal(await page.locator('.rowtitle').count(),0)
  await page.evaluate(()=>{window.duration=1})
  await login()
  await page.locator('.rowtitle').waitFor()
  await page.getByText(/session a expiré/).waitFor()
  assert.equal(await page.locator('.app').count(),0)
 })
 assert.deepEqual(unexpected,[])
 }finally{await browser.close()}
})
