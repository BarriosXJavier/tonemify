import { hexToHSL } from "./color-utils";

export interface EyeDropperLike {
  open(): Promise<{ sRGBHex: string }>;
}

export function canSampleBrowserColor(scope: typeof globalThis = globalThis): boolean {
  return typeof (scope as typeof globalThis & { EyeDropper?: unknown }).EyeDropper === "function";
}

export async function sampleBrowserColor(
  scope: typeof globalThis = globalThis,
): Promise<ReturnType<typeof hexToHSL> | null> {
  const EyeDropper = (scope as typeof globalThis & {
    EyeDropper?: new () => EyeDropperLike;
  }).EyeDropper;
  if (!EyeDropper) return null;

  const result = await new EyeDropper().open();
  return hexToHSL(result.sRGBHex);
}
