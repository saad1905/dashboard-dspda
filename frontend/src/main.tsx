import {useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {LogOut} from 'lucide-react'
import {Access, type Session, sheetLink} from './Access'
import {LayoutDashboard,FolderKanban,PanelsTopLeft,ListChecks,ShieldAlert,Wallet,History,FileCheck2,PanelLeft,RefreshCw,Download,Search,ChevronDown,ArrowRight,ChevronRight,ChevronLeft,ArrowUpDown,X,Sheet,ExternalLink,CalendarDays,AlertCircle,ListFilter,FileText,ArrowDown,ArrowUp,RotateCcw} from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './styles.css'
import './appearance.css'
import {PalettePicker,MinistryLogo,LoadingView} from './Appearance'
import {Overview} from './Overview'
import {Detail,Tag,Progress} from './Detail'
import {type Data,type Row,tabNames,amount,fields,asText,NR,val,saveCsv,normalize,pagesize,dateValue} from './data'

const nav=[LayoutDashboard,FolderKanban,PanelsTopLeft,FileCheck2,ListChecks,ShieldAlert,Wallet,History]
const initial:Data={PROJETS:[],ACTIONS:[],RISQUES:[],HISTORIQUE:[],readAt:''}
const mapping:Record<string,string>={intitule:'Projet / activité',responsable:'Responsable',statut:'Statut',priorite:'Priorité',avancement:'Avancement',niveau_alerte:'Alerte',date_echeance:'Échéance',action:'Action',description:'Risque ou contrainte',impact:'Impact',niveau:'Niveau',budget_estime:'Estimé',budget_consomme:'Consommé',charge_jh:'Charge (JH)',source_financement:'Financement',realisations:'Réalisations à date',date_suivi:'Date',realisation:'Réalisation',nature:'Nature'}
const colsByPage:Record<number,string[]>={0:['intitule','responsable','statut','priorite','avancement'],1:['intitule','responsable','statut','priorite','avancement','niveau_alerte'],3:['intitule','realisations','avancement'],4:['action','intitule','responsable','date_echeance','statut'],5:['description','intitule','niveau','impact','statut'],6:['intitule','source_financement','budget_estime','budget_consomme','charge_jh'],7:['date_suivi','intitule','realisation','avancement','statut']}
const stamp=(s:string)=>new Date(s).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})

const narrow=()=>window.matchMedia('(max-width: 1020px)').matches

function App({session}:{session:Session}){
 const [data,setData]=useState(initial),[err,setErr]=useState(''),[busy,setBusy]=useState(true)
 const [page,setPage]=useState(0),[query,setQuery]=useState(''),[filters,setFilters]=useState<Record<string,string>>({})
 const [sort,setSort]=useState(''),[asc,setAsc]=useState(true),[num,setNum]=useState(0),[focus,setFocus]=useState<Row|null>(null)
 const [collapsed,toggle]=useState(false),[mobile,toggleMob]=useState(false),[expanded,expand]=useState(false)
 const loading=useRef(false)
 async function load(force=false){
  if(loading.current)return
  loading.current=true;setBusy(true)
  try{
   const json=await session.read(force)
   setData(json);setErr('')
  }catch(error){
   setErr(error instanceof Error && !(error instanceof TypeError || error instanceof DOMException)
    ?error.message:session.logout?'Google Sheets est injoignable. Vérifiez votre connexion.':'Serveur local indisponible. Relancez le tableau de bord.')
  }
  finally{setBusy(false);loading.current=false}
 }
 useEffect(()=>{load();const timer=setInterval(()=>load(),300000);return()=>clearInterval(timer)},[])
 function goto(index:number){setPage(index);setSort('');setAsc(true);setNum(0);toggleMob(false);window.scrollTo(0,0)}
 function change(k:string,v:string){setFilters(f=>({...f,[k]:v}));setNum(0)}
 function clear(){setFilters({});setQuery('');setNum(0)}
 function drill(k?:string,v?:string){if(k&&v)change(k,v);goto(1)}
 const active=Object.entries(filters).filter(([,v])=>v)
 const q=normalize(query.trim())
 const ps=data.PROJETS.filter(p=>active.every(([k,v])=>val(p,k)===v))
 const byId=new Map(ps.map(p=>[p.id_projet,p]))
 const related=page===4?data.ACTIONS:page===5?data.RISQUES:page===7?data.HISTORIQUE:null
 const rows=(related?related.filter(r=>byId.has(r.id_projet)).map((r):Row=>({...r,intitule:byId.get(r.id_projet)!.intitule})):ps)
 .filter(p=>page!==3||p.realisations)
 .filter(p=>!q||normalize([p.id_projet,p.intitule,p.responsable,p.contributeurs,p.action,p.description,p.id_action,p.id_risque,p.realisations,p.realisation].join(' ')).includes(q))
 if(sort)rows.sort((a,b)=>{
  let x=a[sort],y=b[sort]
  if(x===''||y==='')return Number(x==='')-Number(y==='')
  if(sort.startsWith('date_')){x=dateValue(x);y=dateValue(y)}
  return (asc?1:-1)*String(x).localeCompare(String(y),'fr',{numeric:true})
 })
 const last=Math.max(0,Math.ceil(rows.length/pagesize)-1),current=Math.min(num,last)
 const shown=page===0?rows.slice(0,5):rows.slice(current*pagesize,(current+1)*pagesize)
 const cols=colsByPage[page]||[]
 const reset=q||active.length
 const selected=focus&&data.PROJETS.find(r=>r.id_projet===focus.id_projet)
 const date=new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})
 const budgets=['budget_estime','budget_consomme','charge_jh'].map((k,i)=>{
  const filled=rows.filter(r=>typeof r[k]==='number')
  const sum=filled.reduce((n,r)=>n+Number(r[k]),0)
  return <section key={k} className="card mini"><b>{['Budget estimé','Budget consommé','Charge déclarée'][i]}</b><strong>{filled.length?i===2?sum+' JH':amount(sum):'—'}</strong><span>{filled.length} valeur(s) sur {rows.length}</span></section>
 })
 const options=(field:string)=>[...new Set(data.PROJETS.map(p=>val(p,field)))].sort((a,b)=>a===NR?1:b===NR?-1:a.localeCompare(b,'fr'))
 return <div className={'app'+(collapsed?' small':'')+(mobile?' mobile':'')}>
 {mobile&&<button className="veil" onClick={()=>toggleMob(false)} aria-label="Fermer le menu"/>}
 <aside><button className="brand" onClick={()=>{clear();goto(0)}}><img src="/icon.svg" alt=""/><span>DSPDA<small>Pilotage PMO</small></span></button>
 <nav>{['Pilotage','Suivi'].map((name,j)=><div key={name}><div className="category">{name}</div>
 {tabNames.map((label,i)=>{if(Math.floor(i/4)!==j)return null
 const Icon=nav[i];return <button key={label} title={label} aria-label={label} aria-current={i===page?'page':undefined} onClick={()=>goto(i)}><Icon/><span>{label}</span></button>})}</div>)}</nav>
 <footer>{session.logout&&<button className="exit-link" title="Se déconnecter" aria-label="Se déconnecter" onClick={session.logout}><LogOut/><span>Se déconnecter</span></button>}
 {data.readAt&&<a href={sheetLink} target="_blank" rel="noopener noreferrer" title="Ouvrir Google Sheets"><Sheet/><span>Google Sheets</span><ExternalLink size={14}/></a>}<small>MIATNRA · Direction DSPDA</small></footer></aside>
 <main>
 <div className="topbar">
 <button className="icon" aria-label="Afficher ou masquer le menu" onClick={()=>narrow()?toggleMob(!mobile):toggle(!collapsed)}><PanelLeft/></button><em/>
 <MinistryLogo/>
 <div className="direction">Direction de la Simplification des Procédures et de la Digitalisation de l’Administration</div>
 <div className="sync" role="status" title="Actualisation automatique toutes les 5 minutes"><i className={busy?'pending':err?'down':''}/>{busy?'Actualisation…':err?'Hors connexion':'Synchronisé à '+stamp(data.readAt)}</div>
 <button className="icon refresh" title="Actualiser les données" aria-label="Actualiser les données" disabled={busy} onClick={()=>load(true)}><RefreshCw className={busy?'spin':''}/></button>
 <PalettePicker/>
 {busy&&<div className="load-track" aria-hidden="true"/>}
 </div>
 <div className="content" aria-busy={busy}>
 <div className="heading"><h1>{tabNames[page]}</h1><div className="today"><CalendarDays/>{date}</div><button className="primary" disabled={!rows.length} onClick={()=>saveCsv(rows,tabNames[page])}><Download/>Exporter<span> en CSV</span></button></div>
 {err&&!busy&&<div className="error" role="alert"><AlertCircle/>{err} {data.readAt&&'Dernière lecture à '+stamp(data.readAt)+'.'}<button onClick={()=>load(true)}>Réessayer</button></div>}
 {!data.readAt?busy?<LoadingView/>:null:<>
 {!!data.unlinked?.length&&<details className="note unlinked">
 <summary>{data.unlinked.length===1?'1 ligne sans projet exclue':data.unlinked.length+' lignes sans projet exclues'} du tableau de bord et des exports</summary>
 <p>Dans <a href={sheetLink} target="_blank" rel="noopener noreferrer">Google Sheets <ExternalLink/></a>, vérifiez chaque <b>id_projet</b> avec l’onglet PROJETS, puis actualisez le tableau de bord.</p>
 <ul>{data.unlinked.map(({cell,id,projectId})=>
 <li key={cell}><b>{cell}</b> · {id} · {projectId===''?'Identifiant de projet vide':<>Projet introuvable <strong>{projectId}</strong></>}</li>)}</ul>
 </details>}
 <div className="filters">
 <label className="search"><Search/><input type="search" placeholder={related?'Rechercher…':'Rechercher un projet…'} aria-label="Rechercher" value={query} onChange={e=>{setQuery(e.target.value);setNum(0)}}/></label>
 <button className="btn filter-toggle" onClick={()=>expand(!expanded)}><ListFilter/>Filtres {active.length||''}</button>
 <div className={'selects'+(expanded?' expanded':'')}>
 {Object.entries(fields).map(([k,label])=><label className={'select'+(filters[k]?' picked':'')} key={k}>
 <span>{filters[k]||label}</span><ChevronDown/><select title={(related?'Projet · ':'')+label} aria-label={label} value={filters[k]||''} onChange={e=>change(k,e.target.value)}><option value="">{label} · Tous</option>{options(k).map(o=><option key={o}>{o}</option>)}</select></label>)}</div>
 <button className="icon reset" onClick={clear} disabled={!reset} aria-label="Réinitialiser les filtres" title="Réinitialiser les filtres"><RotateCcw/></button></div>
 {reset?<div className="chips">{active.map(([k,v])=><button key={k} onClick={()=>change(k,'')}>{fields[k]||'Avancement'} · {v}<X/></button>)}<button onClick={clear}>Tout effacer</button></div>:null}
 {page===0&&<Overview rows={rows} drill={drill}/>}
 {page===6&&<><div className="budget">{budgets}</div><p className="notice">Les totaux couvrent les montants renseignés. Les lignes dont l’intitulé se répète sont conservées jusqu’à vérification.</p></>}
 {related&&<p className="notice">Les filtres portent sur le projet ou l’activité de rattachement. {page===4&&rows.length>0&&!rows.some(r=>r.date_echeance)&&'Aucune échéance datée dans cette sélection.'}</p>}
 {page===2&&rows.length?<div className="tiles">{shown.map(p=><button className="card tile" key={p.id_projet} onClick={()=>setFocus(p)}><div><b>{p.id_projet}</b><Tag text={p.statut}/></div><h3>{p.intitule}</h3><p>{p.responsable||p.contributeurs||'Responsable à désigner'}</p><Progress value={p.avancement}/></button>)}</div>:
 <section className="card table-card">
 <div className="table-head"><h2>{page===0?'Suivi du portefeuille':['','Projets et activités','Fiches','Éléments avec réalisations','Actions','Risques et contraintes','Détail des budgets','Relevés'][page]}<span>{rows.length}</span></h2>
 {page===0&&<button className="link" onClick={()=>goto(1)}>Tout voir <ArrowRight/></button>}</div>
 {rows.length?<div className="scroll"><table><thead><tr>{cols.map(k=>{
 const Icon=sort!==k?ArrowUpDown:asc?ArrowUp:ArrowDown
 return <th key={k} aria-sort={sort===k?asc?'ascending':'descending':'none'}><button onClick={()=>{setSort(k);setAsc(sort===k?!asc:true);setNum(0)}}>{mapping[k]} <Icon/></button></th>})}<th/></tr></thead>
 <tbody>{shown.map(p=>{
 const parent=byId.get(p.id_projet)!
 const id=p.id_action||p.id_risque||p.id_suivi||p.id_projet
 return <tr key={id} onClick={()=>setFocus(parent)}>
 {cols.map(k=><td key={k} className={'cell-'+k}>
 {k==='intitule'?<button className="rowtitle" onClick={()=>setFocus(parent)}><span title={String(p.intitule)}>{p.intitule}</span><small>{p.id_projet} · {parent.nature||'À classer'}</small></button>:
 ['statut','priorite','niveau_alerte','niveau'].includes(k)?<Tag text={p[k]}/>:
 k==='avancement'?<Progress value={p[k]}/>:
 k.startsWith('budget_')?amount(p[k]):
 ['realisations','realisation','description','action'].includes(k)?<><span className="clip" title={String(p[k])}>{p[k]||NR}</span><small>{id}</small></>:
 k==='responsable'?(p[k]||(!related&&p.contributeurs?'À confirmer':'—')):asText(p[k])}</td>)}
 <td><ChevronRight/></td></tr>})}</tbody></table></div>:
 <div className="empty"><FileText/>{page===7&&!data.HISTORIQUE.length?'Aucun relevé dans l’onglet HISTORIQUE. Ajoutez un suivi daté dans Google Sheets pour le retrouver ici.':'Aucun élément pour cette sélection.'}{reset?<button className="link" onClick={clear}>Effacer les filtres</button>:null}</div>}</section>}
 {page!==0&&last>0&&<div className="pager"><span>{current*pagesize+1} – {current*pagesize+shown.length} sur {rows.length}</span><button className="btn" disabled={!current} onClick={()=>{setNum(current-1);window.scrollTo(0,0)}} aria-label="Page précédente"><ChevronLeft/></button>{current+1} / {last+1}<button className="btn" aria-label="Page suivante" disabled={current>=last} onClick={()=>{setNum(current+1);window.scrollTo(0,0)}}><ChevronRight/></button></div>}
 </>}</div></main>
 {selected&&<Detail p={selected} data={data} close={()=>setFocus(null)}/>}
 </div>
}
createRoot(document.getElementById('root')!).render(<Access>{session=><App session={session}/>}</Access>)
