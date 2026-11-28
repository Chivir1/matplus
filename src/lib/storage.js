// Read the current MaT+ key first; keep the old key as a fallback for upgrades
// made on the same browser origin. Old data is never deleted during migration.
const CURRENT_PREFIX = 'matplus.v1.';
const LEGACY_PREFIX = 'scalar.v1.';

export function readLocalState(storage, key, initial) {
  for (const prefix of [CURRENT_PREFIX, LEGACY_PREFIX]) {
    try {
      const raw = storage.getItem(`${prefix}${key}`);
      if (raw === null) continue;
      const value = JSON.parse(raw);
      // Keep expressions and custom colors, but update defaults from the
      // earlier light and green-OLED themes to the red-OLED palette.
      if (key === 'functions' && Array.isArray(value)) {
        const previousColors = {
          '#319c79': '#ef7487', '#a9ed99': '#ef7487',
          '#dfa06d': '#e8c2a4', '#f2a477': '#e8c2a4',
        };
        return value.map(curve => ({ ...curve, color: previousColors[curve.color] || curve.color }));
      }
      return value;
    } catch {
      // An inaccessible or malformed entry should not prevent a fallback.
    }
  }
  return initial;
}

export function writeLocalState(storage, key, value) {
  try {
    storage.setItem(`${CURRENT_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // The application still works for this session when storage is disabled.
  }
}
