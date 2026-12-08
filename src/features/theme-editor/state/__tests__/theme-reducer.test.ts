import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark, generateThemeColorsFromPrimary } from "@/lib/color-utils";
import {
  createInitialEditorState,
  themeReducer,
} from "@/features/theme-editor/state/theme-reducer";

describe("themeReducer", () => {
  test("commits one history entry for an entire slider drag gesture", () => {
    let state = createInitialEditorState();
    expect(state.history).toHaveLength(1);
    expect(state.historyIndex).toBe(0);

    // Simulate 5 rapid pointer-move slider updates
    for (const hue of [100, 120, 140, 160, 180]) {
      state = themeReducer(state, {
        type: "SET_COLOR",
        token: "primary",
        patch: { hue },
      });
      expect(state.syncIntent).toEqual({
        scope: "token",
        mode: "light",
        token: "primary",
      });
    }

    expect(state.light.primary.hue).toBe(180);
    // No intermediate history snapshots pushed during drag
    expect(state.history).toHaveLength(1);
    expect(state.historyIndex).toBe(0);

    // Pointer release commits a single snapshot
    state = themeReducer(state, { type: "COMMIT_HISTORY" });
    expect(state.history).toHaveLength(2);
    expect(state.historyIndex).toBe(1);
    expect(state.history[0].light.primary.hue).toBe(defaults.primary.hue);
    expect(state.history[1].light.primary.hue).toBe(180);

    // Duplicate commit is a no-op
    state = themeReducer(state, { type: "COMMIT_HISTORY" });
    expect(state.history).toHaveLength(2);

    // Undo restores pre-drag state; Redo restores post-drag state
    state = themeReducer(state, { type: "UNDO" });
    expect(state.historyIndex).toBe(0);
    expect(state.light.primary.hue).toBe(defaults.primary.hue);
    expect(state.syncIntent).toEqual({ scope: "all" });

    state = themeReducer(state, { type: "REDO" });
    expect(state.historyIndex).toBe(1);
    expect(state.light.primary.hue).toBe(180);
    expect(state.syncIntent).toEqual({ scope: "all" });
  });

  test("handles mode switching, radius updates, and token edits in dark mode", () => {
    let state = createInitialEditorState();

    state = themeReducer(state, { type: "SET_MODE", mode: "dark" });
    expect(state.activeMode).toBe("dark");
    expect(state.syncIntent).toEqual({ scope: "all" });

    state = themeReducer(state, {
      type: "SET_COLOR",
      token: "primary",
      patch: { lightness: 62 },
    });
    expect(state.dark.primary.lightness).toBe(62);
    expect(state.light.primary.lightness).toBe(defaults.primary.lightness);
    expect(state.syncIntent).toEqual({
      scope: "token",
      mode: "dark",
      token: "primary",
    });

    state = themeReducer(state, { type: "SET_RADIUS", radius: "0.75rem" });
    expect(state.radius).toBe("0.75rem");
    expect(state.syncIntent).toEqual({ scope: "radius" });
  });

  test("applies themes, caps history, jumps, clears, and resets cleanly", () => {
    let state = createInitialEditorState({ maxHistorySize: 3 });

    for (const hue of [10, 20, 30, 40]) {
      const light = generateThemeColorsFromPrimary(hue, 80, 50, false);
      const dark = generateThemeColorsFromPrimary(hue, 80, 50, true);
      state = themeReducer(state, {
        type: "APPLY_THEME",
        light,
        dark,
      });
    }

    expect(state.history).toHaveLength(3);
    expect(state.historyIndex).toBe(2);
    expect(state.light.primary.hue).toBe(40);

    state = themeReducer(state, { type: "JUMP_TO_HISTORY", index: 0 });
    expect(state.historyIndex).toBe(0);
    expect(state.light.primary.hue).toBe(20);

    state = themeReducer(state, { type: "CLEAR_HISTORY" });
    expect(state.history).toHaveLength(1);
    expect(state.historyIndex).toBe(0);

    state = themeReducer(state, { type: "RESET" });
    expect(state.light).toEqual(defaults);
    expect(state.dark).toEqual(defaultsDark);
    expect(state.history).toHaveLength(2);
  });

  test("hydrates initial URL or storage theme without extra history entries", () => {
    const customLight = generateThemeColorsFromPrimary(260, 75, 55, false);
    const customDark = generateThemeColorsFromPrimary(260, 75, 55, true);

    const state = themeReducer(createInitialEditorState(), {
      type: "HYDRATE_THEME",
      light: customLight,
      dark: customDark,
      radius: "1rem",
      format: "oklch",
      includeAlpha: true,
    });

    expect(state.history).toHaveLength(1);
    expect(state.historyIndex).toBe(0);
    expect(state.radius).toBe("1rem");
    expect(state.colorFormat).toBe("oklch");
    expect(state.includeAlpha).toBe(true);
    expect(state.syncIntent).toEqual({ scope: "all" });
  });
});
