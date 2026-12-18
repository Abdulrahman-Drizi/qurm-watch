import assert from 'node:assert/strict';
import {scenario,totals} from '../src/simulation/model.ts';
import {defaults} from '../src/simulation/assumptions.ts';
assert.deepEqual(scenario(defaults),scenario(defaults));
const runs = scenario({...defaults,withoutSearch:defaults.withSearch});
for(let t=0;t<=48;t+=.25){const [a,b]=totals(runs,t);assert.equal(a,b);}
assert.ok(totals(runs,48)[0]>0);
console.log('PASS deterministic debris and equal-search counterfactual');
