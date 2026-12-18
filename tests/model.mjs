import assert from 'node:assert/strict';
import {scenario,totals} from '../src/simulation/model.ts';
import {defaults} from '../src/simulation/assumptions.ts';
assert.deepEqual(scenario(defaults),scenario(defaults));
for (const window of [1, defaults.window, 12]) {
  for (const arrivals of [1, defaults.arrivals, 40]) {
    const runs = scenario({...defaults, window, arrivals, withoutSearch:defaults.withSearch});
    for (let t = 0; t <= 48; t += .25) {
      const [withApp, withoutApp] = totals(runs,t);
      assert.equal(withApp, withoutApp);
    }
    assert.ok(totals(runs,48)[0] > 0);
  }
}
console.log('PASS deterministic debris and equal-search counterfactual');
