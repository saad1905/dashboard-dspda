import {useEffect,useRef,useState} from 'react'
import {Check,ChevronDown,LoaderCircle,Palette,X} from 'lucide-react'

const themes = [
  { id:'atlas', name:'Bleu Atlas', nav:'#0e2442', brand:'#195fbe', chart:'#2972de', accent:'#8266d8' },
  { id:'cedre', name:'Vert cèdre', nav:'#0b3232', brand:'#076b60', chart:'#098078', accent:'#5b7bd3' },
  { id:'iris', name:'Iris', nav:'#241e48', brand:'#6442ba', chart:'#7452ce', accent:'#3976b5' },
  { id:'grenat', name:'Grenat', nav:'#391827', brand:'#993557', chart:'#ad3d68', accent:'#765bc5' },
  { id:'sahara', name:'Ocre du Sahara', nav:'#37291f', brand:'#96501b', chart:'#b36221', accent:'#6555a3' },
]
const storageKey='dspda.palette'
function applyTheme(id:string|null){
  const theme=themes.find(item=>item.id===id)??themes[0]
  const root=document.documentElement
  root.dataset.palette=theme.id
  for(const key of ['nav','brand','chart','accent'] as const)root.style.setProperty('--'+key,theme[key])
  return theme.id
}
function restoreTheme(){
  try{return applyTheme(localStorage.getItem(storageKey))}
  catch{return applyTheme(null)}
}
const initial=restoreTheme()
export function PalettePicker(){
 const [current,setCurrent]=useState(initial)
 const [open,setOpen]=useState(false)
 const wrapper=useRef<HTMLDivElement>(null)
 const trigger=useRef<HTMLButtonElement>(null)
 const close=()=>{setOpen(false);trigger.current?.focus()}
 useEffect(()=>{
  const sync=(event:StorageEvent)=>{if(event.key===storageKey||event.key===null)setCurrent(restoreTheme())}
  window.addEventListener('storage',sync)
  return()=>window.removeEventListener('storage',sync)
 },[])
 useEffect(()=>{
  if(!open)return
  const outside=(e:PointerEvent)=>{if(!wrapper.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener('pointerdown',outside)
  wrapper.current?.querySelector<HTMLInputElement>('input:checked')?.focus({preventScroll:true})
  return()=>document.removeEventListener('pointerdown',outside)
 },[open])
 function choose(id:string){
  setCurrent(applyTheme(id))
  try{localStorage.setItem(storageKey,id)}catch{/* A private window can still apply a session theme. */}
 }
 return <div ref={wrapper} className="palettes" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}
  onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close()}}}>
  <button className="btn palette-toggle" ref={trigger} title="Choisir la palette de couleurs" aria-label="Palette de couleurs" aria-expanded={open} aria-controls={open?'palette-menu':undefined} onClick={()=>setOpen(!open)}>
   <Palette/><span>Palette</span><ChevronDown/>
  </button>
  {open&&<div id="palette-menu" className="palette-card">
   <div className="palette-title"><strong>Palette de couleurs</strong><button className="icon" aria-label="Fermer la palette" onClick={close}><X/></button></div>
   <div role="radiogroup" aria-label="Couleurs de la plateforme">
    {themes.map(t=><label key={t.id} className={current===t.id?'chosen':''}>
     <input name="palette" type="radio" value={t.id} checked={current===t.id} onChange={()=>choose(t.id)}/>
     <span className="samples" aria-hidden="true">{[t.nav,t.brand,t.chart,t.accent].map(hex=><i key={hex} style={{background:hex}}/>)}</span>
     {t.name}{current===t.id&&<Check/>}
    </label>)}
   </div>
  </div>}
 </div>
}

export function MinistryLogo(){
 return <img className="ministry" src="/assets/ministere.jpg" width="4406" height="1344" alt="Royaume du Maroc – Ministère de l’Intelligence Artificielle, de la Transformation Numérique et de la Réforme de l’Administration" />
}

export function LoadingView(){
 return <div className="load-view" role="status">
  <div className="load-message"><LoaderCircle className="spin"/>Chargement du portefeuille…</div>
  <div className="kpis" aria-hidden="true">{[1,2,3,4].map(i=><div className="card placeholder" key={i}><i/><i/><i/></div>)}</div>
  <div className="charts" aria-hidden="true">
   <div className="card placeholder pie-skeleton"><div/><section>{[1,2,3,4,5,6].map(i=><i key={i}/>)}</section></div>
   <div className="card placeholder bar-skeleton">{[79,42,64,86,53,71].map(w=><i key={w} style={{width:w+'%'}}/>)}</div>
  </div>
  <div className="card placeholder row-skeleton" aria-hidden="true">{[1,2,3,4].map(i=><i key={i}/>)}</div>
 </div>
}
