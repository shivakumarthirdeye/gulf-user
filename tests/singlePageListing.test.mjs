import assert from "node:assert/strict";
import test from "node:test";
import { getSinglePageSteps, saveListingSections } from "../src/modules/vehicleListing/utils/saveListingSections.js";

const fixture = ({ steps = getSinglePageSteps(), invalid, invalidMedia = false, failUpload = false, failSave, lockedPlan = false } = {}) => {
  const payloads = new Map();
  const writes = [];
  const callbacks = new Map(steps.map((step) => [step, async () => {
    if (step !== invalid) payloads.set(step, lockedPlan && step === 3 ? null : { step });
  }]));
  callbacks.set(7, async ({ validateOnly }) => {
    if (validateOnly) return !invalidMedia;
    writes.push("upload");
    return !failUpload;
  });
  return {
    writes, callbacks, payloads,
    save: (draft = false) => saveListingSections({ steps, callbacks, payloads, draft, persistStep: async (step) => {
      if (step === failSave) throw new Error("Save failed");
      writes.push(step);
    } }),
  };
};

test("individual, bulk, plates, and existing edits use the correct sections", () => {
  assert.deepEqual(getSinglePageSteps(), [1, 2, 3, 4, 5, 6, 8, 9]);
  assert.deepEqual(getSinglePageSteps({ bulk: true }), [1, 2, 4, 5, 6, 8, 9]);
  assert.deepEqual(getSinglePageSteps({ specialNumber: true }), [1, 2, 3, 4, 6, 8, 9]);
  assert.deepEqual(getSinglePageSteps({ bulk: true, specialNumber: true }), [1, 2, 4, 6, 8, 9]);
  assert.equal(getSinglePageSteps({ editing: true }).includes(3), false);
});

test("all validation finishes before writes; saves respect plan and section dependencies", async () => {
  const f = fixture();
  assert.deepEqual(await f.save(), { invalidStep: undefined, saved: true });
  assert.deepEqual(f.writes, [...getSinglePageSteps(), "upload"]);
});

test("incomplete sections and missing callbacks prevent completion without network writes", async () => {
  for (const step of getSinglePageSteps()) {
    const f = fixture({ invalid: step });
    assert.deepEqual(await f.save(), { invalidStep: step, saved: false });
    assert.deepEqual(f.writes, []);
  }
  const f = fixture();
  f.callbacks.delete(4);
  assert.equal((await f.save()).saved, false);
  assert.deepEqual(f.writes, []);
});

test("invalid media prevents every save and upload on completion", async () => {
  const f = fixture({ invalidMedia: true });
  assert.deepEqual(await f.save(), { invalidStep: 7, saved: false });
  assert.deepEqual(f.writes, []);
});

test("drafts persist completed sections and explicitly report incomplete sections", async () => {
  const f = fixture({ invalid: 4, invalidMedia: true });
  assert.deepEqual(await f.save(true), { invalidStep: 4, saved: true });
  assert.deepEqual(f.writes, getSinglePageSteps().filter((step) => step !== 4 && step !== 5));
});

test("partial drafts never save dependent values against an unsaved parent section", async () => {
  const type = fixture({ invalid: 2 });
  await type.save(true);
  assert.equal(type.writes.includes(9), false);
  const plan = fixture({ invalid: 3 });
  await plan.save(true);
  assert.equal(plan.writes.includes("upload"), false);
  const category = fixture({ invalid: 1 });
  assert.deepEqual(await category.save(true), { invalidStep: 1, saved: false });
  assert.deepEqual(category.writes, []);
});

test("failed saves stop subsequent saves and uploads", async () => {
  const f = fixture({ failSave: 5 });
  await assert.rejects(f.save(), /Save failed/);
  assert.deepEqual(f.writes, [1, 2, 3, 4]);
});

test("upload failure does not report a completed save", async () => {
  const f = fixture({ failUpload: true });
  assert.deepEqual(await f.save(), { invalidStep: 7, saved: false, mediaFailed: true });
});

test("locked paid plans are validated without reattaching or repurchasing them", async () => {
  const f = fixture({ lockedPlan: true });
  assert.equal((await f.save()).saved, true);
  assert.equal(f.writes.includes(3), false);
});

test("retry clears obsolete payloads so an invalidated section cannot be submitted", async () => {
  const f = fixture();
  assert.equal((await f.save()).saved, true);
  f.writes.length = 0;
  f.callbacks.set(4, async () => {});
  assert.deepEqual(await f.save(), { invalidStep: 4, saved: false });
  assert.deepEqual(f.writes, []);
});
