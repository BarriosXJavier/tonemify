import {
  THEME_SCHEMA_VERSION,
  Theme,
  createDefaultTheme,
  migrateThemeData,
  normalizeThemeId,
} from "./theme-model";
import { parseThemeCSS } from "./theme-serialization";

export const THEME_STORAGE_PREFIX = "theme-";
export const PENDING_APPLY_STORAGE_KEY = "theme-to-apply";
export const THEME_STORAGE_ENVELOPE_VERSION = 1 as const;

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoredThemeEnvelope {
  envelopeVersion: typeof THEME_STORAGE_ENVELOPE_VERSION;
  theme: Theme;
}

export interface StoredThemeRecord {
  key: string;
  theme: Theme;
  migratedFromLegacy: boolean;
}

export interface ThemeStorageReadError {
  key: string;
  message: string;
}

export type ThemeStorageErrorCode =
  | "UNAVAILABLE"
  | "INVALID_NAME"
  | "NOT_FOUND"
  | "COLLISION"
  | "CORRUPT"
  | "QUOTA_EXCEEDED";

export type ThemeStorageResult<T> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      code: ThemeStorageErrorCode;
      error: string;
      existingKey?: string;
    };

export interface ThemeStorageChangeEvent {
  key: string | null;
  type: "set" | "remove" | "clear";
  theme?: Theme | null;
}

export function isSavedThemeKey(key: string): boolean {
  return (
    key.startsWith(THEME_STORAGE_PREFIX) && key !== PENDING_APPLY_STORAGE_KEY
  );
}

export function extractThemeNameFromKey(key: string): string {
  return key.startsWith(THEME_STORAGE_PREFIX)
    ? key.slice(THEME_STORAGE_PREFIX.length)
    : key;
}

export function buildStorageKey(nameOrKey: string): string {
  const trimmed = nameOrKey.trim();
  if (!trimmed) return "";
  if (trimmed === PENDING_APPLY_STORAGE_KEY) return "";
  return trimmed.startsWith(THEME_STORAGE_PREFIX)
    ? trimmed
    : `${THEME_STORAGE_PREFIX}${trimmed}`;
}

function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { name?: string; code?: number };
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.code === 22 ||
    err.code === 1014
  );
}

function parseStoredValue(
  key: string,
  rawValue: string,
): { ok: true; record: StoredThemeRecord } | { ok: false; message: string } {
  const displayName = extractThemeNameFromKey(key);
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return { ok: false, message: `Stored theme "${key}" is empty.` };
  }

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Partial<StoredThemeEnvelope> | Record<string, unknown>;
      const candidate =
        parsed &&
        typeof parsed === "object" &&
        "envelopeVersion" in parsed &&
        "theme" in parsed
          ? parsed.theme
          : parsed;

      const migrated = migrateThemeData(candidate);
      if (!migrated.ok) {
        return {
          ok: false,
          message: migrated.errors.map((e) => e.message).join("; "),
        };
      }

      const theme = createDefaultTheme({
        ...migrated.theme,
        name: migrated.theme.name === "Migrated Theme" ? displayName : migrated.theme.name,
        id: migrated.theme.id || normalizeThemeId(displayName),
      });

      return {
        ok: true,
        record: {
          key,
          theme,
          migratedFromLegacy: migrated.migratedFromVersion !== THEME_SCHEMA_VERSION,
        },
      };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error
            ? `Failed to parse stored JSON for "${key}": ${error.message}`
            : `Failed to parse stored JSON for "${key}".`,
      };
    }
  }

  // Legacy CSS string format stored directly under `theme-${name}`
  const cssParsed = parseThemeCSS(trimmed, {
    name: displayName,
    fillMissingFromPrimary: true,
  });

  if (!cssParsed.ok) {
    return {
      ok: false,
      message: cssParsed.errors.map((e) => e.message).join("; "),
    };
  }

  const theme = createDefaultTheme({
    ...cssParsed.theme,
    id: normalizeThemeId(displayName),
    name: displayName,
    metadata: {
      ...cssParsed.theme.metadata,
      source: "storage",
      migratedFromVersion: 0,
    },
  });

  return {
    ok: true,
    record: {
      key,
      theme,
      migratedFromLegacy: true,
    },
  };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export interface ThemeStorage {
  list(): {
    themes: StoredThemeRecord[];
    errors: ThemeStorageReadError[];
  };
  get(nameOrKey: string): ThemeStorageResult<StoredThemeRecord>;
  exists(nameOrKey: string): boolean;
  save(
    theme: Theme,
    options?: { overwrite?: boolean },
  ): ThemeStorageResult<StoredThemeRecord>;
  remove(nameOrKey: string): ThemeStorageResult<{ key: string }>;
  setPendingTheme(theme: Theme): ThemeStorageResult<void>;
  consumePendingTheme(): Theme | null;
  watch(listener: (event: ThemeStorageChangeEvent) => void): () => void;
}

export function createThemeStorage(
  customStorage?: StorageLike | null,
): ThemeStorage {
  const resolveStorage = (): StorageLike | null => {
    if (customStorage !== undefined) return customStorage;
    return getDefaultStorage();
  };

  return {
    list() {
      const storage = resolveStorage();
      if (!storage) {
        return { themes: [], errors: [] };
      }

      const themes: StoredThemeRecord[] = [];
      const errors: ThemeStorageReadError[] = [];

      const keys: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (key && isSavedThemeKey(key)) {
          keys.push(key);
        }
      }

      keys.sort((a, b) => a.localeCompare(b));

      for (const key of keys) {
        const raw = storage.getItem(key);
        if (raw === null) continue;
        const parsed = parseStoredValue(key, raw);
        if (parsed.ok) {
          themes.push(parsed.record);
        } else {
          errors.push({ key, message: parsed.message });
        }
      }

      return { themes, errors };
    },

    get(nameOrKey: string): ThemeStorageResult<StoredThemeRecord> {
      const storage = resolveStorage();
      if (!storage) {
        return {
          ok: false,
          code: "UNAVAILABLE",
          error: "Local storage is unavailable in this environment.",
        };
      }

      const key = buildStorageKey(nameOrKey);
      if (!key) {
        return {
          ok: false,
          code: "INVALID_NAME",
          error: "Theme name cannot be empty.",
        };
      }

      const raw = storage.getItem(key);
      if (raw === null) {
        return {
          ok: false,
          code: "NOT_FOUND",
          error: `Saved theme "${extractThemeNameFromKey(key)}" was not found.`,
        };
      }

      const parsed = parseStoredValue(key, raw);
      if (!parsed.ok) {
        return {
          ok: false,
          code: "CORRUPT",
          error: parsed.message,
        };
      }

      return {
        ok: true,
        data: parsed.record,
      };
    },

    exists(nameOrKey: string): boolean {
      const storage = resolveStorage();
      if (!storage) return false;
      const key = buildStorageKey(nameOrKey);
      if (!key) return false;
      return storage.getItem(key) !== null;
    },

    save(
      theme: Theme,
      options: { overwrite?: boolean } = {},
    ): ThemeStorageResult<StoredThemeRecord> {
      const storage = resolveStorage();
      if (!storage) {
        return {
          ok: false,
          code: "UNAVAILABLE",
          error: "Local storage is unavailable in this environment.",
        };
      }

      const cleanName = theme.name.trim();
      if (!cleanName) {
        return {
          ok: false,
          code: "INVALID_NAME",
          error: "Please enter a valid theme name.",
        };
      }

      const key = buildStorageKey(cleanName);
      if (!key) {
        return {
          ok: false,
          code: "INVALID_NAME",
          error: "Invalid theme name.",
        };
      }

      const existing = storage.getItem(key);
      if (existing !== null && !options.overwrite) {
        return {
          ok: false,
          code: "COLLISION",
          existingKey: key,
          error: `A theme named "${cleanName}" already exists.`,
        };
      }

      const now = new Date().toISOString();
      const normalizedTheme = createDefaultTheme({
        ...theme,
        id: theme.id || normalizeThemeId(cleanName),
        name: cleanName,
        createdAt: theme.createdAt || now,
        updatedAt: now,
        metadata: {
          ...theme.metadata,
          source: "storage",
        },
      });

      const envelope: StoredThemeEnvelope = {
        envelopeVersion: THEME_STORAGE_ENVELOPE_VERSION,
        theme: normalizedTheme,
      };

      try {
        storage.setItem(key, JSON.stringify(envelope));
      } catch (error) {
        if (isQuotaExceededError(error)) {
          return {
            ok: false,
            code: "QUOTA_EXCEEDED",
            error:
              "Browser storage quota exceeded. Delete unused saved themes and try again.",
          };
        }
        return {
          ok: false,
          code: "UNAVAILABLE",
          error:
            error instanceof Error
              ? error.message
              : "Failed to save theme to storage.",
        };
      }

      return {
        ok: true,
        data: {
          key,
          theme: normalizedTheme,
          migratedFromLegacy: false,
        },
      };
    },

    remove(nameOrKey: string): ThemeStorageResult<{ key: string }> {
      const storage = resolveStorage();
      if (!storage) {
        return {
          ok: false,
          code: "UNAVAILABLE",
          error: "Local storage is unavailable in this environment.",
        };
      }

      const key = buildStorageKey(nameOrKey);
      if (!key) {
        return {
          ok: false,
          code: "INVALID_NAME",
          error: "Theme name cannot be empty.",
        };
      }

      storage.removeItem(key);
      return {
        ok: true,
        data: { key },
      };
    },

    setPendingTheme(theme: Theme): ThemeStorageResult<void> {
      const storage = resolveStorage();
      if (!storage) {
        return {
          ok: false,
          code: "UNAVAILABLE",
          error: "Local storage is unavailable in this environment.",
        };
      }

      const envelope: StoredThemeEnvelope = {
        envelopeVersion: THEME_STORAGE_ENVELOPE_VERSION,
        theme: createDefaultTheme(theme),
      };

      try {
        storage.setItem(PENDING_APPLY_STORAGE_KEY, JSON.stringify(envelope));
        return { ok: true, data: undefined };
      } catch (error) {
        if (isQuotaExceededError(error)) {
          return {
            ok: false,
            code: "QUOTA_EXCEEDED",
            error: "Browser storage quota exceeded while preparing theme.",
          };
        }
        return {
          ok: false,
          code: "UNAVAILABLE",
          error:
            error instanceof Error
              ? error.message
              : "Failed to store pending theme.",
        };
      }
    },

    consumePendingTheme(): Theme | null {
      const storage = resolveStorage();
      if (!storage) return null;

      const raw = storage.getItem(PENDING_APPLY_STORAGE_KEY);
      if (!raw) return null;

      storage.removeItem(PENDING_APPLY_STORAGE_KEY);
      const parsed = parseStoredValue(PENDING_APPLY_STORAGE_KEY, raw);
      return parsed.ok ? parsed.record.theme : null;
    },

    watch(listener: (event: ThemeStorageChangeEvent) => void): () => void {
      if (typeof window === "undefined") {
        return () => {};
      }

      const handleStorage = (event: StorageEvent) => {
        if (event.key === null) {
          listener({ key: null, type: "clear", theme: null });
          return;
        }

        if (!isSavedThemeKey(event.key)) {
          return;
        }

        if (event.newValue === null) {
          listener({ key: event.key, type: "remove", theme: null });
          return;
        }

        const parsed = parseStoredValue(event.key, event.newValue);
        listener({
          key: event.key,
          type: "set",
          theme: parsed.ok ? parsed.record.theme : null,
        });
      };

      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener("storage", handleStorage);
      };
    },
  };
}

export const themeStorage: ThemeStorage = createThemeStorage();
