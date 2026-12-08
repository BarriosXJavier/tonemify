import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark } from "@/lib/color-utils";
import {
  DEFAULT_RADIUS,
  RADIUS_PRESETS,
  REQUIRED_THEME_TOKEN_KEYS,
  THEME_TOKEN_DEFINITIONS,
  THEME_TOKEN_KEYS,
  THEME_TOKEN_MAP,
  TOKEN_GROUP_DEFINITIONS,
  getTokenMetadata,
  getTokensByGroup,
  isKnownThemeToken,
} from "@/lib/theme-tokens";

describe("theme-tokens metadata registry", () => {
  test("covers every token in defaults and defaultsDark without duplicates", () => {
    const uniqueKeys = new Set(THEME_TOKEN_KEYS);
    expect(uniqueKeys.size).toBe(THEME_TOKEN_DEFINITIONS.length);

    for (const key of Object.keys(defaults)) {
      expect(isKnownThemeToken(key)).toBe(true);
      expect(defaultsDark[key]).toBeDefined();
    }

    for (const key of THEME_TOKEN_KEYS) {
      expect(defaults[key]).toBeDefined();
      expect(defaultsDark[key]).toBeDefined();
    }
  });

  test("maps semantic groups and foreground pairings consistently", () => {
    const groupedCount = TOKEN_GROUP_DEFINITIONS.reduce(
      (sum, group) => sum + getTokensByGroup(group.id).length,
      0,
    );
    expect(groupedCount).toBe(THEME_TOKEN_DEFINITIONS.length);

    for (const token of THEME_TOKEN_DEFINITIONS) {
      expect(token.cssVar).toBe(`--${token.key}`);
      expect(token.editableFields.length).toBeGreaterThan(0);

      if (token.foregroundPair) {
        const fg = getTokenMetadata(token.foregroundPair);
        expect(fg).toBeDefined();
        expect(fg?.backgroundPair).toBe(token.key);
      }
    }

    expect(THEME_TOKEN_MAP.get("primary")?.required).toBe(true);
    expect(REQUIRED_THEME_TOKEN_KEYS).toContain("background");
    expect(RADIUS_PRESETS).toContain(DEFAULT_RADIUS);
  });
});
