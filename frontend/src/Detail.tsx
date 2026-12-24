import {useEffect,useRef} from 'react'
import {Printer,X} from 'lucide-react'
import {asText,amount,NR,type Row,type Data} from './data'
import {MinistryLogo} from './Appearance'
export function Tag({text}:{text:string|number}){
 const c=({'Finalisé':'green','Terminée':'green','En exécution':'blue','En cours':'blue','Alerte':'red','Haute':'red','Moyenne':'gold','En standby':'gold','Basse':'gray','En cadrage':'purple','RAS':'green','Risque maîtrisé':'blue','À lancer':'gold'} as Record<string,string>)[text]||'gray'
 return <span className={'tag '+c}><i/>{text||NR}</span>
}
export function Progress({value}:{value:string|number}){
 return typeof value==='number'?<span className="progress"><span><i style={{width:value+'%',background:value===100?'#0ca782':undefined}}/></span>{value} %</span>:<span className="muted">{NR}</span>
}
export function Detail({p,data,close}:{p:Row,data:Data,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 const matches=(r:Row)=>r.id_projet===p.id_projet
 const info=[['Nature',p.nature],['Axe stratégique',p.axe_strategique],['Responsable',p.responsable],['Contributeurs',p.contributeurs],['Début',p.date_debut],['Fin prévue',p.date_fin_prevue],['Fin réelle',p.date_fin_reelle],['Mise à jour',p.date_maj],['Financement',p.source_financement],['Prestataire',p.prestataire],['Budget estimé',amount(p.budget_estime)],['Budget consommé',amount(p.budget_consomme)],['Charge en jours-homme',p.charge_jh],['Niveau d’alerte',p.niveau_alerte]]
 const texts=[['Description',p.description],['Bénéficiaires',p.beneficiaires],['Réalisations',p.realisations],['Prochaines étapes',p.prochaines_etapes],['Contraintes',p.contraintes],['Commentaires',p.commentaires]]
 const sections:[string,Row[],string[][]][]=[
 ['Actions',data.ACTIONS,[['action',''],['statut','Statut'],['responsable','Responsable'],['date_echeance','Échéance'],['date_realisation','Réalisation'],['priorite','Priorité'],['commentaire','Note']]],
 ['Risques',data.RISQUES,[['description',''],['niveau','Niveau'],['probabilite','Probabilité'],['impact','Impact'],['statut','Statut'],['mesure_corrective','Mesure corrective'],['responsable','Responsable'],['date_detection','Détection'],['date_resolution','Résolution']]],
 ['Historique',data.HISTORIQUE,[['date_suivi','Date'],['statut','Statut'],['avancement','Avancement (%)'],['niveau_alerte','Niveau'],['realisation','Réalisation'],['commentaire','Note']]]]
 return <dialog className="detail" ref={ref} aria-label="Fiche détaillée" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <article>
 <div className="print-logo"><MinistryLogo/></div>
 <header><b>{p.id_projet}</b><button className="btn" onClick={()=>window.print()}><Printer/>Imprimer</button><button className="icon" aria-label="Fermer" onClick={close}><X/></button></header>
 <div className="sheet"><h2>{p.intitule}</h2><div className="flex"><Tag text={p.statut}/>{p.priorite&&<Tag text={'Priorité '+p.priorite.toString().toLowerCase()}/>}<Progress value={p.avancement}/></div>
 <dl>{info.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{asText(v)}</dd></div>)}</dl>
 {texts.map(([k,v])=>v?<section key={k}><h3>{k}</h3><p>{v}</p></section>:null)}
 {sections.map(([k,arr,fields])=>arr.some(matches)&&<section key={k}><h3>{k}</h3>{arr.filter(matches).map(r=><div className="sub" key={r.id_action||r.id_risque||r.id_suivi}><strong>{r.id_action||r.id_risque||r.id_suivi}</strong>{fields.map(([key,label])=>r[key]!==''?<p key={key}>{label&&<b>{label} · </b>}{r[key]}</p>:null)}</div>)}</section>)}
 {p.verification_import&&<div className="note"><b>À vérifier lors de l’import · ligne {p.ligne_source}</b><p>{p.verification_import}</p></div>}</div></article>
 </dialog>
}
