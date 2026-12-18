export const assumptions = {
  arrivals: {value:12, label:'Debris arriving per day', note:'assumption'},
  delay: {value:2, label:'Hours until reported', note:'assumption'},
  withSearch: {value:1, label:'Crew search hours with Qurm Watch', note:'assumption'},
  withoutSearch: {value:5, label:'Crew search hours without Qurm Watch', note:'assumption'},
  window: {value:4, label:'Low-tide access hours per cycle', note:'assumption'},
} as const;
export const constants = {step: 1/12, cycle:12, horizon:48, driftHours:1, removalHours:.5, verifyHours:0.5, netShare:0.5, note:'assumption'};
export type Settings = Record<keyof typeof assumptions,number>;
export const defaults: Settings = { arrivals:assumptions.arrivals.value, delay:assumptions.delay.value, withSearch:assumptions.withSearch.value, withoutSearch:assumptions.withoutSearch.value, window:assumptions.window.value };
