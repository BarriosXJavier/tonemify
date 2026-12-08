import { describe, expect, test } from "bun:test";
import { defaults } from "@/lib/color-utils";
import {
  StyleTarget,
  createCSSVariableScheduler,
  formatCSSVariableValue,
} from "@/features/theme-editor/lib/css-variables";

describe("css-variables adapter and scheduler", () => {
  test("coalesces rapid pointer token updates into one rAF write per token", () => {
    const writes: Array<[string, string | null]> = [];
    const target: StyleTarget = {
      setProperty(name, value) {
        writes.push([name, value]);
      },
    };

    const queuedCallbacks: Array<() => void> = [];
    let nextId = 1;
    const cancelled: number[] = [];

    const scheduler = createCSSVariableScheduler(
      () => target,
      (cb) => {
        queuedCallbacks.push(cb);
        return nextId++;
      },
      (id) => {
        cancelled.push(id);
      },
    );

    scheduler.scheduleToken("primary", { hue: 100, saturation: 50, lightness: 40, alpha: 1 });
    scheduler.scheduleToken("primary", { hue: 150, saturation: 60, lightness: 45, alpha: 1 });
    scheduler.scheduleToken("primary", { hue: 210, saturation: 80, lightness: 50, alpha: 0.5 });

    // No synchronous DOM writes occurred while dragging
    expect(writes).toHaveLength(0);
    expect(queuedCallbacks).toHaveLength(1);

    // Execute the scheduled animation frame
    queuedCallbacks[0]();
    expect(writes).toEqual([["--primary", "210 80% 50% / 0.5"]]);
    expect(cancelled).toHaveLength(0);
  });

  test("cancels pending token frame when full sync runs", () => {
    const writes: Array<[string, string | null]> = [];
    const target: StyleTarget = {
      setProperty(name, value) {
        writes.push([name, value]);
      },
    };

    const cancelled: number[] = [];
    const scheduler = createCSSVariableScheduler(
      () => target,
      () => 42,
      (id) => cancelled.push(id),
    );

    scheduler.scheduleToken("primary", { hue: 120, saturation: 70, lightness: 50, alpha: 1 });
    scheduler.syncAll(defaults, "0.75rem");

    expect(cancelled).toEqual([42]);
    expect(writes[0]).toEqual(["--radius", "0.75rem"]);
    expect(writes.length).toBe(Object.keys(defaults).length + 1);
  });

  test("formats CSS variable values with and without alpha", () => {
    expect(
      formatCSSVariableValue({ hue: 210, saturation: 80, lightness: 45, alpha: 1 }),
    ).toBe("210 80% 45%");
    expect(
      formatCSSVariableValue({ hue: 210, saturation: 80, lightness: 45, alpha: 0.5 }),
    ).toBe("210 80% 45% / 0.5");
  });
});
