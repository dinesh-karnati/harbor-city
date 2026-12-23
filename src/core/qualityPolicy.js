// Pure FPS sampling and hysteresis, testable without WebGL or the DOM.
export function createFpsSampler({ warmupMs = 3000, sampleMs = 1800 } = {}) {
  let eligibleSince = null, start = null, frames = 0;
  function reset() { eligibleSince = null; start = null; frames = 0; }
  return {
    reset,
    frame(now, eligible = true) {
      if (!eligible) { reset(); return null; }
      if (eligibleSince === null) eligibleSince = now;
      if (now - eligibleSince < warmupMs) return null;
      if (start === null) { start = now; return null; }
      frames++;
      if (now - start < sampleMs) return null;
      const fps = frames * 1000 / (now - start);
      start = now; frames = 0;
      return fps;
    },
  };
}

export function createQualityPolicy({ tiers = 5, initial = 0, slowThreshold = 50, fastThreshold = 58, slowReadings = 3, fastReadings = 4 } = {}) {
  let tier = initial, slow = 0, fast = 0;
  function resetStreak() { slow = 0; fast = 0; }
  return {
    get tier() { return tier; },
    resetStreak,
    record(fps) {
      const before = tier;
      if (!Number.isFinite(fps) || fps <= 0) { resetStreak(); return false; }
      if (fps < slowThreshold) { slow++; fast = 0; }
      else if (fps >= fastThreshold) { fast++; slow = 0; }
      else resetStreak();
      if (slow >= slowReadings && tier < tiers - 1) { tier++; resetStreak(); }
      else if (fast >= fastReadings && tier > 0) { tier--; resetStreak(); }
      return tier !== before;
    },
  };
}
