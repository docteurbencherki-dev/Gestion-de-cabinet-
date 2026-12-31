import test from "node:test";
import assert from "node:assert/strict";
import {
  DAY_MS,
  TRIAL_EXTENSION_CODE,
  TRIAL_EXTENSION_DAYS,
  TRIAL_EXTENSION_MS,
  advanceSecretCodeBuffer,
  computeExtendedTrialTimestamps,
  extractDigitFromKeyEvent,
} from "./trialExtension";

test("extractDigitFromKeyEvent handles standard digits, Numpad, and AZERTY unshifted Digit codes", () => {
  assert.equal(extractDigitFromKeyEvent({ key: "1", code: "Digit1" }), "1");
  assert.equal(extractDigitFromKeyEvent({ key: "&", code: "Digit1" }), "1"); // French AZERTY unshifted
  assert.equal(extractDigitFromKeyEvent({ key: "é", code: "Digit2" }), "2");
  assert.equal(extractDigitFromKeyEvent({ key: "à", code: "Digit0" }), "0");
  assert.equal(extractDigitFromKeyEvent({ key: "8", code: "Numpad8" }), "8");
  assert.equal(extractDigitFromKeyEvent({ key: "Clear", code: "Numpad5" }), "5");

  // Ignores modifiers, repeat, and non-digit keys
  assert.equal(extractDigitFromKeyEvent({ key: "1", code: "Digit1", ctrlKey: true }), null);
  assert.equal(extractDigitFromKeyEvent({ key: "5", code: "Digit5", altKey: true }), null);
  assert.equal(extractDigitFromKeyEvent({ key: "8", code: "Digit8", repeat: true }), null);
  assert.equal(extractDigitFromKeyEvent({ key: "a", code: "KeyA" }), null);
});

test("advanceSecretCodeBuffer detects 15081985 even after unrelated prior digits and resets buffer on match", () => {
  let buf = "999";
  const seq = TRIAL_EXTENSION_CODE.split("");
  for (let i = 0; i < seq.length - 1; i++) {
    const res = advanceSecretCodeBuffer(buf, seq[i]);
    assert.equal(res.matched, false);
    buf = res.nextBuffer;
  }

  const finalRes = advanceSecretCodeBuffer(buf, seq[seq.length - 1]);
  assert.equal(finalRes.matched, true);
  assert.equal(finalRes.nextBuffer, "");
});

test("computeExtendedTrialTimestamps grants +30 days from now when expired, tampered, or rolled back", () => {
  const now = Date.UTC(2026, 11, 12, 10, 0, 0);
  const installed30DaysAgo = now - 30 * DAY_MS;
  const expiredYesterday = now - DAY_MS;

  // Expired trial -> +30 days from now
  const expiredResult = computeExtendedTrialTimestamps({
    now,
    existingInstalledAt: installed30DaysAgo,
    existingExpiresAt: expiredYesterday,
    wasTamperedOrRollback: false,
  });
  assert.equal(expiredResult.installedAt, installed30DaysAgo);
  assert.equal(expiredResult.lastSeenAt, now);
  assert.equal(expiredResult.expiresAt, now + TRIAL_EXTENSION_DAYS * DAY_MS);

  // Tampered or clock rollback -> resets lastSeenAt to now and grants +30 days from now
  const tamperedResult = computeExtendedTrialTimestamps({
    now,
    existingInstalledAt: installed30DaysAgo,
    existingExpiresAt: now + 100 * DAY_MS,
    wasTamperedOrRollback: true,
  });
  assert.equal(tamperedResult.lastSeenAt, now);
  assert.equal(tamperedResult.expiresAt, now + TRIAL_EXTENSION_MS);

  // Still active trial -> extends from existing future expiresAt by +30 days
  const futureExpires = now + 5 * DAY_MS;
  const activeResult = computeExtendedTrialTimestamps({
    now,
    existingInstalledAt: installed30DaysAgo,
    existingExpiresAt: futureExpires,
    wasTamperedOrRollback: false,
  });
  assert.equal(activeResult.expiresAt, futureExpires + TRIAL_EXTENSION_MS);
});
