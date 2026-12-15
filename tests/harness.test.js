// Dommi: the harness (tools/simulate.js), as a test. Every simulated you, for six weeks, on three seeds: no ground rule broken, ever.
process.env.TZ = 'UTC';
const test = require('node:test'), assert = require('node:assert/strict');
const Sim = require('../tools/simulate.js');

for (const policy of Object.keys(Sim.POLICIES)) {
  test(`six weeks, ${policy}: every ground rule holds`, () => {
    for (const seed of [1, 2, 3]) {
      const { summary, violations } = Sim.run(policy, 42, seed);
      assert.deepEqual(violations, [], `${policy}, seed ${seed}`);
      assert.ok(summary.maxOwed <= 8, `what’s owed stays small (${summary.maxOwed})`);
    }
  });
}
