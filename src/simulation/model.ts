import {constants as c, type Settings} from './assumptions.ts';
export function seeded(seed: number) {
  return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
export function scenario(settings: Settings, seed=42) {
  const random = seeded(seed);
  const tick = (h:number) => Math.ceil(h/c.step)*c.step;
  const remove = (located:number) => {
    const phase = located % c.cycle;
    const accessible = phase+c.removalHours <= settings.window ? located : located+c.cycle-phase;
    return tick(accessible+c.removalHours);
  };
  return Array.from({length:Math.ceil(settings.arrivals*c.horizon/24)}, (_,i) => {
    const arrival = tick((i + random()*.8)*24/settings.arrivals);
    const caught = arrival+c.driftHours;
    const reported = tick(caught+settings.delay);
    const located = tick(reported+settings.withSearch);
    const removed = remove(located);
    const kind = random();
    return {arrival,caught,reported,located,removed,verified:removed+c.verifyHours,
      without:remove(tick(reported+settings.withoutSearch)), lane:random(),
      kind:i===0 || kind<c.netShare ? 'net' : kind<.8 ? 'bottle' : 'bag'};
  });
}
export type Debris = ReturnType<typeof scenario>[number];
export function totals(items:Debris[], time:number) {
  const now = Math.floor(time/c.step)*c.step;
  const hours = (end:number,start:number) => Math.max(0,Math.min(now,end)-start);
  return items.reduce(([withApp,without],d) => d.kind==='net'
    ? [withApp+hours(d.removed,d.caught),without+hours(d.without,d.caught)] : [withApp,without],[0,0]);
}
