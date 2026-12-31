// The UI's existing section validators collect payloads without network writes.
// Only a validated form may proceed to completion, upload, or checkout.
export const getSinglePageSteps = ({ bulk = false, specialNumber = false, editing = false } = {}) =>
  [1, 2, ...(!bulk && !editing ? [3] : []), 4, ...(!specialNumber ? [5] : []), 6, 8, 9];

export const saveListingSections = async ({ steps, callbacks, payloads, persistStep, draft = false, onStep = () => {} }) => {
  payloads.clear();
  let invalidStep;
  for (const step of steps) {
    onStep(step);
    await callbacks.get(step)?.({ validateOnly: true, draft });
    if (!payloads.has(step)) {
      invalidStep ??= step;
      if (!draft) return { invalidStep, saved: false };
    }
  }
  if (!payloads.has(1)) return { invalidStep: 1, saved: false };
  // A draft's dependent payload must not be persisted against an older parent
  // value (for example, electric specs while the new fuel type is incomplete).
  const canPersist = (step) => payloads.has(1) &&
    (step !== 5 || payloads.has(4)) &&
    (step !== 9 || payloads.has(2));
  onStep(7);
  const mediaValid = await callbacks.get(7)?.({ validateOnly: true, draft });
  if (!mediaValid) {
    invalidStep ??= 7;
    if (!draft) return { invalidStep, saved: false };
  }
  for (const step of steps) {
    if (!payloads.has(step) || payloads.get(step) === null || !canPersist(step)) continue;
    onStep(step);
    await persistStep(step, payloads.get(step));
  }
  const planReady = !steps.includes(3) || payloads.has(3);
  if (mediaValid && planReady && payloads.has(1)) {
    onStep(7);
    if (!await callbacks.get(7)?.({ draft })) return { invalidStep: 7, saved: false, mediaFailed: true };
  }
  return { invalidStep, saved: true };
};
