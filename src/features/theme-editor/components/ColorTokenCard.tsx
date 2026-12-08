"use client";

import React, { memo } from "react";
import { Card } from "@/components/ui/card";
import { hslToOKLCH } from "@/lib/color-utils";
import { ColorFormat } from "@/lib/types";

interface ColorTokenCardProps {
  name: string;
  hue: number;
  saturation: number;
  lightness: number;
  alpha: number;
  colorFormat: ColorFormat;
  includeAlpha: boolean;
  onSelect: (token: string) => void;
}

export const ColorTokenCard = memo(function ColorTokenCard({
  name,
  hue,
  saturation,
  lightness,
  alpha,
  colorFormat,
  includeAlpha,
  onSelect,
}: ColorTokenCardProps) {
  const validColor =
    Number.isFinite(hue) &&
    Number.isFinite(saturation) &&
    Number.isFinite(lightness) &&
    Number.isFinite(alpha);

  const backgroundColor = validColor
    ? `hsl(${hue}, ${saturation}%, ${lightness}%${
        includeAlpha && alpha < 1 ? ` / ${alpha * 100}%` : ""
      })`
    : "transparent";

  let displayValue = "N/A";
  if (validColor) {
    if (colorFormat === "oklch") {
      const oklchColor = hslToOKLCH({ hue, saturation, lightness, alpha });
      const l = Math.round(oklchColor.l * 1000) / 1000;
      const c = Math.round(oklchColor.c * 1000) / 1000;
      const h = Math.round(oklchColor.h * 100) / 100;
      displayValue =
        alpha < 1
          ? `${l} ${c} ${h} / ${Math.round(alpha * 100)}%`
          : `${l} ${c} ${h}`;
    } else {
      const hueRounded = Math.round(hue * 10) / 10;
      const satRounded = Math.round(saturation * 10) / 10;
      const lightRounded = Math.round(lightness * 10) / 10;
      displayValue = `${hueRounded} ${satRounded}% ${lightRounded}%`;
    }
  }

  const textColor = lightness > 50 ? "text-black" : "text-white";

  return (
    <Card
      role="button"
      tabIndex={0}
      className={`
        p-2
        flex
        flex-col
        items-center
        justify-center
        ${textColor}
        transition-all
        duration-400
        ease-in-out
        hover:scale-110
        hover:shadow-xl
        cursor-pointer
        active:scale-100
      `}
      style={{ backgroundColor }}
      onClick={() => onSelect(name)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(name);
        }
      }}
      aria-label={`Edit ${name} color token`}
    >
      <div className="text-center">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs font-bold">{displayValue}</p>
      </div>
    </Card>
  );
});
