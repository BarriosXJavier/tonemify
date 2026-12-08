import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark } from "@/lib/color-utils";
import { createDefaultTheme } from "@/lib/theme-model";
import {
  THEME_STORAGE_PREFIX,
  PENDING_APPLY_STORAGE_KEY,
  StorageLike,
  createThemeStorage,
} from "@/lib/theme-storage";

class MemoryStorage implements StorageLike {
  private store = new Map<string, string>();
  public quotaLimit = Infinity;

  get length(): number {
    return this.store.size;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.store.size >= this.quotaLimit && !this.store.has(key)) {
      const error = new Error("Quota exceeded");
      error.name = "QuotaExceededError";
      throw error;
    }
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

describe("theme-storage adapter", () => {
  test("saves, retrieves, lists, and removes versioned themes while ignoring pending key", () => {
    const backing = new MemoryStorage();
    const storage = createThemeStorage(backing);
    const theme = createDefaultTheme({
      name: "Midnight Blue",
      radius: "0.75rem",
      format: "oklch",
      includeAlpha: true,
    });

    const saveResult = storage.save(theme);
    expect(saveResult.ok).toBe(true);
    expect(storage.exists("Midnight Blue")).toBe(true);

    storage.setPendingTheme(theme);

    const listed = storage.list();
    expect(listed.errors).toHaveLength(0);
    expect(listed.themes).toHaveLength(1);
    expect(listed.themes[0].key).toBe(`${THEME_STORAGE_PREFIX}Midnight Blue`);
    expect(listed.themes[0].theme.format).toBe("oklch");
    expect(listed.themes[0].theme.radius).toBe("0.75rem");

    const fetched = storage.get("Midnight Blue");
    expect(fetched.ok).toBe(true);
    if (fetched.ok) {
      expect(fetched.data.theme.light.primary).toEqual(theme.light.primary);
    }

    const pending = storage.consumePendingTheme();
    expect(pending?.name).toBe("Midnight Blue");
    expect(backing.getItem(PENDING_APPLY_STORAGE_KEY)).toBeNull();

    const removed = storage.remove("Midnight Blue");
    expect(removed.ok).toBe(true);
    expect(storage.exists("Midnight Blue")).toBe(false);
  });

  test("detects name collisions unless overwrite is explicitly enabled", () => {
    const storage = createThemeStorage(new MemoryStorage());
    const theme = createDefaultTheme({ name: "Brand", radius: "0.5rem" });

    expect(storage.save(theme).ok).toBe(true);

    const collision = storage.save(theme);
    expect(collision.ok).toBe(false);
    if (!collision.ok) {
      expect(collision.code).toBe("COLLISION");
    }

    const overwritten = storage.save(
      createDefaultTheme({
        name: "Brand",
        light: defaultsDark,
        dark: defaults,
        radius: "1rem",
      }),
      { overwrite: true },
    );
    expect(overwritten.ok).toBe(true);
    if (overwritten.ok) {
      expect(overwritten.data.theme.radius).toBe("1rem");
    }
  });

  test("migrates legacy CSS themes and isolates corrupted entries", () => {
    const backing = new MemoryStorage();
    backing.setItem(
      "theme-LegacySunset",
      `:root {\n  --radius: 0.3rem;\n  --primary: 15 90% 55%;\n}\n.dark {\n  --primary: 15 90% 60%;\n}`,
    );
    backing.setItem("theme-CorruptEntry", "{ not valid json or css");

    const storage = createThemeStorage(backing);
    const listed = storage.list();

    expect(listed.themes).toHaveLength(1);
    expect(listed.themes[0].migratedFromLegacy).toBe(true);
    expect(listed.themes[0].theme.name).toBe("LegacySunset");
    expect(listed.themes[0].theme.radius).toBe("0.3rem");
    expect(listed.themes[0].theme.light.primary.hue).toBe(15);

    expect(listed.errors).toHaveLength(1);
    expect(listed.errors[0].key).toBe("theme-CorruptEntry");

    const corruptRead = storage.get("CorruptEntry");
    expect(corruptRead.ok).toBe(false);
    if (!corruptRead.ok) {
      expect(corruptRead.code).toBe("CORRUPT");
    }
  });

  test("handles quota exceeded and unavailable storage gracefully", () => {
    const backing = new MemoryStorage();
    backing.quotaLimit = 0;
    const storage = createThemeStorage(backing);

    const quotaRes = storage.save(createDefaultTheme({ name: "Heavy" }));
    expect(quotaRes.ok).toBe(false);
    if (!quotaRes.ok) {
      expect(quotaRes.code).toBe("QUOTA_EXCEEDED");
    }

    const ssrStorage = createThemeStorage(null);
    expect(ssrStorage.list()).toEqual({ themes: [], errors: [] });
    const unavail = ssrStorage.get("Any");
    expect(unavail.ok).toBe(false);
    if (!unavail.ok) {
      expect(unavail.code).toBe("UNAVAILABLE");
    }
    const unwatch = ssrStorage.watch(() => {});
    expect(typeof unwatch).toBe("function");
    unwatch();
  });
});
