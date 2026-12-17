# Test that a pending order survives a restart

I work on ChinaMarketing.AI. Here’s a mock-only test I’d add to a buyer example. Persist the original order reference, make the submit stub return 202, then restart the client with a fresh in-memory cache. Have the recovery stub return pending once and delivered once.

Expected totals are one submission, two recovery reads, one delivered result and no new payment signatures after restart. Sign a fresh recovery challenge for each read. Repeat with a missing journal. The client should stop for reconciliation. Keep private claims, signatures and wallet material out of logs and fixtures.

## Offline example

Save as `restart.mjs` and run `node restart.mjs` on Node.js 22+. This is a mock of the expected call counts. It uses a serialized copy to simulate a restart and makes no network calls. A real buyer needs durable storage, fresh signed recovery challenges and a bounded retry policy.

```js
import assert from "node:assert/strict";

const journal = new Map();
let submissions = 0, paymentSignatures = 0, reads = 0, delivered = 0;
const challenges = new Set();
function submit(order) {
  journal.set("order", order);
  paymentSignatures++;
  submissions++;
  return { status: 202 };
}
function resume(saved, signRecovery) {
  const order = saved.get("order");
  if (!order) throw Error("Stop and reconcile the original order");
  for (const state of ["pending", "delivered"]) {
    const challenge = "fixture-" + (++reads);
    signRecovery(order, challenge);
    if (state === "delivered") delivered++;
  }
}
assert.equal(submit("mock-order").status, 202);
const restored = new Map(JSON.parse(JSON.stringify([...journal])));
const authorizeRead = (order, challenge) => {
  assert.equal(order, "mock-order");
  assert(!challenges.has(challenge));
  challenges.add(challenge);
};
resume(restored, authorizeRead);
assert.throws(() => resume(new Map(), authorizeRead), /reconcile/);
assert.deepEqual([submissions, paymentSignatures, reads, challenges.size, delivered],
                 [1, 1, 2, 2, 1]);
console.log("PASS");
```

## Try the other developer examples

https://www.chinamarketing.ai/developers?utm_source=github&utm_medium=community&utm_campaign=first_purchase#examples
