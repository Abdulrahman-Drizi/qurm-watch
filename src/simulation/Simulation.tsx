import React,{useState,useMemo,useEffect} from 'react';
import Scene from './Scene';
import {defaults,assumptions,constants} from './assumptions';
import {scenario,totals} from './model';
import './simulation.css';

const stages=['Drifts in','Caught','Reported','Located','Removed','Verified'];
const captions=['A net enters the channel.','The net catches among pencil roots. Net-hours begin accumulating.','A visitor records the patch and its location.','The crew locates the reported patch.','At an accessible tide the crew lifts the net.','The caretaker checks the follow-up photo.'];
export default function Simulation(){
  const [settings,configure]=useState(defaults),[time,seek]=useState(0),[playing,play]=useState(false);
  const [speed,rate]=useState(1),[guided,guide]=useState(false),[camera,view]=useState('Overview');
  const items=useMemo(()=>scenario(settings),[settings]);
  const d=items[0], moments=[d.arrival,d.caught,d.reported,d.located,d.removed,d.verified];
  const end=guided?Math.max(d.verified+1,d.without):constants.horizon;
  const stage=Math.max(0,moments.filter(t=>time>=t).length-1);
  useEffect(()=>{
    if(!playing)return;
    let last=performance.now();
    const reset=()=>{last=performance.now();};
    document.addEventListener('visibilitychange',reset);
    const id=setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;
      if(!document.hidden)seek(t=>Math.min(end,t+dt*(guided?end/45:speed*.25)));},80);
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',reset);};
  },[playing,end,guided,speed]);
  useEffect(()=>{if(time>=end)play(false);},[time,end]);
  const [withApp,without]=totals(items,time);
  return <section className="twin">
    <Scene items={items} time={time} cameraName={camera}/>
    <div className="twin-stats glass"><h2>Net-hours in the roots</h2><div><span>With Qurm Watch<b>{withApp.toFixed(1)}</b></span><span>Without<b>{without.toFixed(1)}</b></span></div></div>
    <nav className="camera glass" aria-label="Simulation camera">{['Overview','Root level','Crew','Drone'].map(c=><button aria-pressed={c===camera} key={c} onClick={()=>view(c)}>{c}</button>)}</nav>
    <details className="settings glass"><summary>Model assumptions</summary>{(Object.keys(settings) as Array<keyof typeof settings>).map(k=><label key={k}>{assumptions[k].label} <b>{settings[k]}</b><small>assumption</small><input type="range" min={k==='delay'?0:1} max={k==='arrivals'?40:k==='window'?12:18} value={settings[k]} onChange={e=>{configure({...settings,[k]:Number(e.target.value)});seek(0);play(false);guide(false);}}/></label>)}</details>
    <div className="transport glass"><p>{guided?captions[stage]:'Follow the first net through the lagoon.'}</p><div>{stages.map((name,i)=><button key={name} aria-pressed={stage===i} onClick={()=>{seek(moments[i]);play(false);}}>{name}</button>)}</div>
    <div><button onClick={()=>{if(time>=end)seek(0);play(!playing);}}>{playing?'Pause':'Play'}</button>{[1,5,20].map(s=><button key={s} aria-pressed={!guided && speed===s} onClick={()=>{guide(false);rate(s);}}>{s}x</button>)}<button onClick={()=>{seek(0);guide(true);play(true);}}>Guided demo</button><output>{time.toFixed(1)} h</output></div>
    <small>Simulation. Illustrative site and tide, not a forecast.</small></div>
  </section>;
}
