import { describe, expect, test } from "bun:test";
import { canSampleBrowserColor, sampleBrowserColor } from "@/lib/browser-sampling";

describe("browser color sampling", () => {
  test("detects unsupported browsers without touching the DOM", async () => {
    expect(canSampleBrowserColor({} as typeof globalThis)).toBe(false);
    expect(await sampleBrowserColor({} as typeof globalThis)).toBeNull();
  });

  test("converts EyeDropper hex output to the editor color model", async () => {
    const scope = {
      EyeDropper: class {
        open() { return Promise.resolve({ sRGBHex: "#3b82f6" }); }
      },
    } as unknown as typeof globalThis;
    const sampled = await sampleBrowserColor(scope);
    expect(sampled?.hue).toBeCloseTo(217, 0);
    expect(sampled?.alpha).toBe(1);
  });
});
