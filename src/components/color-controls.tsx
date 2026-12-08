import React, { memo } from "react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { ColorPicker } from "@/components/color-picker";
import { hexToHSL, hslToHex } from "@/lib/color-utils";
import { ColorConfig } from "@/lib/types";
import { sampleBrowserColor } from "@/lib/browser-sampling";
import { Button } from "@/components/ui/button";

interface ColorControlsProps {
  color: ColorConfig;
  onChange: (property: keyof ColorConfig, value: number) => void;
  onHexChange: (hex: string) => void;
  onCommit?: () => void;
}

export const ColorControls = memo(function ColorControls({
  color,
  onChange,
  onHexChange,
  onCommit,
}: ColorControlsProps) {
  const alpha = Math.max(0, Math.min(1, color.alpha ?? 1));
  const opacityPercent = Math.round(alpha * 1000) / 10;

  const currentColorHex = hslToHex(
    color.hue,
    color.saturation,
    color.lightness,
    alpha,
  );

  const currentColor = `hsla(${color.hue}, ${color.saturation}%, ${color.lightness}%, ${alpha})`;

  const sampleFromScreen = async () => {
    try {
      const sampled = await sampleBrowserColor();
      if (sampled) {
        onChange("hue", sampled.hue);
        onChange("saturation", sampled.saturation);
        onChange("lightness", sampled.lightness);
        onChange("alpha", sampled.alpha ?? 1);
        onHexChange(hslToHex(sampled.hue, sampled.saturation, sampled.lightness, sampled.alpha ?? 1));
        onCommit?.();
      }
    } catch {
      // User cancellation and unsupported browsers are non-fatal.
    }
  };

  const getHueGradient = () => {
    const stops: string[] = [];
    for (let i = 0; i <= 360; i += 60) {
      stops.push(`hsl(${i}, ${color.saturation}%, ${color.lightness}%)`);
    }
    return stops.join(", ");
  };

  return (
    <div className="flex h-full w-full items-center justify-center overflow-auto p-1 sm:p-4">
      <div className="w-full max-w-md space-y-6 rounded-lg">
        <div className="space-y-4">
          <div
            className="h-8 w-full rounded-lg transition-colors duration-200"
            style={{ backgroundColor: currentColor }}
          />

          <div className="space-y-2">
            <Label className="text-sm font-medium">Color Picker</Label>
            <ColorPicker
              color={currentColorHex}
              onChange={(hex) => {
                const hsl = hexToHSL(hex);
                onChange("hue", hsl.hue);
                onChange("saturation", hsl.saturation);
                onChange("lightness", hsl.lightness);
                onChange("alpha", hsl.alpha);
                onHexChange(hex);
                onCommit?.();
              }}
            />
            <Button type="button" variant="outline" className="w-full" onClick={sampleFromScreen}>
              Sample color from screen
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Hue</Label>
              <span className="text-xs text-muted-foreground">
                {Math.round(color.hue * 10) / 10}°
              </span>
            </div>
            <Slider
              value={[color.hue]}
              min={0}
              max={360}
              step={1}
              onValueChange={([value]) => {
                const clampedValue = Math.max(
                  0,
                  Math.min(360, Math.round(value * 10) / 10),
                );
                onChange("hue", clampedValue);
                onHexChange(
                  hslToHex(
                    clampedValue,
                    color.saturation,
                    color.lightness,
                    alpha,
                  ),
                );
              }}
              onValueCommit={() => onCommit?.()}
              className="h-2 w-full rounded-full"
              style={{
                background: `linear-gradient(to right, ${getHueGradient()})`,
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Saturation</Label>
              <span className="text-xs text-muted-foreground">
                {Math.round(color.saturation * 10) / 10}%
              </span>
            </div>
            <Slider
              value={[color.saturation]}
              min={0}
              max={100}
              step={1}
              onValueChange={([value]) => {
                const clampedValue = Math.max(
                  0,
                  Math.min(100, Math.round(value * 10) / 10),
                );
                onChange("saturation", clampedValue);
                onHexChange(
                  hslToHex(color.hue, clampedValue, color.lightness, alpha),
                );
              }}
              onValueCommit={() => onCommit?.()}
              className="h-2 w-full rounded-full"
              style={{
                background: `linear-gradient(to right, 
                  hsl(${color.hue}, 0%, ${color.lightness}%),
                  hsl(${color.hue}, 50%, ${color.lightness}%),
                  hsl(${color.hue}, 100%, ${color.lightness}%))`,
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Lightness</Label>
              <span className="text-xs text-muted-foreground">
                {Math.round(color.lightness * 10) / 10}%
              </span>
            </div>
            <Slider
              value={[color.lightness]}
              min={0}
              max={100}
              step={1}
              onValueChange={([value]) => {
                const clampedValue = Math.max(
                  0,
                  Math.min(100, Math.round(value * 10) / 10),
                );
                onChange("lightness", clampedValue);
                onHexChange(
                  hslToHex(color.hue, color.saturation, clampedValue, alpha),
                );
              }}
              onValueCommit={() => onCommit?.()}
              className="h-2 w-full rounded-full"
              style={{
                background: `linear-gradient(to right, 
                  hsl(${color.hue}, ${color.saturation}%, 0%),
                  hsl(${color.hue}, ${color.saturation}%, 50%),
                  hsl(${color.hue}, ${color.saturation}%, 100%))`,
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Opacity</Label>
              <span className="text-xs text-muted-foreground">
                {opacityPercent}%
              </span>
            </div>
            <Slider
              value={[opacityPercent]}
              min={0}
              max={100}
              step={1}
              onValueChange={([value]) => {
                const clampedPercent = Math.max(
                  0,
                  Math.min(100, Math.round(value * 10) / 10),
                );
                const nextAlpha = clampedPercent / 100;
                onChange("alpha", nextAlpha);
                onHexChange(
                  hslToHex(
                    color.hue,
                    color.saturation,
                    color.lightness,
                    nextAlpha,
                  ),
                );
              }}
              onValueCommit={() => onCommit?.()}
              className="h-2 w-full rounded-full"
              style={{
                background: `linear-gradient(to right,
                  hsla(${color.hue}, ${color.saturation}%, ${color.lightness}%, 0),
                  hsla(${color.hue}, ${color.saturation}%, ${color.lightness}%, 0.5),
                  hsla(${color.hue}, ${color.saturation}%, ${color.lightness}%, 1))`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

export default ColorControls;
