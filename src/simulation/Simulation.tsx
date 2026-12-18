import React, { useEffect, useMemo, useState } from 'react';
import Scene from './Scene';
import { defaults, assumptions, constants } from './assumptions';
import { scenario, totals } from './model';
import './simulation.css';

const stages = ['Drifts in', 'Caught', 'Reported', 'Located', 'Removed', 'Verified'];
const captions = [
  'A loose net drifts toward the bank.',
  'Mesh snags on the pencil roots. Each hour caught adds one net-hour.',
  'A visitor marks the net and pins the patch.',
  'The crew reaches the marked patch and waits for access.',
  'The crew lifts the net and takes a follow-up photo.',
  'The caretaker reviews the photos and verifies removal.',
];
const cameras = ['Overview', 'Root level', 'Crew', 'Drone'];
const shots = ['Overview', 'Root level', 'Root level', 'Crew', 'Crew', 'Overview'];

export default function Simulation({ onReport, onCases }: { onReport: () => void; onCases: () => void }) {
  const [settings, configure] = useState(defaults);
  const [position, seek] = useState(0);
  const [playing, play] = useState(false);
  const [guided, guide] = useState(true);
  const [speed, rate] = useState(1);
  const [started, start] = useState(false);
  const [manualCamera, view] = useState<string | null>(null);
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const items = useMemo(() => scenario(settings), [settings]);
  const first = items[0];
  const times = [first.arrival, first.caught, first.reported, first.located, first.removed, first.verified];
  const end = guided ? 45 : constants.horizon;
  const windowEnd = Math.max(first.without, first.verified + 1);
  const segment = Math.min(5, Math.floor(position / 7.5));
  const next = times[segment + 1] ?? windowEnd;
  const time = guided ? times[segment] + (next - times[segment]) * (position / 7.5 - segment) : position;
  const stage = guided ? segment : Math.max(0, times.filter(t => time >= t).length - 1);
  const camera = manualCamera ?? (guided && started ? shots[stage] : 'Overview');
  const finished = started && position >= end;
  const [withApp, without] = totals(items, time);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const reset = () => { last = performance.now(); };
    document.addEventListener('visibilitychange', reset);
    const id = setInterval(() => {
      const now = performance.now();
      const elapsed = (now - last) / 1000;
      if (!document.hidden) seek(t => Math.min(end, t + elapsed * (guided ? 1 : speed * .25)));
      last = now;
    }, 80);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', reset); };
  }, [playing, guided, end, speed]);
  useEffect(() => { if (finished) play(false); }, [finished]);

  function replay() { guide(true); seek(0); view(null); start(true); play(true); }
  function jump(value: number) { seek(value); start(true); play(false); }
  return <section className="twin">
    {reduced ? <div className="lagoon-poster"/> : <Scene items={items} time={time} cameraName={camera}/>}
    <div className="scene-shade"/>
    <div className="station"><span className="signal"/> Simulation · Al Mirfa Lagoon</div>
    <details className="settings glass"><summary>Model assumptions</summary>
      {(Object.keys(settings) as Array<keyof typeof settings>).map(k =>
        <label key={k}>{assumptions[k].label} <b>{settings[k]}</b>
          <input type="range" min={k === 'delay' ? 0 : 1} max={k === 'arrivals' ? 40 : k === 'window' ? 12 : 18}
            value={settings[k]} onChange={e => { configure({...settings,[k]:Number(e.target.value)}); seek(0); play(false); }}/>
        </label>)}
    </details>
    <div className="scene-copy">
      <small>Al Mirfa Lagoon · Al Dhafra</small>
      <h1>{finished ? 'Cleanup verified.' : started ? stages[stage] : <>Find the exact patch.<br/>Verify the cleanup.</>}</h1>
      <p>{finished ? 'The caretaker has checked the same patch. Compare the accumulated hours for all modeled nets.' : started ? captions[stage] : 'Follow one fishing net from the tidal channel to a verified cleanup.'}</p>
      <div className="scene-actions">
        {(!started || finished) && <button className="launch" onClick={replay}>{finished ? 'Replay demo' : 'Play the lagoon demo'}</button>}
        <button onClick={finished ? onCases : onReport}>{finished ? 'Open live workflow' : 'Report debris'}</button>
      </div>
    </div>
    <aside className="readout glass"><h2>Net-hours in the roots</h2><div className="values">
      <span>With Qurm Watch<b>{withApp.toFixed(1)}</b></span><span>Without<b>{without.toFixed(1)}</b></span></div>
      <small>All nets · {time.toFixed(1)} modeled hours</small>
      {finished && <p>Assumed search {settings.withSearch} / {settings.withoutSearch} h · Tide access {settings.window} h</p>}
    </aside>
    <footer className="transport glass"><div className="playback">
      <button onClick={() => { if (finished) seek(0); start(true); play(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
      {[1,5,20].map(s => <button key={s} aria-pressed={!guided && speed === s} onClick={() => { seek(Math.min(time,constants.horizon)); guide(false); rate(s); }}>{s}x</button>)}
      <button onClick={replay}>Guided demo</button>
      <select aria-label="Camera view" value={camera} onChange={e => view(e.target.value)}>{cameras.map(c => <option key={c}>{c}</option>)}</select>
    </div>
    <input className="scrubber" aria-label="Story timeline" type="range" min={0} max={end} step={.05} value={position} onChange={e => jump(Number(e.target.value))}/>
    <div className="milestones">{stages.map((name,i) => <button key={name} aria-pressed={stage === i} onClick={() => jump(guided ? i * 7.5 : times[i])}>{name}</button>)}</div>
    <small>Simulation. Illustrative site and tide, not a forecast.</small></footer>
  </section>;
}
