import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import store from "../save-store.cjs";
test("a damaged backup with a missing primary surfaces a recovery error", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wildbound-backup-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "profile.json");
  assert.equal(await store.read(file, "profiles"), null);
  await fs.writeFile(file + ".bak", "invalid");
  await assert.rejects(store.read(file, "profiles"), SyntaxError);
});
test("a blocked backup leaves the previous character save intact and a retry succeeds", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wildbound-save-retry-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "profile.json");
  const first = { version: 1, heroes: [], sharedStash: [] };
  const second = { ...first, sharedStash: [{ type: "fruit", qty: 2 }] };
  await store.write(file, first, "profiles");
  await fs.mkdir(file + ".bak");
  await assert.rejects(store.write(file, second, "profiles"));
  assert.deepEqual(await store.read(file, "profiles"), first);
  await fs.rmdir(file + ".bak");
  await store.write(file, second, "profiles");
  assert.deepEqual(await store.readBackup(file, "profiles"), first);
  assert.deepEqual(await store.read(file, "profiles"), second);
});
test("Queued saves retain newest data and recover valid backup from corruption", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wildbound-save-"));
  const file = path.join(dir, "profile.json");
  try {
    const a = { version: 1, heroes: [], sharedStash: [] },
      b = { ...a, sharedStash: [{ type: "fruit", qty: 2 }] };
    await Promise.all([
      store.write(file, a, "profiles"),
      store.write(file, b, "profiles"),
    ]);
    assert.deepEqual(await store.read(file, "profiles"), b);
    await fs.writeFile(file, "invalid");
    assert.deepEqual(await store.read(file, "profiles"), a);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("Encoded expedition saves preserve input bytes, validation, and the previous checkpoint", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "wildbound-session-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "session.json");
  const original = { version: 1, state: { players: [{ name: "First" }] } };
  const updated = { version: 1, state: { players: [{ name: "Second" }] } };
  const body = JSON.stringify(updated, null, 2) + "\n";
  await store.write(file, original, "session");
  await store.write(file, body, "session");
  assert.equal(await fs.readFile(file, "utf8"), body);
  assert.deepEqual(await store.read(file, "session"), updated);
  assert.deepEqual(await store.readBackup(file, "session"), original);
  assert.throws(() => store.write(file, "not-json", "session"), SyntaxError);
  assert.throws(() => store.write(file, '{"version":1,"state":{"players":[]}}', "session"), /Invalid expedition/);
  await assert.rejects(store.write(file, body + " ".repeat(10_000_000), "session"), /Save exceeds 10 MB/);
  assert.equal(await fs.readFile(file, "utf8"), body);
});
