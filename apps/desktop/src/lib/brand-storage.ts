const LEGACY_PREFIX = "pengudeck";
const CURRENT_PREFIX = "shachi";

const PERSISTED_KEYS = ["connections", "snippets"] as const;
const VALUE_KEYS = ["theme", "motion", "terminal-theme"] as const;

const TERMINAL_THEME_MIGRATIONS: Record<string, string> = {
  "pengudeck-dark": "shachi-dark",
  "pengudeck-light": "shachi-light",
};

/**
 * Preserve preferences and profiles created before the Shachi rename.
 * This is intentionally idempotent: the new key wins if it already exists.
 */
export function migrateLegacyStorage() {
  if (typeof window === "undefined") return;

  try {
    for (const key of [...PERSISTED_KEYS, ...VALUE_KEYS]) {
      const legacyKey = `${LEGACY_PREFIX}-${key}`;
      const currentKey = `${CURRENT_PREFIX}-${key}`;
      const legacyValue = window.localStorage.getItem(legacyKey);
      if (
        legacyValue !== null &&
        window.localStorage.getItem(currentKey) === null
      ) {
        window.localStorage.setItem(currentKey, legacyValue);
      }
    }

    const terminalTheme = window.localStorage.getItem(
      `${CURRENT_PREFIX}-terminal-theme`,
    );
    const migratedTerminalTheme = terminalTheme
      ? TERMINAL_THEME_MIGRATIONS[terminalTheme]
      : undefined;
    if (migratedTerminalTheme) {
      window.localStorage.setItem(
        `${CURRENT_PREFIX}-terminal-theme`,
        migratedTerminalTheme,
      );
    }
  } catch {
    // Storage can be unavailable; the app still starts with defaults.
  }
}
