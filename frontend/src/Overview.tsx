import {ArrowUpRight,FolderKanban,Activity,CircleCheck,TriangleAlert,ChartPie,ChartNoAxesColumn} from 'lucide-react'
import {band,bands,summary,type Row} from './data'

export function Overview({rows,drill}:{rows:Row[],drill:(k?:string,v?:string)=>void}){
 const {mean,statuses,known}=summary(rows)
 const n=rows.length
 const count=(key:string,v:string)=>rows.filter(row=>row[key]===v).length
 const numberP=count('nature','Projet'),numberA=count('nature','Activité'),na=n-numberP-numberA
 const stats=[
  {label:'Portefeuille total',icon:FolderKanban,value:n,key:'',v:'',tint:'total'},
  {label:'En exécution',icon:Activity,value:count('statut','En exécution'),key:'statut',v:'En exécution',tint:'blue'},
  {label:'Finalisés',icon:CircleCheck,value:count('statut','Finalisé'),key:'statut',v:'Finalisé',tint:'green'},
  {label:'En alerte',icon:TriangleAlert,value:count('niveau_alerte','Alerte'),key:'niveau_alerte',v:'Alerte',tint:'red'}
 ]
 const histogram=bands.map(b=>({name:b,count:rows.filter(row=>band(row)===b).length}))
 const max=Math.max(...histogram.map(b=>b.count),1)
 let offset=0
 return <>
 <div className="kpis">{stats.map(({label,icon:Icon,value,key,v,tint})=>
 <button className={'card kpi '+tint} key={label} onClick={()=>drill(key,v)}>
  <span className="k-icon"><Icon size={21}/></span>
  <span className="k-label">{label}</span>
  <strong>{value}</strong>
  <span className="k-foot">{key?(n?<><b>{(100*value/n).toLocaleString('fr-FR',{maximumFractionDigits:1})} %</b> du portefeuille</>:'—'):<>{numberP} projet{numberP>1?'s':''} · {numberA} activité{numberA>1?'s':''}{na?' · '+na+' à classer':''}</>}</span>
  <ArrowUpRight size={15} className="hov"/>
 </button>)}</div>
 <div className="charts">
 <section className="card chart"><h2><ChartPie/>Répartition par statut</h2>
 <div className="piebody">
 <div className="donut">
 <svg viewBox="0 0 120 120" role="img" aria-label="Répartition du portefeuille par statut">
 {statuses.map(({name,count,color})=>{
  const pct=count/n*100, start=offset;offset+=pct
  return <circle key={name} cx="60" cy="60" r="49" pathLength="100" stroke={color} strokeWidth="15" fill="none" transform="rotate(-90 60 60)" strokeDasharray={Math.max(.1,pct-(pct===100?0:.38))+' 100'} strokeDashoffset={-start} onClick={()=>drill('statut',name)}><title>{name} · {count}</title></circle>
 })}
 </svg>
 <div><b>{n}</b>élément{n>1?'s':''}</div>
 </div>
 <div className="legend">{statuses.map(({name,count,color})=><button key={name} onClick={()=>drill('statut',name)}><i style={{background:color}}/>{name}<b>{count}</b><small>{(count/n*100).toLocaleString('fr-FR',{maximumFractionDigits:1})} %</small></button>)}</div>
 </div>
 </section>
 <section className="card chart"><h2><ChartNoAxesColumn/>Avancement <span className="mean">Moyenne <b>{mean===null?'—':mean+' %'}</b></span></h2>
 <div className="bars">{histogram.map(({name,count},i)=>
 <button key={name} onClick={()=>drill('tranche',name)} disabled={!count}>
 <span>{name}</span><div><i style={{width:100*count/max+'%',background:['var(--bar1)','var(--bar2)','var(--chart)','var(--brand)','#11ae8e','#c9d5e5'][i]}}/></div><b>{count}</b>
 </button>)}</div>
 <div className="caption">{known} taux renseigné{known>1?'s':''} sur {n} · Moyenne hors valeurs manquantes</div>
 </section></div></>
}
