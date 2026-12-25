export type Row=Record<string, string|number>
type UnlinkedRow={cell:string,id:string|number,projectId:string|number}
export type Data={PROJETS:Row[],ACTIONS:Row[],RISQUES:Row[],HISTORIQUE:Row[],unlinked?:UnlinkedRow[],readAt:string}
export const NR='Non renseigné'
export const tabNames=['Vue d’ensemble','Portefeuille','Fiches projets','Réalisations','Actions et échéances','Risques et alertes','Budget','Historique']
export const fields:Record<string,string>={nature:'Nature',statut:'Statut',priorite:'Priorité',responsable:'Responsable',niveau_alerte:'Niveau d’alerte'}
export const colors:Record<string,string>={'En exécution':'var(--chart)','En cadrage':'var(--accent)','Finalisé':'#0aab88','En réflexion':'#48acc8','En standby':'#eea146','À lancer':'#ec7289','Go / NoGo':'#476089',[NR]:'#cfd9e6'}
export const bands=['0 à 24 %','25 à 49 %','50 à 74 %','75 à 99 %','100 %',NR]
export const band=(p:Row)=>bands[typeof p.avancement==='number'?Math.floor(p.avancement/25):5]
export const normalize=(s:unknown)=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export const amount=(n:string|number)=>typeof n==='number'?n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' DH':'—'
export const val=(row:Row,k:string)=>k==='tranche'?band(row):String(row[k]||NR)
export const pagesize=10
export const dateValue=(value:string|number)=>{
  const s=String(value)
  if(/^\d{4}-\d\d-\d\d$/.test(s))return s
  const parts=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return parts?[parts[3],parts[2].padStart(2,'0'),parts[1].padStart(2,'0')].join('-'):''
}
export function saveCsv(rows:Row[],label:string){
 const cols=Object.keys(rows[0])
 const cell=(v:string|number)=>'"'+(typeof v==='number'?String(v).replace('.',','):String(v??'').replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""'))+'"'
 const csv=[cols,...rows.map(r=>cols.map(c=>r[c]))].map(line=>line.map(cell).join(';')).join('\r\n')
 const href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'}))
 const a=document.createElement('a');a.href=href;a.download='DSPDA - '+label+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)
}
export const asText=(v:string|number)=>v===''||v==null?'—':v
export function summary(rows:Row[]){
 const known=rows.filter(r=>typeof r.avancement==='number')
 const mean=known.length?Math.round(known.reduce((acc,p)=>acc+Number(p.avancement),0)/known.length):null
 const statuses=[...new Set([...Object.keys(colors),...rows.map(p=>val(p,'statut'))])]
  .map(name=>({name,count:rows.filter(r=>val(r,'statut')===name).length,color:colors[name]??'#5e7f63'})).filter(s=>s.count)
  .sort((a,b)=>a.name===NR?1:b.name===NR?-1:b.count-a.count)
 return {mean,statuses,known:known.length}
}
