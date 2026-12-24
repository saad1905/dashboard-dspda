import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowRight,LoaderCircle,LockKeyhole,RefreshCw,ShieldCheck} from 'lucide-react'
import {MinistryLogo} from './Appearance'
import type {Data} from './data'
import {readPortfolio} from './sheet-reader.mjs'
import './access.css'

const sheetId=import.meta.env.VITE_GOOGLE_SHEET_ID?.trim()??''
const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()??''
export const sheetLink='https://docs.google.com/spreadsheets/d/'+encodeURIComponent(sheetId)+'/edit'
const scope='https://www.googleapis.com/auth/spreadsheets.readonly'
const local=import.meta.env.MODE!=='render' && location.origin==='http://127.0.0.1:4387'
const configured=/^[\w-]{15,}$/.test(sheetId)&&/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)

export type Session={read:(force:boolean)=>Promise<Data>,logout?:()=>void}
const localSession:Session={
 async read(force){
  const resp=await fetch('/api/portfolio'+(force?'?refresh=1':''),{headers:{'X-DSPDA':'1'},signal:AbortSignal.timeout(35000)})
  const json=await resp.json()
  if(!resp.ok)throw new Error(json.message||'Lecture impossible.')
  return json
 }
}
type TokenResult={access_token?:string,expires_in?:string|number,error?:string}
type OAuth={
 initTokenClient(options:{
  client_id:string, scope:string, include_granted_scopes:boolean, prompt:string,
  callback:(result:TokenResult)=>void,error_callback:(err:{type:string})=>void
 }):{requestAccessToken:()=>void}
}
declare global { interface Window {google?:{accounts?:{oauth2?:OAuth}}} }

const expired='Votre session a expiré. Reconnectez-vous pour actualiser les données.'
const denied='Ce compte ne peut pas lire le portefeuille. Vérifiez le partage du fichier ou choisissez un autre compte Google.'
const blocked='Impossible de charger la connexion Google. Vérifiez votre réseau et réessayez.'
const pending='Connexion en cours…'

function useGoogleSession(){
 const [ready,setReady]=useState(false)
 const [waiting,setWaiting]=useState(false)
 const [message,setMessage]=useState('')
 const [session,setSession]=useState<Session>()
 const invalidate=useRef<()=>void>(()=>{})
 const attempt=useRef(0)

 function finish(reason=''){
  attempt.current++
  invalidate.current()
  invalidate.current=()=>{}
  setSession(undefined)
  setWaiting(false)
  setMessage(reason)
 }
 useEffect(()=>{
  if(local||!configured)return
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.async=true
  const timeout=window.setTimeout(()=>setMessage(blocked),15000)
  script.onload=()=>{
   clearTimeout(timeout)
   if(window.google?.accounts?.oauth2){setReady(true);setMessage('')}
   else setMessage(blocked)
  }
  script.onerror=()=>{clearTimeout(timeout);setMessage(blocked)}
  const unload=()=>finish()
  window.addEventListener('pagehide',unload)
  document.head.appendChild(script)
  return()=>{
   invalidate.current()
   clearTimeout(timeout)
   window.removeEventListener('pagehide',unload)
   script.remove()
  }
 },[])

 function start(){
  const google=window.google?.accounts?.oauth2
  if(!google||waiting)return
  setMessage('');setWaiting(true)
  const generation=++attempt.current
  const current=()=>generation===attempt.current
  const cancel=()=>{if(current()) finish('Connexion interrompue. Vous pouvez réessayer.')}
  try{
   google.initTokenClient({
    client_id:clientId,scope,prompt:'select_account',include_granted_scopes:false,
    error_callback:err=>{
     if(!current())return
     if(err.type==='popup_failed_to_open')finish('Autorisez les fenêtres de connexion Google pour ce site, puis réessayez.')
     else cancel()
    },
    callback:result=>{
     if(!current())return
     let token=result.access_token
     const seconds=Number(result.expires_in)
     if(result.error||!token||!Number.isFinite(seconds)||seconds<1){cancel();return}
     const controller=new AbortController()
     const until=Date.now()+seconds*1000
     const expire=()=>{if(current())finish(expired)}
     const timeout=window.setTimeout(expire,seconds*1000)
     const check=()=>{if(Date.now()>=until)expire()}
     document.addEventListener('visibilitychange',check)
     invalidate.current=()=>{
      token=undefined
      clearTimeout(timeout)
      controller.abort()
      document.removeEventListener('visibilitychange',check)
     }
     const client:Session={
      logout:()=>finish(),
      read:()=>readPortfolio({
       async request({url,method,timeout}){
        check()
        if(!token||!current())throw new Error(expired)
        const res=await fetch(url,{
         method,headers:{Authorization:'Bearer '+token},
         signal:AbortSignal.any([controller.signal,AbortSignal.timeout(timeout)]),
         cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
        })
        if(!res.ok){
         if(res.status===401)expire()
         if(current()&&(res.status===403||res.status===404))finish(denied)
         throw new Error(res.status===429?'Google Sheets reçoit trop de demandes. Réessayez dans un instant.':'Impossible de lire les données de Google Sheets.')
        }
        return {data:await res.json()}
       }
      },sheetId)
     }
     // The dashboard mounts only after Google has granted access to this file.
     client.read(false).then(first=>{
      if(!current())return
      let initial:Data|undefined=first
      setWaiting(false)
      setSession({...client,read:async force=>{
       if(initial&&!force){const snapshot=initial;initial=undefined;return snapshot}
       return client.read(force)
      }})
     }).catch(e=>{
      if(current())finish(e instanceof Error&&e.message.startsWith('Structure :')?e.message:'Lecture Google Sheets impossible. Vérifiez la connexion et la configuration du projet.')
     })
    }
   }).requestAccessToken()
  }catch{cancel()}
 }
 return {ready,waiting,session,message,start,cancel:()=>finish()}
}

export function Access({children}:{children:(session:Session)=>ReactNode}){
 const {ready,waiting,session,message,start,cancel}=useGoogleSession()
 if(local)return children(localSession)
 if(session)return children(session)
 return <div className="access">
  <section className="gate">
   <MinistryLogo/>
   <div className="gate-brand"><img src="/icon.svg" alt=""/>DSPDA</div>
   <h1>Pilotage du portefeuille</h1>
   <p>Direction de la Simplification des Procédures et de la Digitalisation de l’Administration</p>
   <div className="gate-rule"/>
   {!configured?<div className="gate-notice" role="status"><LockKeyhole/><strong>Accès en préparation</strong><p>La connexion Google doit être configurée avant l’ouverture du portefeuille.</p></div>:<>
    <div className="gate-note"><ShieldCheck/>Utilisez le compte Google qui a accès à la feuille.</div>
    {message&&<div className="gate-warning" role="alert">{message}</div>}
    {!ready&&message?<button className="primary" onClick={()=>location.reload()}><RefreshCw/>Réessayer</button>:
     <button className="primary" disabled={!ready||waiting} onClick={start}>
      {waiting||!ready?<><LoaderCircle className="spin"/>{waiting?pending:'Chargement de Google…'}</>:<>Continuer avec Google<ArrowRight/></>}
     </button>}
    {waiting&&<button className="link gate-cancel" onClick={cancel}>Annuler</button>}
    <small>Google demande l’accès en lecture à vos feuilles de calcul. Le tableau de bord consulte uniquement le portefeuille DSPDA. Les modifications se font dans Google Sheets.</small>
   </>}
  </section>
 </div>
}
