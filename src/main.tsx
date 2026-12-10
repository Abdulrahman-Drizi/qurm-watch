import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Case,NewReport} from './forms'
import {Report,reports,sample,sampleID,save} from './data'
import './style.css'
function Leaf(){return <svg aria-hidden="true" viewBox="0 0 44 44" width="40" height="40"><rect x="1" y="1" width="42" height="42" rx="12" fill="#174d3c"/><g fill="#dbe6ad"><path d="M12 12q14 0 13 14Q12 26 12 12M31 9q-10 1-8 12 10-2 8-12"/><path d="m30 23-6 7-3 4-2-1 6-9z"/></g></svg>}
function App(){
  const [all,setAll]=useState<Report[]>([]),[route,nav]=useState(decodeURIComponent(location.hash.slice(1))),[ready,loaded]=useState(false),[error,err]=useState(''),lock=useRef(false)
  useEffect(()=>{reports().then(setAll).catch(()=>err('Browser storage is unavailable. Allow site storage and reload.')).finally(()=>loaded(true))
    const change=()=>{nav(decodeURIComponent(location.hash.slice(1)));window.scrollTo(0,0)}
    addEventListener('hashchange',change);return ()=>removeEventListener('hashchange',change)},[])
  const go=(id:string)=>{location.hash=id}
  async function store(r:Report){
    if(lock.current)return
    lock.current=true
    try{await save(r);setAll(prev=>[r,...prev.filter(v=>v.id!==r.id)]);go(r.id);err('');window.scrollTo(0,0)}
    catch{err('Could not save this change. Check available browser storage and retry.')}finally{lock.current=false}
  }
  const current=all.find(r=>r.id===route),home=route!=='new'&&!current
  const role=home?'Visitor':route==='new'?'Reporter':current?.status==='Assigned'?'Cleanup crew':'Caretaker'
  const openSample=()=>all.some(r=>r.id===sampleID)?go(sampleID):store(sample())
  return <><header><div className="bar"><a className="brand" href="#"><Leaf/> Qurm Watch</a><span className="role"><i/> Demo role <b>{role}</b></span></div></header><main>{error&&<p role="alert">{error}</p>}{!ready?<p>Opening field station…</p>:home?<><div className="hero"><div className="hero-content"><span className="eyebrow light">Al Dhafra &nbsp;/&nbsp; Environment</span><h1>Lagoon field<br/><em>station.</em></h1><p>Pin debris among the mangroves. Help a crew find the same patch and verify its cleanup.</p><div className="actions"><button className="sand" onClick={()=>go('new')}>＋ &nbsp; Report debris</button><button className="glass" onClick={openSample}>Try a sample case &nbsp; →</button></div></div><span className="caption">Al Mirfa Lagoon · Illustrative image</span></div>
    <div className="section-title"><div><div className="eyebrow">Field notebook</div><h2>Case register</h2></div><small>Saved on this device</small></div>
    {(!all.some(r=>r.id===sampleID)?[sample(),...all]:all).map(r=><button className="row" key={r.id} onClick={()=>r.id===sampleID?openSample():go(r.id)}><img src={r.photo} alt=""/><span><small>{r.id===sampleID?'Illustrative sample':r.id.slice(0,12)}</small><strong>{r.type}{r.id===sampleID?' among mangrove roots':''}</strong></span><span className="pill">{r.status}</span><b>↗</b></button>)}</>:<><a className="back" href="#">← Field station</a>{route==='new'?<NewReport store={store}/>:current&&<><Case key={current.id+current.status+current.history.length} r={current} store={store}/>{current.id===sampleID&&<button className="restart" onClick={()=>{if(confirm('Restart this illustrative case and clear its visit history?'))void store(sample())}}>Restart sample case</button>}</>}</>}</main><footer><b>Qurm Watch</b><span>Team CyberSound &nbsp; / &nbsp; Tatweer Check-in 2</span></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
