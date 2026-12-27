import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { initialRig, validRig, install, tick, power, rate, equipment, parts } =
    await server.ssrLoadModule("/src/economy.ts");
  const rig = initialRig(),
    p = { rig, credits: 30, desk: {} };
  const run = (n) =>
    Array.from({ length: n }, () => tick(rig)).reduce((a, b) => a + b, 0);
  assert.equal(run(60), 0);
  rig.running = true;
  assert.equal(run(60), 1);
  assert.ok(install(p, "chip", 30));
  assert.equal(p.credits, 0);
  assert.equal(run(60), 2);
  power(rig);
  assert.equal(rate(rig), 4);
  assert.equal(run(15), 1);
  power(rig);
  assert.equal(rate(rig), 2);
  assert.equal(rig.cooldown, 75);
  assert.equal(run(75), 2);
  assert.equal(rig.progress, 30);
  assert.equal(rig.cooldown, 0);
  for (const part of parts) {
    const player = { rig: initialRig(), credits: 0, desk: {} };
    for (const cost of equipment[part].cost) {
      assert.equal(install(player, part, cost), false);
      player.credits = cost;
      assert.equal(install(player, part, cost - 1), false);
      assert.equal(install(player, part, cost), true);
      assert.equal(player.credits, 0);
      assert.ok(validRig(player.rig));
    }
    player.credits = 9999;
    assert.equal(install(player, part, 0), false);
    assert.equal(player.credits, 9999);
  }
  console.log("Mining, cooldown, all equipment tiers OK", parts.length);
} finally {
  await server.close();
}
