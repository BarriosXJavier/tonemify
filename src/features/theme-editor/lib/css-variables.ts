import { ThemeTokenValues } from "@/lib/theme-model";
import { ColorConfig } from "@/lib/types";

export type StyleTarget = Pick<CSSStyleDeclaration, "setProperty">;

export interface CSSVariableScheduler {
  scheduleToken(token: string, config: ColorConfig): void;
  syncRadius(radius: string): void;
  syncAll(colors: ThemeTokenValues, radius?: string): void;
  cancel(): void;
}

export function formatCSSVariableValue(config: ColorConfig): string {
  const alpha = config.alpha ?? 1;
  if (alpha < 1) {
    const alphaRounded = Math.round(alpha * 1000) / 1000;
    return `${config.hue} ${config.saturation}% ${config.lightness}% / ${alphaRounded}`;
  }
  return `${config.hue} ${config.saturation}% ${config.lightness}%`;
}

export function applyTokenCSSVariable(
  target: StyleTarget,
  token: string,
  config: ColorConfig,
): void {
  target.setProperty(`--${token}`, formatCSSVariableValue(config));
}

export function applyRadiusCSSVariable(
  target: StyleTarget,
  radius: string,
): void {
  target.setProperty("--radius", radius);
}

export function applyThemeCSSVariables(
  target: StyleTarget,
  colors: ThemeTokenValues,
  radius?: string,
): void {
  if (radius !== undefined) {
    applyRadiusCSSVariable(target, radius);
  }
  for (const [token, config] of Object.entries(colors)) {
    applyTokenCSSVariable(target, token, config);
  }
}

export function createCSSVariableScheduler(
  getTarget: () => StyleTarget | null,
  scheduleFrame: (cb: () => void) => number = (cb) =>
    typeof window !== "undefined" && typeof window.requestAnimationFrame === "function"
      ? window.requestAnimationFrame(cb)
      : (setTimeout(cb, 0) as unknown as number),
  cancelFrame: (id: number) => void = (id) => {
    if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(id);
    } else {
      clearTimeout(id);
    }
  },
): CSSVariableScheduler {
  const pendingTokens = new Map<string, ColorConfig>();
  let frameId: number | null = null;

  const flushPending = () => {
    frameId = null;
    const target = getTarget();
    if (!target) {
      pendingTokens.clear();
      return;
    }

    for (const [token, config] of pendingTokens.entries()) {
      applyTokenCSSVariable(target, token, config);
    }
    pendingTokens.clear();
  };

  const cancel = () => {
    if (frameId !== null) {
      cancelFrame(frameId);
      frameId = null;
    }
    pendingTokens.clear();
  };

  return {
    scheduleToken(token: string, config: ColorConfig) {
      pendingTokens.set(token, config);
      if (frameId === null) {
        frameId = scheduleFrame(flushPending);
      }
    },

    syncRadius(radius: string) {
      const target = getTarget();
      if (!target) return;
      applyRadiusCSSVariable(target, radius);
    },

    syncAll(colors: ThemeTokenValues, radius?: string) {
      cancel();
      const target = getTarget();
      if (!target) return;
      applyThemeCSSVariables(target, colors, radius);
    },

    cancel,
  };
}
